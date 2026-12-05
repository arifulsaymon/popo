import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { useWallet } from '../src/wallet/WalletProvider';
import { colors, radius, type } from '../src/theme';

export default function Connect() {
  const insets = useSafeAreaInsets();
  const { connect, connecting, error } = useWallet();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.hero}>
        <Text style={[type.display, styles.title]}>Scan it.{'\n'}Check it.{'\n'}Buy it.</Text>
        <Text style={[type.body, styles.sub]}>
          See a Solana token's risk in seconds, then pay anyone with whatever you hold.
        </Text>
        <View style={styles.rings} pointerEvents="none">
          <View style={[styles.ring, { width: 260, height: 260 }]} />
          <View style={[styles.ring, { width: 180, height: 180 }]} />
          <View style={[styles.ring, { width: 100, height: 100, backgroundColor: 'rgba(255,255,255,0.35)' }]} />
        </View>
      </View>

      <View style={styles.bottom}>
        {error ? <Text style={[type.caption, styles.error]}>{error}</Text> : null}
        <Button label="Connect wallet" onPress={connect} loading={connecting} />
        <Text style={[type.caption, styles.hint]}>Works with Seeker and any Mobile Wallet Adapter wallet</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, paddingHorizontal: 16 },
  hero: {
    flex: 1, backgroundColor: colors.hero, borderRadius: radius.xl,
    padding: 28, overflow: 'hidden', justifyContent: 'flex-start',
  },
  title: { color: colors.white },
  sub: { color: 'rgba(255,255,255,0.9)', marginTop: 16, maxWidth: 280 },
  rings: { position: 'absolute', right: -70, bottom: -70, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)' },
  bottom: { paddingTop: 20, gap: 12 },
  error: { color: colors.riskHigh, textAlign: 'center' },
  hint: { color: colors.inkSoft, textAlign: 'center' },
});
