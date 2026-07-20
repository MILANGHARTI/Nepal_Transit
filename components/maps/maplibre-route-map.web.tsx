"use client";

import maplibregl, {
  type LayerSpecification,
  type StyleSpecification,
} from "maplibre-gl";
import { useEffect, useRef } from "react";

import type { RouteMapProps } from "./map-types";

function createStyle(
  routes: RouteMapProps["routes"],
  selectedRouteId: string | null | undefined,
): StyleSpecification {
  const sources: StyleSpecification["sources"] = {
    "osm-raster": {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  };
  const layers: LayerSpecification[] = [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#eeeae0" },
    },
    { id: "osm-raster", type: "raster", source: "osm-raster" },
  ];

  for (const route of routes) {
    if (route.points.length < 2) continue;
    const sourceId = `route-${route.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
    sources[sourceId] = {
      type: "geojson",
      data: {
        type: "Feature",
        properties: { routeId: route.id },
        geometry: {
          type: "LineString",
          coordinates: route.points.map((point) => point.coordinates),
        },
      },
    };
    const selected = !selectedRouteId || route.id === selectedRouteId;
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
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.replaceChildren();

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: createStyle(routes, selectedRouteId),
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

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: "MGM community overlay · MapLibre",
      }),
    );

    const bounds = new maplibregl.LngLatBounds();
    const markers: maplibregl.Marker[] = [];

    for (const route of routes) {
      route.points.forEach((point, pointIndex) => {
        bounds.extend(point.coordinates);
        const element = document.createElement("button");
        element.type = "button";
        element.className = "route-map-marker";
        element.style.backgroundColor = route.color;
        element.textContent = String(pointIndex + 1);
        element.setAttribute(
          "aria-label",
          `${pointIndex + 1}. ${point.label} on ${route.name}`,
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
              `${pointIndex + 1}. ${point.label}${route.isCommunityRoute ? " · Community route" : ""}`,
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

      const lineId = `route-${route.id.replace(/[^a-zA-Z0-9_-]/g, "-")}-line`;
      if (onSelectRoute && route.points.length >= 2) {
        map.on("click", lineId, () => onSelectRoute(route.id));
        map.on("mouseenter", lineId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", lineId, () => {
          map.getCanvas().style.cursor = "";
        });
      }
    }

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
    }
    if (editable && onAddPoint) {
      map.on("click", (event) => {
        onAddPoint([event.lngLat.lng, event.lngLat.lat]);
      });
    }

    return () => {
      markers.forEach((marker) => marker.remove());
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
