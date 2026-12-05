import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../src/components/Screen';
import { Input } from '../../src/components/ui';
import { Button } from '../../src/components/Button';
import { EmptyState } from '../../src/components/EmptyState';
import { PaymentRow } from '../../src/components/PaymentRow';
import { useStore } from '../../src/store';
import { parseScan } from '../../src/solanapay';
import { colors, radius, type } from '../../src/theme';

export default function Pay() {
  const router = useRouter();
  const { payments } = useStore();
  const [link, setLink] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const openLink = () => {
    const r = parseScan(link);
    if (r?.kind === 'pay') {
      setMsg(null);
      router.push({ pathname: '/payment', params: { uri: r.uri } });
    } else setMsg('Paste a solana: payment link.');
  };

  return (
    <Screen>
      <Text style={[type.title, { color: colors.ink, marginBottom: 20 }]}>Pay</Text>

      <Pressable onPress={() => router.push('/request')} style={[styles.big, { backgroundColor: colors.hero }]}>
        <Ionicons name="qr-code" size={28} color={colors.white} />
        <Text style={[type.title, { color: colors.white, marginTop: 28 }]}>Get paid</Text>
        <Text style={[type.body, { color: 'rgba(255,255,255,0.9)' }]}>Create a QR. Receive USDC from any token.</Text>
      </Pressable>

      <Pressable onPress={() => router.push('/scan')} style={[styles.big, { backgroundColor: colors.ink, marginTop: 12 }]}>
        <Ionicons name="scan" size={28} color={colors.white} />
        <Text style={[type.title, { color: colors.white, marginTop: 28 }]}>Pay someone</Text>
        <Text style={[type.body, { color: 'rgba(255,255,255,0.75)' }]}>Scan their QR and pick any token you hold.</Text>
      </Pressable>

      <Text style={[type.caption, { color: colors.inkSoft, marginTop: 20, marginBottom: 8, marginLeft: 4 }]}>Have a payment link?</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Input value={link} onChangeText={setLink} placeholder="solana:…" autoCapitalize="none" autoCorrect={false} style={{ flex: 1 }} />
        <Button label="Open" variant="soft" onPress={openLink} style={{ height: 56 }} />
      </View>
      {msg ? <Text style={[type.caption, { color: colors.riskHigh, marginTop: 8 }]}>{msg}</Text> : null}

      <Text style={[type.heading, { color: colors.ink, marginTop: 28, marginBottom: 12 }]}>Recent</Text>
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" hint="Payments you send and receive show up here." />
      ) : (
        <View style={styles.list}>{payments.slice(0, 5).map((p) => <PaymentRow key={p.id} p={p} />)}</View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  big: { borderRadius: radius.xl, padding: 24, minHeight: 170 },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 8 },
});
