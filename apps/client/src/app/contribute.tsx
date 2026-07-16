import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { z } from "zod";

import { Body, Button, Card, Container, Eyebrow, Field, Heading, LinkButton, Pill, Screen, Section, sharedStyles } from "@/components/ui";
import { DEMO_ROUTES } from "@/data/routes";
import { useMGM } from "@/providers/MGMProvider";
import { useWallet } from "@/providers/WalletProvider";
import { colors, radius, space } from "@/theme/tokens";
import { claimTypeLabel } from "@/utils/format";

const claimTypes = ["fare", "route_status", "stop_status", "delay", "crowd_level", "road_issue"] as const;
type ClaimType = (typeof claimTypes)[number];
const schema = z.object({ routeId: z.string().min(1), type: z.enum(claimTypes), value: z.string().trim().min(1, "Enter the update value.").max(100), note: z.string().trim().max(280) });

export default function ContributeScreen() {
  const params = useLocalSearchParams<{ routeId?: string }>();
  const wallet = useWallet();
  const { submit } = useMGM();
  const [routeId, setRouteId] = useState(params.routeId && DEMO_ROUTES.some((route) => route.id === params.routeId) ? params.routeId : DEMO_ROUTES[0]!.id);
  const [type, setType] = useState<ClaimType>("fare");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const selectedRoute = useMemo(() => DEMO_ROUTES.find((route) => route.id === routeId)!, [routeId]);

  async function handleSubmit() {
    setError(null);
    const parsed = schema.safeParse({ routeId, type, value, note });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the claim details.");
      return;
    }
    if (!wallet.connected) {
      setError("Connect a browser wallet or select Maya on the Demo page first.");
      return;
    }
    setSubmitting(true);
    try {
      const id = await submit(parsed.data);
      router.push(`/verify?claimId=${id}` as never);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The claim could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Container>
        <Section>
          <Pill tone="demo">Simulation mode</Pill>
          <Eyebrow>CONTRIBUTE LOCAL KNOWLEDGE</Eyebrow>
          <Heading>What changed on the route?</Heading>
          <Body muted>A wallet establishes who submitted the claim. MGM stores a normalized content hash, not personal journey history.</Body>

          <Card>
            <Text style={styles.step}>1 · Choose a route</Text>
            <View style={sharedStyles.row}>
              {DEMO_ROUTES.map((route) => (
                <Pressable key={route.id} onPress={() => setRouteId(route.id)} style={[styles.choice, route.id === routeId && styles.choiceActive]}>
                  <Text style={[styles.choiceText, route.id === routeId && styles.choiceTextActive]}>{route.name}</Text>
                </Pressable>
              ))}
            </View>

            <View style={sharedStyles.divider} />
            <Text style={styles.step}>2 · Select the update type</Text>
            <View style={sharedStyles.row}>
              {claimTypes.map((claimType) => (
                <Pressable key={claimType} onPress={() => setType(claimType)} style={[styles.choice, claimType === type && styles.choiceActive]}>
                  <Text style={[styles.choiceText, claimType === type && styles.choiceTextActive]}>{claimTypeLabel(claimType)}</Text>
                </Pressable>
              ))}
            </View>

            <View style={sharedStyles.divider} />
            <Text style={styles.step}>3 · Describe the update</Text>
            <Field label={type === "fare" ? "Fare in NPR" : "Update value"} placeholder={type === "fare" ? "30" : "Enter a short value"} value={value} onChangeText={setValue} keyboardType={type === "fare" || type === "delay" ? "numeric" : "default"} />
            <Field label="Optional context" placeholder="What did you observe?" value={note} onChangeText={setNote} multiline numberOfLines={3} />

            <View style={styles.preview}>
              <Text style={styles.previewTitle}>Review</Text>
              <Text style={styles.previewText}>{selectedRoute.name} · {claimTypeLabel(type)} · {value || "No value yet"}</Text>
              <Text style={styles.previewMeta}>The client creates a canonical SHA-256 payload hash before submission.</Text>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={sharedStyles.row}>
              <Button onPress={() => void handleSubmit()} loading={submitting}>Submit demo claim</Button>
              {!wallet.connected ? <LinkButton href="/demo" tone="secondary">Choose a demo wallet</LinkButton> : null}
            </View>
          </Card>
        </Section>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { color: colors.ink, fontSize: 17, fontWeight: "900" },
  choice: { paddingHorizontal: space.md, paddingVertical: 10, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, backgroundColor: colors.white },
  choiceActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  choiceText: { color: colors.ink, fontWeight: "700", fontSize: 13 },
  choiceTextActive: { color: colors.white },
  preview: { backgroundColor: colors.blueSoft, borderRadius: radius.md, padding: space.lg, gap: space.xs },
  previewTitle: { color: colors.blue, fontWeight: "900" },
  previewText: { color: colors.ink, fontWeight: "700" },
  previewMeta: { color: colors.muted, fontSize: 12 },
  error: { color: colors.crimsonDark, fontWeight: "700" },
});
