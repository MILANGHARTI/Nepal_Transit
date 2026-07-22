"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

import { useMgmWalletStatus } from "./wallet-provider.web";

export function WalletButtonWeb() {
  const [mounted, setMounted] = useState(false);
  const { connected } = useWallet();
  const { networkStatus } = useMgmWalletStatus();

  useEffect(() => {
    setMounted(true);
  }, []);

  const statusLabel =
    networkStatus === "checking"
      ? "Checking Devnet"
      : networkStatus === "devnet"
        ? "Connected to Devnet"
        : networkStatus === "wrong-network"
          ? "Wrong Solana network"
          : networkStatus === "unavailable"
            ? "Devnet unavailable"
            : "Wallet disconnected";

  return (
    <div className="mgm-wallet-control" title={statusLabel}>
      <span
        aria-hidden="true"
        className={`mgm-wallet-dot ${mounted && connected ? `is-${networkStatus}` : ""}`}
      />
      {mounted ? (
        <WalletMultiButton className="mgm-wallet-button" />
      ) : (
        <button className="mgm-wallet-button wallet-adapter-button" type="button">
          Select Wallet
        </button>
      )}
      <span className="sr-only" aria-live="polite">
        {statusLabel}
      </span>
    </div>
  );
}
