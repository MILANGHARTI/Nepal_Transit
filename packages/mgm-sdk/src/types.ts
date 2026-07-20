import type { PublicKey } from "@solana/web3.js";

export type RouteStatus = "unknown" | "active" | "inactive" | "delayed";
export type StopChangeAction = "added" | "missing";
export type CrowdLevel = "low" | "moderate" | "high";
export type VerificationChoice = "confirm" | "challenge";
export type ClaimStatus = "pending" | "accepted" | "rejected";
export type TravelMode =
  | "walking"
  | "bicycle"
  | "motorbike"
  | "car"
  | "bus"
  | "microbus"
  | "tempo"
  | "mixed";
export type NativeRouteProposalStatus = "pending" | "accepted" | "rejected";

export type ClaimValue =
  | { kind: "fareChange"; amountPaisa: bigint }
  | { kind: "routeStatus"; status: RouteStatus }
  | { kind: "stopChange"; stopHash: Uint8Array; action: StopChangeAction }
  | { kind: "delayEstimate"; minutes: number }
  | { kind: "crowdLevel"; level: CrowdLevel }
  | { kind: "roadIssue"; issueHash: Uint8Array; active: boolean };

export type ClaimType = ClaimValue["kind"];

export interface ProtocolConfigAccount {
  authority: PublicKey;
  minimumVerifierCount: number;
  minimumVerificationWeight: bigint;
  claimLifetime: bigint;
  paused: boolean;
  bump: number;
}

export interface RouteAccountData {
  routeHash: Uint8Array;
  metadataHash: Uint8Array;
  acceptedClaimCount: bigint;
  rejectedClaimCount: bigint;
  latestVerifiedFare: bigint;
  routeStatus: RouteStatus;
  confidence: number;
  lastVerifiedTimestamp: bigint;
  bump: number;
}

export interface ContributorProfileAccount {
  wallet: PublicKey;
  reputationScore: number;
  submittedClaimCount: bigint;
  acceptedClaimCount: bigint;
  rejectedClaimCount: bigint;
  correctVerificationCount: bigint;
  incorrectVerificationCount: bigint;
  bump: number;
}

export interface VerificationRecord {
  verifier: PublicKey;
  choice: VerificationChoice;
  weight: bigint;
}

export interface ClaimAccountData {
  route: PublicKey;
  submitter: PublicKey;
  claimId: bigint;
  claimType: ClaimType;
  claimValue: ClaimValue;
  payloadHash: Uint8Array;
  confirmationWeight: bigint;
  challengeWeight: bigint;
  verificationCount: number;
  status: ClaimStatus;
  creationTimestamp: bigint;
  expiryTimestamp: bigint;
  verifications: VerificationRecord[];
  bump: number;
}

export interface VerificationAccountData {
  claim: PublicKey;
  verifier: PublicKey;
  choice: VerificationChoice;
  verificationWeight: bigint;
  timestamp: bigint;
  bump: number;
}

export interface NativeRouteProposalAccountData {
  submitter: PublicKey;
  proposalId: bigint;
  routeHash: Uint8Array;
  travelMode: TravelMode;
  payloadVersion: number;
  confirmationWeight: bigint;
  challengeWeight: bigint;
  verificationCount: number;
  status: NativeRouteProposalStatus;
  creationTimestamp: bigint;
  expiryTimestamp: bigint;
  verifications: VerificationRecord[];
  bump: number;
}

export interface NativeRouteVerificationAccountData {
  proposal: PublicKey;
  verifier: PublicKey;
  choice: VerificationChoice;
  verificationWeight: bigint;
  timestamp: bigint;
  bump: number;
}
