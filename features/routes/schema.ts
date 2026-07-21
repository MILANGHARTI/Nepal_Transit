import { z } from "zod";

import { routePathSchema } from "./routing/routing-types";

export const routeStatusSchema = z.enum([
  "active",
  "inactive",
  "delayed",
  "unknown",
]);

export const crowdLevelSchema = z.enum(["low", "moderate", "busy"]);

export const coordinateSchema = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);

export const stopSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  order: z.number().int().positive(),
  coordinates: coordinateSchema,
});

export const routeSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  routeHash: z
    .string()
    .regex(
      /^[0-9a-f]{64}$/,
      "Route hash must be a 32-byte lowercase hex value.",
    ),
  name: z.string().min(3).max(140),
  origin: z.string().min(1).max(100),
  destination: z.string().min(1).max(100),
  description: z.string().min(12).max(500),
  fareNpr: z.number().int().nonnegative(),
  status: routeStatusSchema,
  confidence: z.number().int().min(0).max(100),
  durationMinutes: z.number().int().positive(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  // Kept for database compatibility; maps never render this field directly.
  geometry: z.array(coordinateSchema).min(2).max(80),
  roadGuidance: routePathSchema.nullable().default(null),
  stops: z.array(stopSchema).min(2).max(40),
  crowdLevel: crowdLevelSchema,
  delayMinutes: z.number().int().min(0).max(240),
  roadWarning: z.string().max(240).nullable(),
  lastVerifiedAt: z.string().datetime(),
  isDemo: z.literal(true),
});

export const demoRouteListSchema = z.array(routeSchema).length(3);

export const routeSearchSchema = z.object({
  origin: z.string().trim().max(80).catch(""),
  destination: z.string().trim().max(80).catch(""),
});

export type Route = z.infer<typeof routeSchema>;
export type RouteSearch = z.infer<typeof routeSearchSchema>;
export type Stop = z.infer<typeof stopSchema>;
