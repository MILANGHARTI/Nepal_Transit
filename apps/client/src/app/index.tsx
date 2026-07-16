import { StyleSheet, Text, View } from "react-native";

import { Card, Container, Eyebrow, Heading, LinkButton, Pill, Screen, Section, Title, Body, sharedStyles } from "@/components/ui";
import { RouteCard } from "@/components/RouteCard";
import { DEMO_ROUTES } from "@/data/routes";
import { colors, radius, space } from "@/theme/tokens";

const STEPS = [
  ["01", "Find a route", "Browse routes, stops, fares, and how recently the community checked them."],
  ["02", "Submit an update", "Connect a wallet and report a fare, route status, stop, delay, crowd level, or road issue."],
  ["03", "Build public trust", "Other wallets confirm or challenge. Final results update reputation and Devnet reward eligibility."],
] as const;

export default function HomeScreen() {
  return (
    <Screen>
      <View style={styles.hero}>
        <Container style={styles.heroInner}>
          <View style={styles.heroCopy}>
            <Pill tone="demo">Kathmandu Valley · Devnet MVP</Pill>
            <Eyebrow>COMMUNITY-VERIFIED PUBLIC TRANSPORT</Eyebrow>
            <Title>Know before you board.</Title>
            <Body>
              Routes, fares, stops, and transit updates for Nepal—checked by the people who use them.
            </Body>
            <View style={sharedStyles.row}>
              <LinkButton href="/explore">Browse routes</LinkButton>
              <LinkButton href="/demo" tone="secondary">Run the demo</LinkButton>
            </View>
            <Text style={styles.microcopy}>No wallet required to browse. MGM is not an official transport-authority service.</Text>
          </View>
          <Card style={styles.heroPanel}>
            <Text style={styles.panelLabel}>COMMUNITY SIGNAL</Text>
            <Text style={styles.panelRoute}>Ratnapark → Koteshwor</Text>
            <View style={styles.signalTrack}><View style={styles.signalFill} /></View>
            <View style={sharedStyles.between}>
              <View><Text style={styles.panelValue}>86%</Text><Text style={styles.panelMeta}>confidence</Text></View>
              <View><Text style={styles.panelValue}>NPR 30</Text><Text style={styles.panelMeta}>demo fare</Text></View>
              <View><Text style={styles.panelValue}>2 days</Text><Text style={styles.panelMeta}>since check</Text></View>
            </View>
            <View style={styles.proofBox}>
              <Text style={styles.proofTitle}>Why Solana?</Text>
              <Text style={styles.proofText}>Claims, votes, reputation, and rewards can be independently audited. Route geometry stays off-chain.</Text>
            </View>
          </Card>
        </Container>
      </View>

      <Container>
        <Section>
          <Eyebrow>HOW MGM WORKS</Eyebrow>
          <Heading>Local knowledge, with a visible trust trail.</Heading>
          <View style={sharedStyles.grid}>
            {STEPS.map(([number, title, body]) => (
              <Card key={number} style={styles.stepCard}>
                <Text style={styles.stepNumber}>{number}</Text>
                <Text style={styles.stepTitle}>{title}</Text>
                <Body muted>{body}</Body>
              </Card>
            ))}
          </View>
        </Section>

        <Section>
          <View style={sharedStyles.between}>
            <View style={styles.sectionCopy}>
              <Eyebrow>THREE DEMONSTRATION ROUTES</Eyebrow>
              <Heading>Start with corridors people recognize.</Heading>
            </View>
            <LinkButton href="/explore" tone="secondary">View all routes</LinkButton>
          </View>
          <View style={sharedStyles.grid}>
            {DEMO_ROUTES.slice(0, 2).map((route) => <RouteCard key={route.id} route={route} />)}
          </View>
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  heroInner: { minHeight: 620, paddingVertical: space.huge, flexDirection: "row", alignItems: "center", gap: space.huge, flexWrap: "wrap" },
  heroCopy: { flexGrow: 1, flexBasis: 360, maxWidth: 610, gap: space.lg },
  heroPanel: { flexGrow: 1, flexBasis: 320, maxWidth: 480, backgroundColor: colors.blue, borderColor: colors.blue, padding: space.xxl },
  panelLabel: { color: "#A9C1DA", fontSize: 11, fontWeight: "900", letterSpacing: 1.5 },
  panelRoute: { color: colors.white, fontSize: 25, fontWeight: "900" },
  signalTrack: { height: 12, borderRadius: radius.pill, backgroundColor: "#335777", overflow: "hidden" },
  signalFill: { width: "86%", height: "100%", backgroundColor: "#64C68E", borderRadius: radius.pill },
  panelValue: { color: colors.white, fontSize: 22, fontWeight: "900" },
  panelMeta: { color: "#B8CADB", fontSize: 11 },
  proofBox: { backgroundColor: "#1E4A74", borderRadius: radius.md, padding: space.lg, gap: space.sm, marginTop: space.md },
  proofTitle: { color: colors.white, fontWeight: "900" },
  proofText: { color: "#D5E2EE", lineHeight: 21 },
  microcopy: { color: colors.muted, fontSize: 12 },
  stepCard: { flexGrow: 1, flexBasis: 260, minHeight: 230 },
  stepNumber: { color: colors.crimson, fontSize: 14, fontWeight: "900", letterSpacing: 2 },
  stepTitle: { color: colors.ink, fontSize: 22, fontWeight: "900" },
  sectionCopy: { gap: space.sm, maxWidth: 660 },
});
