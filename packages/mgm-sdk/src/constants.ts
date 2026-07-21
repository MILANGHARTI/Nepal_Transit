import { PublicKey } from "@solana/web3.js";

export const MGM_SEEDS = {
  protocol: "protocol",
  route: "route",
  claim: "claim",
  verification: "verification",
  profile: "profile",
  nativeRouteProposal: "native-route-proposal",
  nativeRouteVerification: "native-route-verification",
} as const;

export const MGM_DEVNET_GENESIS_HASH =
  "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
export const MGM_DEFAULT_DEVNET_RPC_URL = "https://api.devnet.solana.com";
export const MGM_LOCAL_PROGRAM_ID = new PublicKey(
  "5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg",
);

export const MIN_VERIFIERS = 3;
export const MAX_VERIFICATIONS = 16;
export const STARTING_REPUTATION = 100;
export const MIN_REPUTATION = 1;
export const MAX_REPUTATION = 1_000;

export function configuredProgramId(
  value: string | undefined,
): PublicKey | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  try {
    return new PublicKey(candidate);
  } catch {
    return null;
  }
}

export function chainModeEnabled(value: string | undefined): boolean {
  return configuredProgramId(value) !== null;
}
