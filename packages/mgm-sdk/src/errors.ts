export type MGMClientErrorCode =
  | "wallet-not-connected"
  | "wallet-not-installed"
  | "wallet-rejected"
  | "wrong-network"
  | "insufficient-devnet-sol"
  | "rpc-failure"
  | "simulation-failure"
  | "confirmation-timeout"
  | "transaction-failed"
  | "chain-unavailable"
  | "program-not-deployed"
  | "protocol-not-initialized"
  | "route-not-registered"
  | "claim-not-found"
  | "self-verification"
  | "duplicate-verification"
  | "invalid-chain-address"
  | "native-route-proposal-not-found"
  | "native-route-expired"
  | "native-route-final"
  | "native-route-finalization-early";

const messages: Record<MGMClientErrorCode, string> = {
  "wallet-not-connected": "Connect a Solana wallet to continue.",
  "wallet-not-installed":
    "No compatible browser wallet was found. Install Phantom, Solflare, or Backpack and try again.",
  "wallet-rejected":
    "The wallet request was cancelled. No transaction was sent.",
  "wrong-network": "MGM transactions are restricted to Solana Devnet.",
  "insufficient-devnet-sol":
    "This wallet needs Devnet SOL for the transaction fee. Devnet SOL has no monetary value.",
  "rpc-failure":
    "Solana Devnet could not be reached. Please try again shortly.",
  "simulation-failure":
    "The transaction did not pass Solana simulation. No transaction was confirmed.",
  "confirmation-timeout":
    "The transaction was not confirmed before its blockhash expired. Check Explorer before retrying.",
  "transaction-failed": "Solana confirmed that the transaction failed.",
  "chain-unavailable": "MGM chain mode requires a deployed Devnet program ID.",
  "program-not-deployed":
    "The configured MGM program is not an executable Devnet deployment.",
  "protocol-not-initialized":
    "The MGM protocol has not been initialized on Devnet.",
  "route-not-registered":
    "This demonstration route has not been registered on Devnet.",
  "claim-not-found": "This claim is not an active MGM Devnet account.",
  "self-verification": "A submitter cannot verify their own contribution.",
  "duplicate-verification":
    "This wallet has already verified the contribution.",
  "invalid-chain-address": "The indexed on-chain address is invalid.",
  "native-route-proposal-not-found":
    "This Native Route proposal is not an active MGM Devnet account.",
  "native-route-expired": "This Native Route proposal has expired.",
  "native-route-final": "This Native Route proposal is already final.",
  "native-route-finalization-early":
    "At least three independent verifiers are required before finalization.",
};

export class MGMClientError extends Error {
  constructor(
    readonly code: MGMClientErrorCode,
    options?: ErrorOptions,
  ) {
    super(messages[code], options);
    this.name = "MGMClientError";
  }
}

export function normalizeSolanaError(error: unknown): MGMClientError {
  if (error instanceof MGMClientError) return error;
  const text =
    error instanceof Error ? `${error.name} ${error.message}` : String(error);
  const normalized = text.toLowerCase();

  if (/reject|declin|cancel/.test(normalized)) {
    return new MGMClientError("wallet-rejected", { cause: error });
  }
  if (/walletnotselected|wallet not found|not installed/.test(normalized)) {
    return new MGMClientError("wallet-not-installed", { cause: error });
  }
  if (
    /insufficient (funds|lamports|balance)|attempt to debit/.test(normalized)
  ) {
    return new MGMClientError("insufficient-devnet-sol", { cause: error });
  }
  if (/simulation|preflight/.test(normalized)) {
    return new MGMClientError("simulation-failure", { cause: error });
  }
  if (/blockhash|expired|timeout|timed out/.test(normalized)) {
    return new MGMClientError("confirmation-timeout", { cause: error });
  }
  if (/network|fetch|rpc|429|503|socket/.test(normalized)) {
    return new MGMClientError("rpc-failure", { cause: error });
  }
  return new MGMClientError("transaction-failed", { cause: error });
}
