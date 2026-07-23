import { z } from "zod";

import {
  communityTravelModeSchema,
  routeCoordinateSchema,
  waypointBehaviorSchema,
} from "@/features/routes/routing/routing-types";

const markupPattern = /<\/?[a-z][^>]*>|javascript:/i;

export const MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS = 10;
export const MAX_NATIVE_ROUTE_WAYPOINTS =
  MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS + 2;
export const MAX_NATIVE_ROUTE_DURATION_MINUTES = 1_440;
export const STANDARD_NATIVE_ROUTE_DURATION_MINUTES = 180;
export const SUPPORTED_NATIVE_ROUTE_PAYLOAD_VERSIONS = [1, 2] as const;

function normalizeWhitespace(value: string) {
  return value.trim().normalize("NFC").replace(/\s+/g, " ");
}

function safeText(label: string, minimum: number, maximum: number) {
  return z
    .string()
    .transform(normalizeWhitespace)
    .pipe(
      z
        .string()
        .min(minimum, `${label} is required.`)
        .max(maximum, `${label} must be ${maximum} characters or fewer.`)
        .refine(
          (value) => !markupPattern.test(value),
          `${label} cannot contain markup or script content.`,
        ),
    );
}

function optionalSafeText(label: string, maximum: number) {
  return z.preprocess(
    (value) => {
      if (typeof value !== "string") return value;
      const normalized = normalizeWhitespace(value);
      return normalized.length === 0 ? null : normalized;
    },
    z
      .string()
      .max(maximum, `${label} must be ${maximum} characters or fewer.`)
      .refine(
        (value) => !markupPattern.test(value),
        `${label} cannot contain markup or script content.`,
      )
      .nullable(),
  );
}

export const travelModeSchema = communityTravelModeSchema;

export const nativeRouteStatusSchema = z.enum([
  "draft",
  "pending",
  "verified",
  "rejected",
  "archived",
]);

export const nativeRouteCoordinateSchema = routeCoordinateSchema;

export const nativeRouteLocationSchema = z.object({
  label: safeText("Location", 1, 140),
  placeId: z.string().trim().min(1).max(512).nullable().default(null),
  coordinates: nativeRouteCoordinateSchema.nullable().default(null),
});

const nativeRoutePayloadLocationSchema = nativeRouteLocationSchema.extend({
  coordinates: nativeRouteCoordinateSchema,
});

export const nativeRoutePointSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: safeText("Waypoint label", 1, 140),
  coordinates: nativeRouteCoordinateSchema,
  behavior: waypointBehaviorSchema.default("stop"),
  guidanceNote: optionalSafeText("Waypoint guidance", 300).default(null),
});

const nativeRoutePayloadShape = {
  payloadVersion: z.union([z.literal(1), z.literal(2)]),
  origin: nativeRoutePayloadLocationSchema,
  destination: nativeRoutePayloadLocationSchema,
  travelMode: travelModeSchema,
  routePoints: z
    .array(nativeRoutePointSchema)
    .min(2, "Add at least an origin and destination point.")
    .max(
      MAX_NATIVE_ROUTE_WAYPOINTS,
      `A Native Route can contain at most ${MAX_NATIVE_ROUTE_WAYPOINTS} points.`,
    ),
  estimatedDurationMinutes: z.coerce
    .number()
    .int()
    .positive("Estimated duration must be positive.")
    .max(
      MAX_NATIVE_ROUTE_DURATION_MINUTES,
      "Estimated duration cannot exceed 1,440 minutes.",
    ),
  estimatedCostNpr: z.coerce
    .number()
    .int()
    .min(0, "Estimated cost cannot be negative.")
    .max(1_000_000, "Estimated cost is outside the supported range."),
  longJourney: z.boolean().default(false),
  bestTravelTime: optionalSafeText("Best travel time", 120),
  accessibilityInfo: optionalSafeText("Accessibility information", 300),
  trafficWarning: optionalSafeText("Traffic warning", 300),
  roadConditionWarning: optionalSafeText("Road-condition warning", 300),
  localTip: optionalSafeText("Local tip", 300),
  description: optionalSafeText("Description", 500),
};

export const nativeRoutePayloadSchema = z
  .object(nativeRoutePayloadShape)
  .superRefine((input, context) => {
    if (
      input.payloadVersion === 1 &&
      input.routePoints.some((point) => point.guidanceNote !== null)
    ) {
      context.addIssue({
        code: "custom",
        path: ["routePoints"],
        message: "Waypoint guidance requires Native Route payload version 2.",
      });
    }
    const origin = input.origin.label.toLocaleLowerCase("en");
    const destination = input.destination.label.toLocaleLowerCase("en");
    if (origin === destination) {
      context.addIssue({
        code: "custom",
        path: ["destination", "label"],
        message: "Origin and destination must be different.",
      });
    }

    if (
      input.estimatedDurationMinutes > STANDARD_NATIVE_ROUTE_DURATION_MINUTES &&
      !input.longJourney
    ) {
      context.addIssue({
        code: "custom",
        path: ["estimatedDurationMinutes"],
        message:
          "Journeys over 180 minutes must be explicitly marked as long journeys.",
      });
    }

    const firstPoint = input.routePoints[0];
    const lastPoint = input.routePoints.at(-1);
    if (!firstPoint || !lastPoint) return;
    if (
      new Set(input.routePoints.map((point) => point.id)).size !==
      input.routePoints.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["routePoints"],
        message: "Every route point must have a unique identifier.",
      });
    }
    if (
      firstPoint.label.toLocaleLowerCase("en") !== origin ||
      firstPoint.coordinates[0] !== input.origin.coordinates[0] ||
      firstPoint.coordinates[1] !== input.origin.coordinates[1]
    ) {
      context.addIssue({
        code: "custom",
        path: ["routePoints", 0],
        message: "The first route point must match the selected origin.",
      });
    }
    if (
      lastPoint.label.toLocaleLowerCase("en") !== destination ||
      lastPoint.coordinates[0] !== input.destination.coordinates[0] ||
      lastPoint.coordinates[1] !== input.destination.coordinates[1]
    ) {
      context.addIssue({
        code: "custom",
        path: ["routePoints", input.routePoints.length - 1],
        message: "The last route point must match the selected destination.",
      });
    }
    if (
      firstPoint.coordinates[0] === lastPoint.coordinates[0] &&
      firstPoint.coordinates[1] === lastPoint.coordinates[1]
    ) {
      context.addIssue({
        code: "custom",
        path: ["routePoints"],
        message: "The first and last route points must be different.",
      });
    }
  });

export const nativeRouteRecordSchema = z.object({
  ...nativeRoutePayloadShape,
  id: z.string().uuid(),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(120),
  submitterWallet: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/),
  submitterReputation: z.number().int().min(1).max(1_000),
  canonicalPayloadHash: z.string().regex(/^[0-9a-f]{64}$/),
  chainProposalAddress: z
    .string()
    .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)
    .nullable(),
  transactionSignature: z
    .string()
    .regex(/^[1-9A-HJ-NP-Za-km-z]{64,100}$/)
    .nullable(),
  status: nativeRouteStatusSchema,
  confirmationCount: z.number().int().nonnegative(),
  challengeCount: z.number().int().nonnegative(),
  trustScore: z.number().int().min(0).max(100),
  likeCount: z.number().int().nonnegative(),
  commentCount: z.number().int().nonnegative(),
  lastConfirmedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  isDemo: z.boolean(),
});

export const nativeRouteCommentBodySchema = safeText("Comment", 1, 300);

export const nativeRouteReactionSchema = z.enum(["like", "dislike"]);

export const nativeRouteSortSchema = z.enum([
  "most-trusted",
  "recently-verified",
  "most-confirmed",
  "most-liked",
  "fastest",
  "cheapest",
  "newest",
]);

export type TravelMode = z.infer<typeof travelModeSchema>;
export type WaypointBehavior = z.infer<typeof waypointBehaviorSchema>;
export type NativeRouteStatus = z.infer<typeof nativeRouteStatusSchema>;
export type NativeRouteCoordinate = z.infer<typeof nativeRouteCoordinateSchema>;
export type NativeRouteLocation = z.infer<typeof nativeRouteLocationSchema>;
export type NativeRoutePoint = z.infer<typeof nativeRoutePointSchema>;
export type NativeRoutePayload = z.infer<typeof nativeRoutePayloadSchema>;
export type NativeRouteRecord = z.infer<typeof nativeRouteRecordSchema>;
export type NativeRouteReaction = z.infer<typeof nativeRouteReactionSchema>;
export type NativeRouteSort = z.infer<typeof nativeRouteSortSchema>;
