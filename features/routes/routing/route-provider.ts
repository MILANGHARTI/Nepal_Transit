import type { RoutePath, RouteRequest } from "./routing-types";

export interface RouteProvider {
  readonly id: "google" | "osrm" | "fixture-osrm";
  computeRoute(request: RouteRequest): Promise<RoutePath | null>;
}
