import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radius, type } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'dark' | 'soft' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

const variants = {
  dark: { bg: colors.ink, fg: colors.white },
  soft: { bg: colors.accentSoft, fg: colors.accent },
  ghost: { bg: colors.surfaceMuted, fg: colors.ink },
};

export function Button({ label, onPress, variant = 'dark', loading, disabled, style }: Props) {
  const v = variants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: v.bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : <Text style={[type.button, { color: v.fg }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
