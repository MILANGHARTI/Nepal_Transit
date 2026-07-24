import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("foreground location privacy boundary", () => {
  const preferenceSource = [
    "features/location/location-preference.ts",
    "features/location/use-location-preference.web.ts",
  ]
    .map(source)
    .join("\n");
  const sensitiveRuntimeSource = [
    "features/location/geolocation-service.web.ts",
    "features/location/use-current-location.web.ts",
    "features/location/use-live-location.web.ts",
    "features/navigation/use-route-guidance.web.ts",
    "components/routes/explore-routes.web.tsx",
  ]
    .map(source)
    .join("\n");

  it("keeps coordinate-shaped data out of the only browser storage writer", () => {
    expect(preferenceSource).toContain("mgm.location.enabled.v1");
    expect(preferenceSource).not.toMatch(
      /coordinates|latitude|longitude|accuracyMeters|capturedAt/,
    );
  });

  it("does not add permanent storage, logs, analytics, Supabase, or Solana writes", () => {
    expect(sensitiveRuntimeSource).not.toMatch(
      /sessionStorage|indexedDB|document\.cookie|console\.|analytics/i,
    );
    expect(sensitiveRuntimeSource).not.toMatch(/supabase|@solana|mgm-sdk/i);
  });

  it("keeps exact Explore coordinates out of URLs", () => {
    const exploreSource = source("components/routes/explore-routes.web.tsx");
    expect(exploreSource).toContain("encodeURIComponent(origin.label)");
    expect(exploreSource).not.toMatch(
      /encodeURIComponent\([^)]*coordinates|searchParams\.(set|append)\([^)]*coordinates/,
    );
  });
});
