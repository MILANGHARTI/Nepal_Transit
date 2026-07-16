"use client";

import maplibregl, {
  type LayerSpecification,
  type StyleSpecification,
} from "maplibre-gl";
import { useEffect, useRef } from "react";

import type { Route } from "@/features/routes/schema";

type RouteMapProps = {
  routes: Route[];
  label: string;
  className?: string;
};

function createStyle(routes: Route[]): StyleSpecification {
  const sources: StyleSpecification["sources"] = {};
  const layers: LayerSpecification[] = [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#eeeae0" },
    },
  ];

  routes.forEach((route) => {
    const sourceId = `route-${route.id}`;
    sources[sourceId] = {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: route.geometry,
        },
      },
    };
    layers.push(
      {
        id: `${sourceId}-casing`,
        type: "line",
        source: sourceId,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 10 },
      },
      {
        id: `${sourceId}-line`,
        type: "line",
        source: sourceId,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": route.color, "line-width": 6 },
      },
    );
  });

  return { version: 8, sources, layers };
}

export function RouteMap({ routes, label, className = "" }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || routes.length === 0) return;
    container.replaceChildren();

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: createStyle(routes),
        center: [85.32, 27.69],
        zoom: 11.5,
        attributionControl: false,
      });
    } catch {
      container.setAttribute("role", "status");
      const title = document.createElement("p");
      title.className = "font-black";
      title.textContent = "Map unavailable";
      const detail = document.createElement("p");
      detail.className =
        "mt-2 max-w-lg text-sm leading-6 text-[var(--ink-soft)]";
      detail.textContent =
        "The interactive map is unavailable in this browser. Route details and ordered stops remain available.";
      const routeNames = document.createElement("p");
      routeNames.className = "mt-4 text-xs font-bold text-[var(--ink-soft)]";
      routeNames.textContent = routes.map((route) => route.name).join(" · ");
      const content = document.createElement("div");
      content.append(title, detail, routeNames);
      container.classList.add(
        "grid",
        "place-items-center",
        "p-8",
        "text-center",
      );
      container.append(content);
      return;
    }

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: "Demo geometry · MapLibre",
      }),
    );

    const bounds = new maplibregl.LngLatBounds();
    const markers: maplibregl.Marker[] = [];

    routes.forEach((route) => {
      route.geometry.forEach((coordinate) => bounds.extend(coordinate));
      route.stops.forEach((stop) => {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "route-map-marker";
        element.style.backgroundColor = route.color;
        element.textContent = String(stop.order);
        element.setAttribute(
          "aria-label",
          `${stop.order}. ${stop.name} on ${route.name}`,
        );

        const popup = new maplibregl.Popup({ offset: 16 }).setText(
          `${stop.order}. ${stop.name} · demonstration stop`,
        );
        const marker = new maplibregl.Marker({ element })
          .setLngLat(stop.coordinates)
          .setPopup(popup)
          .addTo(map);
        markers.push(marker);
      });
    });

    map.fitBounds(bounds, { padding: 44, maxZoom: 13, duration: 0 });

    return () => {
      markers.forEach((marker) => marker.remove());
      map.remove();
    };
  }, [routes]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={label}
      className={`min-h-[24rem] overflow-hidden rounded-2xl border border-[var(--line)] bg-[#eeeae0] ${className}`}
    />
  );
}
