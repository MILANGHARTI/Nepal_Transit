import { StyleSheet, Text, View } from "react-native";

import { Button, Pill } from "@/components/ui";
import { useWallet } from "@/providers/WalletProvider";
import { colors } from "@/theme/tokens";
import { shortAddress } from "@/utils/format";

export function WalletButton() {
  const wallet = useWallet();
  if (wallet.connected && wallet.publicKey) {
    return (
      <View style={styles.wrap}>
        {wallet.mode === "demo" ? <Pill tone="demo">Demo wallet</Pill> : <Pill tone="success">Devnet wallet</Pill>}
        <Button tone="secondary" onPress={() => void wallet.disconnect()}>
          {shortAddress(wallet.publicKey)} · Disconnect
        </Button>
      </View>
    );
  }
  return (
    <View style={styles.column}>
      <Button loading={wallet.connecting} onPress={() => void wallet.connect()}>
        Connect wallet
      </Button>
      {wallet.error ? <Text style={styles.error}>{wallet.error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" },
  column: { gap: 4, alignItems: "flex-end" },
  error: { color: colors.crimsonDark, fontSize: 11, maxWidth: 280, textAlign: "right" },
});
