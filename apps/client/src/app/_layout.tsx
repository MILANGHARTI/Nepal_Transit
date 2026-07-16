import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AppHeader } from "@/components/AppHeader";
import { DemoBanner } from "@/components/ui";
import { MGMProvider } from "@/providers/MGMProvider";
import { WalletProvider } from "@/providers/WalletProvider";

export default function RootLayout() {
  return (
    <WalletProvider>
      <MGMProvider>
        <StatusBar style="dark" />
        <DemoBanner />
        <AppHeader />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F5F1E8" } }} />
      </MGMProvider>
    </WalletProvider>
  );
}
