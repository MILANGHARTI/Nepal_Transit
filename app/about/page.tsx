import type { Metadata } from "next";

import { DemoDataWarning } from "@/components/ui/demo-data-warning";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <main id="main-content">
      <section className="page-shell section-space">
        <p className="eyebrow">Project charter</p>
        <h1 className="display-type mt-6 max-w-4xl text-5xl leading-[1.02] font-bold sm:text-7xl">
          Transportation knowledge should be public, recent, and accountable.
        </h1>
        <p className="mt-7 max-w-3xl text-lg leading-8 text-[var(--ink-soft)]">
          MGM is a public-interest hackathon project for Nepal. It gives
          commuters a way to browse transit information freely, then lets
          browser-wallet holders submit and verify updates without creating a
          conventional personal account.
        </p>
      </section>
      <section className="border-y border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell section-space grid gap-8 md:grid-cols-3">
          {[
            ["Public first", "Route browsing works without a wallet or login."],
            [
              "Pseudonymous",
              "Wallets identify contributions; MGM does not claim full anonymity.",
            ],
            [
              "Devnet only",
              "The MVP has no custom token, mainnet rewards, or monetary promise.",
            ],
          ].map(([title, description]) => (
            <article key={title}>
              <h2 className="text-xl font-black">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="page-shell section-space grid gap-10 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="display-type text-4xl font-bold">Clear boundaries</h2>
          <p className="mt-5 leading-7 text-[var(--ink-soft)]">
            Maps, route geometry, photos, search, and personal travel history do
            not belong on-chain. Solana is reserved for bounded claims,
            verifications, finalized outcomes, reputation, and transparent
            history.
          </p>
        </div>
        <DemoDataWarning />
      </section>
      <section className="border-y border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell section-space">
          <p className="eyebrow">How the layers work</p>
          <h2 className="display-type mt-5 text-4xl font-bold">
            A map, a community record, and a bounded trust layer.
          </h2>
          <div className="mt-9 grid gap-5 md:grid-cols-2">
            {[
              [
                "Google Maps (optional)",
                "Provides streets, a visual map background, and place search when a restricted browser key is configured. Google does not verify MGM Native Routes.",
              ],
              [
                "MGM",
                "Stores contributor-reviewed community routes, ordered waypoints, transportation details, local tips, and comments. Native Routes are community contributions—not official routes.",
              ],
              [
                "Solana Devnet",
                "Stores route-proposal hashes, independent verification, final status, bounded reputation, and an immutable trust history. Geometry and comments never go on-chain.",
              ],
              [
                "Supabase",
                "Stores searchable route data, MGM geometry, comments, reactions, and a trusted index of confirmed chain data. Browser access to trust fields is read-only.",
              ],
            ].map(([title, description]) => (
              <article
                key={title}
                className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-6"
              >
                <h3 className="text-xl font-black">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="page-shell section-space">
        <h2 className="display-type text-4xl font-bold">Important limits</h2>
        <ul className="mt-6 grid gap-3 text-sm leading-6 text-[var(--ink-soft)] md:grid-cols-2">
          {[
            "MGM is not an official transportation authority.",
            "Wallets are pseudonymous, not fully anonymous.",
            "The map is not live GPS tracking and MGM collects no personal travel history.",
            "Demonstration routes are not authoritative travel advice.",
            "Community popularity never replaces independent verification.",
            "Adding or moving a waypoint is free and never requests a wallet signature.",
          ].map((item) => (
            <li
              key={item}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
