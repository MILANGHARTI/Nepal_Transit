import "server-only";

import { createPublicKey, verify as verifySignature } from "node:crypto";

import { PublicKey } from "@solana/web3.js";

import {
  canonicalNativeRouteActionMessage,
  nativeRouteSignedEnvelopeSchema,
  type NativeRouteSignedEnvelope,
} from "@/features/native-routes/signed-action";

const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");
const MAX_ACTION_AGE_MS = 5 * 60 * 1_000;
const MAX_FUTURE_SKEW_MS = 30 * 1_000;

export function verifyNativeRouteSignedEnvelope(
  input: unknown,
): NativeRouteSignedEnvelope {
  const envelope = nativeRouteSignedEnvelopeSchema.parse(input);
  const issuedAt = Date.parse(envelope.issuedAt);
  const age = Date.now() - issuedAt;
  if (
    !Number.isFinite(issuedAt) ||
    age > MAX_ACTION_AGE_MS ||
    age < -MAX_FUTURE_SKEW_MS
  ) {
    throw new Error("The signed request expired. Please try again.");
  }
  const publicKey = new PublicKey(envelope.wallet);
  const signature = Buffer.from(envelope.signature, "base64");
  if (signature.length !== 64) {
    throw new Error("The wallet signature is invalid.");
  }
  const key = createPublicKey({
    key: Buffer.concat([ED25519_SPKI_PREFIX, publicKey.toBuffer()]),
    format: "der",
    type: "spki",
  });
  const verified = verifySignature(
    null,
    Buffer.from(
      canonicalNativeRouteActionMessage({
        wallet: envelope.wallet,
        nonce: envelope.nonce,
        issuedAt: envelope.issuedAt,
        action: envelope.action,
        payload: envelope.payload,
      }),
      "utf8",
    ),
    key,
    signature,
  );
  if (!verified) throw new Error("The wallet signature is invalid.");
  return envelope;
}
