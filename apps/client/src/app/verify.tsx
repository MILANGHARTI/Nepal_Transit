import { canFinalize, claimTotals, type TransportClaim, type VerificationChoice } from "@mgm/shared-types";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Body, Button, Card, Container, EmptyState, Eyebrow, Heading, LinkButton, Pill, Screen, Section, sharedStyles } from "@/components/ui";
import { getRoute } from "@/data/routes";
import { useMGM } from "@/providers/MGMProvider";
import { useWallet } from "@/providers/WalletProvider";
import { colors, radius, space } from "@/theme/tokens";
import { claimTypeLabel, shortAddress } from "@/utils/format";

function ClaimCard({ claim }: { claim: TransportClaim }) {
  const wallet = useWallet();
  const { verify, finalize } = useMGM();
  const [message, setMessage] = useState<string | null>(null);
  const route = getRoute(claim.routeId);
  const totals = claimTotals(claim);
  const ownClaim = wallet.publicKey === claim.submitterWallet;
  const alreadyVoted = claim.verifications.some((item) => item.wallet === wallet.publicKey);

  function vote(choice: VerificationChoice) {
    setMessage(null);
    try {
      verify(claim.id, choice);
      setMessage(`${claimTypeLabel(choice)} recorded for this demo wallet.`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Verification failed.");
    }
  }

  function finish() {
    setMessage(null);
    try {
      finalize(claim.id);
      setMessage("Claim finalized. Reputation and rewards were updated.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Finalization failed.");
    }
  }

  return (
    <Card>
      <View style={sharedStyles.between}>
        <View style={styles.claimHeading}>
          <Text style={styles.routeName}>{route?.name ?? claim.routeId}</Text>
          <Text style={styles.claimValue}>{claimTypeLabel(claim.type)}: {claim.value}</Text>
        </View>
        <Pill tone={claim.status === "accepted" ? "success" : claim.status === "rejected" ? "danger" : "pending"}>{claim.status}</Pill>
      </View>
      {claim.note ? <Body muted>{claim.note}</Body> : null}
      <Text style={styles.meta}>Submitted by {shortAddress(claim.submitterWallet)} · Hash {claim.payloadHash.slice(0, 16)}…</Text>
      <View style={styles.weights}>
        <View style={styles.weightSide}><Text style={styles.confirmValue}>{totals.confirmations}</Text><Text style={styles.weightLabel}>Confirm weight</Text></View>
        <View style={styles.weightSide}><Text style={styles.challengeValue}>{totals.challenges}</Text><Text style={styles.weightLabel}>Challenge weight</Text></View>
        <View style={styles.weightSide}><Text style={styles.countValue}>{claim.verifications.length}/3</Text><Text style={styles.weightLabel}>Wallets required</Text></View>
      </View>
      {claim.status === "pending" ? (
        <View style={sharedStyles.row}>
          <Button disabled={!wallet.connected || ownClaim || alreadyVoted} onPress={() => vote("confirm")}>Confirm</Button>
          <Button tone="danger" disabled={!wallet.connected || ownClaim || alreadyVoted} onPress={() => vote("challenge")}>Challenge</Button>
          {canFinalize(claim) ? <Button tone="secondary" disabled={!wallet.connected} onPress={finish}>Finalize result</Button> : null}
        </View>
      ) : null}
      {!wallet.connected ? <Text style={styles.hint}>Connect or select a demo wallet to verify.</Text> : null}
      {ownClaim ? <Text style={styles.hint}>The submitter cannot verify this claim.</Text> : null}
      {alreadyVoted ? <Text style={styles.hint}>This wallet has already verified the claim.</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </Card>
  );
}

export default function VerifyScreen() {
  const { state } = useMGM();
  return (
    <Screen>
      <Container>
        <Section>
          <Pill tone="demo">3-wallet threshold</Pill>
          <Eyebrow>VERIFY COMMUNITY CLAIMS</Eyebrow>
          <Heading>Agree, challenge, then finalize.</Heading>
          <Body muted>Each wallet gets one vote and cannot verify its own submission. Weight is clamped from reputation.</Body>
          {state.claims.length === 0 ? (
            <EmptyState title="No claims yet" body="Create the first route update, then return here with three verifier wallets." action={<LinkButton href="/contribute">Submit a claim</LinkButton>} />
          ) : (
            <View style={styles.list}>{state.claims.map((claim) => <ClaimCard key={claim.id} claim={claim} />)}</View>
          )}
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  claimHeading: { gap: 4 },
  routeName: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  claimValue: { color: colors.ink, fontSize: 22, fontWeight: "900" },
  meta: { color: colors.muted, fontSize: 11 },
  weights: { flexDirection: "row", flexWrap: "wrap", gap: space.md, backgroundColor: colors.surface, padding: space.lg, borderRadius: radius.md },
  weightSide: { flexGrow: 1, flexBasis: 120 },
  confirmValue: { color: colors.green, fontSize: 25, fontWeight: "900" },
  challengeValue: { color: colors.crimson, fontSize: 25, fontWeight: "900" },
  countValue: { color: colors.blue, fontSize: 25, fontWeight: "900" },
  weightLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  hint: { color: colors.amber, fontWeight: "700", fontSize: 13 },
  message: { color: colors.blue, fontWeight: "800" },
});
