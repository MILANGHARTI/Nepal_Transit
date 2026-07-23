import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseAdmin } from "@/lib/server/supabase-admin";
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

function safeActionError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLocaleLowerCase("en");
  if (normalized.includes("cooldown")) {
    return "Wait a few seconds before posting another comment.";
  }
  if (normalized.includes("own comment")) {
    return "A comment author cannot like their own comment.";
  }
  if (normalized.includes("comment author")) {
    return "Only the comment author can delete this comment.";
  }
  if (normalized.includes("native_route_reports")) {
    return "This wallet has already reported this comment.";
  }
  if (normalized.includes("comment is not available")) {
    return "This comment is no longer available.";
  }
  if (normalized.includes("duplicate") || normalized.includes("unique")) {
    return "This signed action has already been processed.";
  }
  if (
    normalized.includes("not configured") ||
    normalized.includes("signature") ||
    normalized.includes("expired")
  ) {
    return message;
  }
  return "The hosted Native Route action could not be completed.";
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
  try {
    const envelope = verifyNativeRouteSignedEnvelope(await request.json());
    const supabase = createSupabaseAdmin();
    const nonceResult = await supabase
      .from("native_route_action_nonces")
      .insert({
        nonce: envelope.nonce,
        wallet: envelope.wallet,
        action: envelope.action,
      });
    if (nonceResult.error) throw nonceResult.error;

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
      return NextResponse.json({ data: publicComment(result.data) });
    }

    if (envelope.action === "delete-comment") {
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
      return NextResponse.json({ data: publicComment(result.data) });
    }

    if (envelope.action === "report-comment") {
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
      return NextResponse.json({ data: publicComment(result.data) });
    }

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
    return NextResponse.json({
      data: publicComment(comment.data, payload.reaction),
    });
  } catch (error) {
    return NextResponse.json(
      { error: safeActionError(error) },
      { status: 400 },
    );
  }
}
