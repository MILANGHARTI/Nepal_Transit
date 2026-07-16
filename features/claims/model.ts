import type { ClaimStatus, ClaimType, VerificationChoice } from "./schema";

export interface IndexedVerification {
  wallet: string;
  choice: VerificationChoice;
  weight: number;
  transactionSignature: string | null;
  createdAt: string;
}

export interface IndexedClaim {
  id: string;
  chainAddress: string | null;
  routeId: string;
  routeName: string;
  claimType: ClaimType;
  displayValue: string;
  note: string;
  submitterWallet: string;
  submitterReputation: number;
  status: ClaimStatus;
  confirmationWeight: number;
  challengeWeight: number;
  verificationCount: number;
  requiredVerifications: number;
  transactionSignature: string | null;
  isDemo: boolean;
  createdAt: string;
  verifications: IndexedVerification[];
}

export interface IndexedProfile {
  wallet: string;
  chainAddress: string | null;
  reputationScore: number;
  submittedClaims: string;
  acceptedClaims: string;
  rejectedClaims: string;
  correctVerifications: string;
  incorrectVerifications: string;
  updatedAt: string;
}

export type ClaimDataSource = "supabase" | "fixture";

export interface ClaimIndexResult {
  claims: IndexedClaim[];
  profiles: IndexedProfile[];
  source: ClaimDataSource;
  notice: string | null;
}

export function shortenWallet(wallet: string): string {
  if (wallet.length <= 12) return wallet;
  return `${wallet.slice(0, 4)}…${wallet.slice(-4)}`;
}

export const claimTypeLabels: Record<ClaimType, string> = {
  fareChange: "Fare change",
  routeStatus: "Route status",
  stopChange: "Stop update",
  delayEstimate: "Delay estimate",
  crowdLevel: "Crowd level",
  roadIssue: "Temporary road issue",
};
