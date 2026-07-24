import { describe, expect, it } from "vitest";

import {
  LOCATION_PREFERENCE_KEY,
  parseLocationPreference,
  serializeLocationPreference,
} from "./location-preference";

describe("location preference codec", () => {
  it("uses one versioned boolean-only key", () => {
    expect(LOCATION_PREFERENCE_KEY).toBe("mgm.location.enabled.v1");
    expect(serializeLocationPreference({ enabled: true })).toBe("true");
    expect(serializeLocationPreference({ enabled: false })).toBe("false");
  });

  it("fails closed for missing or unexpected values", () => {
    expect(parseLocationPreference(null)).toEqual({ enabled: false });
    expect(parseLocationPreference("false")).toEqual({ enabled: false });
    expect(parseLocationPreference('{"latitude":27.7}')).toEqual({
      enabled: false,
    });
  });
});
