import { ReactNode } from 'react';
import { RefreshControlProps, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

type Props = { children: ReactNode; header?: boolean; refreshControl?: React.ReactElement<RefreshControlProps> };

/** header=true means a <Header/> sits above, so no extra top inset is added. */
export function Screen({ children, header, refreshControl }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg, flex: 1 }}
      contentContainerStyle={[styles.content, { paddingTop: header ? 8 : insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ content: { paddingHorizontal: 20, paddingBottom: 40 } });
