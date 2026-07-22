"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { ButtonLink } from "@/components/ui/button-link";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { StatusBadge } from "@/components/ui/status-badge";

const steps = [
  {
    number: "01",
    title: "Find your route",
    description:
      "Browse stops, fares, service status, and how recently the community checked them.",
  },
  {
    number: "02",
    title: "Share an update",
    description:
      "Connect a browser wallet and submit a fare, stop, delay, crowd, or road-condition update.",
  },
  {
    number: "03",
    title: "Verify together",
    description:
      "Other commuters confirm or challenge the update before it becomes trusted route history.",
  },
];

const previewRoutes = [
  { code: "R01", route: "Ratnapark to Koteshwor", tone: "var(--crimson)" },
  { code: "R02", route: "Lagankhel to Ratnapark", tone: "var(--green)" },
  {
    code: "R03",
    route: "Satdobato to King's College Nepal",
    tone: "#8C3B72",
  },
];

function SolanaWalletCard() {
  const { connection } = useConnection();
  const { publicKey, connected, sendTransaction } = useWallet();

  // Balance state
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState<boolean>(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  // Send SOL form state
  const [recipient, setRecipient] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [txResult, setTxResult] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  // Fetch balance helper
  const fetchBalance = useCallback(async () => {
    if (!publicKey) return;
    setBalanceLoading(true);
    setBalanceError(null);
    try {
      const lamports = await connection.getBalance(publicKey);
      setBalance(lamports / LAMPORTS_PER_SOL);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to fetch balance";
      setBalanceError(msg);
    } finally {
      setBalanceLoading(false);
    }
  }, [connection, publicKey]);

  useEffect(() => {
    if (connected && publicKey) {
      const timeoutId = setTimeout(() => {
        void fetchBalance();
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [connected, publicKey, fetchBalance]);

  // Handle Send SOL
  const handleSendSol = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxResult(null);
    setTxError(null);

    if (!connected || !publicKey || !sendTransaction) {
      setTxError("Wallet is not connected.");
      return;
    }

    let recipientPubKey: PublicKey;
    try {
      recipientPubKey = new PublicKey(recipient.trim());
    } catch {
      setTxError("Invalid recipient Solana address.");
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setTxError("Please enter a valid positive SOL amount.");
      return;
    }

    try {
      setSending(true);
      const lamports = parsedAmount * LAMPORTS_PER_SOL;
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: recipientPubKey,
          lamports,
        }),
      );

      const signature = await sendTransaction(transaction, connection);
      const latestBlockhash = await connection.getLatestBlockhash();
      await connection.confirmTransaction(
        {
          signature,
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
        },
        "confirmed",
      );

      setTxResult(`Transaction successful! Tx Signature: ${signature}`);
      setAmount("");
      setRecipient("");
      void fetchBalance();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to execute transaction.";
      setTxError(msg);
    } finally {
      setSending(false);
    }
  };

  const fullAddress = publicKey ? publicKey.toBase58() : "";
  const shortenedAddress = fullAddress
    ? `${fullAddress.slice(0, 4)}...${fullAddress.slice(-4)}`
    : "";

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
        <div>
          <h3 className="text-lg font-bold text-[var(--ink)]">
            Solana Wallet Demo
          </h3>
          <p className="text-xs text-[var(--ink-soft)]">
            Connect Phantom, view balance, and send Devnet SOL
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge tone={connected ? "green" : "navy"}>
            {connected ? "Connected" : "Not Connected"}
          </StatusBadge>
          <WalletMultiButton />
        </div>
      </div>

      {connected && publicKey && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Address & Balance Details */}
          <div className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <h4 className="text-xs font-black tracking-wider text-[var(--ink-soft)] uppercase">
              Wallet Information
            </h4>

            <div>
              <p className="text-xs text-[var(--ink-soft)] font-semibold">
                Full Address:
              </p>
              <p className="font-mono text-xs font-bold text-[var(--ink)] break-all">
                {fullAddress}
              </p>
            </div>

            <div>
              <p className="text-xs text-[var(--ink-soft)] font-semibold">
                Shortened Address:
              </p>
              <p className="font-mono text-sm font-bold text-[var(--navy)]">
                {shortenedAddress}
              </p>
            </div>

            <div className="border-t border-[var(--line)] pt-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[var(--ink-soft)] font-semibold">
                  SOL Balance (Devnet):
                </p>
                <button
                  type="button"
                  onClick={() => void fetchBalance()}
                  disabled={balanceLoading}
                  className="text-xs text-[var(--crimson)] font-bold hover:underline disabled:opacity-50"
                >
                  {balanceLoading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              {balanceLoading ? (
                <p className="mt-1 text-sm text-[var(--ink-soft)] animate-pulse">
                  Loading balance...
                </p>
              ) : balanceError ? (
                <p className="mt-1 text-xs font-bold text-[var(--crimson)]">
                  {balanceError}
                </p>
              ) : (
                <p className="mt-1 text-2xl font-black text-[var(--ink)]">
                  {balance !== null ? `${balance.toFixed(4)} SOL` : "—"}
                </p>
              )}
            </div>
          </div>

          {/* Send SOL Form */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <h4 className="text-xs font-black tracking-wider text-[var(--ink-soft)] uppercase">
              Send Devnet SOL
            </h4>

            <form onSubmit={handleSendSol} className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-soft)] mb-1">
                  Recipient Solana Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. 8Kd...4Lm or full address"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  disabled={sending}
                  required
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-3 py-2 text-xs font-mono text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--navy)] disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-soft)] mb-1">
                  Amount (SOL)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.000001"
                  placeholder="e.g. 0.1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={sending}
                  required
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-3 py-2 text-xs font-mono text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--navy)] disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full rounded-lg bg-[var(--navy)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[var(--navy-deep)] disabled:opacity-50"
              >
                {sending ? "Sending Transaction..." : "Send SOL"}
              </button>
            </form>

            {txResult && (
              <div className="mt-3 rounded-md bg-[var(--green-soft)] p-3 text-xs font-semibold text-[var(--green)] break-all">
                {txResult}
              </div>
            )}

            {txError && (
              <div className="mt-3 rounded-md bg-red-50 p-3 text-xs font-semibold text-[var(--crimson)] break-all">
                {txError}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <main id="main-content">
      <section className="overflow-hidden border-b border-[var(--line)]">
        <div className="page-shell grid min-h-[calc(100vh-4.75rem)] items-center gap-12 py-16 lg:grid-cols-[1.03fr_0.97fr] lg:py-20">
          <div>
            <div className="mb-7 flex flex-wrap items-center gap-3">
              <StatusBadge tone="green">
                Public routes · no wallet needed
              </StatusBadge>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                Built for Nepal
              </span>
            </div>
            <p className="eyebrow">Community-verified transit</p>
            <h1 className="display-type mt-6 max-w-3xl text-[clamp(3.7rem,8vw,7.2rem)] leading-[0.9] font-bold text-[var(--ink)]">
              Know before
              <span className="block text-[var(--crimson)]">you board.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-[var(--ink-soft)] sm:text-xl">
              Community-verified routes, fares, stops, and transportation
              updates for Nepal—clear enough to use before the bus arrives.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/explore">Browse routes</ButtonLink>
              <ButtonLink href="/contribute" variant="secondary">
                Contribute an update
              </ButtonLink>
            </div>
            <div className="mt-10 grid max-w-2xl grid-cols-1 gap-4 border-t border-[var(--line)] pt-6 text-sm sm:grid-cols-3">
              <p>
                <strong className="block text-[var(--ink)]">Open first</strong>
                <span className="text-[var(--ink-soft)]">Browse freely</span>
              </p>
              <p>
                <strong className="block text-[var(--ink)]">
                  Private by habit
                </strong>
                <span className="text-[var(--ink-soft)]">
                  No personal profile
                </span>
              </p>
              <p>
                <strong className="block text-[var(--ink)]">
                  Trust on Devnet
                </strong>
                <span className="text-[var(--ink-soft)]">
                  Visible verification
                </span>
              </p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[35rem] lg:ml-auto">
            <div
              aria-hidden="true"
              className="absolute -top-8 -right-8 size-40 rounded-full bg-[rgb(180_35_59_/_9%)]"
            />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-[rgb(16_35_63_/_12%)] bg-[var(--surface-strong)] shadow-[var(--shadow)]">
              <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-5">
                <div>
                  <p className="text-xs font-black tracking-[0.13em] text-[var(--crimson-dark)] uppercase">
                    Kathmandu Valley
                  </p>
                  <p className="mt-1 font-bold">Demo network preview</p>
                </div>
                <span className="rounded-full bg-[var(--green-soft)] px-3 py-1 text-xs font-black text-[var(--green)]">
                  3 routes
                </span>
              </div>
              <div className="paper-grid relative h-[21rem] overflow-hidden bg-[#f3f0e8] sm:h-[25rem]">
                <div className="route-track top-[23%] left-[7%] w-[78%] rotate-[18deg] bg-[var(--crimson)]" />
                <div className="route-track top-[69%] left-[11%] w-[74%] -rotate-[16deg] bg-[var(--green)]" />
                <div className="route-track top-[47%] left-[19%] w-[67%] rotate-[3deg] bg-[var(--amber)]" />
                <span className="route-stop top-[25%] left-[19%] bg-[var(--crimson)]" />
                <span className="route-stop top-[39%] left-[53%] bg-[var(--crimson)]" />
                <span className="route-stop top-[58%] left-[30%] bg-[var(--green)]" />
                <span className="route-stop top-[45%] left-[69%] bg-[var(--green)]" />
                <span className="route-stop top-[45%] left-[40%] bg-[var(--amber)]" />
                <span className="route-stop top-[48%] left-[78%] bg-[var(--amber)]" />
                <div className="absolute top-[9%] left-[8%] rounded-lg border border-[var(--line)] bg-white/95 px-3 py-2 text-xs font-bold shadow-sm">
                  Ratnapark
                </div>
                <div className="absolute right-[8%] bottom-[10%] rounded-lg border border-[var(--line)] bg-white/95 px-3 py-2 text-xs font-bold shadow-sm">
                  New Baneshwor
                </div>
                <div className="absolute bottom-[8%] left-[12%] flex items-center gap-2 rounded-full bg-[var(--navy-deep)] px-3 py-2 text-xs font-bold text-white">
                  <span className="size-2 rounded-full bg-emerald-400" />
                  Community checked
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-[var(--line)] border-t border-[var(--line)] bg-[var(--surface)]">
                {[
                  ["Fare", "Current"],
                  ["Stops", "Ordered"],
                  ["History", "Visible"],
                ].map(([label, value]) => (
                  <div key={label} className="px-3 py-4 text-center">
                    <p className="text-xs text-[var(--ink-soft)]">{label}</p>
                    <p className="mt-1 text-sm font-black">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Solana Wallet Integration Card */}
      <section className="bg-[var(--canvas)] border-b border-[var(--line)] py-12">
        <div className="page-shell">
          <SolanaWalletCard />
        </div>
      </section>

      <section className="bg-[var(--surface-strong)]">
        <div className="page-shell section-space grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <p className="eyebrow">The everyday gap</p>
            <h2 className="display-type mt-5 text-4xl leading-tight font-bold sm:text-5xl">
              The route often lives in someone&apos;s memory.
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {[
              ["Which bus?", "Clear origin, destination, and ordered stops."],
              ["How much?", "A latest fare with its verification context."],
              ["Still running?", "Current service status and recent delays."],
              [
                "Can I trust it?",
                "Visible checks, challenges, and timestamps.",
              ],
            ].map(([title, description]) => (
              <article
                key={title}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6"
              >
                <h3 className="text-lg font-black">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-space page-shell" id="how-it-works">
        <div className="max-w-2xl">
          <p className="eyebrow">How MGM works</p>
          <h2 className="display-type mt-5 text-4xl leading-tight font-bold sm:text-5xl">
            Local knowledge, checked in public.
          </h2>
        </div>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {steps.map((step) => (
            <article
              key={step.number}
              className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-7"
            >
              <span className="display-type absolute top-3 right-5 text-6xl font-bold text-[rgb(16_35_63_/_7%)]">
                {step.number}
              </span>
              <span className="grid size-10 place-items-center rounded-full bg-[var(--navy)] text-xs font-black text-white">
                {step.number}
              </span>
              <h3 className="mt-8 text-xl font-black">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[var(--navy-deep)] text-white">
        <div className="page-shell section-space grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="text-xs font-black tracking-[0.16em] text-red-300 uppercase">
              Why Solana
            </p>
            <h2 className="display-type mt-5 text-4xl leading-tight font-bold sm:text-5xl">
              The commute stays human. The trust trail stays visible.
            </h2>
            <p className="mt-6 max-w-xl text-base leading-7 text-blue-100/75">
              MGM uses Solana Devnet for finalized claims, community
              verifications, and contributor reputation—not for maps, photos,
              personal travel history, or speculation.
            </p>
          </div>
          <div className="grid gap-3">
            {[
              ["On-chain", "Claims, verification outcomes, reputation"],
              ["Off-chain", "Stops, maps, search, route descriptions"],
              ["Never collected", "Names, phone numbers, government ID"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="grid gap-2 rounded-xl border border-white/10 bg-white/[0.06] p-5 sm:grid-cols-[8rem_1fr] sm:items-center"
              >
                <p className="text-xs font-black tracking-[0.12em] text-red-200 uppercase">
                  {label}
                </p>
                <p className="text-sm leading-6 font-bold text-blue-50">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--surface-strong)]">
        <div className="page-shell section-space grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-7 sm:p-9">
            <p className="text-xs font-black tracking-[0.14em] text-[var(--crimson-dark)] uppercase">
              Example public identity
            </p>
            <div className="mt-7 flex items-center gap-4">
              <span className="grid size-12 place-items-center rounded-full bg-[var(--navy)] text-sm font-black text-white">
                8K
              </span>
              <div>
                <p className="font-black">8Kd...4Lm</p>
                <p className="mt-1 text-sm text-[var(--ink-soft)]">
                  Reputation 100 · no personal profile
                </p>
              </div>
            </div>
            <div className="mt-7 h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full w-2/5 rounded-full bg-[var(--green)]" />
            </div>
            <p className="mt-3 text-xs leading-5 text-[var(--ink-soft)]">
              Wallet activity remains publicly visible on Solana.
            </p>
          </div>
          <div>
            <p className="eyebrow">Privacy model</p>
            <h2 className="display-type mt-5 text-4xl leading-tight font-bold sm:text-5xl">
              Pseudonymous by default.
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-7 text-[var(--ink-soft)]">
              Your browser wallet is your contributor identity. MGM does not
              require a name, email, phone number, password, address, or
              government document. Public screens shorten wallet addresses by
              default.
            </p>
          </div>
        </div>
      </section>

      <section className="page-shell section-space">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Demo route preview</p>
            <h2 className="display-type mt-5 text-4xl leading-tight font-bold sm:text-5xl">
              Three routes. One clear standard.
            </h2>
          </div>
          <ButtonLink href="/explore" variant="secondary">
            Open route explorer
          </ButtonLink>
        </div>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {previewRoutes.map((item) => (
            <article
              key={item.code}
              className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-black tracking-[0.12em] text-[var(--ink-soft)]">
                  {item.code}
                </span>
                <span
                  className="h-1.5 w-16 rounded-full"
                  style={{ background: item.tone }}
                />
              </div>
              <h3 className="mt-8 text-xl leading-7 font-black">
                {item.route}
              </h3>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                Open the route to inspect ordered stops, fare, confidence, and
                verification history.
              </p>
            </article>
          ))}
        </div>
        <div className="mt-5">
          <DemoDataWarning />
        </div>
      </section>

      <section className="border-t border-[var(--line)] bg-[var(--crimson)] text-white">
        <div className="page-shell py-16 text-center sm:py-20">
          <p className="text-xs font-black tracking-[0.16em] text-red-100 uppercase">
            Better information starts nearby
          </p>
          <h2 className="display-type mx-auto mt-5 max-w-3xl text-4xl leading-tight font-bold sm:text-6xl">
            Make the next ride easier for everyone after you.
          </h2>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink
              href="/explore"
              variant="secondary"
              className="border-white/50 bg-white"
            >
              Browse routes
            </ButtonLink>
            <Link
              href="/about"
              className="inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
            >
              Read the project charter →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
