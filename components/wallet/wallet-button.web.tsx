"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

import { useMgmWalletStatus } from "./wallet-provider.web";

export function WalletButtonWeb() {
  const { connected } = useWallet();
  const { networkStatus } = useMgmWalletStatus();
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
        className={`mgm-wallet-dot ${connected ? `is-${networkStatus}` : ""}`}
      />
      <WalletMultiButton className="mgm-wallet-button" />
      <span className="sr-only" aria-live="polite">
        {statusLabel}
      </span>
    </div>
  );
}
