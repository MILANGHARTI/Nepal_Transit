import type {
  CommunityTravelMode,
  RouteBounds,
  RouteCoordinate,
  RoutingTravelMode,
} from "./routing-types";

export function routeBounds(path: RouteCoordinate[]): RouteBounds {
  if (path.length < 2) {
    throw new Error("A routed path needs at least two coordinates.");
  }
  let west = path[0]![0];
  let east = west;
  let south = path[0]![1];
  let north = south;
  for (const [longitude, latitude] of path.slice(1)) {
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return { southWest: [west, south], northEast: [east, north] };
}

export function stripUnsafeRouteInstruction(value: string | null | undefined) {
  const withoutMarkup = (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/javascript:/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim()
    .replace(/\s+/g, " ");
  return withoutMarkup || "Continue along the routed road.";
}

export function normalizeCommunityTravelMode(mode: CommunityTravelMode): {
  mode: RoutingTravelMode;
  warning: string | null;
} {
  if (mode === "walking" || mode === "bicycle" || mode === "car") {
    return { mode, warning: null };
  }
  if (mode === "motorbike") {
    return {
      mode: "motorbike",
      warning:
        "Motorbike-specific routing is unavailable in this Nepal configuration; showing the driving-road route.",
    };
  }
  return {
    mode: "car",
    warning: `${mode[0]!.toLocaleUpperCase("en")}${mode.slice(1)} service is community-authored; road guidance uses a driving-road visualization and does not assert the operator's exact route.`,
  };
}
