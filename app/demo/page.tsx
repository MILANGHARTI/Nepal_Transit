import type { Metadata } from "next";

import { DevnetClientStatusWeb } from "@/components/solana/devnet-client-status.web";
import { ButtonLink } from "@/components/ui/button-link";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";

export const metadata: Metadata = { title: "Demo" };

export default function DemoPage() {
  return (
    <main id="main-content">
      <section className="section-space">
        <div className="page-shell">
          <p className="eyebrow">Three-minute demo</p>
          <h1 className="display-type mt-4 max-w-3xl text-5xl leading-[0.98] font-bold sm:text-6xl">
            Browse, contribute, verify, and inspect trust in three minutes.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--ink-soft)]">
            The complete product flow is implemented. With no program ID, the
            wallet-backed actions run as a clearly labeled in-memory demo. With
            a deployed MGM program ID, the same actions build and confirm real
            Solana Devnet transactions.
          </p>

          <div className="mt-8">
            <DemoDataWarning />
          </div>

          <div className="mt-8">
            <DevnetClientStatusWeb />
          </div>

          <section className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
            <h2 className="text-xl font-bold">Three-minute walkthrough</h2>
            <ol className="mt-4 grid gap-4 text-[var(--ink-soft)] sm:grid-cols-3">
              <li>
                <strong className="block text-[var(--ink)]">1. Browse</strong>
                Follow the Satdobato road path and read its ordered text
                guidance without a wallet.
              </li>
              <li>
                <strong className="block text-[var(--ink)]">
                  2. Contribute
                </strong>
                Add and classify map waypoints, then review the off-chain
                payload before one final publication.
              </li>
              <li>
                <strong className="block text-[var(--ink)]">3. Verify</strong>
                Confirm or challenge with independent wallets, then inspect the
                profile and Explorer evidence.
              </li>
            </ol>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/explore">Start with route browsing</ButtonLink>
              <ButtonLink href="/contribute" variant="secondary">
                Open contribution flow
              </ButtonLink>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
