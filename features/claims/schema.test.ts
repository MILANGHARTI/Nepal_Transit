import { describe, expect, it } from "vitest";

import { claimFormSchema } from "./schema";
import { routeHashBytes, toOnChainClaimValue } from "@/lib/hashing/claim";

const valid = {
  routeId: "ratnapark-koteshwor",
  claimType: "fareChange" as const,
  value: "40",
  note: "Morning fare",
};

describe("claim form validation", () => {
  it("accepts a bounded fare claim", () => {
    expect(claimFormSchema.parse(valid).value).toBe("40");
  });

  it("rejects fractional and excessive fares", () => {
    expect(claimFormSchema.safeParse({ ...valid, value: "20.5" }).success).toBe(
      false,
    );
    expect(
      claimFormSchema.safeParse({ ...valid, value: "100001" }).success,
    ).toBe(false);
  });

  it("requires a stop action", () => {
    expect(
      claimFormSchema.safeParse({
        ...valid,
        claimType: "stopChange",
        value: "Tinkune",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid delay and enum values", () => {
    expect(
      claimFormSchema.safeParse({
        ...valid,
        claimType: "delayEstimate",
        value: "1441",
      }).success,
    ).toBe(false);
    expect(
      claimFormSchema.safeParse({
        ...valid,
        claimType: "crowdLevel",
        value: "packed",
      }).success,
    ).toBe(false);
  });

  it("normalizes private text before hashing typed values", async () => {
    const lower = await toOnChainClaimValue({
      ...valid,
      claimType: "roadIssue",
      value: "  Kalimati Pothole  ",
    });
    const upper = await toOnChainClaimValue({
      ...valid,
      claimType: "roadIssue",
      value: "KALIMATI POTHOLE",
    });
    expect(lower).toEqual(upper);
  });

  it("decodes only canonical 32-byte route hashes", () => {
    expect(routeHashBytes("00".repeat(32))).toHaveLength(32);
    expect(() => routeHashBytes("not-a-hash")).toThrow(/invalid canonical/);
  });
});
