import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from './ui';
import { fmtPct, fmtUsd } from '../format';
import { colors, type } from '../theme';

type Props = { symbol: string; name: string; image?: string; address: string; priceUsd?: number; change?: number; onPress: () => void };

export function TokenRow({ symbol, name, image, address, priceUsd, change, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Avatar uri={image} label={symbol} size={40} seed={address} />
      <View style={{ flex: 1 }}>
        <Text style={[type.heading, { color: colors.ink }]} numberOfLines={1}>{symbol}</Text>
        <Text style={[type.caption, { color: colors.inkSoft }]} numberOfLines={1}>{name}</Text>
      </View>
      {priceUsd != null ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[type.body, { color: colors.ink, fontWeight: '600' }]}>{fmtUsd(priceUsd)}</Text>
          {change != null ? (
            <Text style={[type.caption, { color: change >= 0 ? colors.riskLow : colors.riskHigh }]}>{fmtPct(change)}</Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 8 } });
