import { Link } from "expo-router";
import type { PropsWithChildren, ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, radius, space } from "@/theme/tokens";

export function Screen({ children }: PropsWithChildren) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>
      {children}
    </ScrollView>
  );
}

export function Container({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.container, style]}>{children}</View>;
}

export function Section({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.section, style]}>{children}</View>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Eyebrow({ children }: PropsWithChildren) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function Title({ children }: PropsWithChildren) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Heading({ children }: PropsWithChildren) {
  return <Text style={styles.heading}>{children}</Text>;
}

export function Body({ children, muted = false }: PropsWithChildren<{ muted?: boolean }>) {
  return <Text style={[styles.body, muted && styles.muted]}>{children}</Text>;
}

export function Label({ children }: PropsWithChildren) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Label>{label}</Label>
      <TextInput placeholderTextColor="#7A858F" style={styles.input} {...props} />
    </View>
  );
}

type ButtonTone = "primary" | "secondary" | "danger" | "ghost";

export function Button({
  children,
  onPress,
  disabled = false,
  tone = "primary",
  loading = false,
}: PropsWithChildren<{
  onPress?: () => void;
  disabled?: boolean;
  tone?: ButtonTone;
  loading?: boolean;
}>) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === "secondary" && styles.buttonSecondary,
        tone === "danger" && styles.buttonDanger,
        tone === "ghost" && styles.buttonGhost,
        (disabled || loading) && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
    >
      {loading ? <ActivityIndicator color={tone === "secondary" ? colors.blue : colors.white} /> : null}
      <Text
        style={[
          styles.buttonText,
          (tone === "secondary" || tone === "ghost") && styles.buttonTextSecondary,
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

export function LinkButton({ href, children, tone = "primary" }: { href: string; children: ReactNode; tone?: ButtonTone }) {
  return (
    <Link href={href as never} asChild>
      <Pressable
        accessibilityRole="link"
        style={({ pressed }) => [
          styles.button,
          tone === "secondary" && styles.buttonSecondary,
          tone === "ghost" && styles.buttonGhost,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            (tone === "secondary" || tone === "ghost") && styles.buttonTextSecondary,
          ]}
        >
          {children}
        </Text>
      </Pressable>
    </Link>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: PropsWithChildren<{ tone?: "neutral" | "success" | "pending" | "danger" | "demo" }>) {
  return (
    <View
      style={[
        styles.pill,
        tone === "success" && styles.pillSuccess,
        tone === "pending" && styles.pillPending,
        tone === "danger" && styles.pillDanger,
        tone === "demo" && styles.pillDemo,
      ]}
    >
      <Text style={styles.pillText}>{children}</Text>
    </View>
  );
}

export function DemoBanner() {
  return (
    <View style={styles.demoBanner}>
      <Text style={styles.demoBannerTitle}>DEMONSTRATION DATA</Text>
      <Text style={styles.demoBannerText}>Not authoritative transit information. On-chain actions are simulated until a Devnet program is configured.</Text>
    </View>
  );
}

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <Card style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Body muted>{body}</Body>
      {action}
    </Card>
  );
}

export const sharedStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, flexWrap: "wrap" },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.lg },
  grow: { flexGrow: 1, flexBasis: 280 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: space.lg },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  screenContent: { minHeight: "100%", paddingBottom: 80 },
  container: { width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: space.xl },
  section: { paddingVertical: space.xxl, gap: space.lg },
  card: {
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.md,
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  eyebrow: { color: colors.crimson, fontWeight: "800", letterSpacing: 1.4, fontSize: 12 },
  title: { color: colors.ink, fontSize: 48, lineHeight: 54, fontWeight: "900", letterSpacing: -1.6 },
  heading: { color: colors.ink, fontSize: 28, lineHeight: 34, fontWeight: "800", letterSpacing: -0.5 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 25 },
  muted: { color: colors.muted },
  label: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  fieldWrap: { gap: space.sm, flexGrow: 1, flexBasis: 220 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    color: colors.ink,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 16,
  },
  button: {
    minHeight: 46,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  buttonSecondary: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.blue },
  buttonDanger: { backgroundColor: colors.crimsonDark },
  buttonGhost: { backgroundColor: "transparent" },
  buttonDisabled: { opacity: 0.45 },
  buttonPressed: { transform: [{ scale: 0.98 }], opacity: 0.88 },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: "800" },
  buttonTextSecondary: { color: colors.blue },
  pill: { alignSelf: "flex-start", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.blueSoft },
  pillSuccess: { backgroundColor: colors.greenSoft },
  pillPending: { backgroundColor: colors.amberSoft },
  pillDanger: { backgroundColor: colors.redSoft },
  pillDemo: { backgroundColor: "#F4DCE1" },
  pillText: { color: colors.ink, fontWeight: "800", fontSize: 12 },
  demoBanner: { backgroundColor: colors.amberSoft, borderBottomWidth: 1, borderBottomColor: "#E2C57E", paddingVertical: 10, paddingHorizontal: space.xl, alignItems: "center" },
  demoBannerTitle: { color: colors.amber, fontSize: 11, fontWeight: "900", letterSpacing: 1.3 },
  demoBannerText: { color: "#694500", textAlign: "center", fontSize: 13, lineHeight: 18 },
  stat: { minWidth: 120, flexGrow: 1, flexBasis: 120, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg, borderWidth: 1, borderColor: colors.line },
  statValue: { color: colors.ink, fontSize: 26, fontWeight: "900" },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: "700", marginTop: 4 },
  empty: { alignItems: "center", paddingVertical: space.huge },
  emptyTitle: { color: colors.ink, fontSize: 22, fontWeight: "800" },
});
