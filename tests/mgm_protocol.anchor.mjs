import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import anchor, { BN, Program, web3 } from "@coral-xyz/anchor";

const { AnchorProvider, setProvider } = anchor;
const { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } =
  web3;

const idl = JSON.parse(
  readFileSync(
    new URL("../target/idl/mgm_protocol.json", import.meta.url),
    "utf8",
  ),
);
const provider = AnchorProvider.env();
setProvider(provider);
const program = new Program(idl, provider);

const protocolPda = PublicKey.findProgramAddressSync(
  [Buffer.from("protocol")],
  program.programId,
)[0];
const profilePda = (wallet) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("profile"), wallet.toBuffer()],
    program.programId,
  )[0];
const routePda = (routeHash) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("route"), routeHash],
    program.programId,
  )[0];
const claimPda = (route, submitter, claimId) =>
  PublicKey.findProgramAddressSync(
    [
      Buffer.from("claim"),
      route.toBuffer(),
      submitter.toBuffer(),
      claimId.toArrayLike(Buffer, "le", 8),
    ],
    program.programId,
  )[0];
const verificationPda = (claim, verifier) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("verification"), claim.toBuffer(), verifier.toBuffer()],
    program.programId,
  )[0];
const nativeRouteProposalPda = (submitter, proposalId) =>
  PublicKey.findProgramAddressSync(
    [
      Buffer.from("native-route-proposal"),
      submitter.toBuffer(),
      proposalId.toArrayLike(Buffer, "le", 8),
    ],
    program.programId,
  )[0];
const nativeRouteVerificationPda = (proposal, verifier) =>
  PublicKey.findProgramAddressSync(
    [
      Buffer.from("native-route-verification"),
      proposal.toBuffer(),
      verifier.toBuffer(),
    ],
    program.programId,
  )[0];

const assertFails = async (operation, message) => {
  let failed = false;
  try {
    await operation();
  } catch {
    failed = true;
  }
  assert.equal(failed, true, message);
};

const initializeProfile = async (wallet) => {
  const profile = profilePda(wallet.publicKey);
  await program.methods
    .initializeProfile()
    .accountsStrict({
      profile,
      wallet: wallet.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([wallet])
    .rpc();
  return profile;
};

const createClaim = async ({ route, submitter, submitterProfile, claimId }) => {
  const claim = claimPda(route, submitter.publicKey, claimId);
  await program.methods
    .createClaim(claimId, { fareChange: { amountPaisa: new BN(4_500) } }, [
      ...Buffer.alloc(32, Number(claimId.toString()) + 10),
    ])
    .accountsStrict({
      protocol: protocolPda,
      route,
      submitterProfile,
      claim,
      submitter: submitter.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([submitter])
    .rpc();
  return claim;
};

const verify = async ({ claim, verifier, verifierProfile, choice }) => {
  await program.methods
    .verifyClaim(choice)
    .accountsStrict({
      protocol: protocolPda,
      claim,
      verifierProfile,
      verification: verificationPda(claim, verifier.publicKey),
      verifier: verifier.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([verifier])
    .rpc();
};

const finalize = async ({
  route,
  claim,
  submitterProfile,
  verifierProfiles,
}) => {
  await program.methods
    .finalizeClaim()
    .accountsStrict({
      protocol: protocolPda,
      route,
      claim,
      submitterProfile,
      finalizer: provider.wallet.publicKey,
    })
    .remainingAccounts(
      verifierProfiles.map((pubkey) => ({
        pubkey,
        isWritable: true,
        isSigner: false,
      })),
    )
    .rpc();
};

const proposeNativeRoute = async ({
  submitter,
  submitterProfile,
  proposalId,
  routeHash,
  travelMode = { microbus: {} },
}) => {
  const proposal = nativeRouteProposalPda(submitter.publicKey, proposalId);
  await program.methods
    .proposeNativeRoute(proposalId, [...routeHash], travelMode, 1)
    .accountsStrict({
      protocol: protocolPda,
      submitterProfile,
      proposal,
      submitter: submitter.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([submitter])
    .rpc();
  return proposal;
};

const verifyNativeRoute = async ({
  proposal,
  verifier,
  verifierProfile,
  choice,
}) => {
  await program.methods
    .verifyNativeRoute(choice)
    .accountsStrict({
      protocol: protocolPda,
      proposal,
      verifierProfile,
      verification: nativeRouteVerificationPda(proposal, verifier.publicKey),
      verifier: verifier.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([verifier])
    .rpc();
};

const finalizeNativeRoute = async ({
  proposal,
  submitterProfile,
  verifierProfiles: profiles,
}) => {
  await program.methods
    .finalizeNativeRoute()
    .accountsStrict({
      protocol: protocolPda,
      proposal,
      submitterProfile,
      finalizer: provider.wallet.publicKey,
    })
    .remainingAccounts(
      profiles.map((pubkey) => ({
        pubkey,
        isWritable: true,
        isSigner: false,
      })),
    )
    .rpc();
};

const submitter = Keypair.generate();
const verifiers = [Keypair.generate(), Keypair.generate(), Keypair.generate()];
const lateVerifier = Keypair.generate();
const participants = [submitter, ...verifiers, lateVerifier];

const funding = new Transaction();
for (const participant of participants) {
  funding.add(
    SystemProgram.transfer({
      fromPubkey: provider.wallet.publicKey,
      toPubkey: participant.publicKey,
      lamports: 2 * LAMPORTS_PER_SOL,
    }),
  );
}
await provider.sendAndConfirm(funding);

await program.methods
  .initializeProtocol(3, new BN(30), new BN(3_600))
  .accountsStrict({
    protocol: protocolPda,
    authority: provider.wallet.publicKey,
    systemProgram: SystemProgram.programId,
  })
  .rpc();
const config = await program.account.protocolConfig.fetch(protocolPda);
assert.equal(config.minimumVerifierCount, 3);
assert.equal(config.minimumVerificationWeight.toNumber(), 30);
assert.equal(config.paused, false);

const submitterProfile = await initializeProfile(submitter);
const verifierProfiles = [];
for (const verifier of verifiers) {
  verifierProfiles.push(await initializeProfile(verifier));
}
const lateVerifierProfile = await initializeProfile(lateVerifier);
const initialProfile =
  await program.account.contributorProfile.fetch(submitterProfile);
assert.equal(initialProfile.reputationScore, 100);

const routeHash = Buffer.alloc(32, 41);
const metadataHash = Buffer.alloc(32, 42);
const route = routePda(routeHash);
await program.methods
  .registerRoute([...routeHash], [...metadataHash])
  .accountsStrict({
    protocol: protocolPda,
    route,
    authority: provider.wallet.publicKey,
    systemProgram: SystemProgram.programId,
  })
  .rpc();
const registeredRoute = await program.account.routeAccount.fetch(route);
assert.deepEqual(Buffer.from(registeredRoute.routeHash), routeHash);

const acceptedClaimId = new BN(1);
const acceptedClaim = await createClaim({
  route,
  submitter,
  submitterProfile,
  claimId: acceptedClaimId,
});

await assertFails(
  () =>
    verify({
      claim: acceptedClaim,
      verifier: submitter,
      verifierProfile: submitterProfile,
      choice: { confirm: {} },
    }),
  "self-verification must fail",
);

await verify({
  claim: acceptedClaim,
  verifier: verifiers[0],
  verifierProfile: verifierProfiles[0],
  choice: { confirm: {} },
});
await assertFails(
  () =>
    verify({
      claim: acceptedClaim,
      verifier: verifiers[0],
      verifierProfile: verifierProfiles[0],
      choice: { challenge: {} },
    }),
  "duplicate verification must fail",
);
for (let index = 1; index < verifiers.length; index += 1) {
  await verify({
    claim: acceptedClaim,
    verifier: verifiers[index],
    verifierProfile: verifierProfiles[index],
    choice: { confirm: {} },
  });
}
await finalize({
  route,
  claim: acceptedClaim,
  submitterProfile,
  verifierProfiles,
});
await assertFails(
  () =>
    finalize({
      route,
      claim: acceptedClaim,
      submitterProfile,
      verifierProfiles,
    }),
  "repeated finalization must fail",
);

const accepted = await program.account.claimAccount.fetch(acceptedClaim);
assert.ok("accepted" in accepted.status);
assert.equal(accepted.verificationCount, 3);
const routeAfterAccepted = await program.account.routeAccount.fetch(route);
assert.equal(routeAfterAccepted.latestVerifiedFare.toNumber(), 4_500);
assert.equal(routeAfterAccepted.acceptedClaimCount.toNumber(), 1);
const submitterAfterAccepted =
  await program.account.contributorProfile.fetch(submitterProfile);
assert.equal(submitterAfterAccepted.reputationScore, 110);
for (const verifierProfile of verifierProfiles) {
  const profile =
    await program.account.contributorProfile.fetch(verifierProfile);
  assert.equal(profile.reputationScore, 103);
  assert.equal(profile.correctVerificationCount.toNumber(), 1);
}

const prematureClaim = await createClaim({
  route,
  submitter,
  submitterProfile,
  claimId: new BN(2),
});
for (let index = 0; index < 2; index += 1) {
  await verify({
    claim: prematureClaim,
    verifier: verifiers[index],
    verifierProfile: verifierProfiles[index],
    choice: { confirm: {} },
  });
}
await assertFails(
  () =>
    finalize({
      route,
      claim: prematureClaim,
      submitterProfile,
      verifierProfiles: verifierProfiles.slice(0, 2),
    }),
  "finalization before the threshold must fail",
);
await assertFails(
  () =>
    finalize({
      route,
      claim: prematureClaim,
      submitterProfile: verifierProfiles[0],
      verifierProfiles: verifierProfiles.slice(0, 2),
    }),
  "mismatched submitter profile must fail",
);

const rejectedClaim = await createClaim({
  route,
  submitter,
  submitterProfile,
  claimId: new BN(3),
});
for (let index = 0; index < verifiers.length; index += 1) {
  await verify({
    claim: rejectedClaim,
    verifier: verifiers[index],
    verifierProfile: verifierProfiles[index],
    choice: { challenge: {} },
  });
}
await finalize({
  route,
  claim: rejectedClaim,
  submitterProfile,
  verifierProfiles,
});
const rejected = await program.account.claimAccount.fetch(rejectedClaim);
assert.ok("rejected" in rejected.status);
const routeAfterRejected = await program.account.routeAccount.fetch(route);
assert.equal(routeAfterRejected.rejectedClaimCount.toNumber(), 1);
const submitterAfterRejected =
  await program.account.contributorProfile.fetch(submitterProfile);
assert.equal(submitterAfterRejected.reputationScore, 100);
assert.equal(submitterAfterRejected.acceptedClaimCount.toNumber(), 1);
assert.equal(submitterAfterRejected.rejectedClaimCount.toNumber(), 1);

const acceptedNativeProposal = await proposeNativeRoute({
  submitter,
  submitterProfile,
  proposalId: new BN(10),
  routeHash: Buffer.alloc(32, 51),
});
const proposedNative = await program.account.nativeRouteProposal.fetch(
  acceptedNativeProposal,
);
assert.deepEqual(Buffer.from(proposedNative.routeHash), Buffer.alloc(32, 51));
assert.ok("pending" in proposedNative.status);
assert.equal(proposedNative.payloadVersion, 1);

await assertFails(
  () =>
    verifyNativeRoute({
      proposal: acceptedNativeProposal,
      verifier: submitter,
      verifierProfile: submitterProfile,
      choice: { confirm: {} },
    }),
  "Native Route self-verification must fail",
);
await assertFails(
  () =>
    finalizeNativeRoute({
      proposal: acceptedNativeProposal,
      submitterProfile,
      verifierProfiles: [],
    }),
  "Native Route finalization before the threshold must fail",
);
await verifyNativeRoute({
  proposal: acceptedNativeProposal,
  verifier: verifiers[0],
  verifierProfile: verifierProfiles[0],
  choice: { confirm: {} },
});
await assertFails(
  () =>
    verifyNativeRoute({
      proposal: acceptedNativeProposal,
      verifier: verifiers[0],
      verifierProfile: verifierProfiles[0],
      choice: { challenge: {} },
    }),
  "duplicate Native Route verification must fail",
);
for (let index = 1; index < verifiers.length; index += 1) {
  await verifyNativeRoute({
    proposal: acceptedNativeProposal,
    verifier: verifiers[index],
    verifierProfile: verifierProfiles[index],
    choice: { confirm: {} },
  });
}
await assertFails(
  () =>
    finalizeNativeRoute({
      proposal: acceptedNativeProposal,
      submitterProfile: verifierProfiles[0],
      verifierProfiles,
    }),
  "mismatched Native Route submitter profile must fail",
);
await finalizeNativeRoute({
  proposal: acceptedNativeProposal,
  submitterProfile,
  verifierProfiles,
});
const acceptedNative = await program.account.nativeRouteProposal.fetch(
  acceptedNativeProposal,
);
assert.ok("accepted" in acceptedNative.status);
assert.equal(acceptedNative.verificationCount, 3);
await assertFails(
  () =>
    finalizeNativeRoute({
      proposal: acceptedNativeProposal,
      submitterProfile,
      verifierProfiles,
    }),
  "repeated Native Route finalization must fail",
);
await assertFails(
  () =>
    verifyNativeRoute({
      proposal: acceptedNativeProposal,
      verifier: lateVerifier,
      verifierProfile: lateVerifierProfile,
      choice: { confirm: {} },
    }),
  "a finalized Native Route must be immutable",
);

const rejectedNativeProposal = await proposeNativeRoute({
  submitter,
  submitterProfile,
  proposalId: new BN(11),
  routeHash: Buffer.alloc(32, 52),
  travelMode: { bicycle: {} },
});
for (let index = 0; index < verifiers.length; index += 1) {
  await verifyNativeRoute({
    proposal: rejectedNativeProposal,
    verifier: verifiers[index],
    verifierProfile: verifierProfiles[index],
    choice: { challenge: {} },
  });
}
await finalizeNativeRoute({
  proposal: rejectedNativeProposal,
  submitterProfile,
  verifierProfiles,
});
const rejectedNative = await program.account.nativeRouteProposal.fetch(
  rejectedNativeProposal,
);
assert.ok("rejected" in rejectedNative.status);
const pendingNativeProposal = await proposeNativeRoute({
  submitter,
  submitterProfile,
  proposalId: new BN(12),
  routeHash: Buffer.alloc(32, 53),
  travelMode: { walking: {} },
});

await assertFails(
  () =>
    program.methods
      .setProtocolPaused(true)
      .accountsStrict({
        protocol: protocolPda,
        authority: verifiers[0].publicKey,
      })
      .signers([verifiers[0]])
      .rpc(),
  "unauthorized protocol pause must fail",
);
const configAfterUnauthorizedPause =
  await program.account.protocolConfig.fetch(protocolPda);
assert.equal(configAfterUnauthorizedPause.paused, false);

await program.methods
  .setProtocolPaused(true)
  .accountsStrict({
    protocol: protocolPda,
    authority: provider.wallet.publicKey,
  })
  .rpc();
await assertFails(
  () =>
    createClaim({
      route,
      submitter,
      submitterProfile,
      claimId: new BN(4),
    }),
  "paused protocol must reject new claims",
);
await assertFails(
  () =>
    verify({
      claim: prematureClaim,
      verifier: verifiers[2],
      verifierProfile: verifierProfiles[2],
      choice: { confirm: {} },
    }),
  "paused protocol must reject new verifications",
);
await assertFails(
  () =>
    proposeNativeRoute({
      submitter,
      submitterProfile,
      proposalId: new BN(13),
      routeHash: Buffer.alloc(32, 54),
    }),
  "paused protocol must reject new Native Route proposals",
);
await assertFails(
  () =>
    verifyNativeRoute({
      proposal: pendingNativeProposal,
      verifier: lateVerifier,
      verifierProfile: lateVerifierProfile,
      choice: { challenge: {} },
    }),
  "paused protocol must reject Native Route verification",
);

console.log("MGM local-validator protocol integration passed.");
