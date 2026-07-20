import type { WalletContextState } from "@solana/wallet-adapter-react";
import {
  Connection,
  PublicKey,
  Transaction,
  type TransactionSignature,
} from "@solana/web3.js";

import {
  assertDevnetConnection,
  decodeNativeRouteProposal,
  deriveNativeRouteProposalPda,
  deriveNativeRouteVerificationPda,
  deriveProfilePda,
  deriveProtocolPda,
  finalizeNativeRouteInstruction,
  initializeProfileInstruction,
  MGMClientError,
  proposeNativeRouteInstruction,
  sendAndConfirmDevnetTransaction,
  verifyNativeRouteInstruction,
  type NativeRouteProposalAccountData,
  type VerificationChoice,
} from "@mgm/sdk";

import type { NativeRoutePayload } from "./schema";
import { hashNativeRoutePayload } from "@/lib/hashing/native-route";

async function requireDeployedProgram(
  connection: Connection,
  programId: PublicKey,
) {
  const account = await connection.getAccountInfo(programId, "confirmed");
  if (!account?.executable) throw new MGMClientError("program-not-deployed");
}

async function requireProtocol(connection: Connection, programId: PublicKey) {
  const [protocol] = deriveProtocolPda(programId);
  const account = await connection.getAccountInfo(protocol, "confirmed");
  if (!account || !account.owner.equals(programId)) {
    throw new MGMClientError("protocol-not-initialized");
  }
  return protocol;
}

function proposalPublicKey(value: string): PublicKey {
  try {
    return new PublicKey(value);
  } catch (cause) {
    throw new MGMClientError("invalid-chain-address", { cause });
  }
}

async function readProposal(
  connection: Connection,
  programId: PublicKey,
  address: string,
): Promise<{
  publicKey: PublicKey;
  data: NativeRouteProposalAccountData;
}> {
  const publicKey = proposalPublicKey(address);
  const account = await connection.getAccountInfo(publicKey, "confirmed");
  if (!account || !account.owner.equals(programId)) {
    throw new MGMClientError("native-route-proposal-not-found");
  }
  try {
    return {
      publicKey,
      data: decodeNativeRouteProposal(new Uint8Array(account.data)),
    };
  } catch (cause) {
    throw new MGMClientError("native-route-proposal-not-found", { cause });
  }
}

function nextProposalId(): bigint {
  const random = new Uint16Array(1);
  crypto.getRandomValues(random);
  return (BigInt(Date.now()) << 16n) | BigInt(random[0] ?? 0);
}

function ensurePendingProposal(data: NativeRouteProposalAccountData) {
  if (data.status !== "pending") {
    throw new MGMClientError("native-route-final");
  }
  const now = BigInt(Math.floor(Date.now() / 1_000));
  if (now > data.expiryTimestamp) {
    throw new MGMClientError("native-route-expired");
  }
}

export async function submitNativeRouteOnDevnet({
  connection,
  wallet,
  programId,
  payload,
}: {
  connection: Connection;
  wallet: WalletContextState;
  programId: PublicKey;
  payload: NativeRoutePayload;
}): Promise<{
  signature: TransactionSignature;
  proposalAddress: string;
  proposalId: bigint;
  routeHash: Uint8Array;
}> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);
  await requireDeployedProgram(connection, programId);
  const protocol = await requireProtocol(connection, programId);
  const [profile] = deriveProfilePda(wallet.publicKey, programId);
  const proposalId = nextProposalId();
  const [proposal] = deriveNativeRouteProposalPda(
    wallet.publicKey,
    proposalId,
    programId,
  );
  const routeHash = await hashNativeRoutePayload(payload);
  const transaction = new Transaction();
  if (!(await connection.getAccountInfo(profile, "confirmed"))) {
    transaction.add(
      initializeProfileInstruction(programId, {
        profile,
        wallet: wallet.publicKey,
      }),
    );
  }
  transaction.add(
    proposeNativeRouteInstruction(
      programId,
      {
        protocol,
        submitterProfile: profile,
        proposal,
        submitter: wallet.publicKey,
      },
      {
        proposalId,
        routeHash,
        travelMode: payload.travelMode,
        payloadVersion: payload.payloadVersion,
      },
    ),
  );
  const signature = await sendAndConfirmDevnetTransaction({
    connection,
    wallet,
    transaction,
  });
  return {
    signature,
    proposalAddress: proposal.toBase58(),
    proposalId,
    routeHash,
  };
}

export async function verifyNativeRouteOnDevnet({
  connection,
  wallet,
  programId,
  proposalAddress,
  choice,
}: {
  connection: Connection;
  wallet: WalletContextState;
  programId: PublicKey;
  proposalAddress: string;
  choice: VerificationChoice;
}): Promise<TransactionSignature> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);
  await requireDeployedProgram(connection, programId);
  const protocol = await requireProtocol(connection, programId);
  const proposal = await readProposal(connection, programId, proposalAddress);
  ensurePendingProposal(proposal.data);
  if (proposal.data.submitter.equals(wallet.publicKey)) {
    throw new MGMClientError("self-verification");
  }

  const [profile] = deriveProfilePda(wallet.publicKey, programId);
  const [verification] = deriveNativeRouteVerificationPda(
    proposal.publicKey,
    wallet.publicKey,
    programId,
  );
  if (await connection.getAccountInfo(verification, "confirmed")) {
    throw new MGMClientError("duplicate-verification");
  }

  const transaction = new Transaction();
  if (!(await connection.getAccountInfo(profile, "confirmed"))) {
    transaction.add(
      initializeProfileInstruction(programId, {
        profile,
        wallet: wallet.publicKey,
      }),
    );
  }
  transaction.add(
    verifyNativeRouteInstruction(
      programId,
      {
        protocol,
        proposal: proposal.publicKey,
        verifierProfile: profile,
        verification,
        verifier: wallet.publicKey,
      },
      choice,
    ),
  );
  return sendAndConfirmDevnetTransaction({ connection, wallet, transaction });
}

export async function finalizeNativeRouteOnDevnet({
  connection,
  wallet,
  programId,
  proposalAddress,
}: {
  connection: Connection;
  wallet: WalletContextState;
  programId: PublicKey;
  proposalAddress: string;
}): Promise<TransactionSignature> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);
  await requireDeployedProgram(connection, programId);
  const protocol = await requireProtocol(connection, programId);
  const proposal = await readProposal(connection, programId, proposalAddress);
  ensurePendingProposal(proposal.data);
  if (proposal.data.verificationCount < 3) {
    throw new MGMClientError("native-route-finalization-early");
  }
  const [submitterProfile] = deriveProfilePda(
    proposal.data.submitter,
    programId,
  );
  const verifierProfiles = proposal.data.verifications.map(
    (record) => deriveProfilePda(record.verifier, programId)[0],
  );
  const transaction = new Transaction().add(
    finalizeNativeRouteInstruction(programId, {
      protocol,
      proposal: proposal.publicKey,
      submitterProfile,
      finalizer: wallet.publicKey,
      verifierProfiles,
    }),
  );
  return sendAndConfirmDevnetTransaction({ connection, wallet, transaction });
}
