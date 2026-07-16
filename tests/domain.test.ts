import { describe, expect, it } from "vitest";
import {
  canFinalize,
  claimReward,
  finalizeClaim,
  submitClaim,
  verifyClaim,
  type ContributorProfile,
  type MGMState,
} from "@mgm/shared-types";

const profiles: ContributorProfile[] = ["maya", "sanjay", "asha", "nima"].map((wallet) => ({
  wallet,
  label: wallet,
  reputationScore: 100,
  submittedClaims: 0,
  acceptedClaims: 0,
  rejectedClaims: 0,
  correctVerifications: 0,
  incorrectVerifications: 0,
  rewardPoints: 0,
  claimableLamports: 0,
}));

function stateWithClaim(): MGMState {
  return submitClaim(
    { claims: [], profiles, rewardReceipts: [] },
    {
      id: "claim-1",
      routeId: "route-1",
      submitterWallet: "maya",
      type: "fare",
      value: "30",
      note: "Demo",
      payloadHash: "hash",
      createdAt: "2026-07-16T00:00:00.000Z",
      simulated: true,
    },
  );
}

describe("MGM trust cycle", () => {
  it("blocks self and duplicate verification", () => {
    const state = stateWithClaim();
    expect(() => verifyClaim(state, "claim-1", "maya", "confirm", "now")).toThrow(
      "cannot verify your own",
    );
    const voted = verifyClaim(state, "claim-1", "sanjay", "confirm", "now");
    expect(() => verifyClaim(voted, "claim-1", "sanjay", "confirm", "now")).toThrow(
      "already verified",
    );
  });

  it("finalizes after three wallets and updates reputation and rewards", () => {
    let state = stateWithClaim();
    for (const wallet of ["sanjay", "asha", "nima"]) {
      state = verifyClaim(state, "claim-1", wallet, "confirm", "now");
    }
    expect(canFinalize(state.claims[0]!)).toBe(true);
    state = finalizeClaim(state, "claim-1", "later");
    expect(state.claims[0]!.status).toBe("accepted");
    expect(state.profiles.find((item) => item.wallet === "maya")?.reputationScore).toBe(110);
    expect(state.profiles.find((item) => item.wallet === "sanjay")?.reputationScore).toBe(103);
    state = claimReward(state, "maya", "receipt", "later");
    expect(state.rewardReceipts[0]?.lamports).toBe(10_000_000);
    expect(() => claimReward(state, "maya", "again", "later")).toThrow("No Devnet reward");
  });
});
