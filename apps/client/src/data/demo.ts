import type { ContributorProfile, MGMState } from "@mgm/shared-types";

export interface DemoWallet {
  wallet: string;
  label: string;
  role: string;
}

export const DEMO_WALLETS: DemoWallet[] = [
  { wallet: "DemoMaya111111111111111111111111111111111", label: "Maya", role: "Submitter" },
  { wallet: "DemoSanjay1111111111111111111111111111111", label: "Sanjay", role: "Verifier 1" },
  { wallet: "DemoAsha111111111111111111111111111111111", label: "Asha", role: "Verifier 2" },
  { wallet: "DemoNima111111111111111111111111111111111", label: "Nima", role: "Verifier 3" },
];

function profile(wallet: DemoWallet): ContributorProfile {
  return {
    wallet: wallet.wallet,
    label: wallet.label,
    reputationScore: 100,
    submittedClaims: 0,
    acceptedClaims: 0,
    rejectedClaims: 0,
    correctVerifications: 0,
    incorrectVerifications: 0,
    rewardPoints: 0,
    claimableLamports: 0,
  };
}

export const INITIAL_DEMO_STATE: MGMState = {
  claims: [],
  profiles: DEMO_WALLETS.map(profile),
  rewardReceipts: [],
};
