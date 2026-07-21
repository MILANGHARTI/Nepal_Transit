import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import {
  Connection,
  Keypair,
  PublicKey,
  sendAndConfirmTransaction,
  Transaction,
} from "@solana/web3.js";
import { z } from "zod";

import { demoRoutes } from "../features/routes/fixtures";
import {
  assertDevnetConnection,
  decodeProtocolConfig,
  decodeRouteAccount,
  deriveProtocolPda,
  deriveRoutePda,
  initializeProtocolInstruction,
  registerRouteInstruction,
} from "../packages/mgm-sdk/src/index";

const environmentSchema = z.object({
  ANCHOR_WALLET: z.string().min(1),
  MGM_PROGRAM_ID: z.string().min(32),
  SOLANA_DEVNET_RPC_URL: z
    .string()
    .url()
    .default("https://api.devnet.solana.com"),
});

const secretKeySchema = z.array(z.number().int().min(0).max(255)).length(64);
const minimumVerifierCount = 3;
const minimumVerificationWeight = 30n;
const claimLifetime = 7n * 24n * 60n * 60n;

function bytesFromHex(value: string) {
  return Uint8Array.from(Buffer.from(value, "hex"));
}

function routeMetadataHash(route: (typeof demoRoutes)[number]) {
  const canonicalMetadata = JSON.stringify({
    version: 1,
    id: route.id,
    name: route.name,
    origin: route.origin,
    destination: route.destination,
    description: route.description,
    fareNpr: route.fareNpr,
    status: route.status,
    durationMinutes: route.durationMinutes,
    stops: route.stops.map(({ id, name, order }) => ({ id, name, order })),
  });
  return Uint8Array.from(
    createHash("sha256").update(canonicalMetadata, "utf8").digest(),
  );
}

function assertBytesEqual(
  actual: Uint8Array,
  expected: Uint8Array,
  label: string,
) {
  if (!Buffer.from(actual).equals(Buffer.from(expected))) {
    throw new Error(`${label} does not match the canonical deployment value.`);
  }
}

async function main() {
  const environment = environmentSchema.parse(process.env);
  const programId = new PublicKey(environment.MGM_PROGRAM_ID);
  const payer = Keypair.fromSecretKey(
    Uint8Array.from(
      secretKeySchema.parse(
        JSON.parse(readFileSync(environment.ANCHOR_WALLET, "utf8")),
      ),
    ),
  );
  const connection = new Connection(environment.SOLANA_DEVNET_RPC_URL, {
    commitment: "confirmed",
    confirmTransactionInitialTimeout: 60_000,
  });

  await assertDevnetConnection(connection);
  const programAccount = await connection.getAccountInfo(
    programId,
    "confirmed",
  );
  if (!programAccount?.executable) {
    throw new Error(
      `No executable MGM program exists at ${programId.toBase58()}.`,
    );
  }

  const send = async (label: string, transaction: Transaction) => {
    const signature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [payer],
      {
        commitment: "confirmed",
        preflightCommitment: "confirmed",
        skipPreflight: false,
        maxRetries: 3,
      },
    );
    console.log(`${label}: ${signature}`);
    return signature;
  };

  const [protocol] = deriveProtocolPda(programId);
  let protocolAccount = await connection.getAccountInfo(protocol, "confirmed");
  if (!protocolAccount) {
    await send(
      "Initialized protocol",
      new Transaction().add(
        initializeProtocolInstruction(
          programId,
          { protocol, authority: payer.publicKey },
          {
            minimumVerifierCount,
            minimumVerificationWeight,
            claimLifetime,
          },
        ),
      ),
    );
    protocolAccount = await connection.getAccountInfo(protocol, "confirmed");
  }
  if (!protocolAccount || !protocolAccount.owner.equals(programId)) {
    throw new Error("The protocol PDA is missing or has the wrong owner.");
  }
  const protocolConfig = decodeProtocolConfig(protocolAccount.data);
  if (
    !protocolConfig.authority.equals(payer.publicKey) ||
    protocolConfig.minimumVerifierCount !== minimumVerifierCount ||
    protocolConfig.minimumVerificationWeight !== minimumVerificationWeight ||
    protocolConfig.claimLifetime !== claimLifetime ||
    protocolConfig.paused
  ) {
    throw new Error("The deployed protocol configuration is not release-safe.");
  }

  for (const route of demoRoutes) {
    const routeHash = bytesFromHex(route.routeHash);
    const metadataHash = routeMetadataHash(route);
    const [routeAccountAddress] = deriveRoutePda(routeHash, programId);
    let routeAccount = await connection.getAccountInfo(
      routeAccountAddress,
      "confirmed",
    );
    if (!routeAccount) {
      await send(
        `Registered ${route.id}`,
        new Transaction().add(
          registerRouteInstruction(
            programId,
            {
              protocol,
              route: routeAccountAddress,
              authority: payer.publicKey,
            },
            { routeHash, metadataHash },
          ),
        ),
      );
      routeAccount = await connection.getAccountInfo(
        routeAccountAddress,
        "confirmed",
      );
    }
    if (!routeAccount || !routeAccount.owner.equals(programId)) {
      throw new Error(`${route.id} is missing or has the wrong owner.`);
    }
    const decodedRoute = decodeRouteAccount(routeAccount.data);
    assertBytesEqual(
      decodedRoute.routeHash,
      routeHash,
      `${route.id} route hash`,
    );
    assertBytesEqual(
      decodedRoute.metadataHash,
      metadataHash,
      `${route.id} metadata hash`,
    );
    console.log(`${route.id} PDA: ${routeAccountAddress.toBase58()}`);
  }

  console.log(`Protocol PDA: ${protocol.toBase58()}`);
  console.log(`Authority: ${payer.publicKey.toBase58()}`);
  console.log(
    `Remaining balance: ${await connection.getBalance(payer.publicKey, "confirmed")} lamports`,
  );
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Initialization failed.",
  );
  process.exitCode = 1;
});
