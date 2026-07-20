import { PublicKey } from "@solana/web3.js";

import { assertFixedBytes, assertU64, BinaryWriter } from "./binary";
import { MGM_SEEDS } from "./constants";

const seed = (value: string) => new TextEncoder().encode(value);

export function deriveProtocolPda(programId: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [seed(MGM_SEEDS.protocol)],
    programId,
  );
}

export function deriveProfilePda(
  wallet: PublicKey,
  programId: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [seed(MGM_SEEDS.profile), wallet.toBytes()],
    programId,
  );
}

export function deriveRoutePda(
  routeHash: Uint8Array,
  programId: PublicKey,
): [PublicKey, number] {
  assertFixedBytes(routeHash, 32, "Route hash");
  return PublicKey.findProgramAddressSync(
    [seed(MGM_SEEDS.route), routeHash],
    programId,
  );
}

export function deriveClaimPda(
  route: PublicKey,
  submitter: PublicKey,
  claimId: bigint,
  programId: PublicKey,
): [PublicKey, number] {
  assertU64(claimId, "Claim ID");
  const encodedClaimId = new BinaryWriter().writeU64(claimId).toBytes();
  return PublicKey.findProgramAddressSync(
    [
      seed(MGM_SEEDS.claim),
      route.toBytes(),
      submitter.toBytes(),
      encodedClaimId,
    ],
    programId,
  );
}

export function deriveVerificationPda(
  claim: PublicKey,
  verifier: PublicKey,
  programId: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [seed(MGM_SEEDS.verification), claim.toBytes(), verifier.toBytes()],
    programId,
  );
}

export function deriveNativeRouteProposalPda(
  submitter: PublicKey,
  proposalId: bigint,
  programId: PublicKey,
): [PublicKey, number] {
  assertU64(proposalId, "Native Route proposal ID");
  const encodedProposalId = new BinaryWriter().writeU64(proposalId).toBytes();
  return PublicKey.findProgramAddressSync(
    [
      seed(MGM_SEEDS.nativeRouteProposal),
      submitter.toBytes(),
      encodedProposalId,
    ],
    programId,
  );
}

export function deriveNativeRouteVerificationPda(
  proposal: PublicKey,
  verifier: PublicKey,
  programId: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      seed(MGM_SEEDS.nativeRouteVerification),
      proposal.toBytes(),
      verifier.toBytes(),
    ],
    programId,
  );
}
