import type { WalletContextState } from "@solana/wallet-adapter-react";
import {
  Connection,
  PublicKey,
  Transaction,
  type TransactionSignature,
} from "@solana/web3.js";

import {
  assertDevnetConnection,
  createClaimInstruction,
  decodeClaimAccount,
  deriveClaimPda,
  deriveProfilePda,
  deriveProtocolPda,
  deriveRoutePda,
  deriveVerificationPda,
  finalizeClaimInstruction,
  initializeProfileInstruction,
  MGMClientError,
  sendAndConfirmDevnetTransaction,
  verifyClaimInstruction,
  type VerificationChoice,
} from "@mgm/sdk";

import type { ValidClaimForm } from "./schema";
import {
  canonicalClaimPayload,
  routeHashBytes,
  sha256Utf8,
  toOnChainClaimValue,
} from "@/lib/hashing/claim";
import type { Route } from "@/features/routes/schema";

async function requireDeployedAccount(
  connection: Connection,
  address: PublicKey,
  code:
    | "program-not-deployed"
    | "protocol-not-initialized"
    | "route-not-registered"
    | "claim-not-found",
) {
  const account = await connection.getAccountInfo(address, "confirmed");
  if (!account) throw new MGMClientError(code);
  return account;
}

async function requireProgramAccount(
  connection: Connection,
  address: PublicKey,
  programId: PublicKey,
  code: "protocol-not-initialized" | "route-not-registered" | "claim-not-found",
) {
  const account = await requireDeployedAccount(connection, address, code);
  if (!account.owner.equals(programId)) throw new MGMClientError(code);
  return account;
}

function claimPublicKey(value: string): PublicKey {
  try {
    return new PublicKey(value);
  } catch (cause) {
    throw new MGMClientError("invalid-chain-address", { cause });
  }
}

function claimId(): bigint {
  const random = new Uint16Array(1);
  crypto.getRandomValues(random);
  return (BigInt(Date.now()) << 16n) | BigInt(random[0] ?? 0);
}

export async function submitClaimOnDevnet({
  connection,
  wallet,
  programId,
  route,
  input,
}: {
  connection: Connection;
  wallet: WalletContextState;
  programId: PublicKey;
  route: Route;
  input: ValidClaimForm;
}): Promise<{ signature: TransactionSignature; claimAddress: string }> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);
  const program = await requireDeployedAccount(
    connection,
    programId,
    "program-not-deployed",
  );
  if (!program.executable) {
    throw new MGMClientError("program-not-deployed");
  }

  const [protocol] = deriveProtocolPda(programId);
  await requireProgramAccount(
    connection,
    protocol,
    programId,
    "protocol-not-initialized",
  );
  const routeHash = routeHashBytes(route.routeHash);
  const [routeAccount] = deriveRoutePda(routeHash, programId);
  await requireProgramAccount(
    connection,
    routeAccount,
    programId,
    "route-not-registered",
  );

  const [profile] = deriveProfilePda(wallet.publicKey, programId);
  const id = claimId();
  const [claim] = deriveClaimPda(routeAccount, wallet.publicKey, id, programId);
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
    createClaimInstruction(
      programId,
      {
        protocol,
        route: routeAccount,
        submitterProfile: profile,
        claim,
        submitter: wallet.publicKey,
      },
      {
        claimId: id,
        claimValue: await toOnChainClaimValue(input),
        payloadHash: await sha256Utf8(canonicalClaimPayload(input)),
      },
    ),
  );
  const signature = await sendAndConfirmDevnetTransaction({
    connection,
    wallet,
    transaction,
  });
  return { signature, claimAddress: claim.toBase58() };
}

export async function verifyClaimOnDevnet({
  connection,
  wallet,
  programId,
  claimAddress,
  choice,
}: {
  connection: Connection;
  wallet: WalletContextState;
  programId: PublicKey;
  claimAddress: string;
  choice: VerificationChoice;
}): Promise<TransactionSignature> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);
  const claim = claimPublicKey(claimAddress);
  const claimInfo = await requireProgramAccount(
    connection,
    claim,
    programId,
    "claim-not-found",
  );
  const claimData = decodeClaimAccount(new Uint8Array(claimInfo.data));
  if (claimData.submitter.equals(wallet.publicKey)) {
    throw new MGMClientError("self-verification");
  }

  const [protocol] = deriveProtocolPda(programId);
  const [profile] = deriveProfilePda(wallet.publicKey, programId);
  const [verification] = deriveVerificationPda(
    claim,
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
    verifyClaimInstruction(
      programId,
      {
        protocol,
        claim,
        verifierProfile: profile,
        verification,
        verifier: wallet.publicKey,
      },
      choice,
    ),
  );
  return sendAndConfirmDevnetTransaction({ connection, wallet, transaction });
}

export async function finalizeClaimOnDevnet({
  connection,
  wallet,
  programId,
  claimAddress,
}: {
  connection: Connection;
  wallet: WalletContextState;
  programId: PublicKey;
  claimAddress: string;
}): Promise<TransactionSignature> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);
  const claim = claimPublicKey(claimAddress);
  const account = await requireProgramAccount(
    connection,
    claim,
    programId,
    "claim-not-found",
  );
  const data = decodeClaimAccount(new Uint8Array(account.data));
  const [protocol] = deriveProtocolPda(programId);
  const [submitterProfile] = deriveProfilePda(data.submitter, programId);
  const verifierProfiles = data.verifications.map(
    (record) => deriveProfilePda(record.verifier, programId)[0],
  );
  const transaction = new Transaction().add(
    finalizeClaimInstruction(programId, {
      protocol,
      route: data.route,
      claim,
      submitterProfile,
      finalizer: wallet.publicKey,
      verifierProfiles,
    }),
  );
  return sendAndConfirmDevnetTransaction({ connection, wallet, transaction });
}
