"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { configuredProgramId, normalizeSolanaError } from "@mgm/sdk";

import { useNativeRouteDemo } from "@/components/providers/native-route-demo-provider.web";
import { TransactionLink } from "@/components/solana/transaction-link";
import { StatusBadge } from "@/components/ui/status-badge";
import { useMgmWalletStatus } from "@/components/wallet/wallet-provider.web";
import { shortenWallet } from "@/features/claims/model";
import {
  finalizeNativeRouteOnDevnet,
  verifyNativeRouteOnDevnet,
} from "@/features/native-routes/chain.web";
import {
  travelModeIcons,
  travelModeLabels,
  type NativeRoute,
} from "@/features/native-routes/model";

import { NativeRouteVerificationPreviewWeb } from "./native-route-verification-preview.web";

function mergeRoutes(indexed: NativeRoute[], demo: NativeRoute[]) {
  const merged = new Map(indexed.map((route) => [route.id, route]));
  demo.forEach((route) => merged.set(route.id, route));
  return [...merged.values()].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
}

export function NativeRouteVerificationBoardWeb({
  indexedRoutes,
}: {
  indexedRoutes: NativeRoute[];
}) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { networkStatus } = useMgmWalletStatus();
  const demo = useNativeRouteDemo();
  const configuredProgramValue = process.env.NEXT_PUBLIC_MGM_PROGRAM_ID?.trim();
  const programId = configuredProgramId(configuredProgramValue);
  const programMisconfigured = Boolean(configuredProgramValue) && !programId;
  const walletAddress = wallet.publicKey?.toBase58() ?? null;
  const routes = useMemo(
    () => mergeRoutes(indexedRoutes, demo.routes),
    [demo.routes, indexedRoutes],
  );
  const pending = routes.filter((route) => route.status === "pending");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [signatures, setSignatures] = useState<Record<string, string>>({});
  const [completedActions, setCompletedActions] = useState<
    Record<string, "confirm" | "challenge" | "finalize">
  >({});

  const act = async (
    route: NativeRoute,
    action: "confirm" | "challenge" | "finalize",
  ) => {
    if (!wallet.connected || !walletAddress) {
      setErrors((current) => ({
        ...current,
        [route.id]: "Connect a compatible Solana wallet to continue.",
      }));
      return;
    }
    if (programMisconfigured) {
      setErrors((current) => ({
        ...current,
        [route.id]:
          "MGM chain mode is disabled because the configured Devnet program ID is invalid.",
      }));
      return;
    }
    if (route.chainProposalAddress && networkStatus !== "devnet") {
      setErrors((current) => ({
        ...current,
        [route.id]: "Wait until the wallet control confirms Solana Devnet.",
      }));
      return;
    }
    setBusy(`${route.id}:${action}`);
    setErrors((current) => ({ ...current, [route.id]: "" }));
    try {
      if (!route.chainProposalAddress) {
        const result =
          action === "finalize"
            ? demo.finalize(route.id)
            : demo.verify(route.id, walletAddress, action);
        if (!result.ok) {
          setErrors((current) => ({
            ...current,
            [route.id]: result.message,
          }));
        }
        return;
      }
      if (!programId) {
        throw new Error("MGM chain mode is unavailable.");
      }
      const signature =
        action === "finalize"
          ? await finalizeNativeRouteOnDevnet({
              connection,
              wallet,
              programId,
              proposalAddress: route.chainProposalAddress,
            })
          : await verifyNativeRouteOnDevnet({
              connection,
              wallet,
              programId,
              proposalAddress: route.chainProposalAddress,
              choice: action,
            });
      setSignatures((current) => ({ ...current, [route.id]: signature }));
      setCompletedActions((current) => ({
        ...current,
        [route.id]: action,
      }));
    } catch (cause) {
      setErrors((current) => ({
        ...current,
        [route.id]: normalizeSolanaError(cause).message,
      }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section
      id="native-routes"
      aria-labelledby="native-route-proposals-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Native Route proposals</p>
          <h2
            id="native-route-proposals-heading"
            className="mt-4 text-3xl font-black"
          >
            Verify contributor-selected routes
          </h2>
        </div>
        <p className="text-xs font-bold text-[var(--ink-soft)]">
          One vote per wallet · self-verification blocked · 3 voters minimum
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-8 text-center">
          <h3 className="text-xl font-black">No pending Native Routes.</h3>
          <Link
            href="/contribute?mode=native"
            className="mt-4 inline-flex text-sm font-black text-[var(--crimson-dark)] underline underline-offset-4"
          >
            Add a community suggestion
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {pending.map((route) => {
            const ownRoute = route.submitterWallet === walletAddress;
            const alreadyVoted =
              route.verifications.some(
                (verification) => verification.wallet === walletAddress,
              ) ||
              ["confirm", "challenge"].includes(
                completedActions[route.id] ?? "",
              );
            const totalVotes = route.confirmationCount + route.challengeCount;
            const canFinalize = totalVotes >= 3;
            const isBusy = busy !== null;
            const signature = signatures[route.id];
            const finalized = completedActions[route.id] === "finalize";
            return (
              <article
                key={route.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 shadow-[0_12px_35px_rgb(16_35_63_/_6%)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge
                    tone={route.chainProposalAddress ? "green" : "amber"}
                  >
                    {route.chainProposalAddress
                      ? "Indexed Devnet proposal"
                      : "Local demonstration"}
                  </StatusBadge>
                  <span className="text-xs font-black tracking-[0.1em] text-[var(--ink-soft)] uppercase">
                    Pending · {travelModeIcons[route.travelMode]}{" "}
                    {travelModeLabels[route.travelMode]}
                  </span>
                </div>
                <h3 className="mt-5 text-2xl font-black">
                  {route.origin.label} → {route.destination.label}
                </h3>
                <p className="mt-2 text-sm text-[var(--ink-soft)]">
                  {route.estimatedDurationMinutes} min · NPR{" "}
                  {route.estimatedCostNpr} · {route.routePoints.length} points
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-[var(--canvas)] p-3">
                    <dt className="text-xs text-[var(--ink-soft)]">
                      Submitter
                    </dt>
                    <dd className="mt-1 font-black">
                      {shortenWallet(route.submitterWallet)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[var(--canvas)] p-3">
                    <dt className="text-xs text-[var(--ink-soft)]">
                      Reputation
                    </dt>
                    <dd className="mt-1 font-black">
                      {route.submitterReputation}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[var(--green-soft)] p-3">
                    <dt className="text-xs text-[var(--green)]">
                      Confirmations
                    </dt>
                    <dd className="mt-1 font-black text-[var(--green)]">
                      {route.confirmationCount}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-red-50 p-3">
                    <dt className="text-xs text-red-700">Challenges</dt>
                    <dd className="mt-1 font-black text-red-800">
                      {route.challengeCount}
                    </dd>
                  </div>
                </dl>

                <details className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                  <summary className="cursor-pointer text-sm font-black text-[var(--navy)]">
                    Review complete route context
                  </summary>
                  <NativeRouteVerificationPreviewWeb route={route} />
                </details>

                {ownRoute ? (
                  <p className="mt-5 rounded-lg bg-[var(--amber-soft)] p-3 text-xs font-bold text-amber-900">
                    This connected wallet submitted the route and cannot vote.
                  </p>
                ) : alreadyVoted ? (
                  <p className="mt-5 rounded-lg bg-[var(--green-soft)] p-3 text-xs font-bold text-emerald-900">
                    This connected wallet has already voted.
                  </p>
                ) : null}

                {errors[route.id] ? (
                  <p
                    role="alert"
                    className="mt-5 rounded-lg bg-red-50 p-3 text-xs text-red-800"
                  >
                    {errors[route.id]}
                  </p>
                ) : null}
                {signature ? (
                  <p className="mt-5 rounded-lg bg-[var(--green-soft)] p-3 text-xs text-emerald-950">
                    Confirmed on Devnet. <TransactionLink value={signature} />
                    <span className="mt-1 block text-[var(--ink-soft)]">
                      Counts update after trusted server-side indexing.
                    </span>
                  </p>
                ) : null}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={isBusy || ownRoute || alreadyVoted}
                    onClick={() => void act(route, "confirm")}
                    className="min-h-11 flex-1 rounded-lg bg-[var(--green)] px-4 text-sm font-black text-white disabled:opacity-45"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || ownRoute || alreadyVoted}
                    onClick={() => void act(route, "challenge")}
                    className="min-h-11 flex-1 rounded-lg border border-[var(--crimson)] px-4 text-sm font-black text-[var(--crimson-dark)] disabled:opacity-45"
                  >
                    Challenge
                  </button>
                </div>
                <button
                  type="button"
                  disabled={isBusy || !canFinalize || finalized}
                  onClick={() => void act(route, "finalize")}
                  className="mt-3 min-h-11 w-full rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white disabled:opacity-45"
                >
                  {finalized
                    ? "Finalization confirmed on Devnet"
                    : canFinalize
                      ? "Finalize by protocol rules"
                      : `Finalize after ${3 - totalVotes} more voter${3 - totalVotes === 1 ? "" : "s"}`}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
