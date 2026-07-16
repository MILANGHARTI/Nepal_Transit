import { MAX_REPUTATION, MIN_REPUTATION, STARTING_REPUTATION } from "@mgm/sdk";

import { demoClaimFixtures, demoProfileFixtures } from "./fixtures";
import type { IndexedClaim, IndexedProfile } from "./model";
import type { VerificationChoice } from "./schema";

export interface DemoProtocolState {
  claims: IndexedClaim[];
  profiles: IndexedProfile[];
}

export const initialDemoProtocolState: DemoProtocolState = {
  claims: demoClaimFixtures,
  profiles: demoProfileFixtures,
};

function profileFor(state: DemoProtocolState, wallet: string): IndexedProfile {
  return (
    state.profiles.find((profile) => profile.wallet === wallet) ?? {
      wallet,
      chainAddress: null,
      reputationScore: STARTING_REPUTATION,
      submittedClaims: "0",
      acceptedClaims: "0",
      rejectedClaims: "0",
      correctVerifications: "0",
      incorrectVerifications: "0",
      updatedAt: new Date().toISOString(),
    }
  );
}

const boundedReputation = (value: number) =>
  Math.max(MIN_REPUTATION, Math.min(MAX_REPUTATION, value));

const verificationWeight = (reputation: number) =>
  Math.max(10, Math.min(200, reputation));

const increment = (value: string, by = 1) =>
  (BigInt(value) + BigInt(by)).toString();

function replaceProfile(
  profiles: IndexedProfile[],
  replacement: IndexedProfile,
): IndexedProfile[] {
  const retained = profiles.filter(
    (profile) => profile.wallet !== replacement.wallet,
  );
  return [replacement, ...retained];
}

export function addDemoClaim(
  state: DemoProtocolState,
  claim: IndexedClaim,
): DemoProtocolState {
  const existingProfile = profileFor(state, claim.submitterWallet);
  const profile = {
    ...existingProfile,
    submittedClaims: increment(existingProfile.submittedClaims),
    updatedAt: new Date().toISOString(),
  };
  return {
    claims: [claim, ...state.claims],
    profiles: replaceProfile(state.profiles, profile),
  };
}

export function addDemoVerification(
  state: DemoProtocolState,
  claimId: string,
  wallet: string,
  choice: VerificationChoice,
): DemoProtocolState {
  const claim = state.claims.find((candidate) => candidate.id === claimId);
  if (!claim) throw new Error("The demonstration claim could not be found.");
  if (claim.status !== "pending")
    throw new Error("This claim is already final.");
  if (claim.submitterWallet === wallet) {
    throw new Error("A submitter cannot verify their own claim.");
  }
  if (
    claim.verifications.some((verification) => verification.wallet === wallet)
  ) {
    throw new Error("This wallet has already verified the claim.");
  }

  const profile = profileFor(state, wallet);
  const weight = verificationWeight(profile.reputationScore);
  const updatedClaim: IndexedClaim = {
    ...claim,
    confirmationWeight:
      claim.confirmationWeight + (choice === "confirm" ? weight : 0),
    challengeWeight:
      claim.challengeWeight + (choice === "challenge" ? weight : 0),
    verificationCount: claim.verificationCount + 1,
    verifications: [
      ...claim.verifications,
      {
        wallet,
        choice,
        weight,
        transactionSignature: null,
        createdAt: new Date().toISOString(),
      },
    ],
  };
  return {
    claims: state.claims.map((candidate) =>
      candidate.id === claimId ? updatedClaim : candidate,
    ),
    profiles: replaceProfile(state.profiles, profile),
  };
}

export function finalizeDemoClaim(
  state: DemoProtocolState,
  claimId: string,
): DemoProtocolState {
  const claim = state.claims.find((candidate) => candidate.id === claimId);
  if (!claim) throw new Error("The demonstration claim could not be found.");
  if (claim.status !== "pending")
    throw new Error("This claim is already final.");
  if (claim.verificationCount < claim.requiredVerifications) {
    throw new Error("At least three independent verifications are required.");
  }

  const outcome =
    claim.confirmationWeight > claim.challengeWeight ? "accepted" : "rejected";
  let profiles = state.profiles;
  const submitter = profileFor(state, claim.submitterWallet);
  profiles = replaceProfile(profiles, {
    ...submitter,
    reputationScore: boundedReputation(
      submitter.reputationScore + (outcome === "accepted" ? 10 : -10),
    ),
    acceptedClaims: increment(
      submitter.acceptedClaims,
      outcome === "accepted" ? 1 : 0,
    ),
    rejectedClaims: increment(
      submitter.rejectedClaims,
      outcome === "rejected" ? 1 : 0,
    ),
    updatedAt: new Date().toISOString(),
  });

  for (const verification of claim.verifications) {
    const verifier = profileFor({ ...state, profiles }, verification.wallet);
    const correct =
      (verification.choice === "confirm" && outcome === "accepted") ||
      (verification.choice === "challenge" && outcome === "rejected");
    profiles = replaceProfile(profiles, {
      ...verifier,
      reputationScore: boundedReputation(
        verifier.reputationScore + (correct ? 3 : -2),
      ),
      correctVerifications: increment(
        verifier.correctVerifications,
        correct ? 1 : 0,
      ),
      incorrectVerifications: increment(
        verifier.incorrectVerifications,
        correct ? 0 : 1,
      ),
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    claims: state.claims.map((candidate) =>
      candidate.id === claimId ? { ...candidate, status: outcome } : candidate,
    ),
    profiles,
  };
}
