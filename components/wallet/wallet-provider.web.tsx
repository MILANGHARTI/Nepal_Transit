"use client";

import {
  ConnectionProvider,
  useConnection,
  useWallet,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-wallets";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  MGM_DEFAULT_DEVNET_RPC_URL,
  MGM_DEVNET_GENESIS_HASH,
  normalizeSolanaError,
} from "@mgm/sdk";

type NetworkStatus =
  "idle" | "checking" | "devnet" | "wrong-network" | "unavailable";

interface WalletStatusValue {
  networkStatus: NetworkStatus;
  errorMessage: string | null;
  clearError(): void;
}

const WalletStatusContext = createContext<WalletStatusValue | null>(null);

function rpcConfiguration(value: string | undefined) {
  const candidate = value?.trim();
  if (!candidate) {
    return { endpoint: MGM_DEFAULT_DEVNET_RPC_URL, error: null };
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:")
      throw new Error();
    return { endpoint: url.toString(), error: null };
  } catch {
    return {
      endpoint: MGM_DEFAULT_DEVNET_RPC_URL,
      error:
        "The configured Solana RPC URL is invalid. MGM is using the public Devnet endpoint.",
    };
  }
}

function WalletNetworkMonitor({
  children,
  errorMessage,
  setErrorMessage,
}: {
  children: ReactNode;
  errorMessage: string | null;
  setErrorMessage(message: string | null): void;
}) {
  const { connection } = useConnection();
  const { connected } = useWallet();
  const [networkResult, setNetworkResult] = useState<{
    endpoint: string;
    status: Exclude<NetworkStatus, "idle" | "checking">;
  } | null>(null);
  const networkStatus: NetworkStatus = !connected
    ? "idle"
    : networkResult?.endpoint === connection.rpcEndpoint
      ? networkResult.status
      : "checking";

  useEffect(() => {
    let active = true;
    if (!connected) {
      return () => {
        active = false;
      };
    }

    void connection
      .getGenesisHash()
      .then((genesisHash) => {
        if (!active) return;
        if (genesisHash === MGM_DEVNET_GENESIS_HASH) {
          setNetworkResult({
            endpoint: connection.rpcEndpoint,
            status: "devnet",
          });
          return;
        }
        setNetworkResult({
          endpoint: connection.rpcEndpoint,
          status: "wrong-network",
        });
        setErrorMessage("MGM transactions are restricted to Solana Devnet.");
      })
      .catch(() => {
        if (!active) return;
        setNetworkResult({
          endpoint: connection.rpcEndpoint,
          status: "unavailable",
        });
        setErrorMessage(
          "Solana Devnet could not be reached. Please try again shortly.",
        );
      });

    return () => {
      active = false;
    };
  }, [connected, connection, setErrorMessage]);

  const clearError = useCallback(
    () => setErrorMessage(null),
    [setErrorMessage],
  );
  const value = useMemo(
    () => ({ networkStatus, errorMessage, clearError }),
    [clearError, errorMessage, networkStatus],
  );

  return (
    <WalletStatusContext.Provider value={value}>
      {children}
    </WalletStatusContext.Provider>
  );
}

function WalletStatusNotice({
  message,
  clearError,
}: {
  message: string | null;
  clearError(): void;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="fixed right-4 bottom-4 z-[120] flex max-w-sm items-start gap-3 rounded-xl border border-[var(--crimson)]/30 bg-[var(--surface-strong)] p-4 text-sm shadow-[var(--shadow)]"
    >
      <p className="flex-1 text-[var(--ink)]">{message}</p>
      <button
        type="button"
        onClick={clearError}
        className="rounded-md px-2 py-1 font-bold text-[var(--ink-soft)] hover:bg-[var(--canvas)]"
        aria-label="Dismiss wallet message"
      >
        Close
      </button>
    </div>
  );
}

export function SolanaWalletProviderWeb({ children }: { children: ReactNode }) {
  const rpc = rpcConfiguration(process.env.NEXT_PUBLIC_SOLANA_RPC_URL);
  const wallets = useMemo(() => [new PhantomWalletAdapter()], []);
  const [errorMessage, setErrorMessage] = useState<string | null>(rpc.error);
  const onWalletError = useCallback((error: Error) => {
    setErrorMessage(normalizeSolanaError(error).message);
  }, []);
  const clearError = useCallback(() => setErrorMessage(null), []);

  return (
    <ConnectionProvider
      endpoint={rpc.endpoint}
      config={{ commitment: "confirmed" }}
    >
      <WalletProvider
        wallets={wallets}
        autoConnect={false}
        onError={onWalletError}
      >
        <WalletModalProvider>
          <WalletNetworkMonitor
            errorMessage={errorMessage}
            setErrorMessage={setErrorMessage}
          >
            {children}
            <WalletStatusNotice
              message={errorMessage}
              clearError={clearError}
            />
          </WalletNetworkMonitor>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export function useMgmWalletStatus(): WalletStatusValue {
  const value = useContext(WalletStatusContext);
  if (!value) {
    throw new Error("useMgmWalletStatus requires SolanaWalletProviderWeb.");
  }
  return value;
}
