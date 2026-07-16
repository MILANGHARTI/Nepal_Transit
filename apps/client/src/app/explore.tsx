import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { RouteCard } from "@/components/RouteCard";
import { Body, Container, Eyebrow, Field, Heading, Pill, Screen, Section, sharedStyles } from "@/components/ui";
import { DEMO_ROUTES } from "@/data/routes";
import { colors } from "@/theme/tokens";

export default function ExploreScreen() {
  const [search, setSearch] = useState("");
  const routes = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? DEMO_ROUTES.filter((route) => `${route.name} ${route.origin} ${route.destination}`.toLowerCase().includes(term))
      : DEMO_ROUTES;
  }, [search]);

  return (
    <Screen>
      <Container>
        <Section>
          <Pill tone="demo">3 demo routes</Pill>
          <Eyebrow>EXPLORE KATHMANDU VALLEY</Eyebrow>
          <Heading>Routes you can understand before you leave.</Heading>
          <Body muted>Browse without a wallet. Search by origin, destination, or route name.</Body>
          <View style={styles.searchRow}>
            <Field label="Where are you travelling?" placeholder="Try Ratnapark or Baneshwor" value={search} onChangeText={setSearch} />
          </View>
          <View style={sharedStyles.between}>
            <Text style={styles.count}>{routes.length} route{routes.length === 1 ? "" : "s"} found</Text>
            <Text style={styles.source}>Source: committed fixtures · Supabase-ready</Text>
          </View>
          <View style={sharedStyles.grid}>
            {routes.map((route) => <RouteCard key={route.id} route={route} />)}
          </View>
          {routes.length === 0 ? <Body>No routes match that search. Try a broader place name.</Body> : null}
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { maxWidth: 720 },
  count: { color: colors.ink, fontWeight: "800" },
  source: { color: colors.muted, fontSize: 12 },
});
