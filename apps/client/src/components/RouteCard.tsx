import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { TransitRoute } from "@mgm/shared-types";

import { Card, Pill, sharedStyles } from "@/components/ui";
import { colors, radius, space } from "@/theme/tokens";
import { relativeDate } from "@/utils/format";

export function RouteCard({ route }: { route: TransitRoute }) {
  return (
    <Link href={`/route/${route.id}`} asChild>
      <Pressable accessibilityRole="link" style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
        <Card style={styles.card}>
          <View style={[styles.routeBar, { backgroundColor: route.color }]} />
          <View style={sharedStyles.between}>
            <Pill tone="success">{route.status}</Pill>
            <Text style={styles.confidence}>{route.confidence}% confidence</Text>
          </View>
          <Text style={styles.title}>{route.name}</Text>
          <Text style={styles.description}>{route.description}</Text>
          <View style={styles.metrics}>
            <View><Text style={styles.metricValue}>NPR {route.fareNpr}</Text><Text style={styles.metricLabel}>Demo fare</Text></View>
            <View><Text style={styles.metricValue}>~{route.durationMinutes} min</Text><Text style={styles.metricLabel}>Typical trip</Text></View>
            <View><Text style={styles.metricValue}>{route.stops.length}</Text><Text style={styles.metricLabel}>Stops shown</Text></View>
          </View>
          <Text style={styles.verified}>Community checked {relativeDate(route.lastVerifiedAt)}</Text>
        </Card>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  pressable: { flexGrow: 1, flexBasis: 320, maxWidth: 560 },
  pressed: { opacity: 0.84, transform: [{ translateY: 1 }] },
  card: { minHeight: 300, overflow: "hidden", paddingTop: space.xl + 6 },
  routeBar: { position: "absolute", left: 0, right: 0, top: 0, height: 7, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  confidence: { color: colors.green, fontWeight: "800", fontSize: 13 },
  title: { color: colors.ink, fontWeight: "900", fontSize: 25, letterSpacing: -0.4 },
  description: { color: colors.muted, lineHeight: 23, fontSize: 15, flexGrow: 1 },
  metrics: { flexDirection: "row", justifyContent: "space-between", gap: space.md, flexWrap: "wrap", borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.lg },
  metricValue: { color: colors.ink, fontSize: 17, fontWeight: "900" },
  metricLabel: { color: colors.muted, fontSize: 11, marginTop: 2 },
  verified: { color: colors.muted, fontSize: 12, fontWeight: "600" },
});
