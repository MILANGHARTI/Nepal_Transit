import type { Metadata } from "next";

import { VerificationBoardWeb } from "@/components/claims/verification-board.web";
import { NativeRouteVerificationBoardWeb } from "@/components/native-routes/native-route-verification-board.web";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { getClaimIndex } from "@/features/claims/repository";
import { getNativeRoutes } from "@/features/native-routes/repository";

export const metadata: Metadata = { title: "Verify claims" };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const [result, nativeResult] = await Promise.all([
    getClaimIndex(),
    getNativeRoutes(),
  ]);
  const createdDemo = (await searchParams).created === "demo";
  return (
    <main id="main-content">
      <section className="border-b border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell py-12 sm:py-16">
          <p className="eyebrow">Community verification</p>
          <h1 className="display-type mt-5 max-w-4xl text-5xl leading-tight font-bold sm:text-6xl">
            Confirm what you know. Challenge what is wrong.
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-[var(--ink-soft)]">
            Reputation-weighted votes are public and pseudonymous. The Solana
            program—not this interface—decides whether an indexed Devnet claim
            can be finalized.
          </p>
        </div>
      </section>
      <section className="page-shell py-8">
        <DemoDataWarning />
        {result.notice ? (
          <p className="mt-3 text-xs text-[var(--ink-soft)]">{result.notice}</p>
        ) : null}
      </section>
      <section className="page-shell pb-16">
        <VerificationBoardWeb
          indexedClaims={result.claims}
          createdDemo={createdDemo}
        />
      </section>
      <section className="border-t border-[var(--line)] bg-[var(--canvas)] py-16">
        <div className="page-shell">
          {nativeResult.notice ? (
            <p className="mb-4 text-xs text-[var(--ink-soft)]">
              {nativeResult.notice}
            </p>
          ) : null}
          <NativeRouteVerificationBoardWeb
            indexedRoutes={nativeResult.routes}
          />
        </div>
      </section>
    </main>
  );
}
