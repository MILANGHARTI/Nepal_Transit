"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { configuredProgramId, normalizeSolanaError } from "@mgm/sdk";

import { useDemoProtocol } from "@/components/providers/demo-protocol-provider.web";
import { TransactionLink } from "@/components/solana/transaction-link";
import { useMgmWalletStatus } from "@/components/wallet/wallet-provider.web";
import { submitClaimOnDevnet } from "@/features/claims/chain.web";
import { claimTypeLabels, shortenWallet } from "@/features/claims/model";
import {
  claimFormSchema,
  type ClaimFormInput,
  type ClaimType,
  type ValidClaimForm,
} from "@/features/claims/schema";
import { claimDisplayValue } from "@/lib/hashing/claim";
import type { Route } from "@/features/routes/schema";

const inputClass =
  "mt-2 min-h-12 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--navy)]";
const actionClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-3 text-sm font-black transition-colors disabled:cursor-not-allowed disabled:opacity-50";

function valuePrompt(type: ClaimType) {
  switch (type) {
    case "fareChange":
      return { label: "New fare (NPR)", kind: "number" as const };
    case "delayEstimate":
      return { label: "Estimated delay (minutes)", kind: "number" as const };
    case "stopChange":
      return { label: "Stop name", kind: "text" as const };
    case "roadIssue":
      return { label: "Temporary road issue", kind: "text" as const };
    case "routeStatus":
      return { label: "Route status", kind: "routeStatus" as const };
    case "crowdLevel":
      return { label: "Crowd level", kind: "crowdLevel" as const };
  }
}

export function ClaimFormWeb({
  routes,
  initialRouteId,
}: {
  routes: Route[];
  initialRouteId: string;
}) {
  const router = useRouter();
  const { connection } = useConnection();
  const wallet = useWallet();
  const { networkStatus } = useMgmWalletStatus();
  const demo = useDemoProtocol();
  const configuredProgramValue = process.env.NEXT_PUBLIC_MGM_PROGRAM_ID?.trim();
  const programId = configuredProgramId(configuredProgramValue);
  const programMisconfigured = Boolean(configuredProgramValue) && !programId;
  const chainMode = programId !== null;
  const [review, setReview] = useState<ValidClaimForm | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const form = useForm<ClaimFormInput, unknown, ValidClaimForm>({
    resolver: zodResolver(claimFormSchema),
    defaultValues: {
      routeId: initialRouteId,
      claimType: "fareChange",
      value: "",
      note: "",
    },
  });
  const claimType = useWatch({ control: form.control, name: "claimType" });
  const prompt = valuePrompt(claimType);
  const route = useMemo(
    () => routes.find((candidate) => candidate.id === review?.routeId),
    [review?.routeId, routes],
  );

  const beginReview = form.handleSubmit((input) => {
    setError(null);
    setSignature(null);
    setReview(input);
  });

  const submitReviewed = async () => {
    if (!review || !route) return;
    if (programMisconfigured) {
      setError(
        "MGM chain mode is disabled because the configured Devnet program ID is invalid.",
      );
      return;
    }
    if (!wallet.publicKey || !wallet.connected) {
      setError("Connect a compatible Solana wallet before submitting.");
      return;
    }
    if (chainMode && networkStatus !== "devnet") {
      setError("Wait until the wallet control confirms Solana Devnet.");
      return;
    }

    setSending(true);
    setError(null);
    try {
      if (!programId) {
        const profile = demo.profiles.find(
          (candidate) => candidate.wallet === wallet.publicKey?.toBase58(),
        );
        const result = demo.submit({
          id: `demo-local-${crypto.randomUUID()}`,
          chainAddress: null,
          routeId: route.id,
          routeName: route.name,
          claimType: review.claimType,
          displayValue: claimDisplayValue(review),
          note: review.note,
          submitterWallet: wallet.publicKey.toBase58(),
          submitterReputation: profile?.reputationScore ?? 100,
          status: "pending",
          confirmationWeight: 0,
          challengeWeight: 0,
          verificationCount: 0,
          requiredVerifications: 3,
          transactionSignature: null,
          isDemo: true,
          createdAt: new Date().toISOString(),
          verifications: [],
        });
        if (!result.ok) {
          setError(result.message);
          return;
        }
        router.push("/verify?created=demo");
        return;
      }

      const result = await submitClaimOnDevnet({
        connection,
        wallet,
        programId,
        route,
        input: review,
      });
      setSignature(result.signature);
    } catch (cause) {
      setError(normalizeSolanaError(cause).message);
    } finally {
      setSending(false);
    }
  };

  if (signature) {
    return (
      <div className="rounded-2xl border border-emerald-300 bg-[var(--green-soft)] p-7">
        <p className="text-xs font-black tracking-[0.12em] text-[var(--green)] uppercase">
          Confirmed on Devnet
        </p>
        <h2 className="mt-3 text-2xl font-black">Claim submitted.</h2>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
          Solana is now the source of truth. The public claim index will show
          the record after the server-side synchronization job runs.
        </p>
        <p className="mt-5 text-sm">
          <TransactionLink value={signature} />
        </p>
      </div>
    );
  }

  if (review && route) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Review before signing</p>
            <h2 className="display-type mt-4 text-3xl font-bold">
              {claimTypeLabels[review.claimType]}
            </h2>
          </div>
          <span className="rounded-full bg-[var(--amber-soft)] px-3 py-1 text-xs font-black text-[var(--amber)]">
            {programMisconfigured
              ? "Invalid Devnet configuration"
              : chainMode
                ? "Devnet transaction"
                : "Local demo · no transaction"}
          </span>
        </div>
        <dl className="mt-7 grid gap-4 text-sm">
          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-4">
            <dt className="text-[var(--ink-soft)]">Route</dt>
            <dd className="text-right font-black">{route.name}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-4">
            <dt className="text-[var(--ink-soft)]">Claim</dt>
            <dd className="text-right font-black">
              {claimDisplayValue(review)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-4">
            <dt className="text-[var(--ink-soft)]">Wallet</dt>
            <dd className="text-right font-black">
              {wallet.publicKey
                ? shortenWallet(wallet.publicKey.toBase58())
                : "Not connected"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--ink-soft)]">Public chain payload</dt>
            <dd className="max-w-sm text-right font-black">
              Typed value + SHA-256 payload hash. Notes and travel history stay
              off-chain.
            </dd>
          </div>
        </dl>
        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        ) : null}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setReview(null)}
            className={`${actionClass} border border-[var(--line)] bg-white hover:border-[var(--navy)]`}
          >
            Edit claim
          </button>
          <button
            type="button"
            onClick={() => void submitReviewed()}
            disabled={sending}
            className={`${actionClass} bg-[var(--crimson)] text-white hover:bg-[var(--crimson-dark)]`}
          >
            {sending
              ? "Waiting for wallet…"
              : chainMode
                ? "Sign Devnet transaction"
                : "Add to local demo"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void beginReview(event)}
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 sm:p-8"
      noValidate
    >
      <div className="grid gap-6 md:grid-cols-2">
        <label className="text-sm font-black">
          Route
          <select {...form.register("routeId")} className={inputClass}>
            {routes.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </select>
          <FieldError message={form.formState.errors.routeId?.message} />
        </label>
        <label className="text-sm font-black">
          Update type
          <select
            {...form.register("claimType", {
              onChange: () => form.setValue("value", ""),
            })}
            className={inputClass}
          >
            {Object.entries(claimTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {claimType === "stopChange" ? (
        <label className="mt-6 block text-sm font-black">
          Stop change
          <select {...form.register("stopAction")} className={inputClass}>
            <option value="">Choose one</option>
            <option value="added">Stop added</option>
            <option value="missing">Stop missing</option>
          </select>
          <FieldError message={form.formState.errors.stopAction?.message} />
        </label>
      ) : null}

      <label className="mt-6 block text-sm font-black">
        {prompt.label}
        {prompt.kind === "routeStatus" ? (
          <select {...form.register("value")} className={inputClass}>
            <option value="">Choose status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="delayed">Delayed</option>
          </select>
        ) : prompt.kind === "crowdLevel" ? (
          <select {...form.register("value")} className={inputClass}>
            <option value="">Choose crowd level</option>
            <option value="low">Low</option>
            <option value="moderate">Moderate</option>
            <option value="high">High</option>
          </select>
        ) : (
          <input
            {...form.register("value")}
            type={prompt.kind}
            min={prompt.kind === "number" ? 0 : undefined}
            className={inputClass}
          />
        )}
        <FieldError message={form.formState.errors.value?.message} />
      </label>

      <label className="mt-6 block text-sm font-black">
        Context note{" "}
        <span className="font-normal text-[var(--ink-soft)]">(off-chain)</span>
        <textarea
          {...form.register("note")}
          rows={3}
          className={inputClass}
          placeholder="Optional context without names, photos, or travel history"
        />
        <FieldError message={form.formState.errors.note?.message} />
      </label>

      <div className="mt-7 flex flex-col justify-between gap-4 border-t border-[var(--line)] pt-6 sm:flex-row sm:items-center">
        <p className="max-w-lg text-xs leading-5 text-[var(--ink-soft)]">
          Raw GPS, photographs, route geometry, and personal travel history are
          never included in the transaction.
        </p>
        <button
          type="submit"
          className={`${actionClass} bg-[var(--crimson)] text-white hover:bg-[var(--crimson-dark)]`}
        >
          Review claim
        </button>
      </div>
    </form>
  );
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <span className="mt-2 block text-xs font-bold text-red-700">{message}</span>
  );
}
