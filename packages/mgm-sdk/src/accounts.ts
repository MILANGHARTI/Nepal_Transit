import type { AccountInfo } from "@solana/web3.js";

import { BinaryReader } from "./binary";
import type {
  ClaimAccountData,
  ClaimStatus,
  ClaimType,
  ClaimValue,
  ContributorProfileAccount,
  CrowdLevel,
  ProtocolConfigAccount,
  RouteAccountData,
  RouteStatus,
  StopChangeAction,
  VerificationAccountData,
  VerificationChoice,
  VerificationRecord,
  TravelMode,
  NativeRouteProposalAccountData,
  NativeRouteProposalStatus,
  NativeRouteVerificationAccountData,
} from "./types";

const ACCOUNT_DISCRIMINATORS = {
  claim: Uint8Array.from([113, 109, 47, 96, 242, 219, 61, 165]),
  profile: Uint8Array.from([244, 94, 163, 251, 64, 75, 111, 205]),
  protocol: Uint8Array.from([207, 91, 250, 28, 152, 179, 215, 209]),
  route: Uint8Array.from([135, 89, 73, 184, 33, 21, 243, 86]),
  verification: Uint8Array.from([61, 250, 178, 125, 150, 209, 57, 220]),
  nativeRouteProposal: Uint8Array.from([69, 29, 27, 233, 141, 6, 0, 135]),
  nativeRouteVerification: Uint8Array.from([
    236, 151, 211, 205, 98, 220, 247, 130,
  ]),
} as const;

type AccountKind = keyof typeof ACCOUNT_DISCRIMINATORS;

function readerFor(data: Uint8Array, kind: AccountKind): BinaryReader {
  const discriminator = ACCOUNT_DISCRIMINATORS[kind];
  if (
    data.length < discriminator.length ||
    !discriminator.every((byte, index) => data[index] === byte)
  ) {
    throw new Error(`Account data is not an MGM ${kind} account.`);
  }
  return new BinaryReader(data.slice(discriminator.length));
}

const enumValue = <T extends string>(
  values: readonly T[],
  index: number,
  label: string,
): T => {
  const value = values[index];
  if (!value) throw new Error(`Invalid ${label} enum value.`);
  return value;
};

const routeStatus = (reader: BinaryReader): RouteStatus =>
  enumValue(
    ["unknown", "active", "inactive", "delayed"],
    reader.readU8(),
    "route status",
  );
const verificationChoice = (reader: BinaryReader): VerificationChoice =>
  enumValue(["confirm", "challenge"], reader.readU8(), "verification choice");
const claimStatus = (reader: BinaryReader): ClaimStatus =>
  enumValue(
    ["pending", "accepted", "rejected"],
    reader.readU8(),
    "claim status",
  );
const travelMode = (reader: BinaryReader): TravelMode =>
  enumValue(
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
    reader.readU8(),
    "travel mode",
  );
const nativeRouteProposalStatus = (
  reader: BinaryReader,
): NativeRouteProposalStatus =>
  enumValue(
    ["pending", "accepted", "rejected"],
    reader.readU8(),
    "Native Route proposal status",
  );

function claimValue(reader: BinaryReader): ClaimValue {
  switch (reader.readU8()) {
    case 0:
      return { kind: "fareChange", amountPaisa: reader.readU64() };
    case 1:
      return { kind: "routeStatus", status: routeStatus(reader) };
    case 2:
      return {
        kind: "stopChange",
        stopHash: reader.readFixed(32),
        action: enumValue<StopChangeAction>(
          ["added", "missing"],
          reader.readU8(),
          "stop action",
        ),
      };
    case 3:
      return { kind: "delayEstimate", minutes: reader.readU16() };
    case 4:
      return {
        kind: "crowdLevel",
        level: enumValue<CrowdLevel>(
          ["low", "moderate", "high"],
          reader.readU8(),
          "crowd level",
        ),
      };
    case 5:
      return {
        kind: "roadIssue",
        issueHash: reader.readFixed(32),
        active: reader.readBool(),
      };
    default:
      throw new Error("Invalid claim value enum.");
  }
}

const claimType = (reader: BinaryReader): ClaimType =>
  enumValue(
    [
      "fareChange",
      "routeStatus",
      "stopChange",
      "delayEstimate",
      "crowdLevel",
      "roadIssue",
    ],
    reader.readU8(),
    "claim type",
  );

export function decodeProtocolConfig(data: Uint8Array): ProtocolConfigAccount {
  const reader = readerFor(data, "protocol");
  return {
    authority: reader.readPublicKey(),
    minimumVerifierCount: reader.readU16(),
    minimumVerificationWeight: reader.readU64(),
    claimLifetime: reader.readI64(),
    paused: reader.readBool(),
    bump: reader.readU8(),
  };
}

export function decodeRouteAccount(data: Uint8Array): RouteAccountData {
  const reader = readerFor(data, "route");
  return {
    routeHash: reader.readFixed(32),
    metadataHash: reader.readFixed(32),
    acceptedClaimCount: reader.readU64(),
    rejectedClaimCount: reader.readU64(),
    latestVerifiedFare: reader.readU64(),
    routeStatus: routeStatus(reader),
    confidence: reader.readU16(),
    lastVerifiedTimestamp: reader.readI64(),
    bump: reader.readU8(),
  };
}

export function decodeContributorProfile(
  data: Uint8Array,
): ContributorProfileAccount {
  const reader = readerFor(data, "profile");
  return {
    wallet: reader.readPublicKey(),
    reputationScore: reader.readU16(),
    submittedClaimCount: reader.readU64(),
    acceptedClaimCount: reader.readU64(),
    rejectedClaimCount: reader.readU64(),
    correctVerificationCount: reader.readU64(),
    incorrectVerificationCount: reader.readU64(),
    bump: reader.readU8(),
  };
}

export function decodeClaimAccount(data: Uint8Array): ClaimAccountData {
  const reader = readerFor(data, "claim");
  const route = reader.readPublicKey();
  const submitter = reader.readPublicKey();
  const claimId = reader.readU64();
  const type = claimType(reader);
  const value = claimValue(reader);
  if (type !== value.kind)
    throw new Error("Claim type and value do not match.");

  const payloadHash = reader.readFixed(32);
  const confirmationWeight = reader.readU64();
  const challengeWeight = reader.readU64();
  const verificationCount = reader.readU16();
  const status = claimStatus(reader);
  const creationTimestamp = reader.readI64();
  const expiryTimestamp = reader.readI64();
  const recordCount = reader.readU32();
  const verifications: VerificationRecord[] = [];
  for (let index = 0; index < recordCount; index += 1) {
    verifications.push({
      verifier: reader.readPublicKey(),
      choice: verificationChoice(reader),
      weight: reader.readU64(),
    });
  }

  return {
    route,
    submitter,
    claimId,
    claimType: type,
    claimValue: value,
    payloadHash,
    confirmationWeight,
    challengeWeight,
    verificationCount,
    status,
    creationTimestamp,
    expiryTimestamp,
    verifications,
    bump: reader.readU8(),
  };
}

export function decodeVerificationAccount(
  data: Uint8Array,
): VerificationAccountData {
  const reader = readerFor(data, "verification");
  return {
    claim: reader.readPublicKey(),
    verifier: reader.readPublicKey(),
    choice: verificationChoice(reader),
    verificationWeight: reader.readU64(),
    timestamp: reader.readI64(),
    bump: reader.readU8(),
  };
}

export function decodeNativeRouteProposal(
  data: Uint8Array,
): NativeRouteProposalAccountData {
  const reader = readerFor(data, "nativeRouteProposal");
  const submitter = reader.readPublicKey();
  const proposalId = reader.readU64();
  const routeHash = reader.readFixed(32);
  const mode = travelMode(reader);
  const payloadVersion = reader.readU8();
  const confirmationWeight = reader.readU64();
  const challengeWeight = reader.readU64();
  const verificationCount = reader.readU16();
  const status = nativeRouteProposalStatus(reader);
  const creationTimestamp = reader.readI64();
  const expiryTimestamp = reader.readI64();
  const recordCount = reader.readU32();
  const verifications: VerificationRecord[] = [];
  for (let index = 0; index < recordCount; index += 1) {
    verifications.push({
      verifier: reader.readPublicKey(),
      choice: verificationChoice(reader),
      weight: reader.readU64(),
    });
  }
  return {
    submitter,
    proposalId,
    routeHash,
    travelMode: mode,
    payloadVersion,
    confirmationWeight,
    challengeWeight,
    verificationCount,
    status,
    creationTimestamp,
    expiryTimestamp,
    verifications,
    bump: reader.readU8(),
  };
}

export function decodeNativeRouteVerification(
  data: Uint8Array,
): NativeRouteVerificationAccountData {
  const reader = readerFor(data, "nativeRouteVerification");
  return {
    proposal: reader.readPublicKey(),
    verifier: reader.readPublicKey(),
    choice: verificationChoice(reader),
    verificationWeight: reader.readU64(),
    timestamp: reader.readI64(),
    bump: reader.readU8(),
  };
}

export function accountData(account: AccountInfo<Uint8Array>): Uint8Array {
  return account.data;
}
