import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../src/components/Screen';
import { Button } from '../../src/components/Button';
import { Row, RowGroup } from '../../src/components/Row';
import { useWallet } from '../../src/wallet/WalletProvider';
import { useStore } from '../../src/store';
import { shortAddress } from '../../src/utils';
import { colors, type } from '../../src/theme';

export default function Profile() {
  const router = useRouter();
  const { address, disconnect } = useWallet();
  const { watchlist, payments, merchantName } = useStore();

  return (
    <Screen>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={[type.title, { color: colors.accent }]}>{address?.slice(0, 2)}</Text>
        </View>
        <Text style={[type.title, { color: colors.ink, marginTop: 12 }]}>{merchantName.trim() || shortAddress(address, 5)}</Text>
        <Text style={[type.body, { color: colors.inkSoft }]}>{merchantName.trim() ? shortAddress(address, 5) : 'Connected wallet'}</Text>
      </View>

      <RowGroup title="Content">
        <Row icon="star-outline" label="Watchlist" value={String(watchlist.length)} onPress={() => router.push('/watchlist')} />
        <Row icon="receipt-outline" label="Payment history" value={String(payments.length)} onPress={() => router.push('/history')} />
        <Row icon="storefront-outline" label="Get paid" onPress={() => router.push('/request')} />
      </RowGroup>

      <RowGroup title="Preferences">
        <Row icon="notifications-outline" label="Notifications" value="Coming soon" />
        <Row icon="cash-outline" label="Settlement" value="USDC" />
        <Row icon="globe-outline" label="Network" value="Solana mainnet" />
      </RowGroup>

      <Button label="Disconnect wallet" variant="ghost" onPress={disconnect} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', marginBottom: 28 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
});
