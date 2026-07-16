import { createContext, useContext, useState, type PropsWithChildren } from "react";

import { DEMO_WALLETS } from "@/data/demo";

interface InjectedWalletProvider {
  isPhantom?: boolean;
  publicKey?: { toString(): string };
  connect(): Promise<{ publicKey: { toString(): string } }>;
  disconnect(): Promise<void>;
}

declare global {
  interface Window {
    solana?: InjectedWalletProvider;
    phantom?: { solana?: InjectedWalletProvider };
  }
}

export interface WalletState {
  publicKey: string | null;
  connected: boolean;
  connecting: boolean;
  mode: "disconnected" | "injected" | "demo";
  error: string | null;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  selectDemoWallet(wallet: string): void;
}

const WalletContext = createContext<WalletState | null>(null);

export function WalletProvider({ children }: PropsWithChildren) {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [mode, setMode] = useState<WalletState["mode"]>("disconnected");
  const [error, setError] = useState<string | null>(null);

  async function connect() {
    setConnecting(true);
    setError(null);
    try {
      const provider = window.phantom?.solana ?? window.solana;
      if (!provider) {
        throw new Error("No compatible browser wallet was found. Install Phantom or use a demo wallet.");
      }
      const result = await provider.connect();
      setPublicKey(result.publicKey.toString());
      setMode("injected");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Wallet connection was rejected.");
    } finally {
      setConnecting(false);
    }
  }

  async function disconnect() {
    if (mode === "injected") {
      await (window.phantom?.solana ?? window.solana)?.disconnect().catch(() => undefined);
    }
    setPublicKey(null);
    setMode("disconnected");
    setError(null);
  }

  function selectDemoWallet(wallet: string) {
    if (!DEMO_WALLETS.some((candidate) => candidate.wallet === wallet)) return;
    setPublicKey(wallet);
    setMode("demo");
    setError(null);
  }

  const value: WalletState = {
    publicKey,
    connected: Boolean(publicKey),
    connecting,
    mode,
    error,
    connect,
    disconnect,
    selectDemoWallet,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet must be used inside WalletProvider.");
  return value;
}
