import { StyleSheet, Text, View } from "react-native";

import { Body, Button, Card, Container, Eyebrow, Heading, LinkButton, Pill, Screen, Section, sharedStyles } from "@/components/ui";
import { DEMO_WALLETS } from "@/data/demo";
import { useMGM } from "@/providers/MGMProvider";
import { useWallet } from "@/providers/WalletProvider";
import { colors, radius, space } from "@/theme/tokens";
import { shortAddress } from "@/utils/format";

const CHECKLIST = [
  "Select Maya and submit a fare claim.",
  "Switch to Sanjay and confirm it.",
  "Switch to Asha and confirm it.",
  "Switch to Nima and confirm it.",
  "Finalize on Verify, then inspect Profile and Rewards.",
];

export default function DemoScreen() {
  const wallet = useWallet();
  const { state, reset } = useMGM();
  const pending = state.claims.filter((claim) => claim.status === "pending").length;
  const finalized = state.claims.length - pending;

  return (
    <Screen>
      <Container>
        <Section>
          <Pill tone="demo">Reliable presentation mode</Pill>
          <Eyebrow>COMPLETE THE TRUST CYCLE</Eyebrow>
          <Heading>Four identities, one verifiable update.</Heading>
          <Body muted>Demo wallets are public, device-local identities—not real keypairs. They make the three-minute presentation repeatable without exposing secrets.</Body>

          <View style={sharedStyles.grid}>
            {DEMO_WALLETS.map((item) => {
              const selected = wallet.publicKey === item.wallet;
              const profile = state.profiles.find((candidate) => candidate.wallet === item.wallet);
              return (
                <Card key={item.wallet} style={[styles.walletCard, selected ? styles.walletCardActive : undefined]}>
                  <View style={sharedStyles.between}>
                    <Text style={styles.walletName}>{item.label}</Text>
                    {selected ? <Pill tone="success">Selected</Pill> : <Pill>{item.role}</Pill>}
                  </View>
                  <Text style={styles.address}>{shortAddress(item.wallet)}</Text>
                  <Text style={styles.rep}>Reputation {profile?.reputationScore ?? 100}</Text>
                  <Button tone={selected ? "secondary" : "primary"} onPress={() => wallet.selectDemoWallet(item.wallet)}>
                    {selected ? "Use this wallet" : `Switch to ${item.label}`}
                  </Button>
                </Card>
              );
            })}
          </View>

          <Card>
            <View style={sharedStyles.between}>
              <View><Text style={styles.statusTitle}>Demo status</Text><Text style={styles.statusText}>{state.claims.length} claims · {pending} pending · {finalized} finalized</Text></View>
              <Button tone="danger" onPress={reset}>Reset demo data</Button>
            </View>
          </Card>
        </Section>

        <Section>
          <Heading>Presenter checklist</Heading>
          <Card>
            {CHECKLIST.map((item, index) => (
              <View key={item} style={styles.checkRow}>
                <View style={styles.checkNumber}><Text style={styles.checkNumberText}>{index + 1}</Text></View>
                <Text style={styles.checkText}>{item}</Text>
              </View>
            ))}
            <View style={sharedStyles.row}>
              <LinkButton href="/contribute">Start with a claim</LinkButton>
              <LinkButton href="/verify" tone="secondary">Open verification</LinkButton>
            </View>
          </Card>
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  walletCard: { flexGrow: 1, flexBasis: 240 },
  walletCardActive: { borderColor: colors.green, borderWidth: 2 },
  walletName: { color: colors.ink, fontSize: 22, fontWeight: "900" },
  address: { color: colors.muted, fontFamily: "monospace", fontSize: 12 },
  rep: { color: colors.green, fontWeight: "800" },
  statusTitle: { color: colors.ink, fontWeight: "900", fontSize: 18 },
  statusText: { color: colors.muted, marginTop: 3 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.sm },
  checkNumber: { width: 30, height: 30, borderRadius: radius.pill, backgroundColor: colors.blueSoft, alignItems: "center", justifyContent: "center" },
  checkNumberText: { color: colors.blue, fontWeight: "900" },
  checkText: { color: colors.ink, fontWeight: "700", flex: 1 },
});
