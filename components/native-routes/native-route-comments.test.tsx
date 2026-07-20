// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NativeRouteComment } from "@/features/native-routes/model";

import { NativeRouteCommentsWeb } from "./native-route-comments.web";

const mocks = vi.hoisted(() => ({
  gateway: vi.fn(),
  wallet: "8Kd9sGqNwP2fMm4uVYc7Zx1Rb3Lt6AeHjQp5CnWs",
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useWallet: () => ({
    connected: true,
    publicKey: { toBase58: () => mocks.wallet },
  }),
}));

vi.mock("@/features/native-routes/gateway.web", () => ({
  sendSignedNativeRouteAction: mocks.gateway,
  getNativeRouteViewerReactions: vi.fn().mockResolvedValue({}),
}));

vi.mock("@/components/providers/native-route-demo-provider.web", () => ({
  useNativeRouteDemo: () => ({
    comments: [],
    reactionFor: () => null,
    comment: vi.fn(() => ({ ok: true })),
    react: vi.fn(() => ({ ok: true })),
    deleteComment: vi.fn(() => ({ ok: true })),
    reportComment: vi.fn(() => ({ ok: true })),
  }),
}));

const comment: NativeRouteComment = {
  id: "25200000-0000-4000-8000-000000000001",
  routeId: "15200000-0000-4000-8000-000000000001",
  authorWallet: "5Xk7Wp3Nc9Vt2Lm8Qa4Hs6Df1YzRbEeUgJwPqK4M",
  body: "Useful route context",
  likeCount: 1,
  dislikeCount: 0,
  viewerReaction: null,
  createdAt: "2026-07-18T04:00:00.000Z",
  deletedAt: null,
  reportCount: 0,
  isDemo: false,
};

describe("Native Route hosted comments", () => {
  beforeEach(() => {
    mocks.gateway.mockReset();
    mocks.wallet = "8Kd9sGqNwP2fMm4uVYc7Zx1Rb3Lt6AeHjQp5CnWs";
  });

  it("validates and creates a signed hosted comment", async () => {
    const user = userEvent.setup();
    const created = {
      ...comment,
      id: "25200000-0000-4000-8000-000000000002",
      body: "A new route note",
      likeCount: 0,
    };
    mocks.gateway.mockResolvedValueOnce(created);
    render(
      <NativeRouteCommentsWeb
        routeId={comment.routeId}
        initialComments={[comment]}
        demoMode={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Post comment" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Comment is required");

    const editor = screen.getByLabelText("Add a comment");
    fireEvent.change(editor, { target: { value: "x".repeat(301) } });
    await user.click(screen.getByRole("button", { name: "Post comment" }));
    expect(screen.getByRole("alert")).toHaveTextContent("300 characters");

    await user.clear(editor);
    await user.type(editor, "A new route note");
    await user.click(screen.getByRole("button", { name: "Post comment" }));
    expect(mocks.gateway).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "comment",
        payload: { routeId: comment.routeId, body: "A new route note" },
      }),
    );
    expect(await screen.findByText("A new route note")).toBeInTheDocument();
  });

  it("optimistically reacts and rolls back after a failed signed request", async () => {
    let rejectRequest: ((reason: Error) => void) | undefined;
    mocks.gateway.mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectRequest = reject;
      }),
    );
    const user = userEvent.setup();
    render(
      <NativeRouteCommentsWeb
        routeId={comment.routeId}
        initialComments={[comment]}
        demoMode={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Like 1" }));
    expect(screen.getByRole("button", { name: "Like 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post comment" })).toBeDisabled();
    await act(async () => {
      rejectRequest?.(new Error("Gateway unavailable"));
    });
    expect(screen.getByRole("button", { name: "Like 1" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Gateway unavailable");
  });

  it("offers delete to the author and report to another wallet", async () => {
    const user = userEvent.setup();
    mocks.wallet = comment.authorWallet;
    mocks.gateway.mockResolvedValueOnce({
      ...comment,
      body: "[deleted]",
      deletedAt: "2026-07-20T00:00:00.000Z",
    });
    const view = render(
      <NativeRouteCommentsWeb
        routeId={comment.routeId}
        initialComments={[comment]}
        demoMode={false}
      />,
    );
    expect(screen.getByRole("button", { name: "Like 1" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Delete my comment" }));
    expect(mocks.gateway).toHaveBeenCalledWith(
      expect.objectContaining({ action: "delete-comment" }),
    );

    view.unmount();
    mocks.wallet = "8Kd9sGqNwP2fMm4uVYc7Zx1Rb3Lt6AeHjQp5CnWs";
    mocks.gateway.mockResolvedValueOnce({ ...comment, reportCount: 1 });
    render(
      <NativeRouteCommentsWeb
        routeId={comment.routeId}
        initialComments={[comment]}
        demoMode={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Report" }));
    expect(mocks.gateway).toHaveBeenCalledWith(
      expect.objectContaining({ action: "report-comment" }),
    );
  });
});
