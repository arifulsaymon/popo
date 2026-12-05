import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '../src/components/Header';
import { Screen } from '../src/components/Screen';
import { EmptyState } from '../src/components/EmptyState';
import { TokenRow } from '../src/components/TokenRow';
import { useStore } from '../src/store';
import { getTokensMulti, TokenLite } from '../src/api/coingecko';
import { colors, radius } from '../src/theme';

export default function Watchlist() {
  const router = useRouter();
  const { watchlist } = useStore();
  const [prices, setPrices] = useState<Record<string, TokenLite>>({});

  useEffect(() => {
    if (watchlist.length) getTokensMulti(watchlist.map((w) => w.address)).then(setPrices);
  }, [watchlist.length]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Watchlist" />
      <Screen header>
        {watchlist.length === 0 ? (
          <EmptyState title="Nothing saved" hint="Tap the star on any token to keep an eye on it." />
        ) : (
          <View style={styles.list}>
            {watchlist.map((t) => (
              <TokenRow
                key={t.address}
                {...t}
                priceUsd={prices[t.address]?.priceUsd}
                onPress={() => router.push({ pathname: '/token/[address]', params: { address: t.address } })}
              />
            ))}
          </View>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({ list: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 8 } });
