import {
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  type AccountMeta,
} from "@solana/web3.js";
import { Buffer } from "buffer";

import {
  assertI64,
  assertNonzeroHash,
  assertU64,
  BinaryWriter,
  concatBytes,
} from "./binary";
import type {
  ClaimValue,
  CrowdLevel,
  RouteStatus,
  StopChangeAction,
  VerificationChoice,
  TravelMode,
} from "./types";

const DISCRIMINATORS = {
  createClaim: Uint8Array.from([71, 122, 43, 84, 240, 165, 215, 181]),
  finalizeClaim: Uint8Array.from([86, 162, 202, 241, 136, 125, 52, 149]),
  initializeProfile: Uint8Array.from([32, 145, 77, 213, 58, 39, 251, 234]),
  initializeProtocol: Uint8Array.from([188, 233, 252, 106, 134, 146, 202, 91]),
  registerRoute: Uint8Array.from([61, 66, 245, 178, 80, 255, 23, 250]),
  setProtocolPaused: Uint8Array.from([47, 62, 75, 69, 166, 0, 147, 157]),
  verifyClaim: Uint8Array.from([35, 121, 58, 82, 51, 132, 99, 113]),
  proposeNativeRoute: Uint8Array.from([4, 100, 239, 26, 1, 19, 220, 169]),
  verifyNativeRoute: Uint8Array.from([85, 201, 132, 128, 138, 27, 109, 75]),
  finalizeNativeRoute: Uint8Array.from([213, 246, 164, 121, 186, 143, 42, 110]),
} as const;

const readonly = (pubkey: PublicKey, isSigner = false): AccountMeta => ({
  pubkey,
  isSigner,
  isWritable: false,
});
const writable = (pubkey: PublicKey, isSigner = false): AccountMeta => ({
  pubkey,
  isSigner,
  isWritable: true,
});
const instruction = (
  programId: PublicKey,
  keys: AccountMeta[],
  discriminator: Uint8Array<ArrayBufferLike>,
  args: Uint8Array<ArrayBufferLike> = new Uint8Array(),
) =>
  new TransactionInstruction({
    programId,
    keys,
    data: Buffer.from(concatBytes(discriminator, args)),
  });

const enumIndex = <T extends string>(
  value: T,
  values: readonly T[],
  label: string,
): number => {
  const index = values.indexOf(value);
  if (index === -1) throw new Error(`Unsupported ${label}: ${value}`);
  return index;
};

function encodeClaimValue(value: ClaimValue): Uint8Array {
  const writer = new BinaryWriter();
  switch (value.kind) {
    case "fareChange":
      if (value.amountPaisa <= 0n || value.amountPaisa > 10_000_000n) {
        throw new RangeError("Fare must be between 1 and 10,000,000 paisa.");
      }
      return writer.writeU8(0).writeU64(value.amountPaisa).toBytes();
    case "routeStatus":
      return writer
        .writeU8(1)
        .writeU8(
          enumIndex<RouteStatus>(
            value.status,
            ["unknown", "active", "inactive", "delayed"],
            "route status",
          ),
        )
        .toBytes();
    case "stopChange":
      assertNonzeroHash(value.stopHash, "Stop hash");
      return writer
        .writeU8(2)
        .writeFixed(value.stopHash, 32)
        .writeU8(
          enumIndex<StopChangeAction>(
            value.action,
            ["added", "missing"],
            "stop action",
          ),
        )
        .toBytes();
    case "delayEstimate":
      if (value.minutes < 0 || value.minutes > 1_440) {
        throw new RangeError("Delay must be between 0 and 1,440 minutes.");
      }
      return writer.writeU8(3).writeU16(value.minutes).toBytes();
    case "crowdLevel":
      return writer
        .writeU8(4)
        .writeU8(
          enumIndex<CrowdLevel>(
            value.level,
            ["low", "moderate", "high"],
            "crowd level",
          ),
        )
        .toBytes();
    case "roadIssue":
      assertNonzeroHash(value.issueHash, "Road issue hash");
      return writer
        .writeU8(5)
        .writeFixed(value.issueHash, 32)
        .writeBool(value.active)
        .toBytes();
  }
}

export interface InitializeProtocolAccounts {
  protocol: PublicKey;
  authority: PublicKey;
}

export function initializeProtocolInstruction(
  programId: PublicKey,
  accounts: InitializeProtocolAccounts,
  args: {
    minimumVerifierCount: number;
    minimumVerificationWeight: bigint;
    claimLifetime: bigint;
  },
): TransactionInstruction {
  if (args.minimumVerifierCount < 3 || args.minimumVerifierCount > 16) {
    throw new RangeError("Minimum verifier count must be between 3 and 16.");
  }
  if (
    args.minimumVerificationWeight < 1n ||
    args.minimumVerificationWeight > 3_200n
  ) {
    throw new RangeError(
      "Minimum verification weight must be between 1 and 3,200.",
    );
  }
  if (args.claimLifetime < 60n || args.claimLifetime > 2_592_000n) {
    throw new RangeError(
      "Claim lifetime must be between 60 seconds and 30 days.",
    );
  }
  assertU64(args.minimumVerificationWeight, "Minimum verification weight");
  assertI64(args.claimLifetime, "Claim lifetime");
  const data = new BinaryWriter()
    .writeU16(args.minimumVerifierCount)
    .writeU64(args.minimumVerificationWeight)
    .writeI64(args.claimLifetime)
    .toBytes();
  return instruction(
    programId,
    [
      writable(accounts.protocol),
      writable(accounts.authority, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.initializeProtocol,
    data,
  );
}

export function setProtocolPausedInstruction(
  programId: PublicKey,
  accounts: InitializeProtocolAccounts,
  paused: boolean,
): TransactionInstruction {
  return instruction(
    programId,
    [writable(accounts.protocol), readonly(accounts.authority, true)],
    DISCRIMINATORS.setProtocolPaused,
    new BinaryWriter().writeBool(paused).toBytes(),
  );
}

export function initializeProfileInstruction(
  programId: PublicKey,
  accounts: { profile: PublicKey; wallet: PublicKey },
): TransactionInstruction {
  return instruction(
    programId,
    [
      writable(accounts.profile),
      writable(accounts.wallet, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.initializeProfile,
  );
}

export function registerRouteInstruction(
  programId: PublicKey,
  accounts: { protocol: PublicKey; route: PublicKey; authority: PublicKey },
  args: { routeHash: Uint8Array; metadataHash: Uint8Array },
): TransactionInstruction {
  assertNonzeroHash(args.routeHash, "Route hash");
  assertNonzeroHash(args.metadataHash, "Metadata hash");
  const data = new BinaryWriter()
    .writeFixed(args.routeHash, 32, "Route hash")
    .writeFixed(args.metadataHash, 32, "Metadata hash")
    .toBytes();
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      writable(accounts.route),
      writable(accounts.authority, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.registerRoute,
    data,
  );
}

export function createClaimInstruction(
  programId: PublicKey,
  accounts: {
    protocol: PublicKey;
    route: PublicKey;
    submitterProfile: PublicKey;
    claim: PublicKey;
    submitter: PublicKey;
  },
  args: { claimId: bigint; claimValue: ClaimValue; payloadHash: Uint8Array },
): TransactionInstruction {
  assertU64(args.claimId, "Claim ID");
  assertNonzeroHash(args.payloadHash, "Payload hash");
  const data = concatBytes(
    new BinaryWriter().writeU64(args.claimId).toBytes(),
    encodeClaimValue(args.claimValue),
    args.payloadHash,
  );
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      readonly(accounts.route),
      writable(accounts.submitterProfile),
      writable(accounts.claim),
      writable(accounts.submitter, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.createClaim,
    data,
  );
}

export function verifyClaimInstruction(
  programId: PublicKey,
  accounts: {
    protocol: PublicKey;
    claim: PublicKey;
    verifierProfile: PublicKey;
    verification: PublicKey;
    verifier: PublicKey;
  },
  choice: VerificationChoice,
): TransactionInstruction {
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      writable(accounts.claim),
      readonly(accounts.verifierProfile),
      writable(accounts.verification),
      writable(accounts.verifier, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.verifyClaim,
    new BinaryWriter()
      .writeU8(
        enumIndex<VerificationChoice>(
          choice,
          ["confirm", "challenge"],
          "verification choice",
        ),
      )
      .toBytes(),
  );
}

export function finalizeClaimInstruction(
  programId: PublicKey,
  accounts: {
    protocol: PublicKey;
    route: PublicKey;
    claim: PublicKey;
    submitterProfile: PublicKey;
    finalizer: PublicKey;
    verifierProfiles: PublicKey[];
  },
): TransactionInstruction {
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      writable(accounts.route),
      writable(accounts.claim),
      writable(accounts.submitterProfile),
      readonly(accounts.finalizer, true),
      ...accounts.verifierProfiles.map((profile) => writable(profile)),
    ],
    DISCRIMINATORS.finalizeClaim,
  );
}

export function proposeNativeRouteInstruction(
  programId: PublicKey,
  accounts: {
    protocol: PublicKey;
    submitterProfile: PublicKey;
    proposal: PublicKey;
    submitter: PublicKey;
  },
  args: {
    proposalId: bigint;
    routeHash: Uint8Array;
    travelMode: TravelMode;
    payloadVersion: number;
  },
): TransactionInstruction {
  assertU64(args.proposalId, "Native Route proposal ID");
  assertNonzeroHash(args.routeHash, "Native Route hash");
  if (args.payloadVersion !== 1 && args.payloadVersion !== 2) {
    throw new RangeError("Native Route payload version must be 1 or 2.");
  }
  const data = new BinaryWriter()
    .writeU64(args.proposalId)
    .writeFixed(args.routeHash, 32, "Native Route hash")
    .writeU8(
      enumIndex<TravelMode>(
        args.travelMode,
        [
          "walking",
          "bicycle",
          "motorbike",
          "car",
          "bus",
          "microbus",
          "tempo",
          "mixed",
        ],
        "travel mode",
      ),
    )
    .writeU8(args.payloadVersion)
    .toBytes();
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      writable(accounts.submitterProfile),
      writable(accounts.proposal),
      writable(accounts.submitter, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.proposeNativeRoute,
    data,
  );
}

export function verifyNativeRouteInstruction(
  programId: PublicKey,
  accounts: {
    protocol: PublicKey;
    proposal: PublicKey;
    verifierProfile: PublicKey;
    verification: PublicKey;
    verifier: PublicKey;
  },
  choice: VerificationChoice,
): TransactionInstruction {
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      writable(accounts.proposal),
      readonly(accounts.verifierProfile),
      writable(accounts.verification),
      writable(accounts.verifier, true),
      readonly(SystemProgram.programId),
    ],
    DISCRIMINATORS.verifyNativeRoute,
    new BinaryWriter()
      .writeU8(
        enumIndex<VerificationChoice>(
          choice,
          ["confirm", "challenge"],
          "verification choice",
        ),
      )
      .toBytes(),
  );
}

export function finalizeNativeRouteInstruction(
  programId: PublicKey,
  accounts: {
    protocol: PublicKey;
    proposal: PublicKey;
    submitterProfile: PublicKey;
    finalizer: PublicKey;
    verifierProfiles: PublicKey[];
  },
): TransactionInstruction {
  return instruction(
    programId,
    [
      readonly(accounts.protocol),
      writable(accounts.proposal),
      writable(accounts.submitterProfile),
      readonly(accounts.finalizer, true),
      ...accounts.verifierProfiles.map((profile) => writable(profile)),
    ],
    DISCRIMINATORS.finalizeNativeRoute,
  );
}
