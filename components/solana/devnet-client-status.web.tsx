"use client";

import { useWallet } from "@solana/wallet-adapter-react";

import { SolanaAddressLink } from "@/components/solana/transaction-link";
import { useMgmWalletStatus } from "@/components/wallet/wallet-provider.web";
import { configuredProgramId, shortenAddress } from "@mgm/sdk";

const labels = {
  idle: "Connect a wallet to check Devnet",
  checking: "Checking Devnet",
  devnet: "Devnet verified",
  "wrong-network": "Wrong Solana network",
  unavailable: "Devnet RPC unavailable",
} as const;

export function DevnetClientStatusWeb() {
  const { publicKey } = useWallet();
  const { networkStatus } = useMgmWalletStatus();
  const configuredProgramValue = process.env.NEXT_PUBLIC_MGM_PROGRAM_ID?.trim();
  const programId = configuredProgramId(configuredProgramValue);
  const programMisconfigured = Boolean(configuredProgramValue) && !programId;
  const walletAddress = publicKey?.toBase58();

  return (
    <section
      aria-labelledby="devnet-client-title"
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 shadow-[var(--shadow)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Release client</p>
          <h2 id="devnet-client-title" className="mt-3 text-2xl font-bold">
            Browser wallet and Devnet readiness
          </h2>
        </div>
        <span className="rounded-full bg-[var(--amber-soft)] px-3 py-1 text-sm font-bold text-[var(--amber)]">
          {labels[networkStatus]}
        </span>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-[var(--canvas)] p-4">
          <dt className="text-sm font-bold text-[var(--ink-soft)]">
            Wallet identity
          </dt>
          <dd className="mt-2 font-bold">
            {walletAddress ? shortenAddress(walletAddress) : "Not connected"}
          </dd>
          {walletAddress ? (
            <p className="mt-2 text-sm">
              <SolanaAddressLink value={walletAddress}>
                View wallet on Explorer
              </SolanaAddressLink>
            </p>
          ) : null}
        </div>
        <div className="rounded-xl bg-[var(--canvas)] p-4">
          <dt className="text-sm font-bold text-[var(--ink-soft)]">
            MGM Devnet program
          </dt>
          <dd className="mt-2 font-bold">
            {programMisconfigured
              ? "Invalid program ID"
              : programId
                ? shortenAddress(programId.toBase58())
                : "Not deployed or configured"}
          </dd>
          {programId ? (
            <p className="mt-2 text-sm">
              <SolanaAddressLink value={programId.toBase58()}>
                View program on Explorer
              </SolanaAddressLink>
            </p>
          ) : programMisconfigured ? (
            <p className="mt-2 text-sm text-red-700">
              Fix `NEXT_PUBLIC_MGM_PROGRAM_ID` before enabling transactions.
            </p>
          ) : (
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              Transaction features stay disabled until a real Devnet deployment
              is configured.
            </p>
          )}
        </div>
      </dl>

      <p className="mt-5 text-sm text-[var(--ink-soft)]">
        Pseudonymous by default. Wallet addresses and signed activity remain
        publicly visible on Solana.
      </p>
    </section>
  );
}
