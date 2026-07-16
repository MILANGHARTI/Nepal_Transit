import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TransitRoute } from "@mgm/shared-types";

import { DEMO_ROUTES } from "@/data/routes";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export async function listRoutes(): Promise<{ routes: TransitRoute[]; source: "supabase" | "fixtures" }> {
  if (!supabase) return { routes: DEMO_ROUTES, source: "fixtures" };

  const { data, error } = await supabase.from("routes").select("*, route_stops(*)").order("name");
  if (error || !data?.length) return { routes: DEMO_ROUTES, source: "fixtures" };

  const routes: TransitRoute[] = data.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    origin: String(row.origin),
    destination: String(row.destination),
    description: String(row.description),
    fareNpr: Number(row.fare_npr),
    status: row.status as TransitRoute["status"],
    confidence: Number(row.confidence_bps) / 100,
    lastVerifiedAt: String(row.last_verified_at),
    durationMinutes: Number(row.duration_minutes),
    color: String(row.color),
    geometry: (row.geometry_json ?? []) as TransitRoute["geometry"],
    stops: (row.route_stops ?? [])
      .map((stop: Record<string, unknown>) => ({
        id: String(stop.id),
        name: String(stop.name),
        latitude: Number(stop.latitude),
        longitude: Number(stop.longitude),
        order: Number(stop.stop_order),
      }))
      .sort((a: { order: number }, b: { order: number }) => a.order - b.order),
  }));
  return { routes, source: "supabase" };
}
