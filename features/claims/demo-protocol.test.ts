import { describe, expect, it } from "vitest";

import type { IndexedClaim } from "./model";
import {
  addDemoClaim,
  addDemoVerification,
  finalizeDemoClaim,
  type DemoProtocolState,
} from "./demo-protocol";

const claim: IndexedClaim = {
  id: "test-claim",
  chainAddress: null,
  routeId: "ratnapark-koteshwor",
  routeName: "Ratnapark to Koteshwor",
  claimType: "fareChange",
  displayValue: "NPR 40",
  note: "",
  submitterWallet: "submitter",
  submitterReputation: 100,
  status: "pending",
  confirmationWeight: 0,
  challengeWeight: 0,
  verificationCount: 0,
  requiredVerifications: 3,
  transactionSignature: null,
  isDemo: true,
  createdAt: "2026-07-16T00:00:00.000Z",
  verifications: [],
};

const empty: DemoProtocolState = { claims: [], profiles: [] };

describe("in-memory demo protocol", () => {
  it("increments a new submitter profile", () => {
    const next = addDemoClaim(empty, claim);
    expect(next.profiles[0]?.submittedClaims).toBe("1");
    expect(next.profiles[0]?.reputationScore).toBe(100);
  });

  it("prevents self and duplicate verification", () => {
    const state = addDemoClaim(empty, claim);
    expect(() =>
      addDemoVerification(state, claim.id, "submitter", "confirm"),
    ).toThrow(/own claim/);
    const voted = addDemoVerification(state, claim.id, "voter-a", "confirm");
    expect(() =>
      addDemoVerification(voted, claim.id, "voter-a", "challenge"),
    ).toThrow(/already verified/);
  });

  it("requires three voters and applies reputation at finalization", () => {
    let state = addDemoClaim(empty, claim);
    state = addDemoVerification(state, claim.id, "voter-a", "confirm");
    state = addDemoVerification(state, claim.id, "voter-b", "confirm");
    expect(() => finalizeDemoClaim(state, claim.id)).toThrow(/three/);
    state = addDemoVerification(state, claim.id, "voter-c", "challenge");
    state = finalizeDemoClaim(state, claim.id);
    expect(state.claims[0]?.status).toBe("accepted");
    expect(
      state.profiles.find((profile) => profile.wallet === "submitter")
        ?.reputationScore,
    ).toBe(110);
    expect(
      state.profiles.find((profile) => profile.wallet === "voter-c")
        ?.incorrectVerifications,
    ).toBe("1");
  });
});
