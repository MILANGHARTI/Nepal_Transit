"use client";

import { useEffect, useRef } from "react";

import { loadGoogleMapsLibraries } from "./google-maps-loader.web";
import type { RouteMapProps } from "./map-types";

type GoogleRouteMapProps = RouteMapProps & {
  apiKey: string;
  mapId: string;
  onProviderError(message: string): void;
};

export function GoogleRouteMapWeb({
  routes,
  label,
  className = "",
  selectedRouteId,
  onSelectRoute,
  onSelectPoint,
  editable = false,
  onAddPoint,
  onMovePoint,
  apiKey,
  mapId,
  onProviderError,
}: GoogleRouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let active = true;
    let cleanup = () => undefined;

    void loadGoogleMapsLibraries(apiKey, mapId)
      .then(({ maps, marker }) => {
        if (!active) return;
        const map = new maps.Map(container, {
          center: { lat: 27.695, lng: 85.324 },
          zoom: 11,
          mapId,
          clickableIcons: false,
          fullscreenControl: false,
          streetViewControl: false,
          mapTypeControl: false,
        });
        const bounds = new google.maps.LatLngBounds();
        const polylines: google.maps.Polyline[] = [];
        const markers: google.maps.marker.AdvancedMarkerElement[] = [];
        const listeners: google.maps.MapsEventListener[] = [];

        for (const route of routes) {
          const selected = !selectedRouteId || route.id === selectedRouteId;
          const path = route.points.map((point) => ({
            lat: point.coordinates[1],
            lng: point.coordinates[0],
          }));
          path.forEach((position) => bounds.extend(position));
          if (path.length >= 2) {
            const casing = new maps.Polyline({
              map,
              path,
              strokeColor: "#ffffff",
              strokeOpacity: selected ? 1 : 0.55,
              strokeWeight: selected ? 10 : 7,
              clickable: false,
              zIndex: selected ? 2 : 0,
            });
            const line = new maps.Polyline({
              map,
              path,
              strokeColor: route.color,
              strokeOpacity: selected ? 1 : 0.55,
              strokeWeight: selected ? 6 : 4,
              clickable: Boolean(onSelectRoute),
              zIndex: selected ? 3 : 1,
            });
            if (onSelectRoute) {
              listeners.push(
                line.addListener("click", () => onSelectRoute(route.id)),
              );
            }
            polylines.push(casing, line);
          }

          route.points.forEach((point, pointIndex) => {
            const pin = new marker.PinElement({
              background: route.color,
              borderColor: "#ffffff",
              glyphColor: "#ffffff",
              glyphText: String(pointIndex + 1),
              scale: selected ? 1 : 0.82,
            });
            const advancedMarker = new marker.AdvancedMarkerElement({
              map,
              position: {
                lat: point.coordinates[1],
                lng: point.coordinates[0],
              },
              title: `${pointIndex + 1}. ${point.label} on ${route.name}`,
              gmpClickable: true,
              gmpDraggable: editable,
              zIndex: selected ? 10 + pointIndex : pointIndex,
            });
            advancedMarker.append(pin);
            advancedMarker.addEventListener("gmp-click", (event) => {
              event.stopPropagation();
              onSelectRoute?.(route.id);
              onSelectPoint?.(route.id, point.id);
            });
            if (editable && onMovePoint) {
              listeners.push(
                advancedMarker.addListener("dragend", () => {
                  const position = advancedMarker.position;
                  if (!position) return;
                  const latLng =
                    position instanceof google.maps.LatLng
                      ? position
                      : new google.maps.LatLng(position);
                  onMovePoint(point.id, [latLng.lng(), latLng.lat()]);
                }),
              );
            }
            markers.push(advancedMarker);
          });
        }

        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, 48);
        }
        if (editable && onAddPoint) {
          listeners.push(
            map.addListener("click", (event: google.maps.MapMouseEvent) => {
              if (!event.latLng) return;
              onAddPoint([event.latLng.lng(), event.latLng.lat()]);
            }),
          );
        }

        cleanup = () => {
          listeners.forEach((listener) => listener.remove());
          markers.forEach((advancedMarker) => {
            advancedMarker.map = null;
          });
          polylines.forEach((polyline) => polyline.setMap(null));
        };
      })
      .catch(() => {
        if (active) {
          onProviderError(
            "The browser API loader failed or the configured key was rejected.",
          );
        }
      });

    return () => {
      active = false;
      cleanup();
    };
  }, [
    apiKey,
    editable,
    mapId,
    onAddPoint,
    onMovePoint,
    onProviderError,
    onSelectPoint,
    onSelectRoute,
    routes,
    selectedRouteId,
  ]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={label}
      data-map-provider="google"
      className={`min-h-[24rem] overflow-hidden rounded-2xl border border-[var(--line)] bg-[#eeeae0] ${className}`}
    />
  );
}
