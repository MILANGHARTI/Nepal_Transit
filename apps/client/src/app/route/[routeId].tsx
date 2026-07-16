import { Link, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { RouteLine } from "@/components/RouteLine";
import { Body, Card, Container, EmptyState, Eyebrow, Heading, LinkButton, Pill, Screen, Section, Stat, sharedStyles } from "@/components/ui";
import { getRoute } from "@/data/routes";
import { useMGM } from "@/providers/MGMProvider";
import { colors, space } from "@/theme/tokens";
import { claimTypeLabel, relativeDate } from "@/utils/format";

export default function RouteDetailScreen() {
  const { routeId } = useLocalSearchParams<{ routeId: string }>();
  const route = getRoute(routeId);
  const { state } = useMGM();

  if (!route) {
    return (
      <Screen><Container><Section><EmptyState title="Route not found" body="This demonstration route does not exist." action={<LinkButton href="/explore">Back to routes</LinkButton>} /></Section></Container></Screen>
    );
  }

  const claims = state.claims.filter((claim) => claim.routeId === route.id);
  const accepted = claims.filter((claim) => claim.status === "accepted");
  return (
    <Screen>
      <Container>
        <Section>
          <Link href="/explore" asChild><Pressable><Text style={styles.back}>← All routes</Text></Pressable></Link>
          <View style={sharedStyles.between}>
            <View style={styles.titleBlock}>
              <Pill tone="success">Route {route.status}</Pill>
              <Eyebrow>DEMONSTRATION ROUTE</Eyebrow>
              <Heading>{route.name}</Heading>
              <Body muted>{route.description}</Body>
            </View>
            <LinkButton href={`/contribute?routeId=${route.id}`}>Submit an update</LinkButton>
          </View>
          <View style={sharedStyles.grid}>
            <Stat label="Demo fare" value={`NPR ${route.fareNpr}`} />
            <Stat label="Typical trip" value={`~${route.durationMinutes} min`} />
            <Stat label="Community confidence" value={`${route.confidence}%`} />
            <Stat label="Last checked" value={relativeDate(route.lastVerifiedAt)} />
          </View>
        </Section>

        <Section>
          <View style={sharedStyles.grid}>
            <Card style={sharedStyles.grow}>
              <Eyebrow>ORDERED STOPS</Eyebrow>
              <Heading>{route.stops.length} stops shown</Heading>
              <RouteLine route={route} />
            </Card>
            <Card style={sharedStyles.grow}>
              <Eyebrow>PUBLIC TRUST TRAIL</Eyebrow>
              <Heading>Community updates</Heading>
              {claims.length === 0 ? (
                <Body muted>No claims yet. This route is ready for the demo trust cycle.</Body>
              ) : (
                claims.map((claim) => (
                  <View key={claim.id} style={styles.claimRow}>
                    <View style={sharedStyles.between}>
                      <Text style={styles.claimTitle}>{claimTypeLabel(claim.type)}: {claim.value}</Text>
                      <Pill tone={claim.status === "accepted" ? "success" : claim.status === "rejected" ? "danger" : "pending"}>{claim.status}</Pill>
                    </View>
                    <Text style={styles.hash}>Hash {claim.payloadHash.slice(0, 18)}… · {claim.verifications.length} verifications</Text>
                  </View>
                ))
              )}
              {accepted.length > 0 ? <Body>Accepted community information is shown here without overwriting the original demonstration fixture.</Body> : null}
            </Card>
          </View>
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { color: colors.blue, fontWeight: "800" },
  titleBlock: { flexGrow: 1, flexBasis: 320, maxWidth: 760, gap: space.md },
  claimRow: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.md, gap: space.sm },
  claimTitle: { color: colors.ink, fontWeight: "800", fontSize: 16 },
  hash: { color: colors.muted, fontSize: 11 },
});
