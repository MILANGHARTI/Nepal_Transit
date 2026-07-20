import { describe, expect, it } from "vitest";

import { resolveGoogleMapsConfiguration } from "./map-config";

describe("Google Maps configuration", () => {
  it("keeps Google disabled unless explicitly enabled", () => {
    expect(
      resolveGoogleMapsConfiguration({
        enabled: "false",
        apiKey: "configured-browser-key-value",
        mapId: "map-id",
      }),
    ).toEqual({ state: "disabled" });
  });

  it("reports a missing key without producing a blank map", () => {
    expect(
      resolveGoogleMapsConfiguration({
        enabled: "true",
        apiKey: "",
        mapId: "",
      }),
    ).toEqual({ state: "missing-key" });
  });

  it("accepts a configured browser key and records map-ID fallback", () => {
    expect(
      resolveGoogleMapsConfiguration({
        enabled: "true",
        apiKey: "configured-browser-key-value",
        mapId: "",
      }),
    ).toMatchObject({
      state: "ready",
      mapId: "DEMO_MAP_ID",
      usingDemoMapId: true,
    });
  });
});
