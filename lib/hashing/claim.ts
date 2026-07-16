import type { ClaimValue } from "@mgm/sdk";

import type { ValidClaimForm } from "@/features/claims/schema";

const encoder = new TextEncoder();

const canonicalText = (value: string) =>
  value.trim().normalize("NFC").toLowerCase();

export function routeHashBytes(value: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/.test(value)) {
    throw new Error("The route has an invalid canonical hash.");
  }
  return Uint8Array.from(
    value.match(/.{2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? [],
  );
}

export async function sha256Utf8(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return new Uint8Array(digest);
}

export function canonicalClaimPayload(input: ValidClaimForm): string {
  return JSON.stringify({
    routeId: input.routeId,
    claimType: input.claimType,
    value: input.value,
    stopAction:
      input.claimType === "stopChange" ? (input.stopAction ?? null) : null,
    note: input.note,
  });
}

export async function toOnChainClaimValue(
  input: ValidClaimForm,
): Promise<ClaimValue> {
  switch (input.claimType) {
    case "fareChange":
      return { kind: "fareChange", amountPaisa: BigInt(input.value) * 100n };
    case "routeStatus":
      return {
        kind: "routeStatus",
        status: input.value as "active" | "inactive" | "delayed",
      };
    case "stopChange":
      return {
        kind: "stopChange",
        stopHash: await sha256Utf8(canonicalText(input.value)),
        action: input.stopAction ?? "missing",
      };
    case "delayEstimate":
      return { kind: "delayEstimate", minutes: Number(input.value) };
    case "crowdLevel":
      return {
        kind: "crowdLevel",
        level: input.value as "low" | "moderate" | "high",
      };
    case "roadIssue":
      return {
        kind: "roadIssue",
        issueHash: await sha256Utf8(canonicalText(input.value)),
        active: true,
      };
  }
}

export function claimDisplayValue(input: ValidClaimForm): string {
  switch (input.claimType) {
    case "fareChange":
      return `NPR ${input.value}`;
    case "routeStatus":
      return `Route ${input.value}`;
    case "stopChange":
      return `${input.value} · ${input.stopAction ?? "missing"}`;
    case "delayEstimate":
      return `About ${input.value} minutes`;
    case "crowdLevel":
      return `${input.value[0]?.toUpperCase()}${input.value.slice(1)} crowd level`;
    case "roadIssue":
      return input.value;
  }
}
