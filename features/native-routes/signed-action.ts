import { z } from "zod";

export const nativeRouteSignedActionSchema = z.object({
  wallet: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/),
  nonce: z.string().uuid(),
  issuedAt: z.string().datetime(),
  action: z.enum(["comment", "delete-comment", "report-comment", "react"]),
  payload: z.unknown(),
});

export const nativeRouteSignedEnvelopeSchema =
  nativeRouteSignedActionSchema.extend({
    signature: z.string().min(80).max(100),
  });

export type NativeRouteSignedAction = z.infer<
  typeof nativeRouteSignedActionSchema
>;
export type NativeRouteSignedEnvelope = z.infer<
  typeof nativeRouteSignedEnvelopeSchema
>;

export function canonicalNativeRouteActionMessage(
  action: NativeRouteSignedAction,
) {
  return `MGM off-chain action v1\n${JSON.stringify({
    wallet: action.wallet,
    nonce: action.nonce,
    issuedAt: action.issuedAt,
    action: action.action,
    payload: action.payload,
  })}`;
}
