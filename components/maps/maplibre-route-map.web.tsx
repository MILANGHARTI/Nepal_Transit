"use client";

import maplibregl, {
  type LayerSpecification,
  type StyleSpecification,
} from "maplibre-gl";
import { useEffect, useRef } from "react";

import type { RouteMapProps } from "./map-types";

export const FREE_MAP_STYLE_URL =
  "https://tiles.openfreemap.org/styles/liberty";

export function createMapLibreRouteStyle(
  routes: RouteMapProps["routes"],
  selectedRouteId: string | null | undefined,
): StyleSpecification {
  const sources: StyleSpecification["sources"] = {};
  const layers: LayerSpecification[] = [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#eeeae0" },
    },
  ];

  for (const route of routes) {
    if (!route.path || route.path.length < 2 || route.pathSource === "google") {
      continue;
    }
    const sourceId = `route-${route.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
    sources[sourceId] = {
      type: "geojson",
      data: {
        type: "Feature",
        properties: { routeId: route.id },
        geometry: {
          type: "LineString",
          coordinates: route.path,
        },
      },
    };
    const selected =
      Boolean(route.role) || !selectedRouteId || route.id === selectedRouteId;
    layers.push(
      {
        id: `${sourceId}-casing`,
        type: "line",
        source: sourceId,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#ffffff",
          "line-width": selected ? 10 : 7,
          "line-opacity": selected ? 1 : 0.55,
        },
      },
      {
        id: `${sourceId}-line`,
        type: "line",
        source: sourceId,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": route.color,
          "line-width": selected ? 6 : 4,
          "line-opacity": selected ? 1 : 0.55,
          ...(route.role
            ? {
                "line-dasharray":
                  route.role === "access-leg" ? [1.5, 1.5] : [0.8, 1.4],
              }
            : {}),
        },
      },
    );
  }

  return { version: 8, sources, layers };
}

export function MapLibreRouteMapWeb({
  routes,
  label,
  className = "",
  selectedRouteId,
  onSelectRoute,
  onSelectPoint,
  editable = false,
  onAddPoint,
  onMovePoint,
  currentLocation,
  followCurrentLocation = false,
  showAccuracy = true,
  recenterRequestId,
  onFollowCurrentLocationChange,
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const currentLocationMarkerRef = useRef<maplibregl.Marker | null>(null);
  const currentLocationElementRef = useRef<HTMLButtonElement | null>(null);
  const followChangeRef = useRef(onFollowCurrentLocationChange);

  useEffect(() => {
    followChangeRef.current = onFollowCurrentLocationChange;
  }, [onFollowCurrentLocationChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.replaceChildren();

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: FREE_MAP_STYLE_URL,
        center: [85.324, 27.695],
        zoom: 11.5,
        attributionControl: false,
      });
    } catch {
      container.setAttribute("role", "status");
      container.classList.add(
        "grid",
        "place-items-center",
        "p-8",
        "text-center",
      );
      const message = document.createElement("p");
      message.className = "font-black";
      message.textContent =
        "The interactive map is unavailable. Ordered route points remain available as text.";
      container.append(message);
      return;
    }
    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution:
          "© OpenStreetMap contributors · OpenFreeMap · MGM community overlay",
      }),
    );

    let freeStyleReady = false;
    let localFallbackApplied = false;
    const lineInteractions = new Set<string>();
    const addRouteOverlays = () => {
      freeStyleReady = !localFallbackApplied;
      const overlay = createMapLibreRouteStyle(routes, selectedRouteId);
      for (const [sourceId, source] of Object.entries(overlay.sources)) {
        if (!map.getSource(sourceId)) map.addSource(sourceId, source);
      }
      for (const layer of overlay.layers) {
        if (layer.id === "background" || map.getLayer(layer.id)) continue;
        map.addLayer(layer);
      }
      for (const route of routes) {
        if (
          !onSelectRoute ||
          !route.path ||
          route.path.length < 2 ||
          route.pathSource === "google"
        ) {
          continue;
        }
        const lineId = `route-${route.id.replace(/[^a-zA-Z0-9_-]/g, "-")}-line`;
        if (lineInteractions.has(lineId)) continue;
        lineInteractions.add(lineId);
        map.on("click", lineId, () => onSelectRoute(route.id));
        map.on("mouseenter", lineId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", lineId, () => {
          map.getCanvas().style.cursor = "";
        });
      }
    };
    map.on("style.load", addRouteOverlays);
    map.on("error", () => {
      if (freeStyleReady || localFallbackApplied) return;
      localFallbackApplied = true;
      map.setStyle(createMapLibreRouteStyle(routes, selectedRouteId));
    });

    const bounds = new maplibregl.LngLatBounds();
    const markers: maplibregl.Marker[] = [];

    for (const route of routes) {
      const includeInBounds =
        Boolean(route.role) || !selectedRouteId || route.id === selectedRouteId;
      if (includeInBounds && route.pathSource !== "google") {
        route.path?.forEach((coordinate) => bounds.extend(coordinate));
      }
      route.points.forEach((point, pointIndex) => {
        if (includeInBounds) bounds.extend(point.coordinates);
        const element = document.createElement("button");
        element.type = "button";
        element.className = `route-map-marker route-map-marker--${
          point.kind ?? "waypoint"
        }`;
        element.style.backgroundColor =
          point.kind === "origin"
            ? "#176B4D"
            : point.kind === "destination"
              ? "#B4233B"
              : route.color;
        const glyphText =
          point.kind === "origin"
            ? "O"
            : point.kind === "destination"
              ? "D"
              : point.kind === "public-stop"
                ? `S${pointIndex + 1}`
                : String(pointIndex + 1);
        const pointKindLabel =
          point.kind === "origin"
            ? "Origin"
            : point.kind === "destination"
              ? "Destination"
              : `Point ${pointIndex + 1}`;
        element.textContent = glyphText;
        element.setAttribute(
          "aria-label",
          `${pointKindLabel}: ${point.label} on ${route.name}${
            point.behavior === "pass-through" ? " · pass-through" : ""
          }`,
        );
        element.addEventListener("click", (event) => {
          event.stopPropagation();
          onSelectRoute?.(route.id);
          onSelectPoint?.(route.id, point.id);
        });

        const marker = new maplibregl.Marker({
          element,
          draggable: editable,
        })
          .setLngLat(point.coordinates)
          .setPopup(
            new maplibregl.Popup({ offset: 16 }).setText(
              `${pointKindLabel}: ${point.label}${route.isCommunityRoute ? " · Community route" : ""}`,
            ),
          )
          .addTo(map);
        if (editable && onMovePoint) {
          marker.on("dragend", () => {
            const position = marker.getLngLat();
            onMovePoint(point.id, [position.lng, position.lat]);
          });
        }
        markers.push(marker);
      });
    }

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
    }
    if (editable && onAddPoint) {
      map.on("click", (event) => {
        onAddPoint([event.lngLat.lng, event.lngLat.lat]);
      });
    }
    map.on("dragstart", () => {
      followChangeRef.current?.(false);
    });

    return () => {
      currentLocationMarkerRef.current?.remove();
      currentLocationMarkerRef.current = null;
      currentLocationElementRef.current = null;
      markers.forEach((marker) => marker.remove());
      mapRef.current = null;
      map.remove();
    };
  }, [
    editable,
    onAddPoint,
    onMovePoint,
    onSelectPoint,
    onSelectRoute,
    routes,
    selectedRouteId,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!currentLocation) {
      currentLocationMarkerRef.current?.remove();
      currentLocationMarkerRef.current = null;
      currentLocationElementRef.current = null;
      return;
    }

    let element = currentLocationElementRef.current;
    if (!element) {
      element = document.createElement("button");
      element.type = "button";
      element.className = "route-map-current-location";
      element.setAttribute("aria-label", "You are here");
      currentLocationElementRef.current = element;
      currentLocationMarkerRef.current = new maplibregl.Marker({ element })
        .setPopup(new maplibregl.Popup({ offset: 16 }).setText("You are here"))
        .setLngLat(currentLocation.coordinates)
        .addTo(map);
    }

    element.classList.toggle(
      "route-map-current-location--low-accuracy",
      currentLocation.lowAccuracy,
    );
    element.setAttribute(
      "title",
      showAccuracy
        ? `You are here · accuracy approximately ${Math.round(currentLocation.accuracyMeters)} m`
        : "You are here",
    );
    currentLocationMarkerRef.current?.setLngLat(currentLocation.coordinates);

    if (followCurrentLocation) {
      map.easeTo({
        center: currentLocation.coordinates,
        duration: 500,
        essential: true,
      });
    }
  }, [currentLocation, followCurrentLocation, showAccuracy]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !currentLocation || recenterRequestId === undefined) return;
    map.easeTo({
      center: currentLocation.coordinates,
      zoom: Math.max(map.getZoom(), 15),
      duration: 500,
      essential: true,
    });
  }, [currentLocation, recenterRequestId]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={label}
      data-map-provider="maplibre"
      className={`min-h-[24rem] overflow-hidden rounded-2xl border border-[var(--line)] bg-[#eeeae0] ${className}`}
    />
  );
}
