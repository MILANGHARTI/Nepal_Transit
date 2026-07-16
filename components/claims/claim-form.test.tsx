// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MGMClientError, MGM_LOCAL_PROGRAM_ID } from "@mgm/sdk";

import { demoRoutes } from "@/features/routes/fixtures";

import { ClaimFormWeb } from "./claim-form.web";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  submit: vi.fn(),
  demoSubmit: vi.fn(() => ({ ok: true as const })),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({ connection: {} }),
  useWallet: () => ({
    connected: true,
    publicKey: {
      toBase58: () => "TestWallet111111111111111111111111111111111",
    },
  }),
}));

vi.mock("@/components/wallet/wallet-provider.web", () => ({
  useMgmWalletStatus: () => ({ networkStatus: "devnet" }),
}));

vi.mock("@/components/providers/demo-protocol-provider.web", () => ({
  useDemoProtocol: () => ({
    claims: [],
    profiles: [],
    submit: mocks.demoSubmit,
  }),
}));

vi.mock("@/features/claims/chain.web", () => ({
  submitClaimOnDevnet: mocks.submit,
}));

async function reviewFareClaim() {
  const user = userEvent.setup();
  render(
    <ClaimFormWeb routes={demoRoutes} initialRouteId="ratnapark-koteshwor" />,
  );
  await user.type(screen.getByLabelText("New fare (NPR)"), "40");
  await user.click(screen.getByRole("button", { name: "Review claim" }));
  expect(await screen.findByText("Review before signing")).toBeInTheDocument();
  return user;
}

describe("claim transaction states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_MGM_PROGRAM_ID = MGM_LOCAL_PROGRAM_ID.toBase58();
  });

  it("shows pending and confirmed transaction states", async () => {
    let resolveTransaction:
      | ((value: { signature: string; claimAddress: string }) => void)
      | undefined;
    mocks.submit.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTransaction = resolve;
      }),
    );
    const user = await reviewFareClaim();

    await user.click(
      screen.getByRole("button", { name: "Sign Devnet transaction" }),
    );
    expect(
      screen.getByRole("button", { name: "Waiting for wallet…" }),
    ).toBeDisabled();

    await act(async () => {
      resolveTransaction?.({
        signature: "confirmed-signature",
        claimAddress: "claim-address",
      });
    });
    expect(await screen.findByText("Claim submitted.")).toBeInTheDocument();
    expect(screen.getByText("Confirmed on Devnet")).toBeInTheDocument();
  });

  it("shows a safe failed-transaction message", async () => {
    mocks.submit.mockRejectedValueOnce(new MGMClientError("wallet-rejected"));
    const user = await reviewFareClaim();

    await user.click(
      screen.getByRole("button", { name: "Sign Devnet transaction" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "wallet request was cancelled",
    );
    expect(screen.queryByText("Claim submitted.")).not.toBeInTheDocument();
  });
});
