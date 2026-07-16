import type { Metadata } from "next";
import Link from "next/link";

import { RouteMap } from "@/components/maps/route-map.web";
import { RouteCard } from "@/components/routes/route-card";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { getRoutes } from "@/features/routes/repository";
import { filterRoutes, parseRouteSearch } from "@/features/routes/search";

export const metadata: Metadata = { title: "Explore routes" };

type ExplorePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const search = parseRouteSearch({
    origin: firstValue(params.origin),
    destination: firstValue(params.destination),
  });
  const routeResult = await getRoutes();
  const routes = filterRoutes(routeResult.routes, search);
  const hasSearch = Boolean(search.origin || search.destination);

  return (
    <main id="main-content">
      <section className="border-b border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell py-12 sm:py-16">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow">Route explorer</p>
              <h1 className="display-type mt-5 text-5xl font-bold sm:text-6xl">
                Find a clearer way across the city.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--ink-soft)]">
                Search the three Kathmandu Valley demonstration routes. No
                wallet or personal account is required to browse.
              </p>
            </div>
            <p className="text-sm font-bold text-[var(--ink-soft)]">
              Data source:{" "}
              {routeResult.source === "supabase"
                ? "Supabase"
                : "local fixtures"}
            </p>
          </div>

          <form
            action="/explore"
            className="mt-9 grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4 sm:grid-cols-[1fr_1fr_auto] sm:p-5"
          >
            <label className="grid gap-2 text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase">
              Origin
              <input
                name="origin"
                defaultValue={search.origin}
                placeholder="e.g. Ratnapark"
                maxLength={80}
                className="min-h-12 rounded-lg border border-[var(--line)] bg-white px-4 text-base font-medium tracking-normal text-[var(--ink)] normal-case placeholder:font-normal focus:border-[var(--navy)] focus:outline-none"
              />
            </label>
            <label className="grid gap-2 text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase">
              Destination
              <input
                name="destination"
                defaultValue={search.destination}
                placeholder="e.g. Koteshwor"
                maxLength={80}
                className="min-h-12 rounded-lg border border-[var(--line)] bg-white px-4 text-base font-medium tracking-normal text-[var(--ink)] normal-case placeholder:font-normal focus:border-[var(--navy)] focus:outline-none"
              />
            </label>
            <button className="min-h-12 self-end rounded-lg bg-[var(--crimson)] px-6 text-sm font-black text-white hover:bg-[var(--crimson-dark)]">
              Search routes
            </button>
          </form>
          {routeResult.notice ? (
            <p className="mt-3 text-xs text-[var(--ink-soft)]">
              {routeResult.notice}
            </p>
          ) : null}
        </div>
      </section>

      <section className="page-shell py-10 sm:py-14">
        <DemoDataWarning />
        <div className="mt-8 grid gap-8 xl:grid-cols-[0.92fr_1.08fr]">
          <div>
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-black">
                {routes.length} {routes.length === 1 ? "route" : "routes"} found
              </h2>
              {hasSearch ? (
                <Link
                  href="/explore"
                  className="text-sm font-bold text-[var(--crimson)] hover:underline"
                >
                  Clear search
                </Link>
              ) : null}
            </div>
            {routes.length > 0 ? (
              <div className="grid gap-5">
                {routes.map((route) => (
                  <RouteCard key={route.id} route={route} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center">
                <p className="text-lg font-black">No demo routes match.</p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                  Try a stop such as Ratnapark, Kalanki, Jawalakhel, or
                  Baneshwor.
                </p>
              </div>
            )}
          </div>
          <div className="xl:sticky xl:top-24 xl:self-start">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">Interactive route map</h2>
                <p className="mt-1 text-xs text-[var(--ink-soft)]">
                  Pan, zoom, and select a numbered stop.
                </p>
              </div>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                MapLibre · demo geometry
              </span>
            </div>
            {routes.length > 0 ? (
              <RouteMap routes={routes} label="Map of matching demo routes" />
            ) : (
              <div className="grid min-h-[24rem] place-items-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink-soft)]">
                No matching geometry to display.
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
