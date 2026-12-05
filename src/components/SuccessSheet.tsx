import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { colors, type } from '../theme';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  onDone: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export function SuccessSheet({ visible, title, message, onDone, secondaryLabel, onSecondary }: Props) {
  return (
    <Sheet visible={visible} onClose={onDone}>
      <View style={styles.center}>
        {/* Scalloped badge: two rounded squares, one rotated */}
        <View style={styles.badgeWrap}>
          <View style={styles.square} />
          <View style={[styles.square, { transform: [{ rotate: '45deg' }] }]} />
          <Ionicons name="checkmark" size={44} color={colors.mintInk} />
        </View>
        <Text style={[type.title, styles.title]}>{title}</Text>
        <Text style={[type.body, styles.message]}>{message}</Text>
      </View>
      {secondaryLabel && onSecondary ? (
        <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" style={{ marginBottom: 10 }} />
      ) : null}
      <Button label="Done" onPress={onDone} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', marginBottom: 28 },
  badgeWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  square: { position: 'absolute', width: 68, height: 68, borderRadius: 22, backgroundColor: colors.mint },
  title: { color: colors.ink, textAlign: 'center' },
  message: { color: colors.inkSoft, textAlign: 'center', marginTop: 8, maxWidth: 300 },
});
