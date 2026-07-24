import { z } from "zod";

export const locationCoordinateSchema = z.tuple([
  z.number().finite().min(-180).max(180),
  z.number().finite().min(-90).max(90),
]);

const nullableFiniteNumberSchema = z.number().finite().nullable();

export const currentLocationSchema = z.object({
  coordinates: locationCoordinateSchema,
  accuracyMeters: z.number().finite().nonnegative(),
  altitudeMeters: nullableFiniteNumberSchema,
  altitudeAccuracyMeters: z.number().finite().nonnegative().nullable(),
  headingDegrees: z.number().finite().min(0).max(360).nullable(),
  speedMetersPerSecond: z.number().finite().nonnegative().nullable(),
  capturedAt: z.number().finite().nonnegative(),
});

export type LocationCoordinate = z.infer<typeof locationCoordinateSchema>;
