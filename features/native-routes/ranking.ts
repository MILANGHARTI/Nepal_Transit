import type { DiscoverableRoute } from "./model";
import type { NativeRouteSort, TravelMode } from "./schema";
import { routeStartProximity } from "@/features/location/location-distance";
import type { LocationCoordinate } from "@/features/location/location-schema";

export interface RouteRankingInput {
  origin: string;
  destination: string;
  travelMode: TravelMode | "all";
  sort: NativeRouteSort;
  originCoordinates?: LocationCoordinate | null;
}

export interface RankedRoute {
  route: DiscoverableRoute;
  rankScore: number;
  scoreExplanation: string[];
  distanceToStartMeters: number | null;
  nearbyStart: boolean;
}

function normalize(value: string) {
  return value.trim().normalize("NFC").toLocaleLowerCase("en");
}

function routeLabels(route: DiscoverableRoute) {
  return route.points.map((point) => normalize(point.label));
}

function matchIndex(labels: string[], value: string) {
  if (!value) return null;
  return labels.findIndex(
    (label) => label.includes(value) || value.includes(label),
  );
}

function daysSince(value: string | null, now: Date) {
  if (!value) return 365;
  return Math.max(0, (now.getTime() - new Date(value).getTime()) / 86_400_000);
}

function sortBonus(route: DiscoverableRoute, sort: NativeRouteSort, now: Date) {
  switch (sort) {
    case "recently-verified":
      return route.lastConfirmedAt
        ? Math.max(0, 350 - daysSince(route.lastConfirmedAt, now) * 8)
        : 0;
    case "most-confirmed":
      return Math.min(350, route.confirmations * 35);
    case "most-liked":
      return Math.min(300, route.likeCount * 12);
    case "fastest":
      return Math.max(0, 300 - route.estimatedDurationMinutes);
    case "cheapest":
      return Math.max(0, 250 - Math.min(250, route.estimatedCostNpr));
    case "newest":
      return Math.max(0, 300 - daysSince(route.createdAt, now) * 5);
    case "most-trusted":
      return route.trustScore * 3;
  }
}

export function calculateMgmTrustScore(
  route: DiscoverableRoute,
  now = new Date(),
): number {
  const verified = route.verificationStatus === "community-verified" ? 38 : 8;
  const voteTotal = route.confirmations + route.challenges;
  const ratio =
    voteTotal === 0 ? 0 : Math.round((route.confirmations / voteTotal) * 24);
  const reputation = Math.round(
    (Math.min(1_000, route.contributorReputation) / 1_000) * 18,
  );
  const freshness = route.lastConfirmedAt
    ? Math.max(0, 12 - Math.floor(daysSince(route.lastConfirmedAt, now)))
    : 0;
  const community = Math.min(
    8,
    Math.floor((route.likeCount + route.commentCount) / 3),
  );
  return Math.max(
    0,
    Math.min(100, verified + ratio + reputation + freshness + community),
  );
}

export function rankDiscoverableRoutes(
  routes: DiscoverableRoute[],
  input: RouteRankingInput,
  now = new Date(),
): RankedRoute[] {
  const origin = normalize(input.origin);
  const destination = normalize(input.destination);

  return routes
    .flatMap((route) => {
      if (input.travelMode !== "all" && route.travelMode !== input.travelMode) {
        return [];
      }

      const labels = routeLabels(route);
      const originIndex = matchIndex(labels, origin);
      const destinationIndex = matchIndex(labels, destination);
      if (origin && originIndex === -1) return [];
      if (destination && destinationIndex === -1) return [];
      if (
        originIndex !== null &&
        destinationIndex !== null &&
        originIndex > destinationIndex
      ) {
        return [];
      }

      const explanation: string[] = [];
      let score = 0;
      const start = route.points[0]?.coordinates;
      const proximity =
        input.originCoordinates && start
          ? routeStartProximity(input.originCoordinates, start)
          : null;
      const exactOrigin = origin && normalize(route.origin) === origin;
      const exactDestination =
        destination && normalize(route.destination) === destination;
      if (exactOrigin) {
        score += 7_000;
        explanation.push("Exact origin match");
      } else if (origin) {
        score += 2_000;
        explanation.push("Origin appears in the ordered route");
      }
      if (exactDestination) {
        score += 7_000;
        explanation.push("Exact destination match");
      } else if (destination) {
        score += 2_000;
        explanation.push("Destination appears in the ordered route");
      }

      if (route.verificationStatus === "community-verified") {
        score += 8_000;
        explanation.push("Community verified on the trust layer");
      } else {
        score += 500;
        explanation.push("Pending community suggestion");
      }

      const freshness = Math.max(
        0,
        1_200 - daysSince(route.lastConfirmedAt, now) * 30,
      );
      score += freshness;
      if (freshness > 800) explanation.push("Recently independently confirmed");

      const totalVotes = route.confirmations + route.challenges;
      if (totalVotes > 0) {
        score += (route.confirmations / totalVotes) * 1_200;
      }
      score += Math.min(1_000, route.contributorReputation);
      score += Math.min(300, route.likeCount * 8 + route.commentCount * 4);
      score += sortBonus(route, input.sort, now);
      if (proximity) {
        const proximityBonus = Math.max(
          0,
          900 - Math.min(900, proximity.distanceMeters / 5),
        );
        score += proximityBonus;
        explanation.push(
          proximity.nearby
            ? "Nearby route start"
            : "Distance to route start considered",
        );
      }

      return [
        {
          route,
          rankScore: Math.round(score),
          scoreExplanation: explanation,
          distanceToStartMeters: proximity?.distanceMeters ?? null,
          nearbyStart: proximity?.nearby ?? false,
        },
      ];
    })
    .sort((left, right) => {
      if (right.rankScore !== left.rankScore) {
        return right.rankScore - left.rankScore;
      }
      return left.route.id.localeCompare(right.route.id);
    });
}
