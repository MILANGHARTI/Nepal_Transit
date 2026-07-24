import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { logger } from "./logger";

describe("lib/server/logger", () => {
  it("formats structured JSON log to stdout for info events", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    logger.info("action_completed", {
      route: "/api/native-routes/actions",
      requestId: "req_12345",
      wallet: "5N6...abc",
      action: "comment",
    });

    expect(consoleSpy).toHaveBeenCalledOnce();
    const rawCall = consoleSpy.mock.calls[0]?.[0] as string;
    const parsed = JSON.parse(rawCall);

    expect(parsed).toMatchObject({
      level: "info",
      event: "action_completed",
      route: "/api/native-routes/actions",
      requestId: "req_12345",
      wallet: "5N6...abc",
      action: "comment",
    });
    expect(parsed.timestamp).toBeDefined();

    consoleSpy.mockRestore();
  });

  it("formats structured JSON log to stderr for error events with claimedWallet and category", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    logger.error("action_failed", {
      route: "/api/native-routes/actions",
      requestId: "req_67890",
      claimedWallet: "5N6...abc",
      action: "comment",
      errorCategory: "cooldown",
    });

    expect(consoleSpy).toHaveBeenCalledOnce();
    const rawCall = consoleSpy.mock.calls[0]?.[0] as string;
    const parsed = JSON.parse(rawCall);

    expect(parsed).toMatchObject({
      level: "error",
      event: "action_failed",
      route: "/api/native-routes/actions",
      requestId: "req_67890",
      claimedWallet: "5N6...abc",
      action: "comment",
      errorCategory: "cooldown",
    });
    expect(parsed.timestamp).toBeDefined();

    consoleSpy.mockRestore();
  });
});
