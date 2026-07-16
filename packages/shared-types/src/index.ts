export type ClaimType =
  | "fare"
  | "route_status"
  | "stop_status"
  | "delay"
  | "crowd_level"
  | "road_issue";

export type ClaimStatus = "pending" | "accepted" | "rejected";
export type VerificationChoice = "confirm" | "challenge";

export interface TransitCoordinate {
  latitude: number;
  longitude: number;
}

export interface TransitStop extends TransitCoordinate {
  id: string;
  name: string;
  order: number;
}

export interface TransitRoute {
  id: string;
  name: string;
  origin: string;
  destination: string;
  description: string;
  fareNpr: number;
  status: "active" | "inactive" | "unknown";
  confidence: number;
  lastVerifiedAt: string;
  durationMinutes: number;
  color: string;
  geometry: TransitCoordinate[];
  stops: TransitStop[];
}

export interface Verification {
  wallet: string;
  choice: VerificationChoice;
  weight: number;
  createdAt: string;
}

export interface TransportClaim {
  id: string;
  routeId: string;
  submitterWallet: string;
  type: ClaimType;
  value: string;
  note: string;
  payloadHash: string;
  status: ClaimStatus;
  verifications: Verification[];
  createdAt: string;
  finalizedAt?: string;
  simulated: boolean;
}

export interface ContributorProfile {
  wallet: string;
  label: string;
  reputationScore: number;
  submittedClaims: number;
  acceptedClaims: number;
  rejectedClaims: number;
  correctVerifications: number;
  incorrectVerifications: number;
  rewardPoints: number;
  claimableLamports: number;
}

export interface RewardReceipt {
  id: string;
  wallet: string;
  lamports: number;
  createdAt: string;
  simulated: boolean;
}

export interface MGMState {
  claims: TransportClaim[];
  profiles: ContributorProfile[];
  rewardReceipts: RewardReceipt[];
}

export const MINIMUM_VERIFIERS = 3;
export const STARTING_REPUTATION = 100;

export function verificationWeight(reputation: number): number {
  return Math.max(10, Math.min(200, reputation));
}

export function findProfile(state: MGMState, wallet: string): ContributorProfile | undefined {
  return state.profiles.find((profile) => profile.wallet === wallet);
}

export function submitClaim(
  state: MGMState,
  claim: Omit<TransportClaim, "status" | "verifications">,
): MGMState {
  const profile = findProfile(state, claim.submitterWallet);
  if (!profile) throw new Error("A contributor profile is required before submitting.");

  return {
    ...state,
    claims: [{ ...claim, status: "pending", verifications: [] }, ...state.claims],
    profiles: state.profiles.map((item) =>
      item.wallet === claim.submitterWallet
        ? { ...item, submittedClaims: item.submittedClaims + 1 }
        : item,
    ),
  };
}

export function verifyClaim(
  state: MGMState,
  claimId: string,
  wallet: string,
  choice: VerificationChoice,
  createdAt: string,
): MGMState {
  const claim = state.claims.find((item) => item.id === claimId);
  if (!claim) throw new Error("Claim not found.");
  if (claim.status !== "pending") throw new Error("Only pending claims can be verified.");
  if (claim.submitterWallet === wallet) throw new Error("You cannot verify your own claim.");
  if (claim.verifications.some((verification) => verification.wallet === wallet)) {
    throw new Error("This wallet has already verified the claim.");
  }
  const profile = findProfile(state, wallet);
  if (!profile) throw new Error("A contributor profile is required before verifying.");

  return {
    ...state,
    claims: state.claims.map((item) =>
      item.id === claimId
        ? {
            ...item,
            verifications: [
              ...item.verifications,
              { wallet, choice, weight: verificationWeight(profile.reputationScore), createdAt },
            ],
          }
        : item,
    ),
  };
}

export function claimTotals(claim: TransportClaim): {
  confirmations: number;
  challenges: number;
} {
  return claim.verifications.reduce(
    (totals, verification) => ({
      confirmations:
        totals.confirmations + (verification.choice === "confirm" ? verification.weight : 0),
      challenges:
        totals.challenges + (verification.choice === "challenge" ? verification.weight : 0),
    }),
    { confirmations: 0, challenges: 0 },
  );
}

export function canFinalize(claim: TransportClaim): boolean {
  if (claim.status !== "pending" || claim.verifications.length < MINIMUM_VERIFIERS) return false;
  const totals = claimTotals(claim);
  return Math.max(totals.confirmations, totals.challenges) >= 30;
}

export function finalizeClaim(state: MGMState, claimId: string, finalizedAt: string): MGMState {
  const claim = state.claims.find((item) => item.id === claimId);
  if (!claim) throw new Error("Claim not found.");
  if (!canFinalize(claim)) throw new Error("This claim has not reached the finalization threshold.");

  const totals = claimTotals(claim);
  const status: ClaimStatus = totals.confirmations > totals.challenges ? "accepted" : "rejected";
  const winningChoice: VerificationChoice = status === "accepted" ? "confirm" : "challenge";

  return {
    ...state,
    claims: state.claims.map((item) =>
      item.id === claimId ? { ...item, status, finalizedAt } : item,
    ),
    profiles: state.profiles.map((profile) => {
      if (profile.wallet === claim.submitterWallet) {
        return status === "accepted"
          ? {
              ...profile,
              reputationScore: Math.min(1000, profile.reputationScore + 10),
              acceptedClaims: profile.acceptedClaims + 1,
              rewardPoints: profile.rewardPoints + 20,
              claimableLamports: profile.claimableLamports + 10_000_000,
            }
          : {
              ...profile,
              reputationScore: Math.max(1, profile.reputationScore - 10),
              rejectedClaims: profile.rejectedClaims + 1,
            };
      }

      const verification = claim.verifications.find((item) => item.wallet === profile.wallet);
      if (!verification) return profile;
      const correct = verification.choice === winningChoice;
      return correct
        ? {
            ...profile,
            reputationScore: Math.min(1000, profile.reputationScore + 3),
            correctVerifications: profile.correctVerifications + 1,
            rewardPoints: profile.rewardPoints + 5,
            claimableLamports: profile.claimableLamports + 5_000_000,
          }
        : {
            ...profile,
            reputationScore: Math.max(1, profile.reputationScore - 2),
            incorrectVerifications: profile.incorrectVerifications + 1,
          };
    }),
  };
}

export function claimReward(
  state: MGMState,
  wallet: string,
  receiptId: string,
  createdAt: string,
): MGMState {
  const profile = findProfile(state, wallet);
  if (!profile) throw new Error("Profile not found.");
  if (profile.claimableLamports <= 0) throw new Error("No Devnet reward is currently claimable.");

  const amount = profile.claimableLamports;
  return {
    ...state,
    profiles: state.profiles.map((item) =>
      item.wallet === wallet ? { ...item, claimableLamports: 0 } : item,
    ),
    rewardReceipts: [
      { id: receiptId, wallet, lamports: amount, createdAt, simulated: true },
      ...state.rewardReceipts,
    ],
  };
}
