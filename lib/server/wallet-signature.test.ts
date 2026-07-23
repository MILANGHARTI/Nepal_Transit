import { generateKeyPairSync, sign as signMessage } from "node:crypto";

import { PublicKey } from "@solana/web3.js";
import { describe, expect, it, vi } from "vitest";

import { canonicalNativeRouteActionMessage } from "@/features/native-routes/signed-action";

vi.mock("server-only", () => ({}));

import { verifyNativeRouteSignedEnvelope } from "./wallet-signature";

function signedEnvelope() {
  const pair = generateKeyPairSync("ed25519");
  const publicDer = pair.publicKey.export({ type: "spki", format: "der" });
  const wallet = new PublicKey(publicDer.subarray(-32)).toBase58();
  const action = {
    wallet,
    nonce: "75200000-0000-4000-8000-000000000001",
    issuedAt: new Date().toISOString(),
    action: "comment" as const,
    payload: {
      routeId: "15200000-0000-4000-8000-000000000001",
      targetPointId: null,
      body: "Useful context",
    },
  };
  const signature = signMessage(
    null,
    Buffer.from(canonicalNativeRouteActionMessage(action), "utf8"),
    pair.privateKey,
  ).toString("base64");
  return { ...action, signature };
}

describe("wallet-signed off-chain actions", () => {
  it("accepts a valid Ed25519 wallet signature", () => {
    const envelope = signedEnvelope();
    expect(verifyNativeRouteSignedEnvelope(envelope)).toMatchObject({
      wallet: envelope.wallet,
      action: "comment",
    });
  });

  it("rejects tampering and stale signed requests", () => {
    const envelope = signedEnvelope();
    expect(() =>
      verifyNativeRouteSignedEnvelope({
        ...envelope,
        payload: { ...envelope.payload, body: "Tampered" },
      }),
    ).toThrow(/signature is invalid/);
    expect(() =>
      verifyNativeRouteSignedEnvelope({
        ...envelope,
        payload: {
          ...envelope.payload,
          targetPointId: "different-waypoint",
        },
      }),
    ).toThrow(/signature is invalid/);
    expect(() =>
      verifyNativeRouteSignedEnvelope({
        ...envelope,
        issuedAt: "2020-01-01T00:00:00.000Z",
      }),
    ).toThrow(/expired/);
  });
});
