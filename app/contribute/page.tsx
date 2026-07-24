import type { Metadata } from "next";
import Link from "next/link";

import { ClaimFormWeb } from "@/components/claims/claim-form.web";
import type { LocationOption } from "@/components/maps/location-selector.web";
import { NativeRouteBuilderWeb } from "@/components/native-routes/native-route-builder.web";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { getRoutes } from "@/features/routes/repository";

export const metadata: Metadata = { title: "Contribute" };

export default async function ContributePage({
  searchParams,
}: {
  searchParams: Promise<{
    route?: string;
    mode?: string;
    origin?: string;
    destination?: string;
  }>;
}) {
  const { routes, notice } = await getRoutes();
  const params = await searchParams;
  const requestedRoute = params.route;
  const initialRouteId =
    routes.find((route) => route.id === requestedRoute)?.id ??
    routes[0]?.id ??
    "";
  const nativeMode = params.mode === "native";
  const options = new Map<string, LocationOption>();
  routes.forEach((route) =>
    route.stops.forEach((stop) => {
      const key = stop.name.toLocaleLowerCase("en");
      if (!options.has(key)) {
        options.set(key, {
          id: stop.id,
          label: stop.name,
          placeId: null,
          coordinates: stop.coordinates,
        });
      }
    }),
  );

  return (
    <main id="main-content" className="page-shell section-space">
      <div className="grid gap-10 lg:grid-cols-[0.68fr_1.32fr] lg:items-start">
        <div>
          <p className="eyebrow">Contribute</p>
          <h1 className="display-type mt-5 text-5xl leading-tight font-bold sm:text-6xl">
            Share local route knowledge.
          </h1>
          <p className="mt-5 text-base leading-7 text-[var(--ink-soft)]">
            Report a change to an existing demonstration route, or contribute
            ordered points for a new Native Route. Neither is official travel
            advice.
          </p>
          <div className="mt-6 grid gap-3">
            <Link
              href={`/contribute${requestedRoute ? `?route=${encodeURIComponent(requestedRoute)}` : ""}`}
              aria-current={!nativeMode ? "page" : undefined}
              className={`rounded-xl border p-4 ${
                !nativeMode
                  ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                  : "border-[var(--line)] bg-[var(--surface)]"
              }`}
            >
              <strong className="block">1. Report route change</strong>
              <span className="mt-1 block text-sm opacity-80">
                Keep the audited fare, status, stop, delay, crowd, or road form.
              </span>
            </Link>
            <Link
              href={`/contribute?mode=native&origin=${encodeURIComponent(params.origin ?? "")}&destination=${encodeURIComponent(params.destination ?? "")}`}
              aria-current={nativeMode ? "page" : undefined}
              className={`rounded-xl border p-4 ${
                nativeMode
                  ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                  : "border-[var(--line)] bg-[var(--surface)]"
              }`}
            >
              <strong className="block">2. Add Native Route</strong>
              <span className="mt-1 block text-sm opacity-80">
                Build a walking, cycling, driving, or public-transport
                suggestion.
              </span>
            </Link>
          </div>
          <div className="mt-7">
            <DemoDataWarning />
          </div>
          {notice ? (
            <p className="mt-3 text-xs text-[var(--ink-soft)]">{notice}</p>
          ) : null}
          <div className="mt-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 text-sm leading-6 text-[var(--ink-soft)]">
            <strong className="text-[var(--ink)]">
              Pseudonymous wallet identity.
            </strong>{" "}
            MGM asks for no name, email, phone, password, government ID, or
            personal travel history. The optional one-shot origin shortcut stays
            temporary until you deliberately publish that point as route data.
            Wallet activity is public on Solana.
          </div>
        </div>

        {nativeMode ? (
          <NativeRouteBuilderWeb
            locationOptions={[...options.values()].sort((left, right) =>
              left.label.localeCompare(right.label),
            )}
            initialOrigin={params.origin ?? ""}
            initialDestination={params.destination ?? ""}
          />
        ) : (
          <ClaimFormWeb routes={routes} initialRouteId={initialRouteId} />
        )}
      </div>
    </main>
  );
}
