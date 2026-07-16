"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  configuredProgramId,
  MGMClientError,
  normalizeSolanaError,
} from "@mgm/sdk";

import { useDemoProtocol } from "@/components/providers/demo-protocol-provider.web";
import {
  SolanaAddressLink,
  TransactionLink,
} from "@/components/solana/transaction-link";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  finalizeClaimOnDevnet,
  verifyClaimOnDevnet,
} from "@/features/claims/chain.web";
import {
  claimTypeLabels,
  shortenWallet,
  type IndexedClaim,
} from "@/features/claims/model";
import type { VerificationChoice } from "@/features/claims/schema";

const buttonClass =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg px-4 py-3 text-sm font-black transition-colors disabled:cursor-not-allowed disabled:opacity-45";

function mergeClaims(indexed: IndexedClaim[], demoClaims: IndexedClaim[]) {
  const merged = new Map(indexed.map((claim) => [claim.id, claim]));
  for (const claim of demoClaims) merged.set(claim.id, claim);
  return [...merged.values()].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
}

export function VerificationBoardWeb({
  indexedClaims,
  createdDemo,
}: {
  indexedClaims: IndexedClaim[];
  createdDemo: boolean;
}) {
  const demo = useDemoProtocol();
  const wallet = useWallet();
  const { connection } = useConnection();
  const configuredProgramValue = process.env.NEXT_PUBLIC_MGM_PROGRAM_ID?.trim();
  const programId = configuredProgramId(configuredProgramValue);
  const programMisconfigured = Boolean(configuredProgramValue) && !programId;
  const walletAddress = wallet.publicKey?.toBase58() ?? null;
  const claims = useMemo(
    () => mergeClaims(indexedClaims, demo.claims),
    [demo.claims, indexedClaims],
  );
  const pending = claims.filter((claim) => claim.status === "pending");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [signatures, setSignatures] = useState<Record<string, string>>({});

  const act = async (
    claim: IndexedClaim,
    action: VerificationChoice | "finalize",
  ) => {
    if (!walletAddress || !wallet.connected) {
      setErrors((current) => ({
        ...current,
        [claim.id]: "Connect a compatible Solana wallet to continue.",
      }));
      return;
    }
    if (programMisconfigured) {
      setErrors((current) => ({
        ...current,
        [claim.id]:
          "MGM chain mode is disabled because the configured Devnet program ID is invalid.",
      }));
      return;
    }
    setBusy(`${claim.id}:${action}`);
    setErrors((current) => ({ ...current, [claim.id]: "" }));
    try {
      if (!claim.chainAddress) {
        const result =
          action === "finalize"
            ? demo.finalize(claim.id)
            : demo.verify(claim.id, walletAddress, action);
        if (!result.ok) {
          setErrors((current) => ({
            ...current,
            [claim.id]: result.message,
          }));
        }
        return;
      }
      if (!programId) {
        throw new MGMClientError("chain-unavailable");
      }
      const signature =
        action === "finalize"
          ? await finalizeClaimOnDevnet({
              connection,
              wallet,
              programId,
              claimAddress: claim.chainAddress,
            })
          : await verifyClaimOnDevnet({
              connection,
              wallet,
              programId,
              claimAddress: claim.chainAddress,
              choice: action,
            });
      setSignatures((current) => ({ ...current, [claim.id]: signature }));
    } catch (cause) {
      const message = normalizeSolanaError(cause).message;
      setErrors((current) => ({ ...current, [claim.id]: message }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      {createdDemo ? (
        <div className="mb-6 rounded-xl border border-emerald-300 bg-[var(--green-soft)] p-4 text-sm text-emerald-950">
          <strong>Local demonstration claim added.</strong> It exists only in
          this tab, has no transaction signature, and resets on reload.
        </div>
      ) : null}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ink-soft)]">
          {pending.length} pending {pending.length === 1 ? "claim" : "claims"}
        </p>
        <p className="text-xs font-bold text-[var(--ink-soft)]">
          One vote per wallet · Self-verification blocked · 3 voters minimum
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-8 text-center">
          <h2 className="text-xl font-black">No pending claims.</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Submit a route update to start a verification round.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {pending.map((claim) => {
            const ownClaim = claim.submitterWallet === walletAddress;
            const alreadyVoted = claim.verifications.some(
              (verification) => verification.wallet === walletAddress,
            );
            const canFinalize =
              claim.verificationCount >= claim.requiredVerifications;
            const isBusy = busy?.startsWith(`${claim.id}:`) ?? false;
            const transactionSignature = signatures[claim.id];
            return (
              <article
                key={claim.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 shadow-[0_12px_35px_rgb(16_35_63_/_6%)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge tone={claim.chainAddress ? "green" : "amber"}>
                    {claim.chainAddress
                      ? "Indexed Devnet claim"
                      : "Local demonstration"}
                  </StatusBadge>
                  <span className="text-xs font-black tracking-[0.1em] text-[var(--ink-soft)] uppercase">
                    {claim.verificationCount}/{claim.requiredVerifications}{" "}
                    voters
                  </span>
                </div>
                <Link
                  href={`/routes/${claim.routeId}`}
                  className="mt-5 block text-sm font-bold text-[var(--crimson-dark)] hover:underline"
                >
                  {claim.routeName}
                </Link>
                <h2 className="mt-2 text-2xl font-black">
                  {claimTypeLabels[claim.claimType]}
                </h2>
                <p className="mt-2 text-lg font-bold text-[var(--navy)]">
                  {claim.displayValue}
                </p>
                {claim.chainAddress ? (
                  <p className="mt-2 text-xs">
                    <SolanaAddressLink value={claim.chainAddress}>
                      View claim account on Explorer
                    </SolanaAddressLink>
                  </p>
                ) : null}
                {claim.note ? (
                  <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                    {claim.note}
                  </p>
                ) : null}

                <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-[var(--canvas)] p-3">
                    <dt className="text-xs text-[var(--ink-soft)]">
                      Submitter
                    </dt>
                    <dd className="mt-1 font-black">
                      {shortenWallet(claim.submitterWallet)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[var(--canvas)] p-3">
                    <dt className="text-xs text-[var(--ink-soft)]">
                      Reputation
                    </dt>
                    <dd className="mt-1 font-black">
                      {claim.submitterReputation}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[var(--green-soft)] p-3">
                    <dt className="text-xs text-[var(--green)]">
                      Confirm weight
                    </dt>
                    <dd className="mt-1 font-black text-[var(--green)]">
                      {claim.confirmationWeight}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-red-50 p-3">
                    <dt className="text-xs text-red-700">Challenge weight</dt>
                    <dd className="mt-1 font-black text-red-800">
                      {claim.challengeWeight}
                    </dd>
                  </div>
                </dl>

                {ownClaim ? (
                  <p className="mt-5 rounded-lg bg-[var(--amber-soft)] p-3 text-xs font-bold text-amber-900">
                    This connected wallet submitted the claim and cannot vote.
                  </p>
                ) : alreadyVoted ? (
                  <p className="mt-5 rounded-lg bg-[var(--green-soft)] p-3 text-xs font-bold text-emerald-900">
                    This connected wallet has already voted.
                  </p>
                ) : null}

                {errors[claim.id] ? (
                  <p
                    role="alert"
                    className="mt-5 rounded-lg bg-red-50 p-3 text-xs text-red-800"
                  >
                    {errors[claim.id]}
                  </p>
                ) : null}
                {transactionSignature ? (
                  <p className="mt-5 rounded-lg bg-[var(--green-soft)] p-3 text-xs">
                    Confirmed. <TransactionLink value={transactionSignature} />
                    <span className="mt-1 block text-[var(--ink-soft)]">
                      The public view updates after server-side indexing.
                    </span>
                  </p>
                ) : null}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={isBusy || ownClaim || alreadyVoted}
                    onClick={() => void act(claim, "confirm")}
                    className={`${buttonClass} bg-[var(--green)] text-white hover:bg-emerald-800`}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || ownClaim || alreadyVoted}
                    onClick={() => void act(claim, "challenge")}
                    className={`${buttonClass} border border-[var(--crimson)] text-[var(--crimson-dark)] hover:bg-red-50`}
                  >
                    Challenge
                  </button>
                </div>
                {canFinalize ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void act(claim, "finalize")}
                    className={`${buttonClass} mt-3 w-full bg-[var(--navy)] text-white hover:bg-[var(--navy-deep)]`}
                  >
                    Finalize by protocol rules
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
