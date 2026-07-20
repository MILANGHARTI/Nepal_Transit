import { createClient } from "@supabase/supabase-js";
import { Connection, PublicKey } from "@solana/web3.js";
import { z } from "zod";

import {
  assertDevnetConnection,
  decodeClaimAccount,
  decodeContributorProfile,
  decodeNativeRouteProposal,
  decodeNativeRouteVerification,
  decodeRouteAccount,
  decodeVerificationAccount,
  deriveRoutePda,
  type ClaimValue,
  type NativeRouteProposalAccountData,
} from "../packages/mgm-sdk/src/index";

const environmentSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  MGM_PROGRAM_ID: z.string().min(32),
  SOLANA_DEVNET_RPC_URL: z
    .string()
    .url()
    .default("https://api.devnet.solana.com"),
});

const routeRowSchema = z.object({
  id: z.string(),
  route_hash: z.string().regex(/^[0-9a-f]{64}$/),
  chain_address: z.string().nullable(),
});

const nativeRouteRowSchema = z.object({
  id: z.string().uuid(),
  canonical_payload_hash: z.string().regex(/^[0-9a-f]{64}$/),
  chain_proposal_address: z.string().nullable(),
});

const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
const hashBytes = (value: string) => Uint8Array.from(Buffer.from(value, "hex"));

function unixTimestamp(value: bigint, label: string): string {
  if (value < 0n || value > 253_402_300_799n) {
    throw new RangeError(`${label} is outside the supported timestamp range.`);
  }
  return new Date(Number(value) * 1_000).toISOString();
}

function formatPaisa(value: bigint): string {
  const rupees = value / 100n;
  const paisa = value % 100n;
  return paisa === 0n
    ? `NPR ${rupees}`
    : `NPR ${rupees}.${paisa.toString().padStart(2, "0")}`;
}

function databaseClaimType(value: ClaimValue["kind"]) {
  return {
    fareChange: "fare",
    routeStatus: "route_status",
    stopChange: "stop_status",
    delayEstimate: "delay",
    crowdLevel: "crowd_level",
    roadIssue: "road_issue",
  }[value] as
    | "fare"
    | "route_status"
    | "stop_status"
    | "delay"
    | "crowd_level"
    | "road_issue";
}

function displayValue(value: ClaimValue): string {
  switch (value.kind) {
    case "fareChange":
      return formatPaisa(value.amountPaisa);
    case "routeStatus":
      return `Route ${value.status}`;
    case "stopChange":
      return `Stop ${value.action} · SHA-256 ${hex(value.stopHash)}`;
    case "delayEstimate":
      return `About ${value.minutes} minutes`;
    case "crowdLevel":
      return `${value.level} crowd level`;
    case "roadIssue":
      return `${value.active ? "Active" : "Resolved"} road issue · SHA-256 ${hex(value.issueHash)}`;
  }
}

function indexedNativeRouteStatus(
  status: NativeRouteProposalAccountData["status"],
) {
  return status === "accepted"
    ? "verified"
    : status === "rejected"
      ? "rejected"
      : "pending";
}

function indexedNativeRouteTrustScore(
  status: NativeRouteProposalAccountData["status"],
  confirmations: number,
  challenges: number,
  submitterReputation: number,
) {
  const total = confirmations + challenges;
  const ratio = total === 0 ? 0 : confirmations / total;
  const statusScore =
    status === "accepted" ? 70 : status === "rejected" ? 5 : 15;
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(statusScore + ratio * 20 + (submitterReputation / 1_000) * 10),
    ),
  );
}

async function main() {
  const env = environmentSchema.parse({
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    MGM_PROGRAM_ID: process.env.MGM_PROGRAM_ID,
    SOLANA_DEVNET_RPC_URL: process.env.SOLANA_DEVNET_RPC_URL,
  });
  const programId = new PublicKey(env.MGM_PROGRAM_ID);
  const connection = new Connection(env.SOLANA_DEVNET_RPC_URL, "confirmed");
  await assertDevnetConnection(connection);

  const program = await connection.getAccountInfo(programId, "confirmed");
  if (!program?.executable) {
    throw new Error("MGM_PROGRAM_ID is not an executable Devnet program.");
  }

  const supabase = createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const [routeResponse, nativeRouteResponse] = await Promise.all([
    supabase.from("routes").select("id,route_hash,chain_address"),
    supabase
      .from("native_routes")
      .select("id,canonical_payload_hash,chain_proposal_address")
      .eq("is_demo", false),
  ]);
  if (routeResponse.error) throw routeResponse.error;
  if (nativeRouteResponse.error) throw nativeRouteResponse.error;
  const routes = z.array(routeRowSchema).parse(routeResponse.data);
  const nativeRoutes = z
    .array(nativeRouteRowSchema)
    .parse(nativeRouteResponse.data);
  const routeByAddress = new Map<string, string>();
  for (const route of routes) {
    const [address] = deriveRoutePda(hashBytes(route.route_hash), programId);
    const base58 = address.toBase58();
    if (route.chain_address && route.chain_address !== base58) {
      throw new Error(
        `Route ${route.id} has a chain address that does not match its canonical hash.`,
      );
    }
    routeByAddress.set(base58, route.id);
  }
  const nativeRouteByHash = new Map(
    nativeRoutes.map((route) => [route.canonical_payload_hash, route]),
  );

  const response = await connection.getProgramAccounts(programId, {
    commitment: "confirmed",
    withContext: true,
  });
  const slot = response.context.slot;
  const observedAt = new Date().toISOString();
  const profiles: Array<Record<string, unknown>> = [];
  const profileReputationByWallet = new Map<string, number>();
  const claims: Array<Record<string, unknown>> = [];
  const routeSnapshots: Array<{
    id: string;
    values: Record<string, unknown>;
  }> = [];
  const pendingVerifications: Array<{
    address: string;
    claimAddress: string;
    wallet: string;
    choice: string;
    weight: string;
    createdAt: string;
  }> = [];
  const nativeProposals: Array<{
    address: string;
    data: NativeRouteProposalAccountData;
  }> = [];
  const pendingNativeVerifications: Array<{
    address: string;
    proposalAddress: string;
    wallet: string;
    choice: string;
    weight: string;
    createdAt: string;
  }> = [];

  for (const entry of response.value) {
    const data = new Uint8Array(entry.account.data);
    try {
      const profile = decodeContributorProfile(data);
      profiles.push({
        wallet: profile.wallet.toBase58(),
        chain_address: entry.pubkey.toBase58(),
        reputation_score: profile.reputationScore,
        submitted_claims: profile.submittedClaimCount.toString(),
        accepted_claims: profile.acceptedClaimCount.toString(),
        rejected_claims: profile.rejectedClaimCount.toString(),
        correct_verifications: profile.correctVerificationCount.toString(),
        incorrect_verifications: profile.incorrectVerificationCount.toString(),
        source_slot: slot,
        chain_updated_at: observedAt,
        updated_at: observedAt,
      });
      profileReputationByWallet.set(
        profile.wallet.toBase58(),
        profile.reputationScore,
      );
      continue;
    } catch {}

    try {
      const route = decodeRouteAccount(data);
      const address = entry.pubkey.toBase58();
      const routeId = routeByAddress.get(address);
      if (!routeId) continue;
      const values: Record<string, unknown> = {
        chain_address: address,
        status: route.routeStatus,
        confidence_bps: route.confidence * 100,
        updated_at: observedAt,
      };
      if (route.latestVerifiedFare > 0n) {
        if (route.latestVerifiedFare % 100n === 0n) {
          values.fare_npr = Number(route.latestVerifiedFare / 100n);
        }
      }
      if (route.lastVerifiedTimestamp > 0n) {
        values.last_verified_at = unixTimestamp(
          route.lastVerifiedTimestamp,
          "Route verification timestamp",
        );
      }
      routeSnapshots.push({ id: routeId, values });
      continue;
    } catch {}

    try {
      const claim = decodeClaimAccount(data);
      const routeId = routeByAddress.get(claim.route.toBase58());
      if (!routeId) continue;
      claims.push({
        chain_address: entry.pubkey.toBase58(),
        route_id: routeId,
        claim_id_on_chain: claim.claimId.toString(),
        submitter_wallet: claim.submitter.toBase58(),
        claim_type: databaseClaimType(claim.claimValue.kind),
        value_text: displayValue(claim.claimValue),
        note: "",
        payload_hash: hex(claim.payloadHash),
        status: claim.status,
        confirmation_weight: claim.confirmationWeight.toString(),
        challenge_weight: claim.challengeWeight.toString(),
        verification_count: claim.verificationCount,
        is_demo: true,
        created_at: unixTimestamp(
          claim.creationTimestamp,
          "Claim creation timestamp",
        ),
        source_slot: slot,
        chain_updated_at: observedAt,
      });
      continue;
    } catch {}

    try {
      const verification = decodeVerificationAccount(data);
      pendingVerifications.push({
        address: entry.pubkey.toBase58(),
        claimAddress: verification.claim.toBase58(),
        wallet: verification.verifier.toBase58(),
        choice: verification.choice,
        weight: verification.verificationWeight.toString(),
        createdAt: unixTimestamp(
          verification.timestamp,
          "Verification timestamp",
        ),
      });
      continue;
    } catch {}

    try {
      const proposal = decodeNativeRouteProposal(data);
      nativeProposals.push({
        address: entry.pubkey.toBase58(),
        data: proposal,
      });
      continue;
    } catch {}

    try {
      const verification = decodeNativeRouteVerification(data);
      pendingNativeVerifications.push({
        address: entry.pubkey.toBase58(),
        proposalAddress: verification.proposal.toBase58(),
        wallet: verification.verifier.toBase58(),
        choice: verification.choice,
        weight: verification.verificationWeight.toString(),
        createdAt: unixTimestamp(
          verification.timestamp,
          "Native Route verification timestamp",
        ),
      });
    } catch {}
  }

  if (profiles.length > 0) {
    const result = await supabase
      .from("contributor_profiles")
      .upsert(profiles, { onConflict: "wallet" });
    if (result.error) throw result.error;
  }
  for (const route of routeSnapshots) {
    const result = await supabase
      .from("routes")
      .update(route.values)
      .eq("id", route.id);
    if (result.error) throw result.error;
  }
  if (claims.length > 0) {
    const result = await supabase
      .from("claims")
      .upsert(claims, { onConflict: "chain_address" });
    if (result.error) throw result.error;
  }

  const indexedClaims = await supabase
    .from("claims")
    .select("id,chain_address")
    .not("chain_address", "is", null);
  if (indexedClaims.error) throw indexedClaims.error;
  const claimIds = new Map(
    indexedClaims.data.map((claim) => [claim.chain_address, claim.id]),
  );
  const verifications = pendingVerifications.flatMap((verification) => {
    const claimId = claimIds.get(verification.claimAddress);
    if (!claimId) return [];
    return [
      {
        chain_address: verification.address,
        claim_id: claimId,
        verifier_wallet: verification.wallet,
        choice: verification.choice,
        weight: verification.weight,
        created_at: verification.createdAt,
        source_slot: slot,
        chain_updated_at: observedAt,
      },
    ];
  });
  if (verifications.length > 0) {
    const result = await supabase
      .from("verifications")
      .upsert(verifications, { onConflict: "chain_address" });
    if (result.error) throw result.error;
  }

  const nativeRouteIdByProposal = new Map<string, string>();
  let indexedNativeProposalCount = 0;
  for (const proposal of nativeProposals) {
    const hash = hex(proposal.data.routeHash);
    const route = nativeRouteByHash.get(hash);
    if (!route) continue;
    if (!route.chain_proposal_address) continue;
    if (route.chain_proposal_address !== proposal.address) {
      throw new Error(
        `Native Route ${route.id} has a chain address that does not match its canonical hash proposal.`,
      );
    }
    nativeRouteIdByProposal.set(proposal.address, route.id);
    const confirmations = proposal.data.verifications.filter(
      (record) => record.choice === "confirm",
    ).length;
    const challenges = proposal.data.verifications.filter(
      (record) => record.choice === "challenge",
    ).length;
    const lastConfirmedAt = pendingNativeVerifications
      .filter(
        (verification) =>
          verification.proposalAddress === proposal.address &&
          verification.choice === "confirm",
      )
      .map((verification) => verification.createdAt)
      .sort()
      .at(-1);
    const submitterWallet = proposal.data.submitter.toBase58();
    const submitterReputation =
      profileReputationByWallet.get(submitterWallet) ?? 100;
    const values: Record<string, unknown> = {
      chain_proposal_address: proposal.address,
      submitter_wallet: submitterWallet,
      submitter_reputation: submitterReputation,
      status: indexedNativeRouteStatus(proposal.data.status),
      confirmation_count: confirmations,
      challenge_count: challenges,
      trust_score: indexedNativeRouteTrustScore(
        proposal.data.status,
        confirmations,
        challenges,
        submitterReputation,
      ),
      source_slot: slot,
      chain_updated_at: observedAt,
      updated_at: observedAt,
    };
    if (lastConfirmedAt) {
      values.last_confirmed_at = lastConfirmedAt;
    }
    const result = await supabase
      .from("native_routes")
      .update(values)
      .eq("id", route.id);
    if (result.error) throw result.error;
    indexedNativeProposalCount += 1;
  }

  const nativeVerifications = pendingNativeVerifications.flatMap(
    (verification) => {
      const routeId = nativeRouteIdByProposal.get(verification.proposalAddress);
      if (!routeId) return [];
      return [
        {
          chain_address: verification.address,
          route_id: routeId,
          proposal_address: verification.proposalAddress,
          verifier_wallet: verification.wallet,
          choice: verification.choice,
          weight: verification.weight,
          created_at: verification.createdAt,
          source_slot: slot,
          chain_updated_at: observedAt,
        },
      ];
    },
  );
  if (nativeVerifications.length > 0) {
    const result = await supabase
      .from("native_route_verifications")
      .upsert(nativeVerifications, { onConflict: "chain_address" });
    if (result.error) throw result.error;
  }

  process.stdout.write(
    `Indexed confirmed Devnet slot ${slot}: ${routeSnapshots.length} routes, ${profiles.length} profiles, ${claims.length} claims, ${verifications.length} claim verifications, ${indexedNativeProposalCount} Native Route proposals, ${nativeVerifications.length} Native Route verifications.\n`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Devnet index synchronization failed: ${message}\n`);
  process.exitCode = 1;
});
