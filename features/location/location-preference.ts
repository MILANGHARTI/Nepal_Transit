import type { LocationPreference } from "./location-types";

export const LOCATION_PREFERENCE_KEY = "mgm.location.enabled.v1";

export function serializeLocationPreference(
  preference: LocationPreference,
): string {
  return preference.enabled ? "true" : "false";
}

export function parseLocationPreference(
  storedValue: string | null,
): LocationPreference {
  return { enabled: storedValue === "true" };
}
