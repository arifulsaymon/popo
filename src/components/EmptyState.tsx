import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, type } from '../theme';

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <View style={styles.box}>
      <Text style={[type.heading, { color: colors.ink }]}>{title}</Text>
      <Text style={[type.body, { color: colors.inkSoft, marginTop: 4 }]}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20 },
});
