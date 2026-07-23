"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { fixtureRoadPathForRequest } from "./fixture-routes-provider";
import { cacheRoute, getCachedRoute } from "./routing-cache";
import { roadGuidanceUnavailableMessage } from "./routing-errors";
import { routingRequestKey } from "./routing-request";
import {
  routePathSchema,
  routingWaypointSchema,
  type RoadRoutingState,
  type RoutePath,
  type RouteRequest,
  type RoutingTravelMode,
  type RoutingWaypoint,
} from "./routing-types";

function requestFor(
  routeId: string,
  points: RoutingWaypoint[],
  mode: RoutingTravelMode,
): RouteRequest | null {
  const parsedPoints = routingWaypointSchema.array().safeParse(points);
  if (!parsedPoints.success || parsedPoints.data.length < 2) return null;
  return {
    routeId,
    origin: parsedPoints.data[0]!,
    destination: parsedPoints.data.at(-1)!,
    intermediates: parsedPoints.data.slice(1, -1),
    mode,
  };
}

function localPathFor(
  request: RouteRequest | null,
  storedPath: RoutePath | null | undefined,
) {
  if (!request) return null;
  return storedPath?.mode === request.mode
    ? storedPath
    : fixtureRoadPathForRequest(request);
}

function initialState(
  request: RouteRequest | null,
  localPath: RoutePath | null,
  dynamicRouting: boolean,
): RoadRoutingState {
  if (!request) {
    return {
      status: "idle",
      path: null,
      message: "Choose valid origin and destination points.",
    };
  }
  if (localPath) {
    return {
      status: "ready",
      path: localPath,
      message: "Stored road-following demonstration guidance is ready.",
    };
  }
  return dynamicRouting
    ? {
        status: "loading",
        path: null,
        message: "Calculating roads between your selected points…",
      }
    : {
        status: "unavailable",
        path: null,
        message: roadGuidanceUnavailableMessage,
      };
}

export function useRoadRouting({
  routeId,
  points,
  mode,
  storedPath,
  debounceMs = 450,
  dynamicRouting = process.env.NODE_ENV !== "test",
}: {
  routeId: string;
  points: RoutingWaypoint[];
  mode: RoutingTravelMode;
  storedPath?: RoutePath | null;
  debounceMs?: number;
  dynamicRouting?: boolean;
}): RoadRoutingState {
  const request = useMemo(
    () => requestFor(routeId, points, mode),
    [mode, points, routeId],
  );
  const localPath = useMemo(
    () => localPathFor(request, storedPath),
    [request, storedPath],
  );
  const requestKey = useMemo(
    () => (request ? routingRequestKey(request) : null),
    [request],
  );
  const cachedPath = requestKey ? getCachedRoute(requestKey) : null;
  const latestRequestKey = useRef<string | null>(null);
  const [resolved, setResolved] = useState<{
    key: string | null;
    state: RoadRoutingState;
  }>(() => ({
    key: requestKey,
    state: initialState(request, localPath, dynamicRouting),
  }));

  useEffect(() => {
    if (!request || !requestKey || localPath || cachedPath || !dynamicRouting) {
      latestRequestKey.current = null;
      return;
    }

    const key = requestKey;
    latestRequestKey.current = key;
    const controller = new AbortController();
    let active = true;

    const timer = window.setTimeout(() => {
      void fetch("/api/routing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      })
        .then(async (response) => {
          const body = (await response.json().catch(() => null)) as {
            data?: unknown;
            error?: unknown;
          } | null;
          if (!response.ok) {
            throw new Error(
              typeof body?.error === "string"
                ? body.error
                : roadGuidanceUnavailableMessage,
            );
          }
          const path = routePathSchema.parse(body?.data);
          if (!active || latestRequestKey.current !== key) return;
          cacheRoute(key, path);
          setResolved({
            key,
            state: {
              status: "ready",
              path,
              message: "Road-following guidance is ready.",
            },
          });
        })
        .catch((error: unknown) => {
          if (
            !active ||
            controller.signal.aborted ||
            latestRequestKey.current !== key
          ) {
            return;
          }
          setResolved((current) => ({
            key,
            state: {
              status: current.state.path ? "error" : "unavailable",
              path: current.state.path,
              message:
                error instanceof Error && error.message
                  ? error.message
                  : roadGuidanceUnavailableMessage,
            },
          }));
        });
    }, debounceMs);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cachedPath, debounceMs, dynamicRouting, localPath, request, requestKey]);

  if (!request) return initialState(null, null, dynamicRouting);
  if (localPath) return initialState(request, localPath, dynamicRouting);
  if (!dynamicRouting) return initialState(request, null, false);
  if (cachedPath) {
    return {
      status: "ready",
      path: cachedPath,
      message: "Cached road-following guidance is ready.",
    };
  }
  if (resolved.key === requestKey) return resolved.state;
  return {
    status: "loading",
    path: resolved.state.path,
    message: resolved.state.path
      ? "Recalculating roads; keeping the previous valid path visible…"
      : "Calculating roads between your selected points…",
  };
}
