import type { Metadata } from "next";

import { ContributorProfileWeb } from "@/components/reputation/contributor-profile.web";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { getClaimIndex } from "@/features/claims/repository";

export const metadata: Metadata = { title: "Contributor profile" };

export default async function ProfilePage() {
  const result = await getClaimIndex();
  return (
    <main id="main-content" className="page-shell section-space">
      <div className="max-w-4xl">
        <p className="eyebrow">Contributor profile</p>
        <h1 className="display-type mt-5 text-5xl leading-tight font-bold sm:text-6xl">
          A public record without a personal profile.
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-7 text-[var(--ink-soft)]">
          View reputation, claim outcomes, and verification accuracy for the
          connected wallet. MGM does not collect a personal account profile.
        </p>
      </div>
      <div className="mt-8">
        <DemoDataWarning />
        {result.notice ? (
          <p className="mt-3 text-xs text-[var(--ink-soft)]">{result.notice}</p>
        ) : null}
      </div>
      <div className="mt-8">
        <ContributorProfileWeb
          indexedProfiles={result.profiles}
          indexedClaims={result.claims}
        />
      </div>
    </main>
  );
}
