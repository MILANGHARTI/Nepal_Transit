import { Link, usePathname } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { WalletButton } from "@/components/WalletButton";
import { Container } from "@/components/ui";
import { colors, space } from "@/theme/tokens";

const NAV = [
  ["Explore", "/explore"],
  ["Contribute", "/contribute"],
  ["Verify", "/verify"],
  ["Rewards", "/rewards"],
  ["Profile", "/profile"],
  ["Demo", "/demo"],
] as const;

export function AppHeader() {
  const pathname = usePathname();
  return (
    <View style={styles.header}>
      <Container style={styles.inner}>
        <Link href="/" asChild>
          <Pressable accessibilityLabel="MGM home" style={styles.brand}>
            <View style={styles.flagMark} />
            <Text style={styles.logo}>MGM</Text>
          </Pressable>
        </Link>
        <View style={styles.nav}>
          {NAV.map(([label, href]) => (
            <Link key={href} href={href} asChild>
              <Pressable style={[styles.navItem, pathname.startsWith(href) && styles.navItemActive]}>
                <Text style={[styles.navText, pathname.startsWith(href) && styles.navTextActive]}>{label}</Text>
              </Pressable>
            </Link>
          ))}
        </View>
        <WalletButton />
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  inner: { minHeight: 76, paddingVertical: space.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: space.md },
  brand: { flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 8 },
  flagMark: { width: 13, height: 28, backgroundColor: colors.crimson, borderRadius: 3, transform: [{ skewY: "-10deg" }] },
  logo: { color: colors.ink, fontWeight: "900", fontSize: 24, letterSpacing: 1 },
  nav: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 2, flexGrow: 1 },
  navItem: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999 },
  navItemActive: { backgroundColor: colors.blueSoft },
  navText: { color: colors.muted, fontWeight: "700", fontSize: 14 },
  navTextActive: { color: colors.blue },
});
