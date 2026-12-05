import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { PublicKey } from '@solana/web3.js';
import { Screen } from '../../src/components/Screen';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { TokenRow } from '../../src/components/TokenRow';
import { PaymentRow } from '../../src/components/PaymentRow';
import { useWallet } from '../../src/wallet/WalletProvider';
import { useStore } from '../../src/store';
import { getHoldings } from '../../src/api/solana';
import { getTokensMulti } from '../../src/api/coingecko';
import { shortAddress } from '../../src/utils';
import { fmtAmount, fmtUsd } from '../../src/format';
import { colors, radius, type } from '../../src/theme';

type Row = { mint: string; symbol: string; valueUsd: number; amount: number };

export default function Home() {
  const router = useRouter();
  const { address } = useWallet();
  const { recents, payments } = useStore();
  const [total, setTotal] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!address) return;
      let alive = true;
      (async () => {
        try {
          const holdings = await getHoldings(new PublicKey(address));
          const meta = await getTokensMulti(holdings.slice(0, 30).map((h) => h.mint));
          const list: Row[] = holdings
            .slice(0, 30)
            .map((h) => ({ mint: h.mint, symbol: meta[h.mint]?.symbol ?? '?', amount: h.amount, valueUsd: h.amount * (meta[h.mint]?.priceUsd ?? 0) }))
            .filter((r) => r.valueUsd > 0)
            .sort((a, b) => b.valueUsd - a.valueUsd);
          if (!alive) return;
          setRows(list);
          setTotal(list.reduce((s, r) => s + r.valueUsd, 0));
          setFailed(false);
        } catch {
          if (alive) setFailed(true);
        }
      })();
      return () => {
        alive = false;
      };
    }, [address]),
  );

  return (
    <Screen>
      <Text style={[type.caption, { color: colors.inkSoft }]}>{shortAddress(address)}</Text>
      <Text style={[type.title, { color: colors.ink, marginBottom: 20 }]}>Home</Text>

      <View style={styles.portfolio}>
        <Text style={[type.caption, { color: 'rgba(255,255,255,0.65)' }]}>Portfolio</Text>
        <Text style={[type.display, { color: colors.white, marginTop: 6 }]}>{total == null ? (failed ? '–' : '…') : fmtUsd(total)}</Text>
        <View style={styles.chips}>
          {rows.slice(0, 3).map((r) => (
            <View key={r.mint} style={styles.chip}>
              <Text style={[type.caption, { color: colors.white }]}>{fmtAmount(r.amount, 3)} {r.symbol}</Text>
            </View>
          ))}
        </View>
        {failed ? <Text style={[type.caption, { color: 'rgba(255,255,255,0.65)', marginTop: 8 }]}>Could not load balances. Pull to retry by reopening this tab.</Text> : null}
      </View>

      <View style={styles.actions}>
        <Button label="Scan a token" variant="soft" onPress={() => router.push('/scan')} style={{ flex: 1 }} />
        <Button label="Get paid" variant="ghost" onPress={() => router.push('/request')} style={{ flex: 1 }} />
      </View>

      <Text style={[type.heading, { color: colors.ink, marginTop: 28, marginBottom: 12 }]}>Recent scans</Text>
      {recents.length === 0 ? (
        <EmptyState title="No scans yet" hint="Scan a token QR code or paste an address to see its risk." />
      ) : (
        <View style={styles.list}>
          {recents.slice(0, 4).map((t) => (
            <TokenRow key={t.address} {...t} onPress={() => router.push({ pathname: '/token/[address]', params: { address: t.address } })} />
          ))}
        </View>
      )}

      <Text style={[type.heading, { color: colors.ink, marginTop: 28, marginBottom: 12 }]}>Payments</Text>
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" hint="Buys and payments you make or receive show up here." />
      ) : (
        <View style={styles.list}>{payments.slice(0, 3).map((p) => <PaymentRow key={p.id} p={p} />)}</View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  portfolio: { backgroundColor: colors.ink, borderRadius: radius.xl, padding: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 8 },
});
