import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseAdmin } from "@/lib/server/supabase-admin";
import { logger } from "@/lib/server/logger";
import { verifyNativeRouteSignedEnvelope } from "@/lib/server/wallet-signature";
import {
  nativeRouteCommentBodySchema,
  nativeRouteReactionSchema,
} from "@/features/native-routes/schema";

export const runtime = "nodejs";

const commentPayloadSchema = z.object({
  routeId: z.string().uuid(),
  targetPointId: z.string().trim().min(1).max(80).nullable().default(null),
  body: nativeRouteCommentBodySchema,
});
const commentIdPayloadSchema = z.object({ commentId: z.string().uuid() });
const reactionPayloadSchema = commentIdPayloadSchema.extend({
  reaction: nativeRouteReactionSchema.nullable(),
});

const commentRowSelection =
  "id,route_id,target_point_key,author_wallet,body,like_count,dislike_count,created_at,deleted_at,report_count,is_demo";
const reactionLookupSchema = z.object({
  routeId: z.string().uuid(),
  wallet: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/),
});

function publicComment(
  row: Record<string, unknown>,
  viewerReaction: "like" | "dislike" | null = null,
) {
  return {
    id: row.id,
    routeId: row.route_id,
    targetPointId: row.target_point_key,
    authorWallet: row.author_wallet,
    body: row.body,
    likeCount: row.like_count,
    dislikeCount: row.dislike_count,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
    reportCount: row.report_count,
    isDemo: row.is_demo,
    viewerReaction,
  };
}

export type ActionErrorCategory =
  | "cooldown"
  | "validation_error"
  | "replayed_nonce"
  | "invalid_signature"
  | "expired_signature"
  | "not_found"
  | "db_error"
  | "unknown";

export function safeActionErrorDetails(error: unknown): {
  category: ActionErrorCategory;
  userMessage: string;
} {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLocaleLowerCase("en");

  if (normalized.includes("cooldown")) {
    return {
      category: "cooldown",
      userMessage: "Wait a few seconds before posting another comment.",
    };
  }
  if (normalized.includes("own comment")) {
    return {
      category: "validation_error",
      userMessage: "A comment author cannot like their own comment.",
    };
  }
  if (normalized.includes("comment author")) {
    return {
      category: "validation_error",
      userMessage: "Only the comment author can delete this comment.",
    };
  }
  if (normalized.includes("native_route_reports")) {
    return {
      category: "validation_error",
      userMessage: "This wallet has already reported this comment.",
    };
  }
  if (normalized.includes("comment is not available")) {
    return {
      category: "not_found",
      userMessage: "This comment is no longer available.",
    };
  }
  if (normalized.includes("duplicate") || normalized.includes("unique")) {
    return {
      category: "replayed_nonce",
      userMessage: "This signed action has already been processed.",
    };
  }
  if (normalized.includes("expired")) {
    return {
      category: "expired_signature",
      userMessage: message,
    };
  }
  if (
    normalized.includes("signature") ||
    normalized.includes("not configured")
  ) {
    return {
      category: "invalid_signature",
      userMessage: message,
    };
  }
  if (error && typeof error === "object" && "code" in error) {
    return {
      category: "db_error",
      userMessage: "The hosted Native Route action could not be completed.",
    };
  }
  return {
    category: "unknown",
    userMessage: "The hosted Native Route action could not be completed.",
  };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = reactionLookupSchema.parse({
      routeId: url.searchParams.get("routeId"),
      wallet: url.searchParams.get("wallet"),
    });
    const supabase = createSupabaseAdmin();
    const comments = await supabase
      .from("native_route_comments")
      .select("id")
      .eq("route_id", query.routeId)
      .eq("is_hidden", false);
    if (comments.error) throw comments.error;
    const ids = comments.data.map((comment) => comment.id);
    if (ids.length === 0) return NextResponse.json({ data: {} });
    const reactions = await supabase
      .from("native_route_comment_reactions")
      .select("comment_id,reaction")
      .eq("wallet", query.wallet)
      .in("comment_id", ids);
    if (reactions.error) throw reactions.error;
    return NextResponse.json({
      data: Object.fromEntries(
        reactions.data.map((reaction) => [
          reaction.comment_id,
          reaction.reaction,
        ]),
      ),
    });
  } catch {
    return NextResponse.json(
      { error: "Viewer reactions could not be loaded." },
      { status: 400 },
    );
  }
}

export async function POST(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const route = "/api/native-routes/actions";
  let wallet: string | undefined;
  let action: string | undefined;

  try {
    const body = await request.json().catch(() => null);
    if (body && typeof body === "object") {
      if (typeof body.wallet === "string") wallet = body.wallet;
      if (typeof body.action === "string") action = body.action;
    }

    const envelope = verifyNativeRouteSignedEnvelope(body);
    wallet = envelope.wallet;
    action = envelope.action;

    const supabase = createSupabaseAdmin();
    const nonceResult = await supabase
      .from("native_route_action_nonces")
      .insert({
        nonce: envelope.nonce,
        wallet: envelope.wallet,
        action: envelope.action,
      });
    if (nonceResult.error) throw nonceResult.error;

    let responseData: unknown;

    if (envelope.action === "comment") {
      const payload = commentPayloadSchema.parse(envelope.payload);
      const result = await supabase
        .from("native_route_comments")
        .insert({
          route_id: payload.routeId,
          target_point_key: payload.targetPointId,
          author_wallet: envelope.wallet,
          body: payload.body,
          request_nonce: envelope.nonce,
          is_demo: false,
        })
        .select(commentRowSelection)
        .single();
      if (result.error) throw result.error;
      responseData = { data: publicComment(result.data) };
    } else if (envelope.action === "delete-comment") {
      const payload = commentIdPayloadSchema.parse(envelope.payload);
      const result = await supabase
        .from("native_route_comments")
        .update({ body: "[deleted]", deleted_at: new Date().toISOString() })
        .eq("id", payload.commentId)
        .eq("author_wallet", envelope.wallet)
        .is("deleted_at", null)
        .select(commentRowSelection)
        .maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) {
        throw new Error("Only the comment author can delete this comment.");
      }
      responseData = { data: publicComment(result.data) };
    } else if (envelope.action === "report-comment") {
      const payload = commentIdPayloadSchema.parse(envelope.payload);
      const insert = await supabase.from("native_route_reports").insert({
        comment_id: payload.commentId,
        reporter_wallet: envelope.wallet,
        request_nonce: envelope.nonce,
      });
      if (insert.error) throw insert.error;
      const result = await supabase
        .from("native_route_comments")
        .select(commentRowSelection)
        .eq("id", payload.commentId)
        .single();
      if (result.error) throw result.error;
      responseData = { data: publicComment(result.data) };
    } else {
      const payload = reactionPayloadSchema.parse(envelope.payload);
      if (payload.reaction === null) {
        const result = await supabase
          .from("native_route_comment_reactions")
          .delete()
          .eq("comment_id", payload.commentId)
          .eq("wallet", envelope.wallet);
        if (result.error) throw result.error;
      } else {
        const result = await supabase
          .from("native_route_comment_reactions")
          .upsert(
            {
              comment_id: payload.commentId,
              wallet: envelope.wallet,
              reaction: payload.reaction,
              request_nonce: envelope.nonce,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "comment_id,wallet" },
          );
        if (result.error) throw result.error;
      }
      const comment = await supabase
        .from("native_route_comments")
        .select(commentRowSelection)
        .eq("id", payload.commentId)
        .single();
      if (comment.error) throw comment.error;
      responseData = { data: publicComment(comment.data, payload.reaction) };
    }

    logger.info("action_completed", {
      route,
      requestId,
      wallet,
      action,
    });

    return NextResponse.json(responseData);
  } catch (error) {
    const { category, userMessage } = safeActionErrorDetails(error);
    logger.error("action_failed", {
      route,
      requestId,
      claimedWallet: wallet,
      action,
      errorCategory: category,
    });

    return NextResponse.json({ error: userMessage }, { status: 400 });
  }
}
