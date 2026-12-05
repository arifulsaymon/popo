import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../src/components/Header';
import { Screen } from '../../src/components/Screen';
import { Button } from '../../src/components/Button';
import { BuySheet } from '../../src/components/BuySheet';
import { SuccessSheet } from '../../src/components/SuccessSheet';
import { Avatar, Card, RiskBadge, StatTile, levelColor } from '../../src/components/ui';
import { getTokenIntel, TokenIntel } from '../../src/api/coingecko';
import { assessRisk } from '../../src/risk';
import { useStore } from '../../src/store';
import { explorerUrl } from '../../src/api/solana';
import { fmtAge, fmtAmount, fmtCompactUsd, fmtPct, fmtUsd } from '../../src/format';
import { colors, type } from '../../src/theme';

export default function TokenScreen() {
  const { address: mint } = useLocalSearchParams<{ address: string }>();
  const { isWatched, toggleWatch, addRecent, addPayment } = useStore();
  const [intel, setIntel] = useState<TokenIntel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [done, setDone] = useState<{ sig: string; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!mint) return;
    setLoading(true);
    setError(null);
    try {
      const i = await getTokenIntel(mint);
      setIntel(i);
      addRecent({ address: i.address, symbol: i.symbol, name: i.name, image: i.image });
    } catch (e: any) {
      setError(e?.message ?? 'Could not load this token.');
    } finally {
      setLoading(false);
    }
  }, [mint, addRecent]);

  useEffect(() => {
    load();
  }, [load]);

  const risk = useMemo(() => (intel ? assessRisk(intel) : null), [intel]);
  const watched = intel ? isWatched(intel.address) : false;

  const star = intel ? (
    <Pressable
      onPress={() => toggleWatch({ address: intel.address, symbol: intel.symbol, name: intel.name, image: intel.image })}
      style={styles.starBtn}
      accessibilityLabel="Toggle watchlist"
    >
      <Ionicons name={watched ? 'star' : 'star-outline'} size={20} color={watched ? colors.accent : colors.ink} />
    </Pressable>
  ) : null;

  if (loading || error || !intel || !risk) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Token check" />
        <View style={styles.center}>
          {loading ? (
            <>
              <ActivityIndicator color={colors.accent} />
              <Text style={[type.body, { color: colors.inkSoft, marginTop: 12 }]}>Checking liquidity, holders and authorities…</Text>
            </>
          ) : (
            <>
              <Text style={[type.heading, { color: colors.ink, textAlign: 'center' }]}>{error}</Text>
              <Button label="Try again" onPress={load} variant="soft" style={{ marginTop: 20, alignSelf: 'stretch' }} />
            </>
          )}
        </View>
      </View>
    );
  }

  const up = (intel.change24h ?? 0) >= 0;
  const rc = levelColor(risk.level);
  const tone = { good: colors.riskLow, warn: colors.riskMedium, bad: colors.riskHigh };
  const icon = { good: 'checkmark-circle', warn: 'alert-circle', bad: 'close-circle' } as const;
  const sellPct = intel.buys24h + intel.sells24h > 0 ? `${Math.round((intel.sells24h / (intel.buys24h + intel.sells24h)) * 100)}% sells` : '–';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={intel.symbol} right={star} />
      <Screen header>
        <View style={styles.top}>
          <Avatar uri={intel.image} label={intel.symbol} size={64} seed={intel.address} />
          <Text style={[type.title, { color: colors.ink, marginTop: 12 }]}>{intel.name}</Text>
          <Text style={[type.display, { color: colors.ink, marginTop: 4, fontSize: 34 }]}>{fmtUsd(intel.priceUsd)}</Text>
          <Text style={[type.heading, { color: up ? colors.riskLow : colors.riskHigh }]}>{fmtPct(intel.change24h)} <Text style={[type.caption, { color: colors.inkSoft }]}>24h</Text></Text>
        </View>

        <Card style={{ marginTop: 20 }}>
          <View style={styles.rowBetween}>
            <RiskBadge level={risk.level} />
            <Text style={[type.caption, { color: colors.inkSoft }]}>Risk score {risk.score}/100</Text>
          </View>
          <Text style={[type.heading, { color: rc, marginTop: 14 }]}>{risk.headline}</Text>
          <View style={{ marginTop: 12, gap: 10 }}>
            {risk.reasons.map((r, i) => (
              <View key={i} style={styles.reason}>
                <Ionicons name={icon[r.tone]} size={20} color={tone[r.tone]} style={{ marginTop: 1 }} />
                <Text style={[type.body, { color: colors.ink, flex: 1 }]}>{r.text}</Text>
              </View>
            ))}
          </View>
        </Card>

        <View style={styles.grid}>
          <StatTile label="Liquidity" value={fmtCompactUsd(intel.liquidityUsd)} />
          <StatTile label="24h volume" value={fmtCompactUsd(intel.volume24h)} />
          <StatTile label="Pool age" value={fmtAge(intel.poolAgeMs)} />
          <StatTile label="Market cap" value={fmtCompactUsd(intel.marketCap ?? intel.fdv)} />
          <StatTile label="Top 10 holders" value={intel.top10Pct != null ? `${intel.top10Pct.toFixed(1)}%` : '–'} />
          <StatTile label="Holders" value={intel.holdersCount != null ? fmtAmount(intel.holdersCount, 0) : '–'} />
          <StatTile label="Mint authority" value={intel.mintAuthority === 'no' ? 'Revoked' : intel.mintAuthority === 'yes' ? 'Active' : 'Unknown'} />
          <StatTile label="Freeze authority" value={intel.freezeAuthority === 'no' ? 'None' : intel.freezeAuthority === 'yes' ? 'Active' : 'Unknown'} />
          <StatTile label="24h trades" value={`${intel.buys24h} buys · ${intel.sells24h} sells`} />
          <StatTile label="Sell pressure" value={sellPct} />
        </View>

        {intel.topHolders?.length ? (
          <Card style={{ marginTop: 12 }}>
            <Text style={[type.heading, { color: colors.ink, marginBottom: 10 }]}>Top holders</Text>
            {intel.topHolders.slice(0, 5).map((h, i) => (
              <View key={h.address} style={styles.rowBetween}>
                <Text style={[type.body, { color: colors.inkSoft }]}>{i + 1}. {h.address.slice(0, 4)}…{h.address.slice(-4)}</Text>
                <Text style={[type.body, { color: colors.ink, fontWeight: '600' }]}>{h.pct.toFixed(2)}%</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <Text style={[type.caption, { color: colors.inkSoft, marginTop: 16, textAlign: 'center' }]}>
          Data from CoinGecko onchain. Risk scores are guidance, not financial advice.
        </Text>
      </Screen>

      <View style={styles.bar}>
        <Button label={`Buy ${intel.symbol}`} onPress={() => setBuyOpen(true)} />
      </View>

      <BuySheet
        visible={buyOpen}
        intel={intel}
        risk={risk}
        onClose={() => setBuyOpen(false)}
        onDone={(sig, out, spent) => {
          setBuyOpen(false);
          const text = `You bought about ${fmtAmount(out)} ${intel.symbol} for ${spent}.`;
          addPayment({ kind: 'buy', title: `Bought ${intel.symbol}`, subtitle: `Spent ${spent}`, sig });
          setDone({ sig, text });
        }}
      />
      <SuccessSheet
        visible={!!done}
        title="Purchase complete"
        message={done?.text ?? ''}
        onDone={() => setDone(null)}
        secondaryLabel="View on Solscan"
        onSecondary={() => done && Linking.openURL(explorerUrl(done.sig))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  top: { alignItems: 'center', paddingTop: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  reason: { flexDirection: 'row', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  bar: { padding: 16, paddingBottom: 24, backgroundColor: colors.bg },
  starBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
