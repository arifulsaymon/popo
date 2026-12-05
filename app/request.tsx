import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { PublicKey } from '@solana/web3.js';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { Header } from '../src/components/Header';
import { Screen } from '../src/components/Screen';
import { Button } from '../src/components/Button';
import { SuccessSheet } from '../src/components/SuccessSheet';
import { Card, Chip, Input } from '../src/components/ui';
import { useWallet } from '../src/wallet/WalletProvider';
import { useStore } from '../src/store';
import { getFiatRates } from '../src/api/coingecko';
import { connection } from '../src/api/solana';
import { buildPayUri } from '../src/solanapay';
import { FIATS, Fiat, USDC_MINT } from '../src/tokens';
import { fmtAmount } from '../src/format';
import { colors, radius, type } from '../src/theme';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RequestScreen() {
  const router = useRouter();
  const { address } = useWallet();
  const { merchantName, setMerchantName, addPayment } = useStore();
  const [amount, setAmount] = useState('');
  const [fiat, setFiat] = useState<Fiat>('USD');
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [ratesErr, setRatesErr] = useState(false);
  const [req, setReq] = useState<{ uri: string; usdc: number; label: string } | null>(null);
  const [paid, setPaid] = useState(false);
  const stop = useRef(false);

  useEffect(() => {
    getFiatRates().then(setRates).catch(() => setRatesErr(true));
  }, []);

  const usdc = useMemo(() => {
    const n = parseFloat(amount.replace(',', '.'));
    if (!(n > 0)) return 0;
    if (fiat === 'USDC') return n;
    const rate = rates?.[fiat.toLowerCase()];
    return rate ? n / rate : 0;
  }, [amount, fiat, rates]);

  const ata = useMemo(
    () => (address ? getAssociatedTokenAddressSync(new PublicKey(USDC_MINT), new PublicKey(address), true) : null),
    [address],
  );

  const readBalance = async (): Promise<number> => {
    try {
      const r = await connection.getTokenAccountBalance(ata!);
      return Number(r.value.uiAmountString ?? 0);
    } catch {
      return 0; // account does not exist yet
    }
  };

  const create = () => {
    if (!address || !(usdc > 0)) return;
    const label = merchantName.trim() || 'VOIDKIN user';
    const rounded = Math.round(usdc * 1e6) / 1e6;
    setReq({ uri: buildPayUri({ recipient: address, amountUsdc: rounded, label }), usdc: rounded, label });
  };

  // Watch the merchant's USDC account until the requested amount lands
  useEffect(() => {
    if (!req || !ata) return;
    stop.current = false;
    (async () => {
      const start = await readBalance();
      while (!stop.current) {
        await sleep(3000);
        const now = await readBalance();
        if (now - start >= req.usdc - 0.000002) {
          setPaid(true);
          addPayment({ kind: 'received', title: `Received from a customer`, subtitle: `${fmtAmount(req.usdc, 2)} USDC`, usd: req.usdc });
          return;
        }
      }
    })();
    return () => {
      stop.current = true;
    };
  }, [req]);

  if (req) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Payment request" />
        <ScrollView contentContainerStyle={styles.qrWrap}>
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
            <Text style={[type.caption, { color: colors.inkSoft }]}>{req.label}</Text>
            <Text style={[type.display, { color: colors.ink, marginVertical: 8 }]}>{fmtAmount(req.usdc, 2)} USDC</Text>
            {fiat !== 'USDC' ? <Text style={[type.body, { color: colors.inkSoft }]}>{amount} {fiat}</Text> : null}
            <View style={styles.qr}>
              <QRCode value={req.uri} size={240} color={colors.ink} backgroundColor={colors.white} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[type.body, { color: colors.inkSoft }]}>Waiting for payment…</Text>
            </View>
          </Card>
          <Text style={[type.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 16 }]}>
            The payer can use any token they hold. You always receive USDC.
          </Text>
          <Button label="Share link" variant="ghost" onPress={() => Share.share({ message: req.uri })} style={{ marginTop: 16 }} />
          <Button label="Cancel request" variant="soft" onPress={() => router.back()} style={{ marginTop: 10 }} />
        </ScrollView>
        <SuccessSheet
          visible={paid}
          title="Payment received"
          message={`${fmtAmount(req.usdc, 2)} USDC arrived in your wallet.`}
          onDone={() => {
            setPaid(false);
            router.back();
          }}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Get paid" />
      <Screen header>
        <Text style={[type.body, { color: colors.inkSoft, marginBottom: 16 }]}>
          Enter an amount, show the QR, and get paid in USDC no matter which token your customer pays with.
        </Text>

        <Text style={[type.caption, styles.label]}>Your name or shop</Text>
        <Input value={merchantName} onChangeText={setMerchantName} placeholder="e.g. Ada's Coffee" />

        <Text style={[type.caption, styles.label]}>Amount</Text>
        <Input value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" style={{ fontSize: 28, height: 72, fontWeight: '700' }} />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
          {FIATS.map((f) => (
            <Chip key={f} label={f} selected={fiat === f} onPress={() => setFiat(f)} />
          ))}
        </ScrollView>

        <Card style={{ marginTop: 4 }}>
          <Text style={[type.caption, { color: colors.inkSoft }]}>You will receive</Text>
          <Text style={[type.title, { color: colors.ink }]}>{usdc > 0 ? `${fmtAmount(usdc, 2)} USDC` : '–'}</Text>
          {ratesErr && fiat !== 'USDC' ? (
            <Text style={[type.caption, { color: colors.riskHigh, marginTop: 6 }]}>Could not load exchange rates. Pick USDC or retry.</Text>
          ) : null}
          {fiat !== 'USDC' && fiat !== 'USD' && rates?.[fiat.toLowerCase()] ? (
            <Text style={[type.caption, { color: colors.inkSoft, marginTop: 6 }]}>1 USDC = {fmtAmount(rates[fiat.toLowerCase()], 2)} {fiat} (CoinGecko)</Text>
          ) : null}
        </Card>

        <Button label="Show payment QR" onPress={create} disabled={!(usdc > 0)} style={{ marginTop: 20 }} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.inkSoft, marginTop: 12, marginBottom: 8, marginLeft: 4 },
  qrWrap: { padding: 20 },
  qr: { padding: 16, backgroundColor: colors.white, borderRadius: radius.lg, marginVertical: 20, borderWidth: 1, borderColor: colors.line },
});
