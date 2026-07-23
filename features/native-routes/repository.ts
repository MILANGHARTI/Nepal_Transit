import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { z } from "zod";

import { waypointBehaviorSchema } from "@/features/routes/routing/routing-types";

import { demoNativeRouteComments, demoNativeRoutes } from "./fixtures";
import type { NativeRoute, NativeRouteComment } from "./model";
import {
  nativeRouteCoordinateSchema,
  nativeRoutePointSchema,
  nativeRouteRecordSchema,
  nativeRouteStatusSchema,
  travelModeSchema,
} from "./schema";

const configSchema = z.object({
  url: z.string().url(),
  publishableKey: z.string().min(20),
});

const nativeRouteRowSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  payload_version: z.number().int(),
  origin_place_id: z.string().nullable(),
  destination_place_id: z.string().nullable(),
  origin_label: z.string(),
  destination_label: z.string(),
  travel_mode: travelModeSchema,
  estimated_duration_minutes: z.number(),
  estimated_cost_npr: z.number(),
  long_journey: z.boolean(),
  best_travel_time: z.string().nullable(),
  accessibility_info: z.string().nullable(),
  traffic_warning: z.string().nullable(),
  road_condition_warning: z.string().nullable(),
  local_tip: z.string().nullable(),
  description: z.string().nullable(),
  submitter_wallet: z.string(),
  submitter_reputation: z.number(),
  canonical_payload_hash: z.string(),
  chain_proposal_address: z.string().nullable(),
  transaction_signature: z.string().nullable(),
  status: nativeRouteStatusSchema,
  confirmation_count: z.number(),
  challenge_count: z.number(),
  trust_score: z.number(),
  like_count: z.number(),
  comment_count: z.number(),
  last_confirmed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  is_demo: z.boolean(),
});

const waypointRowSchema = z.object({
  id: z.string().uuid(),
  route_id: z.string().uuid(),
  point_key: z.string().trim().min(1).max(80),
  label: z.string(),
  longitude: z.number(),
  latitude: z.number(),
  waypoint_order: z.number().int(),
  waypoint_behavior: waypointBehaviorSchema,
  guidance_note: z.string().nullable(),
});

const verificationRowSchema = z.object({
  route_id: z.string().uuid(),
  verifier_wallet: z.string(),
  choice: z.enum(["confirm", "challenge"]),
  weight: z.number(),
  transaction_signature: z.string().nullable(),
  created_at: z.string(),
});

const commentRowSchema = z.object({
  id: z.string().uuid(),
  route_id: z.string().uuid(),
  target_point_key: z.string().nullable(),
  author_wallet: z.string(),
  body: z.string(),
  like_count: z.number(),
  dislike_count: z.number(),
  created_at: z.string(),
  deleted_at: z.string().nullable(),
  report_count: z.number(),
  is_demo: z.boolean(),
});

export interface NativeRouteIndexResult {
  routes: NativeRoute[];
  source: "supabase" | "fixture";
  notice: string | null;
}

function fixtureResult(notice: string | null): NativeRouteIndexResult {
  return { routes: demoNativeRoutes, source: "fixture", notice };
}

function coordinate(
  value: [number, number],
): z.infer<typeof nativeRouteCoordinateSchema> {
  return nativeRouteCoordinateSchema.parse(value);
}

export function nativeRoutePointFromRow(value: unknown) {
  const point = waypointRowSchema.parse(value);
  return nativeRoutePointSchema.parse({
    id: point.point_key,
    label: point.label,
    coordinates: coordinate([point.longitude, point.latitude]),
    behavior: point.waypoint_behavior,
    guidanceNote: point.guidance_note,
  });
}

export const getNativeRoutes = cache(
  async (): Promise<NativeRouteIndexResult> => {
    const config = configSchema.safeParse({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    if (!config.success) {
      return fixtureResult("Local demonstration Native Routes are active.");
    }

    try {
      const supabase = createClient(
        config.data.url,
        config.data.publishableKey,
        {
          auth: { persistSession: false, autoRefreshToken: false },
        },
      );
      const [routeResponse, waypointResponse, verificationResponse] =
        await Promise.all([
          supabase.from("native_routes").select("*").order("created_at", {
            ascending: false,
          }),
          supabase
            .from("native_route_waypoints")
            .select("*")
            .order("waypoint_order"),
          supabase
            .from("native_route_verifications")
            .select("*")
            .order("created_at"),
        ]);
      if (
        routeResponse.error ||
        waypointResponse.error ||
        verificationResponse.error
      ) {
        return fixtureResult(
          "The Native Route index could not be reached; local demonstration fixtures are active.",
        );
      }

      const rows = z.array(nativeRouteRowSchema).parse(routeResponse.data);
      const waypointRows = z
        .array(waypointRowSchema)
        .parse(waypointResponse.data);
      const verificationRows = z
        .array(verificationRowSchema)
        .parse(verificationResponse.data);

      const routes = rows.map((row) => {
        const points = waypointRows
          .filter((point) => point.route_id === row.id)
          .sort((left, right) => left.waypoint_order - right.waypoint_order)
          .map(nativeRoutePointFromRow);
        const first = points[0]?.coordinates ?? null;
        const last = points.at(-1)?.coordinates ?? null;
        const record = nativeRouteRecordSchema.parse({
          id: row.id,
          slug: row.slug,
          payloadVersion: row.payload_version,
          origin: {
            label: row.origin_label,
            placeId: row.origin_place_id,
            coordinates: first,
          },
          destination: {
            label: row.destination_label,
            placeId: row.destination_place_id,
            coordinates: last,
          },
          travelMode: row.travel_mode,
          routePoints: points,
          estimatedDurationMinutes: row.estimated_duration_minutes,
          estimatedCostNpr: row.estimated_cost_npr,
          longJourney: row.long_journey,
          bestTravelTime: row.best_travel_time,
          accessibilityInfo: row.accessibility_info,
          trafficWarning: row.traffic_warning,
          roadConditionWarning: row.road_condition_warning,
          localTip: row.local_tip,
          description: row.description,
          submitterWallet: row.submitter_wallet,
          submitterReputation: row.submitter_reputation,
          canonicalPayloadHash: row.canonical_payload_hash,
          chainProposalAddress: row.chain_proposal_address,
          transactionSignature: row.transaction_signature,
          status: row.status,
          confirmationCount: row.confirmation_count,
          challengeCount: row.challenge_count,
          trustScore: row.trust_score,
          likeCount: row.like_count,
          commentCount: row.comment_count,
          lastConfirmedAt: row.last_confirmed_at,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          isDemo: row.is_demo,
        });
        return {
          ...record,
          verifications: verificationRows
            .filter((verification) => verification.route_id === row.id)
            .map((verification) => ({
              wallet: verification.verifier_wallet,
              choice: verification.choice,
              weight: verification.weight,
              createdAt: verification.created_at,
              transactionSignature: verification.transaction_signature,
            })),
        } satisfies NativeRoute;
      });

      return { routes, source: "supabase", notice: null };
    } catch {
      return fixtureResult(
        "The Native Route index returned invalid data; local demonstration fixtures are active.",
      );
    }
  },
);

export async function getNativeRoute(slug: string) {
  const result = await getNativeRoutes();
  return {
    ...result,
    route: result.routes.find((route) => route.slug === slug) ?? null,
  };
}

export const getNativeRouteComments = cache(
  async (
    routeId: string,
  ): Promise<{
    comments: NativeRouteComment[];
    source: "supabase" | "fixture";
    notice: string | null;
  }> => {
    const config = configSchema.safeParse({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
    if (!config.success) {
      return {
        comments: demoNativeRouteComments.filter(
          (comment) => comment.routeId === routeId,
        ),
        source: "fixture",
        notice: "Local demonstration comments are active.",
      };
    }

    try {
      const supabase = createClient(
        config.data.url,
        config.data.publishableKey,
        {
          auth: { persistSession: false, autoRefreshToken: false },
        },
      );
      const response = await supabase
        .from("native_route_comments")
        .select(
          "id,route_id,target_point_key,author_wallet,body,like_count,dislike_count,report_count,is_demo,created_at,updated_at,deleted_at",
        )
        .eq("route_id", routeId)
        .order("created_at", { ascending: false });
      if (response.error) throw response.error;
      const comments = z
        .array(commentRowSchema)
        .parse(response.data)
        .map((row): NativeRouteComment => ({
          id: row.id,
          routeId: row.route_id,
          targetPointId: row.target_point_key,
          authorWallet: row.author_wallet,
          body: row.body,
          likeCount: row.like_count,
          dislikeCount: row.dislike_count,
          viewerReaction: null,
          createdAt: row.created_at,
          deletedAt: row.deleted_at,
          reportCount: row.report_count,
          isDemo: row.is_demo,
        }));
      return { comments, source: "supabase", notice: null };
    } catch {
      return {
        comments: demoNativeRouteComments.filter(
          (comment) => comment.routeId === routeId,
        ),
        source: "fixture",
        notice:
          "The comment index could not be reached; local demonstration comments are active.",
      };
    }
  },
);
