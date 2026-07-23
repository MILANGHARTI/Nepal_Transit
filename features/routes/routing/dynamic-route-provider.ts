import { z } from "zod";

import type { RouteProvider } from "./route-provider";
import {
  routeBounds,
  stripUnsafeRouteInstruction,
} from "./route-normalization";
import { RoutingProviderError } from "./routing-errors";
import { routePathSchema, type RouteRequest } from "./routing-types";

const osrmResponseSchema = z.object({
  code: z.string(),
  message: z.string().optional(),
  routes: z
    .array(
      z.object({
        distance: z.number().finite().positive(),
        duration: z.number().finite().positive(),
        geometry: z.object({
          type: z.literal("LineString"),
          coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
        }),
        legs: z.array(
          z.object({
            distance: z.number().finite().nonnegative(),
            duration: z.number().finite().nonnegative(),
            steps: z.array(
              z.object({
                distance: z.number().finite().nonnegative(),
                duration: z.number().finite().nonnegative(),
                name: z.string().optional(),
                maneuver: z.object({
                  type: z.string().optional(),
                  modifier: z.string().optional(),
                }),
              }),
            ),
          }),
        ),
      }),
    )
    .default([]),
});

function osrmProfile(mode: RouteRequest["mode"]) {
  if (mode === "walking") return "walking";
  if (mode === "bicycle") return "cycling";
  return "driving";
}

function instructionForStep(step: {
  name: string | undefined;
  maneuver: {
    type: string | undefined;
    modifier: string | undefined;
  };
}) {
  const action = [step.maneuver.type, step.maneuver.modifier]
    .filter(Boolean)
    .join(" ");
  const road = step.name?.trim() ? ` onto ${step.name.trim()}` : "";
  return stripUnsafeRouteInstruction(`${action}${road}`);
}

export function createOsrmRouteProvider({
  baseUrl,
  fetchImpl = fetch,
}: {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}): RouteProvider {
  const normalizedBaseUrl = baseUrl.trim().replace(/\/+$/, "");
  if (!normalizedBaseUrl.startsWith("https://")) {
    throw new RoutingProviderError(
      "OSRM_BASE_URL must be an HTTPS URL.",
      "configuration",
    );
  }

  return {
    id: "osrm",
    async computeRoute(request) {
      const points = [
        request.origin,
        ...request.intermediates,
        request.destination,
      ];
      const coordinates = points
        .map((point) => point.coordinates.join(","))
        .join(";");
      const url = new URL(
        `${normalizedBaseUrl}/route/v1/${osrmProfile(request.mode)}/${coordinates}`,
      );
      url.searchParams.set("overview", "full");
      url.searchParams.set("geometries", "geojson");
      url.searchParams.set("steps", "true");

      const response = await fetchImpl(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) {
        throw new RoutingProviderError(
          `The routing provider returned HTTP ${response.status}.`,
          "provider",
        );
      }
      const parsed = osrmResponseSchema.safeParse(await response.json());
      if (!parsed.success) {
        throw new RoutingProviderError(
          "The routing provider returned an invalid response.",
          "provider",
        );
      }
      const route = parsed.data.routes[0];
      if (parsed.data.code !== "Ok" || !route) {
        throw new RoutingProviderError(
          parsed.data.message ?? "No road route was found for these points.",
          "no-route",
        );
      }

      const path = route.geometry.coordinates;
      return routePathSchema.parse({
        routeId: request.routeId,
        provider: "osrm",
        mode: request.mode,
        path,
        bounds: routeBounds(path),
        distanceMeters: route.distance,
        durationSeconds: route.duration,
        legs: route.legs.map((leg, legIndex) => ({
          id: `osrm-leg-${legIndex + 1}`,
          startLabel: points[legIndex]?.label ?? `Point ${legIndex + 1}`,
          endLabel: points[legIndex + 1]?.label ?? `Point ${legIndex + 2}`,
          distanceMeters: leg.distance,
          durationSeconds: leg.duration,
          steps: leg.steps.map((step, stepIndex) => ({
            id: `osrm-leg-${legIndex + 1}-step-${stepIndex + 1}`,
            instruction: instructionForStep({
              name: step.name,
              maneuver: {
                type: step.maneuver.type,
                modifier: step.maneuver.modifier,
              },
            }),
            distanceMeters: step.distance,
            durationSeconds: step.duration,
            maneuver: step.maneuver.type ?? null,
          })),
        })),
        warnings:
          request.mode === "motorbike"
            ? [
                "Motorbike-specific routing is unavailable; OSRM used its driving-road profile.",
              ]
            : [],
        attribution: {
          label: "OpenStreetMap contributors",
          url: "https://www.openstreetmap.org/copyright",
          license: "ODbL",
        },
        guidanceLabel:
          "Road-following guidance calculated between contributor-selected points.",
        fixtureVersion: null,
        demonstration: false,
      });
    },
  };
}
