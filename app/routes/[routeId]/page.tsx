import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RouteMap } from "@/components/maps/route-map";
import { RouteDirectionsPanel } from "@/components/maps/route-directions-panel";
import { StopList } from "@/components/routes/stop-list";
import {
  SolanaAddressLink,
  TransactionLink,
} from "@/components/solana/transaction-link";
import { ButtonLink } from "@/components/ui/button-link";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { StatusBadge } from "@/components/ui/status-badge";
import { claimTypeLabels, shortenWallet } from "@/features/claims/model";
import { getClaimsForRoute } from "@/features/claims/repository";
import {
  formatCrowdLevel,
  formatFare,
  formatRouteStatus,
  formatVerifiedDate,
} from "@/features/routes/format";
import { getRoute } from "@/features/routes/repository";
import { satdobatoKingsCollegeDestination } from "@/features/routes/fixtures/satdobato-kings-college";

type RoutePageProps = {
  params: Promise<{ routeId: string }>;
};

export async function generateMetadata({
  params,
}: RoutePageProps): Promise<Metadata> {
  const { routeId } = await params;
  const { route } = await getRoute(routeId);
  return { title: route ? route.name : "Route not found" };
}

export default async function RouteDetailPage({ params }: RoutePageProps) {
  const { routeId } = await params;
  const result = await getRoute(routeId);
  if (!result.route) notFound();
  const route = result.route;
  const claimResult = await getClaimsForRoute(routeId);
  const statusTone = route.status === "active" ? "green" : "amber";
  const roadRouting = route.roadGuidance
    ? {
        status: "ready" as const,
        path: route.roadGuidance,
        message: "Stored road-following demonstration guidance is ready.",
      }
    : {
        status: "unavailable" as const,
        path: null,
        message:
          "Road guidance is currently unavailable. MGM has kept the stops visible and has not drawn a direct line.",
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
            <span>{route.name}</span>
          </nav>
          <div className="mt-7 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge tone={statusTone}>
                  {formatRouteStatus(route.status)}
                </StatusBadge>
                <span className="text-xs font-black tracking-[0.12em] text-[var(--ink-soft)] uppercase">
                  Demonstration route
                </span>
              </div>
              <h1 className="display-type mt-5 flex min-w-0 flex-wrap items-baseline gap-x-3 text-5xl leading-[1.02] font-bold sm:text-7xl">
                <span className="min-w-0 break-words">{route.origin}</span>
                <span className="text-[var(--crimson)]">→</span>
                <span className="min-w-0 break-words">{route.destination}</span>
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-[var(--ink-soft)]">
                {route.description}
              </p>
            </div>
            <ButtonLink href={`/contribute?route=${route.id}`}>
              Submit route update
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="page-shell py-8">
        <DemoDataWarning />
        {result.notice ? (
          <p className="mt-3 text-xs text-[var(--ink-soft)]">{result.notice}</p>
        ) : null}
      </section>

      <section className="page-shell grid gap-8 pb-14 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Route map</h2>
            <span className="text-xs font-bold text-[var(--ink-soft)]">
              OpenFreeMap · MGM overlay
            </span>
          </div>
          <RouteMap
            routes={[
              {
                id: route.id,
                name: route.name,
                color: route.color,
                points: route.stops.map((stop) => ({
                  id: stop.id,
                  label: stop.name,
                  coordinates: stop.coordinates,
                  behavior:
                    stop.order === 1 || stop.order === route.stops.length
                      ? ("stop" as const)
                      : ("pass-through" as const),
                  kind:
                    stop.order === 1
                      ? ("origin" as const)
                      : stop.order === route.stops.length
                        ? ("destination" as const)
                        : ("public-stop" as const),
                })),
                path: route.roadGuidance?.path ?? null,
                pathSource: route.roadGuidance?.provider ?? null,
              },
            ]}
            label={`Map of ${route.name}`}
          />
          <div className="mt-4">
            <RouteDirectionsPanel
              origin={route.origin}
              destination={route.destination}
              mode={route.roadGuidance?.mode ?? "car"}
              routing={roadRouting}
            />
          </div>
          {route.id === "satdobato-kings-college" ? (
            <p className="mt-3 text-xs leading-5 text-[var(--ink-soft)]">
              Destination listing: {satdobatoKingsCollegeDestination.locality} ·
              plus code {satdobatoKingsCollegeDestination.plusCode}. A
              provider-specific place ID is not stored; MGM uses the reviewed
              demo coordinates instead.
            </p>
          ) : null}
        </div>
        <aside className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 sm:p-7">
          <h2 className="text-xl font-black">Ordered stops</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            {route.stops.length} demonstration stops
          </p>
          <div className="mt-7">
            <StopList stops={route.stops} color={route.color} />
          </div>
        </aside>
      </section>

      <section className="border-y border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell grid grid-cols-2 gap-px bg-[var(--line)] md:grid-cols-4">
          {[
            ["Current fare", formatFare(route.fareNpr)],
            ["Typical journey", `~${route.durationMinutes} min`],
            ["Confidence", `${route.confidence}%`],
            ["Last checked", formatVerifiedDate(route.lastVerifiedAt)],
          ].map(([label, value]) => (
            <div key={label} className="bg-[var(--surface-strong)] px-5 py-7">
              <p className="text-xs text-[var(--ink-soft)]">{label}</p>
              <p className="mt-2 font-black">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="page-shell section-space grid gap-8 lg:grid-cols-2">
        <article className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7">
          <p className="text-xs font-black tracking-[0.12em] text-[var(--crimson-dark)] uppercase">
            Service notes
          </p>
          <dl className="mt-6 grid gap-5">
            <div className="flex items-start justify-between gap-5 border-b border-[var(--line)] pb-5">
              <dt className="text-sm text-[var(--ink-soft)]">Crowd level</dt>
              <dd className="text-sm font-black">
                {formatCrowdLevel(route.crowdLevel)}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-5 border-b border-[var(--line)] pb-5">
              <dt className="text-sm text-[var(--ink-soft)]">Reported delay</dt>
              <dd className="text-sm font-black">
                {route.delayMinutes > 0
                  ? `~${route.delayMinutes} min`
                  : "No delay reported"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-5">
              <dt className="text-sm text-[var(--ink-soft)]">Road warning</dt>
              <dd className="max-w-xs text-right text-sm font-black">
                {route.roadWarning ?? "No temporary issue reported"}
              </dd>
            </div>
          </dl>
        </article>

        <article className="rounded-2xl border border-[var(--line)] bg-[var(--navy-deep)] p-7 text-white">
          <p className="text-xs font-black tracking-[0.12em] text-red-200 uppercase">
            Verification history
          </p>
          <h2 className="display-type mt-5 text-3xl font-bold">
            Public claims for this route
          </h2>
          <p className="mt-4 text-sm leading-6 text-blue-100/75">
            Chain-addressed records come from the read-only Supabase index.
            Local fixtures are explicitly marked and never presented as Solana
            transactions.
          </p>
          <div className="mt-6 grid gap-3">
            {claimResult.claims.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/[0.06] p-4 text-sm text-blue-50">
                No indexed or demonstration claims for this route yet.
              </p>
            ) : (
              claimResult.claims.slice(0, 3).map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-xl border border-white/10 bg-white/[0.06] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase">
                    <span className="text-red-200">
                      {claimTypeLabels[claim.claimType]}
                    </span>
                    <span className="text-blue-100">{claim.status}</span>
                  </div>
                  <p className="mt-2 font-black">{claim.displayValue}</p>
                  <p className="mt-2 text-xs text-blue-100/70">
                    {shortenWallet(claim.submitterWallet)} ·{" "}
                    {claim.verificationCount}/{claim.requiredVerifications}{" "}
                    voters ·{" "}
                    {claim.chainAddress
                      ? "Indexed Devnet"
                      : "Demonstration only"}
                  </p>
                  {claim.transactionSignature ? (
                    <p className="mt-2 text-xs">
                      <TransactionLink
                        value={claim.transactionSignature}
                        className="font-bold text-white underline underline-offset-4"
                      />
                    </p>
                  ) : claim.chainAddress ? (
                    <p className="mt-2 text-xs">
                      <SolanaAddressLink
                        value={claim.chainAddress}
                        className="font-bold text-white underline underline-offset-4"
                      >
                        View claim account on Explorer
                      </SolanaAddressLink>
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
          <Link
            href="/verify"
            className="mt-6 inline-flex text-sm font-black text-white underline underline-offset-4"
          >
            Review all pending claims →
          </Link>
        </article>
      </section>
    </main>
  );
}
