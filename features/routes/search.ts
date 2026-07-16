import type { Route, RouteSearch } from "./schema";
import { routeSearchSchema } from "./schema";

function normalize(value: string) {
  return value.trim().normalize("NFC").toLowerCase();
}

function findStop(route: Route, value: string) {
  if (!value) return null;
  return route.stops.findIndex((stop) => normalize(stop.name).includes(value));
}

export function parseRouteSearch(input: unknown): RouteSearch {
  const parsed = routeSearchSchema.safeParse(input);
  return parsed.success ? parsed.data : { origin: "", destination: "" };
}

export function filterRoutes(routes: Route[], search: RouteSearch) {
  const origin = normalize(search.origin);
  const destination = normalize(search.destination);

  return routes.filter((route) => {
    const originIndex = findStop(route, origin);
    const destinationIndex = findStop(route, destination);

    if (origin && originIndex === -1) return false;
    if (destination && destinationIndex === -1) return false;
    if (originIndex !== null && destinationIndex !== null) {
      return originIndex <= destinationIndex;
    }

    return true;
  });
}
