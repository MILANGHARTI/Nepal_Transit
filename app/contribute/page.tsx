import type { Metadata } from "next";

import { ClaimFormWeb } from "@/components/claims/claim-form.web";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { getRoutes } from "@/features/routes/repository";

export const metadata: Metadata = { title: "Contribute" };

export default async function ContributePage({
  searchParams,
}: {
  searchParams: Promise<{ route?: string }>;
}) {
  const { routes, notice } = await getRoutes();
  const requestedRoute = (await searchParams).route;
  const initialRouteId =
    routes.find((route) => route.id === requestedRoute)?.id ??
    routes[0]?.id ??
    "";

  return (
    <main id="main-content" className="page-shell section-space">
      <div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div>
          <p className="eyebrow">Contribute</p>
          <h1 className="display-type mt-5 text-5xl leading-tight font-bold sm:text-6xl">
            Share what changed on the route.
          </h1>
          <p className="mt-5 text-base leading-7 text-[var(--ink-soft)]">
            Choose a demonstration route, validate one transportation update,
            review the public payload, then sign on Devnet when chain mode is
            available.
          </p>
          <div className="mt-7">
            <DemoDataWarning />
          </div>
          {notice ? (
            <p className="mt-3 text-xs text-[var(--ink-soft)]">{notice}</p>
          ) : null}
          <div className="mt-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 text-sm leading-6 text-[var(--ink-soft)]">
            <strong className="text-[var(--ink)]">Wallet identity only.</strong>{" "}
            MGM asks for no name, email, phone number, password, or government
            ID. Wallet activity remains publicly visible on Solana.
          </div>
        </div>
        <ClaimFormWeb routes={routes} initialRouteId={initialRouteId} />
      </div>
    </main>
  );
}
