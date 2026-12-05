import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, type } from '../theme';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
};

export function Row({ icon, label, value, onPress }: Props) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.icon}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <Text style={[type.heading, styles.label]}>{label}</Text>
      {value ? <Text style={[type.body, styles.value]}>{value}</Text> : null}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={colors.inkSoft} /> : null}
    </Pressable>
  );
}

export function RowGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ marginBottom: 24 }}>
      {title ? <Text style={[type.caption, styles.group]}>{title}</Text> : null}
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { color: colors.inkSoft, marginBottom: 8, marginLeft: 8 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 8, gap: 12 },
  icon: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: colors.surfaceMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  label: { flex: 1, color: colors.ink },
  value: { color: colors.inkSoft },
});
