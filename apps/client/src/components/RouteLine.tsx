import { StyleSheet, Text, View } from "react-native";
import type { TransitRoute } from "@mgm/shared-types";

import { colors, space } from "@/theme/tokens";

export function RouteLine({ route }: { route: TransitRoute }) {
  return (
    <View style={styles.wrap} accessibilityLabel={`Ordered stops for ${route.name}`}>
      {route.stops.map((stop, index) => (
        <View key={stop.id} style={styles.stopRow}>
          <View style={styles.track}>
            <View style={[styles.dot, { borderColor: route.color }, (index === 0 || index === route.stops.length - 1) && { backgroundColor: route.color }]} />
            {index < route.stops.length - 1 ? <View style={[styles.line, { backgroundColor: route.color }]} /> : null}
          </View>
          <View style={styles.stopCopy}>
            <Text style={styles.stopOrder}>STOP {index + 1}</Text>
            <Text style={styles.stopName}>{stop.name}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: space.sm },
  stopRow: { minHeight: 68, flexDirection: "row" },
  track: { width: 34, alignItems: "center" },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 4, backgroundColor: colors.white, zIndex: 2 },
  line: { width: 4, flex: 1, marginVertical: -1 },
  stopCopy: { paddingLeft: space.md, paddingBottom: space.lg },
  stopOrder: { color: colors.muted, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  stopName: { color: colors.ink, fontSize: 17, fontWeight: "800", marginTop: 3 },
});
