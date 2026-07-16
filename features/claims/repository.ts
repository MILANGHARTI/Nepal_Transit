import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { z } from "zod";

import { MIN_VERIFIERS } from "@mgm/sdk";

import { demoClaimFixtures, demoProfileFixtures } from "./fixtures";
import type { ClaimIndexResult, IndexedClaim, IndexedProfile } from "./model";
import {
  claimStatusSchema,
  verificationChoiceSchema,
  type ClaimType,
} from "./schema";

const configSchema = z.object({
  url: z.string().url(),
  publishableKey: z.string().min(20),
});

const nonnegativeSafeInteger = z
  .union([z.number(), z.string()])
  .transform((value, context) => {
    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 0) {
      context.addIssue({
        code: "custom",
        message: "Expected a non-negative safe integer.",
      });
      return z.NEVER;
    }
    return parsed;
  });

const nonnegativeIntegerString = z
  .union([z.number(), z.string()])
  .transform((value, context) => {
    if (typeof value === "number") {
      if (!Number.isSafeInteger(value) || value < 0) {
        context.addIssue({
          code: "custom",
          message: "A database counter exceeded JavaScript's safe range.",
        });
        return z.NEVER;
      }
      return String(value);
    }
    if (!/^\d+$/.test(value)) {
      context.addIssue({ code: "custom", message: "Expected an integer." });
      return z.NEVER;
    }
    return BigInt(value).toString();
  });

const claimRowSchema = z.object({
  id: z.string(),
  chain_address: z.string().nullable(),
  route_id: z.string(),
  claim_type: z.enum([
    "fare",
    "route_status",
    "stop_status",
    "delay",
    "crowd_level",
    "road_issue",
  ]),
  value_text: z.string(),
  note: z.string(),
  submitter_wallet: z.string(),
  status: claimStatusSchema,
  confirmation_weight: nonnegativeSafeInteger,
  challenge_weight: nonnegativeSafeInteger,
  verification_count: nonnegativeSafeInteger,
  transaction_signature: z.string().nullable(),
  is_demo: z.boolean(),
  created_at: z.string(),
});

const verificationRowSchema = z.object({
  claim_id: z.string(),
  verifier_wallet: z.string(),
  choice: verificationChoiceSchema,
  weight: nonnegativeSafeInteger,
  transaction_signature: z.string().nullable(),
  created_at: z.string(),
});

const profileRowSchema = z.object({
  wallet: z.string(),
  chain_address: z.string().nullable(),
  reputation_score: nonnegativeSafeInteger,
  submitted_claims: nonnegativeIntegerString,
  accepted_claims: nonnegativeIntegerString,
  rejected_claims: nonnegativeIntegerString,
  correct_verifications: nonnegativeIntegerString,
  incorrect_verifications: nonnegativeIntegerString,
  updated_at: z.string(),
});

const routeNameRowSchema = z.object({ id: z.string(), name: z.string() });

const databaseClaimType: Record<
  z.infer<typeof claimRowSchema>["claim_type"],
  ClaimType
> = {
  fare: "fareChange",
  route_status: "routeStatus",
  stop_status: "stopChange",
  delay: "delayEstimate",
  crowd_level: "crowdLevel",
  road_issue: "roadIssue",
};

function fallback(notice: string | null): ClaimIndexResult {
  return {
    claims: demoClaimFixtures,
    profiles: demoProfileFixtures,
    source: "fixture",
    notice,
  };
}

export const getClaimIndex = cache(async (): Promise<ClaimIndexResult> => {
  const config = configSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!config.success)
    return fallback("Local demonstration claims are active.");

  try {
    const supabase = createClient(config.data.url, config.data.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const [
      claimResponse,
      verificationResponse,
      profileResponse,
      routeResponse,
    ] = await Promise.all([
      supabase.from("claims").select("*").order("created_at", {
        ascending: false,
      }),
      supabase.from("verifications").select("*").order("created_at"),
      supabase.from("contributor_profiles").select("*"),
      supabase.from("routes").select("id,name"),
    ]);

    if (
      claimResponse.error ||
      verificationResponse.error ||
      profileResponse.error ||
      routeResponse.error
    ) {
      return fallback(
        "The public chain index could not be reached; local demonstration claims are active.",
      );
    }

    const claimRows = z.array(claimRowSchema).parse(claimResponse.data);
    const verificationRows = z
      .array(verificationRowSchema)
      .parse(verificationResponse.data);
    const profileRows = z.array(profileRowSchema).parse(profileResponse.data);
    const routeRows = z.array(routeNameRowSchema).parse(routeResponse.data);
    const routeNames = new Map(
      routeRows.map((route) => [route.id, route.name]),
    );
    const reputations = new Map(
      profileRows.map((profile) => [profile.wallet, profile.reputation_score]),
    );

    const claims: IndexedClaim[] = claimRows.map((claim) => ({
      id: claim.id,
      chainAddress: claim.chain_address,
      routeId: claim.route_id,
      routeName: routeNames.get(claim.route_id) ?? claim.route_id,
      claimType: databaseClaimType[claim.claim_type],
      displayValue: claim.value_text,
      note: claim.note,
      submitterWallet: claim.submitter_wallet,
      submitterReputation: reputations.get(claim.submitter_wallet) ?? 100,
      status: claim.status,
      confirmationWeight: claim.confirmation_weight,
      challengeWeight: claim.challenge_weight,
      verificationCount: claim.verification_count,
      requiredVerifications: MIN_VERIFIERS,
      transactionSignature: claim.transaction_signature,
      isDemo: claim.is_demo,
      createdAt: claim.created_at,
      verifications: verificationRows
        .filter((verification) => verification.claim_id === claim.id)
        .map((verification) => ({
          wallet: verification.verifier_wallet,
          choice: verification.choice,
          weight: verification.weight,
          transactionSignature: verification.transaction_signature,
          createdAt: verification.created_at,
        })),
    }));

    const profiles: IndexedProfile[] = profileRows.map((profile) => ({
      wallet: profile.wallet,
      chainAddress: profile.chain_address,
      reputationScore: profile.reputation_score,
      submittedClaims: profile.submitted_claims,
      acceptedClaims: profile.accepted_claims,
      rejectedClaims: profile.rejected_claims,
      correctVerifications: profile.correct_verifications,
      incorrectVerifications: profile.incorrect_verifications,
      updatedAt: profile.updated_at,
    }));

    return { claims, profiles, source: "supabase", notice: null };
  } catch {
    return fallback(
      "The public chain index returned invalid data; local demonstration claims are active.",
    );
  }
});

export async function getClaimsForRoute(routeId: string) {
  const result = await getClaimIndex();
  return {
    ...result,
    claims: result.claims.filter((claim) => claim.routeId === routeId),
  };
}
