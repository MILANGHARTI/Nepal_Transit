"use client";

import Link from "next/link";

import { StatusBadge } from "@/components/ui/status-badge";
import {
  travelModeLabels,
  type DiscoverableRoute,
} from "@/features/native-routes/model";
import { formatLocationDistance } from "@/features/location/location-distance";

function timeLabel(value: string | null) {
  if (!value) return "Not independently confirmed yet";
  return new Intl.DateTimeFormat("en-NP", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export function DiscoveryRouteCardWeb({
  route,
  selected,
  explanation,
  distanceToStartMeters,
  nearbyStart,
  currentLocationOrigin,
  onSelect,
}: {
  route: DiscoverableRoute;
  selected: boolean;
  explanation: string[];
  distanceToStartMeters: number | null;
  nearbyStart: boolean;
  currentLocationOrigin: boolean;
  onSelect(): void;
}) {
  const verified = route.verificationStatus === "community-verified";

  return (
    <article
      data-selected={selected ? "true" : "false"}
      className={`overflow-hidden rounded-2xl border bg-[var(--surface-strong)] transition-[transform,box-shadow,border-color] ${
        selected
          ? "border-[var(--navy)] shadow-[var(--shadow)]"
          : "border-[var(--line)] hover:-translate-y-0.5"
      }`}
    >
      <div className="h-1.5" style={{ backgroundColor: route.color }} />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBadge tone={verified ? "green" : "amber"}>
            {verified ? "Community verified" : "Community suggestion"}
          </StatusBadge>
          <span className="text-xs font-black tracking-[0.1em] text-[var(--ink-soft)] uppercase">
            {route.isDemo ? "Demonstration data" : "Indexed route"}
          </span>
        </div>

        <div className="mt-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black tracking-[0.1em] text-[var(--crimson-dark)] uppercase">
              {travelModeLabels[route.travelMode]} ·{" "}
              {route.kind === "native" ? "Native Route" : "Transit route"}
            </p>
            <h2 className="mt-2 text-xl leading-7 font-black">
              {route.origin}
              <span aria-hidden="true" className="mx-2 text-[var(--crimson)]">
                →
              </span>
              {route.destination}
            </h2>
          </div>
          <div className="rounded-xl bg-[var(--canvas)] px-3 py-2 text-center">
            <p className="text-[0.65rem] font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase">
              MGM trust
            </p>
            <p className="mt-1 text-xl font-black">{route.trustScore}</p>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--ink-soft)]">
          {route.description}
        </p>

        {distanceToStartMeters !== null ? (
          <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-[var(--navy)]">
            {nearbyStart ? "Nearby start · " : ""}
            Route starts {formatLocationDistance(
              distanceToStartMeters,
            )} from {currentLocationOrigin ? "you" : "the selected origin"}
          </p>
        ) : null}

        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Duration</dt>
            <dd className="mt-1 font-black">
              ~{route.estimatedDurationMinutes} min
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Cost / fare</dt>
            <dd className="mt-1 font-black">NPR {route.estimatedCostNpr}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Confirmations</dt>
            <dd className="mt-1 font-black">
              {route.confirmations} · {route.challenges} challenged
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Community</dt>
            <dd className="mt-1 font-black">
              {route.likeCount} likes · {route.commentCount} comments
            </dd>
          </div>
        </dl>

        <details className="mt-5 rounded-lg bg-[var(--canvas)] px-4 py-3 text-xs text-[var(--ink-soft)]">
          <summary className="cursor-pointer font-black text-[var(--navy)]">
            Why this MGM trust score?
          </summary>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {(explanation.length > 0
              ? explanation
              : [
                  "Verification, independent confirmations, contributor reputation, freshness, and community context are combined.",
                ]
            ).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2">
            The score is an MGM ranking aid, not an objective or official safety
            rating. Popularity never replaces verification.
          </p>
        </details>

        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center">
          <p className="text-xs text-[var(--ink-soft)]">
            Last confirmed: {timeLabel(route.lastConfirmedAt)}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onSelect}
              aria-pressed={selected}
              className="min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black hover:border-[var(--navy)]"
            >
              {selected ? "Selected on map" : "Show on map"}
            </button>
            <Link
              href={route.href}
              className="inline-flex min-h-10 items-center rounded-lg bg-[var(--navy)] px-3 text-xs font-black text-white hover:bg-[var(--navy-deep)]"
            >
              View details →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
