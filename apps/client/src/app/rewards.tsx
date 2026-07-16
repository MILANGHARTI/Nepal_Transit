import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Body, Button, Card, Container, EmptyState, Eyebrow, Heading, LinkButton, Pill, Screen, Section, Stat, sharedStyles } from "@/components/ui";
import { useMGM } from "@/providers/MGMProvider";
import { useWallet } from "@/providers/WalletProvider";
import { colors, space } from "@/theme/tokens";
import { shortAddress, solFromLamports } from "@/utils/format";

export default function RewardsScreen() {
  const wallet = useWallet();
  const { currentProfile, state, claimReward } = useMGM();
  const [message, setMessage] = useState<string | null>(null);

  if (!wallet.connected || !wallet.publicKey || !currentProfile) {
    return <Screen><Container><Section><EmptyState title="No wallet selected" body="Rewards are attached to a contributor wallet." action={<LinkButton href="/demo">Choose demo wallet</LinkButton>} /></Section></Container></Screen>;
  }

  const receipts = state.rewardReceipts.filter((receipt) => receipt.wallet === wallet.publicKey);
  function handleClaim() {
    setMessage(null);
    try {
      claimReward();
      setMessage("Simulated Devnet reward claimed. This is not a real transaction signature.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Reward claim failed.");
    }
  }

  return (
    <Screen>
      <Container>
        <Section>
          <Pill tone="demo">Devnet SOL · no monetary value</Pill>
          <Eyebrow>TRANSPARENT PARTICIPATION REWARDS</Eyebrow>
          <Heading>Earned by finalized contributions.</Heading>
          <Body muted>MGM does not issue a token. The MVP reward vault uses only Solana Devnet SOL.</Body>
          <View style={sharedStyles.grid}>
            <Stat label="Reward points" value={currentProfile.rewardPoints} />
            <Stat label="Claimable Devnet SOL" value={solFromLamports(currentProfile.claimableLamports)} />
            <Stat label="Receipts" value={receipts.length} />
          </View>
          <Card style={styles.claimCard}>
            <View style={styles.claimCopy}>
              <Text style={styles.amount}>{solFromLamports(currentProfile.claimableLamports)} Devnet SOL</Text>
              <Text style={styles.wallet}>For {shortAddress(wallet.publicKey)}</Text>
              <Body muted>Available only after a finalized accepted claim or correct verification.</Body>
            </View>
            <Button disabled={currentProfile.claimableLamports <= 0} onPress={handleClaim}>Claim demo reward</Button>
          </Card>
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </Section>
        <Section>
          <Heading>Reward history</Heading>
          {receipts.length === 0 ? <Body muted>No rewards claimed by this wallet.</Body> : receipts.map((receipt) => (
            <Card key={receipt.id}>
              <View style={sharedStyles.between}>
                <Text style={styles.receiptAmount}>{solFromLamports(receipt.lamports)} Devnet SOL</Text>
                <Pill tone="demo">Simulated receipt</Pill>
              </View>
              <Text style={styles.receiptId}>{receipt.id} · {new Date(receipt.createdAt).toLocaleString()}</Text>
            </Card>
          ))}
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  claimCard: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  claimCopy: { gap: space.xs, flexGrow: 1, flexBasis: 280 },
  amount: { color: colors.ink, fontWeight: "900", fontSize: 28 },
  wallet: { color: colors.muted, fontFamily: "monospace", fontSize: 12 },
  message: { color: colors.blue, fontWeight: "800" },
  receiptAmount: { color: colors.ink, fontSize: 18, fontWeight: "900" },
  receiptId: { color: colors.muted, fontSize: 11 },
});
