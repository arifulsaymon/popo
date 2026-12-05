import { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { colors, radius, type } from '../theme';
import type { Level } from '../risk';

const PALETTE = ['#7C5CFF', '#FF8A5C', '#2BB6A3', '#E5589A', '#4C8DFF', '#C8A200'];
const hash = (s: string) => s.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function Avatar({ uri, label, size = 44, seed }: { uri?: string; label: string; size?: number; seed?: string }) {
  const base = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={[base, { backgroundColor: colors.surfaceMuted }]} />;
  const bg = PALETTE[hash(seed ?? label) % PALETTE.length];
  return (
    <View style={[base, { backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: colors.white, fontWeight: '700', fontSize: size * 0.4 }}>{(label || '?').slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20 }, style]}>{children}</View>;
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[chip.base, { backgroundColor: selected ? colors.ink : colors.surfaceMuted }]}
    >
      <Text style={[type.caption, { color: selected ? colors.white : colors.ink, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}
const chip = StyleSheet.create({ base: { height: 38, paddingHorizontal: 16, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' } });

export function Input(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.inkSoft}
      {...props}
      style={[{ height: 56, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, paddingHorizontal: 18, fontSize: 16, color: colors.ink }, props.style]}
    />
  );
}

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexBasis: '48%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: 16 }}>
      <Text style={[type.caption, { color: colors.inkSoft }]}>{label}</Text>
      <Text style={[type.heading, { color: colors.ink, marginTop: 4 }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

export const levelColor = (l: Level) => (l === 'High' ? colors.riskHigh : l === 'Medium' ? colors.riskMedium : colors.riskLow);

export function RiskBadge({ level }: { level: Level }) {
  const c = levelColor(level);
  return (
    <View style={{ backgroundColor: c + '22', paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
      <Text style={[type.caption, { color: c, fontWeight: '700' }]}>{level} risk</Text>
    </View>
  );
}
