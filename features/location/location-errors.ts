import type { LocationErrorCode } from "./location-types";

export class LocationError extends Error {
  readonly code: LocationErrorCode;

  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.name = "LocationError";
    this.code = code;
  }
}

export function locationErrorMessage(code: LocationErrorCode): string {
  switch (code) {
    case "permission-denied":
      return "Location access is blocked. Choose an origin manually or enable location in your browser settings.";
    case "position-unavailable":
      return "Your current position is unavailable. Try again or choose an origin manually.";
    case "timeout":
      return "MGM could not obtain your location in time. Try again or choose an origin manually.";
    case "unsupported":
      return "This browser does not support current location. Choose an origin manually.";
    case "insecure-context":
      return "Current location requires a secure HTTPS connection or localhost.";
    case "invalid-position":
      return "The browser returned an invalid location. Try again or choose an origin manually.";
    case "unknown":
      return "MGM could not obtain your location. Try again or choose an origin manually.";
  }
}
