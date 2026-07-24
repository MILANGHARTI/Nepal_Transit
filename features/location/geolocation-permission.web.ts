import type { LocationPermissionState } from "./location-types";

export async function getGeolocationPermissionState(): Promise<LocationPermissionState> {
  if (
    typeof navigator === "undefined" ||
    !navigator.permissions ||
    typeof navigator.permissions.query !== "function"
  ) {
    return "unavailable";
  }

  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    if (
      status.state === "granted" ||
      status.state === "prompt" ||
      status.state === "denied"
    ) {
      return status.state;
    }
    return "unavailable";
  } catch {
    return "unavailable";
  }
}
