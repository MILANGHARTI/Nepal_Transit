export type MapCoordinate = [longitude: number, latitude: number];

export interface MapPoint {
  id: string;
  label: string;
  coordinates: MapCoordinate;
}

export interface MapRouteOverlay {
  id: string;
  name: string;
  color: string;
  points: MapPoint[];
  isCommunityRoute?: boolean;
}

export interface RouteMapProps {
  routes: MapRouteOverlay[];
  label: string;
  className?: string;
  selectedRouteId?: string | null;
  onSelectRoute?(routeId: string): void;
  onSelectPoint?(routeId: string, pointId: string): void;
  editable?: boolean;
  onAddPoint?(coordinate: MapCoordinate): void;
  onMovePoint?(pointId: string, coordinate: MapCoordinate): void;
}
