import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { z } from "zod";

import { demoRoutes } from "./fixtures";
import { satdobatoKingsCollegeRoadPath } from "./fixtures/satdobato-kings-college";
import {
  crowdLevelSchema,
  demoRouteListSchema,
  routeStatusSchema,
  type Route,
} from "./schema";

const supabaseConfigSchema = z.object({
  url: z.string().url(),
  publishableKey: z.string().min(20),
});

const routeRowSchema = z.object({
  id: z.string(),
  route_hash: z.string(),
  name: z.string(),
  origin: z.string(),
  destination: z.string(),
  description: z.string(),
  fare_npr: z.number(),
  status: routeStatusSchema,
  confidence_bps: z.number(),
  duration_minutes: z.number(),
  color: z.string(),
  geometry_json: z.array(
    z.object({ latitude: z.number(), longitude: z.number() }),
  ),
  crowd_level: crowdLevelSchema,
  delay_minutes: z.number(),
  road_warning: z.string().nullable(),
  is_demo: z.literal(true),
  last_verified_at: z.string(),
});

const stopRowSchema = z.object({
  id: z.string(),
  route_id: z.string(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  stop_order: z.number(),
  is_demo: z.literal(true),
});

export type RouteDataSource = "supabase" | "fixture";

export type RouteResult = {
  routes: Route[];
  source: RouteDataSource;
  notice: string | null;
};

function fixtureResult(notice: string | null): RouteResult {
  return { routes: demoRoutes, source: "fixture", notice };
}

export const getRoutes = cache(async (): Promise<RouteResult> => {
  const config = supabaseConfigSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!config.success) {
    return fixtureResult("Local demo fixtures are active.");
  }

  try {
    const supabase = createClient(config.data.url, config.data.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [routeResponse, stopResponse] = await Promise.all([
      supabase.from("routes").select("*").eq("is_demo", true).order("id"),
      supabase
        .from("route_stops")
        .select("*")
        .eq("is_demo", true)
        .order("stop_order"),
    ]);

    if (routeResponse.error || stopResponse.error) {
      return fixtureResult(
        "Supabase could not be reached; local demo fixtures are active.",
      );
    }

    const rows = z.array(routeRowSchema).parse(routeResponse.data);
    const stopRows = z.array(stopRowSchema).parse(stopResponse.data);

    const routes = demoRouteListSchema.parse(
      rows.map((row) => ({
        id: row.id,
        routeHash: row.route_hash,
        name: row.name,
        origin: row.origin,
        destination: row.destination,
        description: row.description,
        fareNpr: row.fare_npr,
        status: row.status,
        confidence: Math.round(row.confidence_bps / 100),
        durationMinutes: row.duration_minutes,
        color: row.color,
        geometry: row.geometry_json.map(
          (point) => [point.longitude, point.latitude] as [number, number],
        ),
        roadGuidance:
          row.id === "satdobato-kings-college"
            ? satdobatoKingsCollegeRoadPath
            : null,
        stops: stopRows
          .filter((stop) => stop.route_id === row.id)
          .map((stop) => ({
            id: stop.id,
            name: stop.name,
            order: stop.stop_order,
            coordinates: [stop.longitude, stop.latitude] as [number, number],
          })),
        crowdLevel: row.crowd_level,
        delayMinutes: row.delay_minutes,
        roadWarning: row.road_warning,
        lastVerifiedAt: row.last_verified_at,
        isDemo: row.is_demo,
      })),
    );

    return { routes, source: "supabase", notice: null };
  } catch {
    return fixtureResult(
      "Supabase data was invalid; local demo fixtures are active.",
    );
  }
});

export async function getRoute(routeId: string) {
  const result = await getRoutes();
  return {
    route: result.routes.find((candidate) => candidate.id === routeId) ?? null,
    source: result.source,
    notice: result.notice,
  };
}
