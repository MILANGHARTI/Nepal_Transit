// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IndexedClaim, IndexedProfile } from "@/features/claims/model";

import { ContributorProfileWeb } from "./contributor-profile.web";

const mocks = vi.hoisted(() => ({
  connected: false,
  wallet: "ProfileWallet1111111111111111111111111111111",
}));
const wallet = mocks.wallet;

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({ connection: {} }),
  useWallet: () => ({
    connected: mocks.connected,
    publicKey: mocks.connected ? { toBase58: () => mocks.wallet } : null,
  }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: null, isError: false }),
}));

vi.mock("@/components/providers/demo-protocol-provider.web", () => ({
  useDemoProtocol: () => ({ claims: [], profiles: [] }),
}));

vi.mock("@/components/wallet/wallet-button.web", () => ({
  WalletButtonWeb: () => <button type="button">Connect wallet</button>,
}));

vi.mock("@/components/solana/transaction-link", () => ({
  SolanaAddressLink: ({ children }: { children?: React.ReactNode }) => (
    <a href="https://explorer.solana.com/">{children ?? "View on Explorer"}</a>
  ),
  TransactionLink: () => <a href="https://explorer.solana.com/">Transaction</a>,
}));

const profile: IndexedProfile = {
  wallet,
  chainAddress: null,
  reputationScore: 123,
  submittedClaims: "9007199254740993",
  acceptedClaims: "4",
  rejectedClaims: "1",
  correctVerifications: "8",
  incorrectVerifications: "2",
  updatedAt: "2026-07-16T00:00:00.000Z",
};

const claim: IndexedClaim = {
  id: "profile-claim",
  chainAddress: null,
  routeId: "ratnapark-koteshwor",
  routeName: "Ratnapark to Koteshwor",
  claimType: "fareChange",
  displayValue: "NPR 40",
  note: "",
  submitterWallet: wallet,
  submitterReputation: 123,
  status: "accepted",
  confirmationWeight: 300,
  challengeWeight: 0,
  verificationCount: 3,
  requiredVerifications: 3,
  transactionSignature: null,
  isDemo: true,
  createdAt: "2026-07-16T00:00:00.000Z",
  verifications: [],
};

describe("contributor profile", () => {
  beforeEach(() => {
    mocks.connected = false;
    delete process.env.NEXT_PUBLIC_MGM_PROGRAM_ID;
  });

  it("renders the disconnected profile state", () => {
    render(<ContributorProfileWeb indexedProfiles={[]} indexedClaims={[]} />);
    expect(screen.getByText(/Connect a wallet to view/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Connect wallet" }),
    ).toBeInTheDocument();
  });

  it("renders profile counters without losing 64-bit precision", () => {
    mocks.connected = true;
    render(
      <ContributorProfileWeb
        indexedProfiles={[profile]}
        indexedClaims={[claim]}
      />,
    );
    expect(screen.getByText("123")).toBeInTheDocument();
    expect(screen.getByText("9007199254740993")).toBeInTheDocument();
    expect(screen.getByText("Fare change · NPR 40")).toBeInTheDocument();
  });
});
