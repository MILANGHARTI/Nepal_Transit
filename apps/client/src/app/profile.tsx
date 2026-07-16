import { StyleSheet, Text, View } from "react-native";

import { Body, Card, Container, EmptyState, Eyebrow, Heading, LinkButton, Pill, Screen, Section, Stat, sharedStyles } from "@/components/ui";
import { useMGM } from "@/providers/MGMProvider";
import { useWallet } from "@/providers/WalletProvider";
import { colors } from "@/theme/tokens";
import { claimTypeLabel, shortAddress } from "@/utils/format";

export default function ProfileScreen() {
  const wallet = useWallet();
  const { currentProfile, state } = useMGM();
  if (!wallet.connected || !wallet.publicKey || !currentProfile) {
    return <Screen><Container><Section><EmptyState title="Connect a contributor" body="Choose a demo wallet or connect a browser wallet to view its reputation." action={<LinkButton href="/demo">Choose demo wallet</LinkButton>} /></Section></Container></Screen>;
  }
  const activity = state.claims.filter((claim) => claim.submitterWallet === wallet.publicKey || claim.verifications.some((item) => item.wallet === wallet.publicKey));
  return (
    <Screen>
      <Container>
        <Section>
          <Pill tone={wallet.mode === "demo" ? "demo" : "success"}>{wallet.mode === "demo" ? "Demo profile" : "Connected profile"}</Pill>
          <Eyebrow>PORTABLE CONTRIBUTOR REPUTATION</Eyebrow>
          <Heading>{currentProfile.label}</Heading>
          <Text style={styles.address}>{shortAddress(wallet.publicKey)}</Text>
          <View style={sharedStyles.grid}>
            <Stat label="Reputation" value={currentProfile.reputationScore} />
            <Stat label="Submitted" value={currentProfile.submittedClaims} />
            <Stat label="Accepted" value={currentProfile.acceptedClaims} />
            <Stat label="Rejected" value={currentProfile.rejectedClaims} />
            <Stat label="Correct verifications" value={currentProfile.correctVerifications} />
            <Stat label="Reward points" value={currentProfile.rewardPoints} />
          </View>
        </Section>
        <Section>
          <Heading>Contribution history</Heading>
          {activity.length === 0 ? <Body muted>No activity for this wallet yet.</Body> : activity.map((claim) => (
            <Card key={claim.id}>
              <View style={sharedStyles.between}>
                <Text style={styles.activityTitle}>{claimTypeLabel(claim.type)} · {claim.value}</Text>
                <Pill tone={claim.status === "accepted" ? "success" : claim.status === "rejected" ? "danger" : "pending"}>{claim.status}</Pill>
              </View>
              <Body muted>{claim.submitterWallet === wallet.publicKey ? "Submitted this claim" : "Verified this claim"}</Body>
            </Card>
          ))}
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  address: { color: colors.muted, fontFamily: "monospace", fontSize: 14 },
  activityTitle: { color: colors.ink, fontSize: 17, fontWeight: "800" },
});
