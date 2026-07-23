"use client";

import Link from "next/link";
import { useMemo } from "react";

import { RouteDirectionsPanel } from "@/components/maps/route-directions-panel";
import { RouteMap } from "@/components/maps/route-map";
import { useNativeRouteDemo } from "@/components/providers/native-route-demo-provider.web";
import {
  SolanaAddressLink,
  TransactionLink,
} from "@/components/solana/transaction-link";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { StatusBadge } from "@/components/ui/status-badge";
import { shortenWallet } from "@/features/claims/model";
import {
  travelModeLabels,
  type NativeRoute,
  type NativeRouteComment,
} from "@/features/native-routes/model";
import { normalizeCommunityTravelMode } from "@/features/routes/routing/route-normalization";
import { useRoadRouting } from "@/features/routes/routing/use-road-routing.web";

import { NativeRouteCommentsWeb } from "./native-route-comments.web";

export function NativeRouteDetailWeb({
  slug,
  indexedRoute,
  initialComments,
  notices,
  createdDemo,
  createdDevnet,
  indexingDelayed,
}: {
  slug: string;
  indexedRoute: NativeRoute | null;
  initialComments: NativeRouteComment[];
  notices: string[];
  createdDemo: boolean;
  createdDevnet: boolean;
  indexingDelayed: boolean;
}) {
  const demo = useNativeRouteDemo();
  const route =
    demo.routes.find((candidate) => candidate.slug === slug) ?? indexedRoute;
  const normalizedMode = normalizeCommunityTravelMode(
    route?.travelMode ?? "car",
  );
  const routingPoints = useMemo(
    () =>
      route?.routePoints.map((point, index, points) => ({
        ...point,
        placeId:
          index === 0
            ? route.origin.placeId
            : index === points.length - 1
              ? route.destination.placeId
              : null,
        kind:
          index === 0
            ? ("origin" as const)
            : index === points.length - 1
              ? ("destination" as const)
              : ("waypoint" as const),
      })) ?? [],
    [route],
  );
  const routing = useRoadRouting({
    routeId: route?.id ?? "missing-native-route",
    points: routingPoints,
    mode: normalizedMode.mode,
  });

  if (!route) {
    return (
      <main id="main-content" className="page-shell section-space text-center">
        <p className="eyebrow">Native Route not found</p>
        <h1 className="display-type mt-5 text-5xl font-bold">
          This community route is not available.
        </h1>
        <Link
          href="/explore"
          className="mt-7 inline-flex min-h-11 items-center rounded-lg bg-[var(--navy)] px-5 text-sm font-black text-white"
        >
          Return to route explorer
        </Link>
      </main>
    );
  }

  const verified = route.status === "verified";
  const statusLabel = {
    draft: "Draft community route",
    pending: "Community suggestion — not verified",
    verified: "Community verified",
    rejected: "Rejected by community verification",
    archived: "Archived community route",
  }[route.status];
  const demoMode = route.isDemo && !route.chainProposalAddress;
  const mapRoute = {
    id: route.id,
    name: `${route.origin.label} to ${route.destination.label}`,
    color: verified ? "#176B4D" : "#A76516",
    points: routingPoints,
    path: routing.path?.path ?? null,
    pathSource: routing.path?.provider ?? null,
    isCommunityRoute: true,
  };

  return (
    <main id="main-content">
      <section className="border-b border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell py-10 sm:py-14">
          <nav
            aria-label="Breadcrumb"
            className="text-sm text-[var(--ink-soft)]"
          >
            <Link
              href="/explore"
              className="font-bold hover:text-[var(--crimson)]"
            >
              Explore routes
            </Link>
            <span aria-hidden="true" className="mx-2">
              /
            </span>
            <span>Native Route</span>
          </nav>
          <div className="mt-7 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge
                  tone={
                    verified
                      ? "green"
                      : route.status === "pending"
                        ? "amber"
                        : "navy"
                  }
                >
                  {statusLabel}
                </StatusBadge>
                <span className="text-xs font-black tracking-[0.12em] text-[var(--ink-soft)] uppercase">
                  {route.isDemo
                    ? "Demonstration Native Route"
                    : "Indexed Native Route"}
                </span>
              </div>
              <h1 className="display-type mt-5 flex min-w-0 flex-wrap items-baseline gap-x-3 text-5xl leading-[1.02] font-bold sm:text-7xl">
                <span className="min-w-0 break-words">
                  {route.origin.label}
                </span>
                <span className="text-[var(--crimson)]">→</span>
                <span className="min-w-0 break-words">
                  {route.destination.label}
                </span>
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-[var(--ink-soft)]">
                {route.description ?? "A contributor-selected community route."}
              </p>
            </div>
            <Link
              href="/verify#native-routes"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--crimson)] px-5 text-sm font-black text-white"
            >
              Review verification
            </Link>
          </div>
        </div>
      </section>

      <section className="page-shell py-8">
        <DemoDataWarning />
        {createdDemo ? (
          <p className="mt-3 rounded-lg bg-[var(--green-soft)] p-3 text-sm font-bold text-emerald-950">
            Local demonstration Native Route added. It is unsigned, costs
            nothing, exists only in this tab, and resets on reload.
          </p>
        ) : null}
        {createdDevnet ? (
          <p className="mt-3 rounded-lg bg-[var(--green-soft)] p-3 text-sm font-bold text-emerald-950">
            Native Route proposal confirmed on Solana Devnet. This tab keeps the
            reviewed off-chain details available while the trusted indexer
            catches up.
          </p>
        ) : null}
        {indexingDelayed ? (
          <p className="mt-3 rounded-lg bg-[var(--amber-soft)] p-3 text-sm font-bold text-amber-950">
            The Devnet transaction is confirmed, but the hosted index did not
            acknowledge it yet. Use the Explorer link below and retry the
            server-side indexer; do not submit a duplicate proposal.
          </p>
        ) : null}
        {notices.map((notice) => (
          <p key={notice} className="mt-3 text-xs text-[var(--ink-soft)]">
            {notice}
          </p>
        ))}
      </section>

      <section className="page-shell grid gap-8 pb-14 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black">Community route map</h2>
            <span className="text-xs font-bold text-[var(--ink-soft)]">
              OpenFreeMap background · MGM overlay
            </span>
          </div>
          <RouteMap routes={[mapRoute]} label={`Map of ${mapRoute.name}`} />
          <div className="mt-4">
            <RouteDirectionsPanel
              origin={route.origin.label}
              destination={route.destination.label}
              mode={normalizedMode.mode}
              routing={
                normalizedMode.warning && routing.path
                  ? {
                      ...routing,
                      path: {
                        ...routing.path,
                        warnings: [
                          normalizedMode.warning,
                          ...routing.path.warnings.filter(
                            (warning) => warning !== normalizedMode.warning,
                          ),
                        ],
                      },
                    }
                  : routing
              }
            />
          </div>
        </div>
        <aside className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 sm:p-7">
          <h2 className="text-xl font-black">Ordered local guide</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            {route.routePoints.length} community-selected points
          </p>
          <ol className="mt-6 grid gap-4">
            {route.routePoints.map((point, index, points) => (
              <li key={point.id} className="flex gap-3">
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-full text-xs font-black text-white"
                  style={{ backgroundColor: mapRoute.color }}
                >
                  {index + 1}
                </span>
                <div>
                  <p className="text-[0.65rem] font-black tracking-[0.08em] text-[var(--crimson-dark)] uppercase">
                    {index === 0
                      ? "Origin"
                      : index === points.length - 1
                        ? "Destination"
                        : `Guidance point ${index + 1}`}
                  </p>
                  <p className="text-sm font-black">{point.label}</p>
                  <p className="mt-1 text-xs text-[var(--ink-soft)]">
                    {point.behavior === "pass-through"
                      ? "Pass-through point"
                      : "Stop"}{" "}
                    · {point.coordinates[1].toFixed(4)},{" "}
                    {point.coordinates[0].toFixed(4)}
                  </p>
                  {point.guidanceNote ? (
                    <p className="mt-2 rounded-lg bg-[var(--canvas)] p-3 text-xs leading-5 text-[var(--ink)]">
                      <strong>Contributor guidance:</strong>{" "}
                      {point.guidanceNote}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      <section className="border-y border-[var(--line)] bg-[var(--surface-strong)]">
        <dl className="page-shell grid grid-cols-2 gap-px bg-[var(--line)] md:grid-cols-4">
          {[
            ["Travel type", travelModeLabels[route.travelMode]],
            ["Estimated duration", `~${route.estimatedDurationMinutes} min`],
            ["Estimated cost", `NPR ${route.estimatedCostNpr}`],
            ["MGM trust score", `${route.trustScore}/100`],
          ].map(([label, value]) => (
            <div key={label} className="bg-[var(--surface-strong)] px-5 py-7">
              <dt className="text-xs text-[var(--ink-soft)]">{label}</dt>
              <dd className="mt-2 font-black">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="page-shell section-space grid gap-8 lg:grid-cols-2">
        <article className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7">
          <p className="eyebrow">Travel details</p>
          <dl className="mt-6 grid gap-4 text-sm">
            {[
              ["Best travel time", route.bestTravelTime],
              ["Accessibility", route.accessibilityInfo],
              ["Traffic warning", route.trafficWarning],
              ["Road condition", route.roadConditionWarning],
              ["Local tip", route.localTip],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-[var(--line)] pb-4 last:border-0"
              >
                <dt className="text-xs text-[var(--ink-soft)]">{label}</dt>
                <dd className="mt-1 font-black">{value ?? "Not provided"}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className="rounded-2xl border border-[var(--line)] bg-[var(--navy-deep)] p-7 text-white">
          <p className="text-xs font-black tracking-[0.12em] text-red-200 uppercase">
            Verification history
          </p>
          <h2 className="display-type mt-5 text-3xl font-bold">
            {route.confirmationCount} confirmed · {route.challengeCount}{" "}
            challenged
          </h2>
          <p className="mt-3 text-sm text-blue-100/75">
            Submitted by {shortenWallet(route.submitterWallet)} · reputation{" "}
            {route.submitterReputation}
          </p>
          <div className="mt-5 grid gap-2">
            {route.verifications.length === 0 ? (
              <p className="rounded-lg bg-white/[0.06] p-3 text-sm">
                No independent verifications yet.
              </p>
            ) : (
              route.verifications.map((verification, index) => (
                <p
                  key={`${verification.wallet}:${index}`}
                  className="rounded-lg bg-white/[0.06] p-3 text-xs"
                >
                  {shortenWallet(verification.wallet)} · {verification.choice} ·
                  weight {verification.weight}
                </p>
              ))
            )}
          </div>
          {route.chainProposalAddress ? (
            <p className="mt-5 text-xs">
              <SolanaAddressLink
                value={route.chainProposalAddress}
                className="font-bold text-white underline underline-offset-4"
              >
                View proposal account on Devnet Explorer
              </SolanaAddressLink>
            </p>
          ) : null}
          {route.transactionSignature ? (
            <p className="mt-3 text-xs">
              <TransactionLink
                value={route.transactionSignature}
                className="font-bold text-white underline underline-offset-4"
              />
            </p>
          ) : null}
          <p className="mt-5 text-xs text-blue-100/70">
            {demoMode
              ? "Local demonstration only · no transaction · no cost"
              : "Solana stores the proposal hash and trust result, never geometry or comments."}
          </p>
        </article>
      </section>

      <section className="page-shell pb-16">
        <NativeRouteCommentsWeb
          routeId={route.id}
          routePoints={route.routePoints}
          initialComments={initialComments}
          demoMode={demoMode}
        />
      </section>
    </main>
  );
}
