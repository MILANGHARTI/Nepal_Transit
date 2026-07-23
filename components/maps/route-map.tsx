import { memo } from "react";

import { RouteMapWeb } from "./route-map.web";
import type { RouteMapProps } from "./map-types";

export const RouteMap = memo(function RouteMap(props: RouteMapProps) {
  return <RouteMapWeb {...props} />;
});
