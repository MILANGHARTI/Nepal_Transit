import { createContext, useContext, useMemo, useState, type PropsWithChildren } from "react";

import { DEMO_WALLETS } from "@/data/demo";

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
  const value = useMemo<WalletState>(
    () => ({
      publicKey,
      connected: Boolean(publicKey),
      connecting: false,
      mode: publicKey ? "demo" : "disconnected",
      error: "Native wallet support is deferred; use a demo wallet in this website-first MVP.",
      connect: async () => undefined,
      disconnect: async () => setPublicKey(null),
      selectDemoWallet: (wallet) => {
        if (DEMO_WALLETS.some((candidate) => candidate.wallet === wallet)) setPublicKey(wallet);
      },
    }),
    [publicKey],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet must be used inside WalletProvider.");
  return value;
}
