import { RouteMapWeb } from "./route-map.web";
import type { RouteMapProps } from "./map-types";

export function RouteMap(props: RouteMapProps) {
  return <RouteMapWeb {...props} />;
}
