import { NextResponse } from "next/server";
import { Connection, PublicKey } from "@solana/web3.js";
import { z } from "zod";

import {
  assertDevnetConnection,
  decodeNativeRouteProposal,
  deriveNativeRouteProposalPda,
} from "@mgm/sdk";

import { nativeRoutePayloadSchema } from "@/features/native-routes/schema";
import { hashNativeRoutePayloadHex } from "@/lib/hashing/native-route";
import { createSupabaseAdmin } from "@/lib/server/supabase-admin";

export const runtime = "nodejs";

const publicationSchema = z.object({
  id: z.string().uuid(),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(120),
  proposalAddress: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/),
  transactionSignature: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{64,100}$/),
  route: nativeRoutePayloadSchema,
});

function unixTimestamp(value: bigint) {
  if (value < 0n || value > 253_402_300_799n) {
    throw new Error("The proposal timestamp is invalid.");
  }
  return new Date(Number(value) * 1_000).toISOString();
}

function routeStatus(status: "pending" | "accepted" | "rejected") {
  return status === "accepted"
    ? "verified"
    : status === "rejected"
      ? "rejected"
      : "pending";
}

function trustScore(
  status: "pending" | "accepted" | "rejected",
  confirmations: number,
  challenges: number,
) {
  const total = confirmations + challenges;
  const ratio = total === 0 ? 0 : confirmations / total;
  const base = status === "accepted" ? 70 : status === "rejected" ? 5 : 15;
  return Math.max(0, Math.min(100, Math.round(base + ratio * 20 + 1)));
}

function reference(placeId: string | null, label: string) {
  return placeId
    ? `place:${placeId}`
    : `label:${label.toLocaleLowerCase("en").replace(/\s+/g, "-")}`;
}

const safePublicationMessages = new Set([
  "The proposal timestamp is invalid.",
  "The trusted Devnet program ID is not configured.",
  "The configured MGM program is not deployed on Devnet.",
  "The Native Route proposal is not an MGM account.",
  "The Native Route proposal PDA is invalid.",
  "The reviewed route does not match its Devnet hash.",
  "The publication transaction is not confirmed.",
  "The confirmed transaction does not contain this MGM proposal.",
  "This route hash is already bound to another proposal.",
  "Hosted Native Route writes are not configured.",
  "MGM transactions are restricted to Solana Devnet.",
  "Solana Devnet could not be reached. Please try again shortly.",
]);

function safePublicationError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return safePublicationMessages.has(message)
    ? message
    : "The confirmed proposal could not be indexed yet.";
}

export async function POST(request: Request) {
  let createdRouteId: string | null = null;
  try {
    const publication = publicationSchema.parse(await request.json());
    const programValue =
      process.env.MGM_PROGRAM_ID ?? process.env.NEXT_PUBLIC_MGM_PROGRAM_ID;
    if (!programValue) {
      throw new Error("The trusted Devnet program ID is not configured.");
    }
    const programId = new PublicKey(programValue);
    const proposalAddress = new PublicKey(publication.proposalAddress);
    const connection = new Connection(
      process.env.SOLANA_DEVNET_RPC_URL ?? "https://api.devnet.solana.com",
      "confirmed",
    );
    await assertDevnetConnection(connection);
    const program = await connection.getAccountInfo(programId, "confirmed");
    if (!program?.executable) {
      throw new Error("The configured MGM program is not deployed on Devnet.");
    }
    const proposalResult = await connection.getAccountInfoAndContext(
      proposalAddress,
      "confirmed",
    );
    if (
      !proposalResult.value ||
      !proposalResult.value.owner.equals(programId)
    ) {
      throw new Error("The Native Route proposal is not an MGM account.");
    }
    const proposal = decodeNativeRouteProposal(
      new Uint8Array(proposalResult.value.data),
    );
    const [derivedProposal] = deriveNativeRouteProposalPda(
      proposal.submitter,
      proposal.proposalId,
      programId,
    );
    if (!derivedProposal.equals(proposalAddress)) {
      throw new Error("The Native Route proposal PDA is invalid.");
    }
    const payloadHash = await hashNativeRoutePayloadHex(publication.route);
    const chainHash = Buffer.from(proposal.routeHash).toString("hex");
    if (
      payloadHash !== chainHash ||
      proposal.payloadVersion !== publication.route.payloadVersion ||
      proposal.travelMode !== publication.route.travelMode
    ) {
      throw new Error("The reviewed route does not match its Devnet hash.");
    }

    const signature = await connection.getSignatureStatuses(
      [publication.transactionSignature],
      { searchTransactionHistory: true },
    );
    const signatureStatus = signature.value[0];
    if (
      !signatureStatus ||
      signatureStatus.err ||
      !["confirmed", "finalized"].includes(
        signatureStatus.confirmationStatus ?? "",
      )
    ) {
      throw new Error("The publication transaction is not confirmed.");
    }
    const transaction = await connection.getParsedTransaction(
      publication.transactionSignature,
      { commitment: "confirmed", maxSupportedTransactionVersion: 0 },
    );
    const transactionKeys =
      transaction?.transaction.message.accountKeys.map((key) => key.pubkey) ??
      [];
    if (
      !transactionKeys.some((key) => key.equals(programId)) ||
      !transactionKeys.some((key) => key.equals(proposalAddress))
    ) {
      throw new Error(
        "The confirmed transaction does not contain this MGM proposal.",
      );
    }

    const supabase = createSupabaseAdmin();
    const existing = await supabase
      .from("native_routes")
      .select("id,slug,chain_proposal_address,transaction_signature")
      .eq("canonical_payload_hash", payloadHash)
      .eq("is_demo", false)
      .maybeSingle();
    if (existing.error) throw existing.error;
    if (
      existing.data?.chain_proposal_address &&
      existing.data.chain_proposal_address !== publication.proposalAddress
    ) {
      throw new Error("This route hash is already bound to another proposal.");
    }

    const confirmations = proposal.verifications.filter(
      (record) => record.choice === "confirm",
    ).length;
    const challenges = proposal.verifications.filter(
      (record) => record.choice === "challenge",
    ).length;
    const id = existing.data?.id ?? publication.id;
    const now = new Date().toISOString();
    const routeValues = {
      id,
      slug: existing.data?.slug ?? publication.slug,
      payload_version: publication.route.payloadVersion,
      origin_reference: reference(
        publication.route.origin.placeId,
        publication.route.origin.label,
      ),
      destination_reference: reference(
        publication.route.destination.placeId,
        publication.route.destination.label,
      ),
      origin_place_id: publication.route.origin.placeId,
      destination_place_id: publication.route.destination.placeId,
      origin_label: publication.route.origin.label,
      destination_label: publication.route.destination.label,
      travel_mode: publication.route.travelMode,
      estimated_duration_minutes: publication.route.estimatedDurationMinutes,
      estimated_cost_npr: publication.route.estimatedCostNpr,
      long_journey: publication.route.longJourney,
      best_travel_time: publication.route.bestTravelTime,
      accessibility_info: publication.route.accessibilityInfo,
      traffic_warning: publication.route.trafficWarning,
      road_condition_warning: publication.route.roadConditionWarning,
      local_tip: publication.route.localTip,
      description: publication.route.description,
      submitter_wallet: proposal.submitter.toBase58(),
      canonical_payload_hash: payloadHash,
      chain_proposal_address: publication.proposalAddress,
      transaction_signature:
        existing.data?.transaction_signature ??
        publication.transactionSignature,
      status: routeStatus(proposal.status),
      confirmation_count: confirmations,
      challenge_count: challenges,
      trust_score: trustScore(proposal.status, confirmations, challenges),
      last_submission_at: unixTimestamp(proposal.creationTimestamp),
      source_slot: Math.max(proposalResult.context.slot, signatureStatus.slot),
      chain_updated_at: now,
      is_demo: false,
      updated_at: now,
    };
    if (existing.data) {
      const result = await supabase
        .from("native_routes")
        .update(routeValues)
        .eq("id", id);
      if (result.error) throw result.error;
    } else {
      const result = await supabase.from("native_routes").insert({
        ...routeValues,
        created_at: unixTimestamp(proposal.creationTimestamp),
      });
      if (result.error) throw result.error;
      createdRouteId = id;
    }

    const waypointResult = await supabase.from("native_route_waypoints").upsert(
      publication.route.routePoints.map((point, index, points) => ({
        route_id: id,
        point_key: point.id,
        waypoint_order: index,
        point_kind:
          index === 0
            ? "origin"
            : index === points.length - 1
              ? "destination"
              : "waypoint",
        label: point.label,
        longitude: point.coordinates[0],
        latitude: point.coordinates[1],
        waypoint_behavior: point.behavior,
        guidance_note: point.guidanceNote,
        place_id:
          index === 0
            ? publication.route.origin.placeId
            : index === points.length - 1
              ? publication.route.destination.placeId
              : null,
      })),
      { onConflict: "route_id,waypoint_order" },
    );
    if (waypointResult.error) {
      if (createdRouteId) {
        await supabase.from("native_routes").delete().eq("id", createdRouteId);
      }
      throw waypointResult.error;
    }
    return NextResponse.json({
      data: {
        id,
        slug: existing.data?.slug ?? publication.slug,
        indexed: true,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: safePublicationError(error) },
      { status: 400 },
    );
  }
}
