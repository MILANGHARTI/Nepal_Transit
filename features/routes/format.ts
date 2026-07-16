import type { Route } from "./schema";

export function formatFare(fareNpr: number) {
  return `NPR ${new Intl.NumberFormat("en-NP").format(fareNpr)}`;
}

export function formatVerifiedDate(value: string) {
  return new Intl.DateTimeFormat("en-NP", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export function formatRouteStatus(status: Route["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function formatCrowdLevel(level: Route["crowdLevel"]) {
  return level.charAt(0).toUpperCase() + level.slice(1);
}
