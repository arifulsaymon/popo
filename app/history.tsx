import { StyleSheet, View } from 'react-native';
import { Header } from '../src/components/Header';
import { Screen } from '../src/components/Screen';
import { EmptyState } from '../src/components/EmptyState';
import { PaymentRow } from '../src/components/PaymentRow';
import { useStore } from '../src/store';
import { colors, radius } from '../src/theme';

export default function History() {
  const { payments } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Payment history" />
      <Screen header>
        {payments.length === 0 ? (
          <EmptyState title="No payments yet" hint="Everything you buy, send and receive is listed here. Tap one to open it on Solscan." />
        ) : (
          <View style={styles.list}>{payments.map((p) => <PaymentRow key={p.id} p={p} />)}</View>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({ list: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 8 } });
