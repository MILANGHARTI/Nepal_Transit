import type { Route } from "@/features/routes/schema";
import type { RoutePath } from "@/features/routes/routing/routing-types";

import type {
  NativeRouteCoordinate,
  NativeRouteReaction,
  NativeRouteRecord,
  NativeRouteSort,
  TravelMode,
} from "./schema";

export const travelModeLabels: Record<TravelMode, string> = {
  walking: "Walking",
  bicycle: "Bicycle",
  motorbike: "Motorbike",
  car: "Car",
  bus: "Bus",
  microbus: "Microbus",
  tempo: "Tempo",
  mixed: "Mixed",
};

export const travelModeIcons: Record<TravelMode, string> = {
  walking: "W",
  bicycle: "B",
  motorbike: "M",
  car: "C",
  bus: "B",
  microbus: "M",
  tempo: "T",
  mixed: "X",
};

export const nativeRouteSortLabels: Record<NativeRouteSort, string> = {
  "most-trusted": "Most trusted",
  "recently-verified": "Recently verified",
  "most-confirmed": "Most confirmed",
  "most-liked": "Most liked",
  fastest: "Fastest",
  cheapest: "Cheapest",
  newest: "Newest",
};

export interface NativeRouteVerification {
  wallet: string;
  choice: "confirm" | "challenge";
  weight: number;
  createdAt: string;
  transactionSignature: string | null;
}

export interface NativeRoute extends NativeRouteRecord {
  verifications: NativeRouteVerification[];
}

export interface NativeRouteComment {
  id: string;
  routeId: string;
  targetPointId: string | null;
  authorWallet: string;
  body: string;
  likeCount: number;
  dislikeCount: number;
  viewerReaction: NativeRouteReaction | null;
  createdAt: string;
  deletedAt: string | null;
  reportCount: number;
  isDemo: boolean;
}

export interface DiscoverableRoute {
  id: string;
  href: string;
  kind: "transit" | "native";
  origin: string;
  destination: string;
  description: string;
  travelMode: TravelMode;
  estimatedDurationMinutes: number;
  estimatedCostNpr: number;
  verificationStatus: "community-verified" | "community-suggestion";
  confirmations: number;
  challenges: number;
  contributorReputation: number;
  trustScore: number;
  likeCount: number;
  commentCount: number;
  lastConfirmedAt: string | null;
  createdAt: string;
  color: string;
  roadGuidance?: RoutePath | null;
  points: Array<{
    id: string;
    label: string;
    coordinates: NativeRouteCoordinate;
    behavior?: "pass-through" | "stop";
    kind?: "origin" | "destination" | "waypoint" | "public-stop";
    guidanceNote?: string | null;
  }>;
  isDemo: boolean;
}

export function nativeRouteToDiscoverable(
  route: NativeRoute,
): DiscoverableRoute {
  return {
    id: `native:${route.id}`,
    href: `/native-routes/${route.slug}`,
    kind: "native",
    origin: route.origin.label,
    destination: route.destination.label,
    description:
      route.description ??
      route.localTip ??
      "A community-contributed Native Route.",
    travelMode: route.travelMode,
    estimatedDurationMinutes: route.estimatedDurationMinutes,
    estimatedCostNpr: route.estimatedCostNpr,
    verificationStatus:
      route.status === "verified"
        ? "community-verified"
        : "community-suggestion",
    confirmations: route.confirmationCount,
    challenges: route.challengeCount,
    contributorReputation: route.submitterReputation,
    trustScore: route.trustScore,
    likeCount: route.likeCount,
    commentCount: route.commentCount,
    lastConfirmedAt: route.lastConfirmedAt,
    createdAt: route.createdAt,
    color: route.status === "verified" ? "#176B4D" : "#A76516",
    roadGuidance: null,
    points: route.routePoints.map((point, index, points) => ({
      ...point,
      kind:
        index === 0
          ? "origin"
          : index === points.length - 1
            ? "destination"
            : "waypoint",
    })),
    isDemo: route.isDemo,
  };
}

export function transitRouteToDiscoverable(route: Route): DiscoverableRoute {
  return {
    id: `transit:${route.id}`,
    href: `/routes/${route.id}`,
    kind: "transit",
    origin: route.origin,
    destination: route.destination,
    description: route.description,
    travelMode:
      route.id === "satdobato-kings-college"
        ? "car"
        : route.id === "lagankhel-ratnapark"
          ? "microbus"
          : "bus",
    estimatedDurationMinutes: route.durationMinutes,
    estimatedCostNpr: route.fareNpr,
    verificationStatus: "community-verified",
    confirmations: Math.max(3, Math.round(route.confidence / 20)),
    challenges: route.confidence >= 90 ? 0 : 1,
    contributorReputation: 100 + Math.round(route.confidence / 4),
    trustScore: route.confidence,
    likeCount: Math.max(1, Math.round(route.confidence / 12)),
    commentCount: Math.max(1, Math.round(route.stops.length / 2)),
    lastConfirmedAt: route.lastVerifiedAt,
    createdAt: "2026-07-01T00:00:00.000Z",
    color: route.color,
    roadGuidance: route.roadGuidance,
    points: route.stops.map((stop, index, stops) => ({
      id: stop.id,
      label: stop.name,
      coordinates: stop.coordinates,
      behavior:
        index === 0 || index === stops.length - 1 ? "stop" : "pass-through",
      kind:
        index === 0
          ? "origin"
          : index === stops.length - 1
            ? "destination"
            : "public-stop",
    })),
    isDemo: route.isDemo,
  };
}
