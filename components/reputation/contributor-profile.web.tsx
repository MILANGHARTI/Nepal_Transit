"use client";

import { useQuery } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { useMemo } from "react";

import {
  assertDevnetConnection,
  configuredProgramId,
  decodeContributorProfile,
  deriveProfilePda,
  STARTING_REPUTATION,
} from "@mgm/sdk";

import { useDemoProtocol } from "@/components/providers/demo-protocol-provider.web";
import {
  SolanaAddressLink,
  TransactionLink,
} from "@/components/solana/transaction-link";
import { StatusBadge } from "@/components/ui/status-badge";
import { WalletButtonWeb } from "@/components/wallet/wallet-button.web";
import {
  claimTypeLabels,
  shortenWallet,
  type IndexedClaim,
  type IndexedProfile,
} from "@/features/claims/model";

function mergeClaims(indexed: IndexedClaim[], demo: IndexedClaim[]) {
  const values = new Map(indexed.map((claim) => [claim.id, claim]));
  for (const claim of demo) values.set(claim.id, claim);
  return [...values.values()];
}

export function ContributorProfileWeb({
  indexedProfiles,
  indexedClaims,
}: {
  indexedProfiles: IndexedProfile[];
  indexedClaims: IndexedClaim[];
}) {
  const wallet = useWallet();
  const { connection } = useConnection();
  const demo = useDemoProtocol();
  const walletAddress = wallet.publicKey?.toBase58() ?? null;
  const programId = configuredProgramId(process.env.NEXT_PUBLIC_MGM_PROGRAM_ID);
  const chainProfile = useQuery({
    queryKey: ["mgm-profile", programId?.toBase58(), walletAddress],
    enabled: Boolean(programId && wallet.publicKey),
    queryFn: async () => {
      if (!programId || !wallet.publicKey) return null;
      await assertDevnetConnection(connection);
      const [address] = deriveProfilePda(wallet.publicKey, programId);
      const account = await connection.getAccountInfo(address, "confirmed");
      if (!account) return null;
      const data = decodeContributorProfile(new Uint8Array(account.data));
      return {
        wallet: data.wallet.toBase58(),
        chainAddress: address.toBase58(),
        reputationScore: data.reputationScore,
        submittedClaims: data.submittedClaimCount.toString(),
        acceptedClaims: data.acceptedClaimCount.toString(),
        rejectedClaims: data.rejectedClaimCount.toString(),
        correctVerifications: data.correctVerificationCount.toString(),
        incorrectVerifications: data.incorrectVerificationCount.toString(),
        updatedAt: new Date().toISOString(),
      } satisfies IndexedProfile;
    },
  });
  const profile = useMemo(() => {
    if (!walletAddress) return null;
    return (
      chainProfile.data ??
      indexedProfiles.find((candidate) => candidate.wallet === walletAddress) ??
      demo.profiles.find((candidate) => candidate.wallet === walletAddress) ?? {
        wallet: walletAddress,
        chainAddress: null,
        reputationScore: STARTING_REPUTATION,
        submittedClaims: "0",
        acceptedClaims: "0",
        rejectedClaims: "0",
        correctVerifications: "0",
        incorrectVerifications: "0",
        updatedAt: new Date().toISOString(),
      }
    );
  }, [chainProfile.data, demo.profiles, indexedProfiles, walletAddress]);
  const history = useMemo(() => {
    if (!walletAddress) return [];
    return mergeClaims(indexedClaims, demo.claims)
      .filter(
        (claim) =>
          claim.submitterWallet === walletAddress ||
          claim.verifications.some(
            (verification) => verification.wallet === walletAddress,
          ),
      )
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }, [demo.claims, indexedClaims, walletAddress]);

  if (!walletAddress || !profile) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-8 text-center">
        <h2 className="display-type text-3xl font-bold">
          Connect a wallet to view its public record.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[var(--ink-soft)]">
          No name, email, phone number, password, or government identity is
          required. A wallet address is the only contributor identity.
        </p>
        <div className="mx-auto mt-6 w-fit">
          <WalletButtonWeb />
        </div>
      </div>
    );
  }

  const source = chainProfile.data
    ? "Live Devnet account"
    : indexedProfiles.some((candidate) => candidate.wallet === walletAddress)
      ? "Supabase chain index"
      : "Local demonstration profile";
  const metrics = [
    ["Reputation", profile.reputationScore],
    ["Submitted claims", profile.submittedClaims],
    ["Accepted claims", profile.acceptedClaims],
    ["Rejected claims", profile.rejectedClaims],
    ["Correct verifications", profile.correctVerifications],
    ["Incorrect verifications", profile.incorrectVerifications],
  ] as const;

  return (
    <div className="grid gap-8">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <StatusBadge tone={chainProfile.data ? "green" : "amber"}>
              {source}
            </StatusBadge>
            <h2 className="display-type mt-5 text-4xl font-bold">
              {shortenWallet(profile.wallet)}
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              Pseudonymous by default. Wallet activity remains public on Solana.
            </p>
          </div>
          <p className="text-sm">
            <SolanaAddressLink value={profile.chainAddress ?? profile.wallet} />
          </p>
        </div>
        {chainProfile.isError ? (
          <p
            role="alert"
            className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800"
          >
            The Devnet profile could not be read. Indexed or local data is shown
            when available.
          </p>
        ) : null}
        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--line)] lg:grid-cols-3">
          {metrics.map(([label, value]) => (
            <div key={label} className="bg-[var(--surface)] p-5">
              <dt className="text-xs text-[var(--ink-soft)]">{label}</dt>
              <dd className="mt-2 text-2xl font-black">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Contribution history</p>
            <h2 className="display-type mt-4 text-3xl font-bold">
              Claims and votes
            </h2>
          </div>
          <Link
            href="/contribute"
            className="text-sm font-black text-[var(--crimson-dark)] hover:underline"
          >
            Submit an update →
          </Link>
        </div>
        {history.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[var(--line)] p-7 text-sm text-[var(--ink-soft)]">
            No indexed or in-memory contributions were found for this wallet.
          </div>
        ) : (
          <div className="mt-6 grid gap-3">
            {history.map((claim) => {
              const submitted = claim.submitterWallet === walletAddress;
              return (
                <article
                  key={claim.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-xs font-black tracking-[0.1em] text-[var(--ink-soft)] uppercase">
                      {submitted ? "Submitted" : "Verified"} · {claim.status}
                    </p>
                    <h3 className="mt-2 font-black">
                      {claimTypeLabels[claim.claimType]} · {claim.displayValue}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--ink-soft)]">
                      {claim.routeName} ·{" "}
                      {claim.isDemo ? "Demonstration data" : "Indexed data"}
                    </p>
                  </div>
                  <div className="text-sm">
                    {claim.transactionSignature ? (
                      <TransactionLink value={claim.transactionSignature} />
                    ) : claim.chainAddress ? (
                      <SolanaAddressLink value={claim.chainAddress}>
                        View claim account on Explorer
                      </SolanaAddressLink>
                    ) : (
                      <span className="font-bold text-[var(--ink-soft)]">
                        No transaction signature
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
