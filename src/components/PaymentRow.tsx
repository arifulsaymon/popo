import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Payment } from '../store';
import { explorerUrl } from '../api/solana';
import { fmtUsd } from '../format';
import { colors, type } from '../theme';

const META = {
  sent: { icon: 'arrow-up', label: 'Sent' },
  received: { icon: 'arrow-down', label: 'Received' },
  buy: { icon: 'cart', label: 'Buy' },
} as const;

export function PaymentRow({ p }: { p: Payment }) {
  const m = META[p.kind];
  return (
    <Pressable
      disabled={!p.sig}
      onPress={() => p.sig && Linking.openURL(explorerUrl(p.sig))}
      style={styles.row}
    >
      <View style={styles.icon}>
        <Ionicons name={m.icon as any} size={18} color={colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[type.heading, { color: colors.ink }]} numberOfLines={1}>{p.title}</Text>
        <Text style={[type.caption, { color: colors.inkSoft }]} numberOfLines={1}>
          {new Date(p.ts).toLocaleDateString()} · {p.subtitle ?? m.label}
        </Text>
      </View>
      {p.usd != null ? (
        <Text style={[type.body, { fontWeight: '600', color: p.kind === 'received' ? colors.riskLow : colors.ink }]}>
          {p.kind === 'received' ? '+' : p.kind === 'sent' ? '-' : ''}{fmtUsd(p.usd)}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 8 },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
});
