import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  type SignatureResult,
} from "@solana/web3.js";
import { describe, expect, it, vi } from "vitest";

import { BinaryWriter, concatBytes } from "./binary";
import {
  MGM_DEVNET_GENESIS_HASH,
  MGM_LOCAL_PROGRAM_ID,
  configuredProgramId,
} from "./constants";
import {
  decodeContributorProfile,
  decodeNativeRouteProposal,
  decodeNativeRouteVerification,
} from "./accounts";
import { MGMClientError, normalizeSolanaError } from "./errors";
import { explorerAddressUrl, explorerTransactionUrl } from "./explorer";
import {
  createClaimInstruction,
  finalizeNativeRouteInstruction,
  proposeNativeRouteInstruction,
  verifyClaimInstruction,
  verifyNativeRouteInstruction,
} from "./instructions";
import {
  deriveClaimPda,
  deriveNativeRouteProposalPda,
  deriveNativeRouteVerificationPda,
  deriveProfilePda,
  deriveProtocolPda,
  deriveRoutePda,
  deriveVerificationPda,
} from "./pdas";
import { sendAndConfirmDevnetTransaction } from "./transactions";

const key = (value: number) =>
  new PublicKey(Uint8Array.from({ length: 32 }, () => value));

describe("MGM PDA and instruction SDK", () => {
  it("derives deterministic, relationship-specific PDAs", () => {
    const wallet = key(1);
    const otherWallet = key(2);
    const route = deriveRoutePda(
      new Uint8Array(32).fill(3),
      MGM_LOCAL_PROGRAM_ID,
    )[0];
    const claim = deriveClaimPda(route, wallet, 7n, MGM_LOCAL_PROGRAM_ID)[0];

    expect(
      deriveProtocolPda(MGM_LOCAL_PROGRAM_ID)[0].equals(
        deriveProtocolPda(MGM_LOCAL_PROGRAM_ID)[0],
      ),
    ).toBe(true);
    expect(
      deriveProfilePda(wallet, MGM_LOCAL_PROGRAM_ID)[0].equals(
        deriveProfilePda(otherWallet, MGM_LOCAL_PROGRAM_ID)[0],
      ),
    ).toBe(false);
    expect(
      deriveClaimPda(route, wallet, 7n, MGM_LOCAL_PROGRAM_ID)[0].equals(claim),
    ).toBe(true);
    expect(
      deriveClaimPda(route, wallet, 8n, MGM_LOCAL_PROGRAM_ID)[0].equals(claim),
    ).toBe(false);
    expect(
      deriveVerificationPda(claim, wallet, MGM_LOCAL_PROGRAM_ID)[0].equals(
        deriveVerificationPda(claim, otherWallet, MGM_LOCAL_PROGRAM_ID)[0],
      ),
    ).toBe(false);
  });

  it("encodes typed claims and exact Anchor account permissions", () => {
    const instruction = createClaimInstruction(
      MGM_LOCAL_PROGRAM_ID,
      {
        protocol: key(1),
        route: key(2),
        submitterProfile: key(3),
        claim: key(4),
        submitter: key(5),
      },
      {
        claimId: 9n,
        claimValue: { kind: "fareChange", amountPaisa: 4_500n },
        payloadHash: new Uint8Array(32).fill(6),
      },
    );

    expect([...instruction.data.slice(0, 8)]).toEqual([
      71, 122, 43, 84, 240, 165, 215, 181,
    ]);
    expect(instruction.keys).toHaveLength(6);
    expect(instruction.keys[0]).toMatchObject({
      isSigner: false,
      isWritable: false,
    });
    expect(instruction.keys[2]).toMatchObject({
      isSigner: false,
      isWritable: true,
    });
    expect(instruction.keys[4]).toMatchObject({
      isSigner: true,
      isWritable: true,
    });
    expect(instruction.data[16]).toBe(0);
  });

  it("rejects invalid claim hashes before creating a transaction", () => {
    expect(() =>
      createClaimInstruction(
        MGM_LOCAL_PROGRAM_ID,
        {
          protocol: key(1),
          route: key(2),
          submitterProfile: key(3),
          claim: key(4),
          submitter: key(5),
        },
        {
          claimId: 9n,
          claimValue: { kind: "fareChange", amountPaisa: 4_500n },
          payloadHash: new Uint8Array(32),
        },
      ),
    ).toThrow(/zeroes/);
  });

  it("encodes confirm and challenge choices distinctly", () => {
    const accounts = {
      protocol: key(1),
      claim: key(2),
      verifierProfile: key(3),
      verification: key(4),
      verifier: key(5),
    };
    const confirm = verifyClaimInstruction(
      MGM_LOCAL_PROGRAM_ID,
      accounts,
      "confirm",
    );
    const challenge = verifyClaimInstruction(
      MGM_LOCAL_PROGRAM_ID,
      accounts,
      "challenge",
    );
    expect(confirm.data[8]).toBe(0);
    expect(challenge.data[8]).toBe(1);
  });

  it("derives Native Route proposal and one-vote-per-wallet PDAs", () => {
    const submitter = key(10);
    const verifier = key(11);
    const otherVerifier = key(12);
    const [proposal] = deriveNativeRouteProposalPda(
      submitter,
      42n,
      MGM_LOCAL_PROGRAM_ID,
    );

    expect(
      deriveNativeRouteProposalPda(
        submitter,
        42n,
        MGM_LOCAL_PROGRAM_ID,
      )[0].equals(proposal),
    ).toBe(true);
    expect(
      deriveNativeRouteProposalPda(
        submitter,
        43n,
        MGM_LOCAL_PROGRAM_ID,
      )[0].equals(proposal),
    ).toBe(false);
    expect(
      deriveNativeRouteVerificationPda(
        proposal,
        verifier,
        MGM_LOCAL_PROGRAM_ID,
      )[0].equals(
        deriveNativeRouteVerificationPda(
          proposal,
          otherVerifier,
          MGM_LOCAL_PROGRAM_ID,
        )[0],
      ),
    ).toBe(false);
  });

  it("encodes Native Route instructions and exact account permissions", () => {
    const proposal = proposeNativeRouteInstruction(
      MGM_LOCAL_PROGRAM_ID,
      {
        protocol: key(1),
        submitterProfile: key(2),
        proposal: key(3),
        submitter: key(4),
      },
      {
        proposalId: 42n,
        routeHash: new Uint8Array(32).fill(7),
        travelMode: "microbus",
        payloadVersion: 1,
      },
    );
    expect([...proposal.data.slice(0, 8)]).toEqual([
      4, 100, 239, 26, 1, 19, 220, 169,
    ]);
    expect(proposal.keys).toHaveLength(5);
    expect(proposal.keys[0]).toMatchObject({
      isSigner: false,
      isWritable: false,
    });
    expect(proposal.keys[1]).toMatchObject({
      isSigner: false,
      isWritable: true,
    });
    expect(proposal.keys[3]).toMatchObject({
      isSigner: true,
      isWritable: true,
    });
    expect(proposal.data[48]).toBe(5);
    expect(proposal.data[49]).toBe(1);
    const versionTwo = proposeNativeRouteInstruction(
      MGM_LOCAL_PROGRAM_ID,
      {
        protocol: key(1),
        submitterProfile: key(2),
        proposal: key(3),
        submitter: key(4),
      },
      {
        proposalId: 43n,
        routeHash: new Uint8Array(32).fill(8),
        travelMode: "walking",
        payloadVersion: 2,
      },
    );
    expect(versionTwo.data[49]).toBe(2);
    expect(() =>
      proposeNativeRouteInstruction(
        MGM_LOCAL_PROGRAM_ID,
        {
          protocol: key(1),
          submitterProfile: key(2),
          proposal: key(3),
          submitter: key(4),
        },
        {
          proposalId: 44n,
          routeHash: new Uint8Array(32).fill(9),
          travelMode: "walking",
          payloadVersion: 3,
        },
      ),
    ).toThrow("must be 1 or 2");

    const accounts = {
      protocol: key(1),
      proposal: key(2),
      verifierProfile: key(3),
      verification: key(4),
      verifier: key(5),
    };
    const confirm = verifyNativeRouteInstruction(
      MGM_LOCAL_PROGRAM_ID,
      accounts,
      "confirm",
    );
    const challenge = verifyNativeRouteInstruction(
      MGM_LOCAL_PROGRAM_ID,
      accounts,
      "challenge",
    );
    expect([...confirm.data.slice(0, 8)]).toEqual([
      85, 201, 132, 128, 138, 27, 109, 75,
    ]);
    expect(confirm.data[8]).toBe(0);
    expect(challenge.data[8]).toBe(1);

    const finalize = finalizeNativeRouteInstruction(MGM_LOCAL_PROGRAM_ID, {
      protocol: key(1),
      proposal: key(2),
      submitterProfile: key(3),
      finalizer: key(4),
      verifierProfiles: [key(5), key(6), key(7)],
    });
    expect([...finalize.data]).toEqual([213, 246, 164, 121, 186, 143, 42, 110]);
    expect(finalize.keys).toHaveLength(7);
    expect(finalize.keys.slice(4).every((meta) => meta.isWritable)).toBe(true);
  });

  it("decodes Native Route proposal and verification accounts", () => {
    const submitter = key(13);
    const verifier = key(14);
    const proposalAddress = key(15);
    const proposalData = concatBytes(
      Uint8Array.from([69, 29, 27, 233, 141, 6, 0, 135]),
      submitter.toBytes(),
      new BinaryWriter()
        .writeU64(42n)
        .writeFixed(new Uint8Array(32).fill(9), 32)
        .writeU8(5)
        .writeU8(1)
        .writeU64(100n)
        .writeU64(25n)
        .writeU16(1)
        .writeU8(0)
        .writeI64(1_700_000_000n)
        .writeI64(1_700_003_600n)
        .toBytes(),
      Uint8Array.from([1, 0, 0, 0]),
      verifier.toBytes(),
      new BinaryWriter().writeU8(0).writeU64(100n).writeU8(251).toBytes(),
    );
    const proposal = decodeNativeRouteProposal(proposalData);
    expect(proposal.submitter.equals(submitter)).toBe(true);
    expect(proposal.proposalId).toBe(42n);
    expect(proposal.travelMode).toBe("microbus");
    expect(proposal.payloadVersion).toBe(1);
    expect(proposal.status).toBe("pending");
    expect(proposal.verifications[0]?.verifier.equals(verifier)).toBe(true);
    const versionTwoProposalData = proposalData.slice();
    versionTwoProposalData[81] = 2;
    expect(
      decodeNativeRouteProposal(versionTwoProposalData).payloadVersion,
    ).toBe(2);

    const verificationData = concatBytes(
      Uint8Array.from([236, 151, 211, 205, 98, 220, 247, 130]),
      proposalAddress.toBytes(),
      verifier.toBytes(),
      new BinaryWriter()
        .writeU8(1)
        .writeU64(75n)
        .writeI64(1_700_000_100n)
        .writeU8(250)
        .toBytes(),
    );
    const verification = decodeNativeRouteVerification(verificationData);
    expect(verification.proposal.equals(proposalAddress)).toBe(true);
    expect(verification.verifier.equals(verifier)).toBe(true);
    expect(verification.choice).toBe("challenge");
    expect(verification.verificationWeight).toBe(75n);
  });

  it("decodes contributor profile accounts without losing 64-bit counters", () => {
    const wallet = key(9);
    const data = concatBytes(
      Uint8Array.from([244, 94, 163, 251, 64, 75, 111, 205]),
      wallet.toBytes(),
      new BinaryWriter()
        .writeU16(777)
        .writeU64(9_007_199_254_740_993n)
        .writeU64(2n)
        .writeU64(3n)
        .writeU64(4n)
        .writeU64(5n)
        .writeU8(254)
        .toBytes(),
    );
    const profile = decodeContributorProfile(data);
    expect(profile.wallet.equals(wallet)).toBe(true);
    expect(profile.reputationScore).toBe(777);
    expect(profile.submittedClaimCount).toBe(9_007_199_254_740_993n);
    expect(profile.bump).toBe(254);
  });

  it("requires a valid explicit program ID before chain mode", () => {
    expect(configuredProgramId(undefined)).toBeNull();
    expect(configuredProgramId("not-a-public-key")).toBeNull();
    expect(
      configuredProgramId(MGM_LOCAL_PROGRAM_ID.toBase58())?.equals(
        MGM_LOCAL_PROGRAM_ID,
      ),
    ).toBe(true);
  });
});

function fakeConnection(overrides: Record<string, unknown> = {}): Connection {
  return {
    getGenesisHash: vi.fn().mockResolvedValue(MGM_DEVNET_GENESIS_HASH),
    getBalance: vi.fn().mockResolvedValue(1_000_000),
    getLatestBlockhash: vi.fn().mockResolvedValue({
      blockhash: Keypair.generate().publicKey.toBase58(),
      lastValidBlockHeight: 100,
    }),
    confirmTransaction: vi.fn().mockResolvedValue({
      context: { slot: 1 },
      value: { err: null } satisfies SignatureResult,
    }),
    ...overrides,
  } as unknown as Connection;
}

describe("Devnet transaction handling", () => {
  it("rejects non-Devnet RPC connections before asking the wallet to sign", async () => {
    const sendTransaction = vi.fn();
    await expect(
      sendAndConfirmDevnetTransaction({
        connection: fakeConnection({
          getGenesisHash: vi.fn().mockResolvedValue("mainnet"),
        }),
        wallet: { publicKey: key(1), sendTransaction },
        transaction: new Transaction(),
      }),
    ).rejects.toMatchObject({ code: "wrong-network" });
    expect(sendTransaction).not.toHaveBeenCalled();
  });

  it("never reports success before confirmed RPC status", async () => {
    const signature = Keypair.generate().publicKey.toBase58();
    const connection = fakeConnection();
    const returned = await sendAndConfirmDevnetTransaction({
      connection,
      wallet: {
        publicKey: key(1),
        sendTransaction: vi.fn().mockResolvedValue(signature),
      },
      transaction: new Transaction(),
    });
    expect(returned).toBe(signature);
    expect(connection.confirmTransaction).toHaveBeenCalledOnce();
  });

  it("turns failed confirmation into a safe error", async () => {
    const connection = fakeConnection({
      confirmTransaction: vi.fn().mockResolvedValue({
        context: { slot: 1 },
        value: { err: { InstructionError: [0, "Custom"] } },
      }),
    });
    await expect(
      sendAndConfirmDevnetTransaction({
        connection,
        wallet: {
          publicKey: key(1),
          sendTransaction: vi.fn().mockResolvedValue(key(8).toBase58()),
        },
        transaction: new Transaction(),
      }),
    ).rejects.toMatchObject({ code: "transaction-failed" });
  });

  it("normalizes wallet rejection and simulation errors", () => {
    expect(
      normalizeSolanaError(new Error("User rejected the request")),
    ).toMatchObject({
      code: "wallet-rejected",
    });
    expect(
      normalizeSolanaError(new Error("Transaction simulation failed")),
    ).toMatchObject({
      code: "simulation-failure",
    });
    expect(new MGMClientError("wallet-not-connected").message).toContain(
      "Connect",
    );
    expect(
      normalizeSolanaError(new MGMClientError("route-not-registered")),
    ).toMatchObject({ code: "route-not-registered" });
    expect(
      normalizeSolanaError(new Error("private implementation detail")),
    ).toMatchObject({ code: "transaction-failed" });
  });
});

describe("Devnet Explorer links", () => {
  it("always includes the Devnet cluster", () => {
    expect(explorerTransactionUrl("signature value")).toBe(
      "https://explorer.solana.com/tx/signature%20value?cluster=devnet",
    );
    expect(explorerAddressUrl("address/value")).toBe(
      "https://explorer.solana.com/address/address%2Fvalue?cluster=devnet",
    );
  });
});
