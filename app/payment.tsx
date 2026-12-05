import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PublicKey, Transaction } from '@solana/web3.js';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import { Header } from '../src/components/Header';
import { Screen } from '../src/components/Screen';
import { Button } from '../src/components/Button';
import { SuccessSheet } from '../src/components/SuccessSheet';
import { Avatar, Card } from '../src/components/ui';
import { useWallet } from '../src/wallet/WalletProvider';
import { useStore } from '../src/store';
import { getTokensMulti, TokenLite } from '../src/api/coingecko';
import { connection, explorerUrl, getHoldings, waitForSignature } from '../src/api/solana';
import { buildSwapTx, getQuote } from '../src/api/jupiter';
import { parsePayUri } from '../src/solanapay';
import { SOL_MINT, USDC_DECIMALS, USDC_MINT, toRaw } from '../src/tokens';
import { fmtAmount, fmtUsd } from '../src/format';
import { friendlyError } from '../src/errors';
import { colors, radius, type } from '../src/theme';

type Option = TokenLite & { balance: number; valueUsd: number; needed: number; enough: boolean };
const SOL_FEE_RESERVE = 0.01;

export default function PaymentScreen() {
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const router = useRouter();
  const { address, withWallet } = useWallet();
  const { addPayment } = useStore();
  const req = useMemo(() => (uri ? parsePayUri(uri) : null), [uri]);
  const amountUsd = req ? Number(req.amount) : 0;

  const [options, setOptions] = useState<Option[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ sig: string; symbol: string; spent: number } | null>(null);

  const supported = !!req && (!req.splToken || req.splToken === USDC_MINT) && amountUsd > 0;

  useEffect(() => {
    if (!address || !supported) return;
    (async () => {
      try {
        const holdings = await getHoldings(new PublicKey(address));
        const mints = holdings.slice(0, 30).map((h) => h.mint);
        const meta = await getTokensMulti(mints);
        const list: Option[] = [];
        for (const h of holdings.slice(0, 30)) {
          const m = meta[h.mint];
          if (!m?.priceUsd) continue; // only tokens CoinGecko can price
          const usable = h.mint === SOL_MINT ? Math.max(0, h.amount - SOL_FEE_RESERVE) : h.amount;
          const valueUsd = usable * m.priceUsd;
          const needed = amountUsd / m.priceUsd;
          list.push({ ...m, address: h.mint, balance: h.amount, valueUsd, needed, enough: valueUsd >= amountUsd * 1.02 });
        }
        list.sort((a, b) => Number(b.enough) - Number(a.enough) || b.valueUsd - a.valueUsd);
        setOptions(list);
        const first = list.find((o) => o.enough);
        if (first) setSelected(first.address);
      } catch (e: any) {
        setLoadErr(friendlyError(e));
      }
    })();
  }, [address, supported]);

  const pick = options?.find((o) => o.address === selected);

  const pay = async () => {
    if (!req || !address || !pick) return;
    setBusy(true);
    setErr(null);
    try {
      const payer = new PublicKey(address);
      const recipient = new PublicKey(req.recipient);
      const usdc = new PublicKey(USDC_MINT);
      const merchantAta = getAssociatedTokenAddressSync(usdc, recipient, true);
      const amountRaw = toRaw(req.amount, USDC_DECIMALS);
      let sig: string;

      if (pick.address === USDC_MINT) {
        // Direct USDC transfer (creates the merchant's USDC account if needed)
        setStep('Approve in your wallet');
        const payerAta = getAssociatedTokenAddressSync(usdc, payer);
        const { blockhash } = await connection.getLatestBlockhash();
        const tx = new Transaction({ feePayer: payer, recentBlockhash: blockhash }).add(
          createAssociatedTokenAccountIdempotentInstruction(payer, merchantAta, recipient, usdc),
          createTransferCheckedInstruction(payerAta, usdc, merchantAta, payer, amountRaw, USDC_DECIMALS),
        );
        sig = await withWallet(async (w) => (await w.signAndSendTransactions({ transactions: [tx] }))[0]);
      } else {
        // Swap whatever the payer holds into exactly the requested USDC, delivered to the merchant
        const exists = await connection.getAccountInfo(merchantAta);
        if (!exists) {
          setStep('Setting up merchant account (one time)');
          const { blockhash } = await connection.getLatestBlockhash();
          const setup = new Transaction({ feePayer: payer, recentBlockhash: blockhash }).add(
            createAssociatedTokenAccountIdempotentInstruction(payer, merchantAta, recipient, usdc),
          );
          const s0 = await withWallet(async (w) => (await w.signAndSendTransactions({ transactions: [setup] }))[0]);
          await waitForSignature(s0);
        }
        setStep('Finding the best route');
        const quote = await getQuote({
          inputMint: pick.address,
          outputMint: USDC_MINT,
          amount: amountRaw.toString(),
          slippageBps: 100,
          mode: 'ExactOut',
        });
        const swap = await buildSwapTx(quote, address, merchantAta.toBase58());
        setStep('Approve in your wallet');
        sig = await withWallet(async (w) => (await w.signAndSendTransactions({ transactions: [swap] }))[0]);
      }

      setStep('Confirming');
      await waitForSignature(sig);
      const spent = pick.address === USDC_MINT ? amountUsd : pick.needed;
      addPayment({
        kind: 'sent',
        title: `Paid ${req.label ?? 'merchant'}`,
        subtitle: `${fmtAmount(pick.needed)} ${pick.symbol}`,
        usd: amountUsd,
        sig,
      });
      setDone({ sig, symbol: pick.symbol, spent });
    } catch (e: any) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
      setStep('');
    }
  };

  const label = req?.label || 'Merchant';

  if (!req || !supported) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Header title="Payment" />
        <View style={styles.center}>
          <Text style={[type.heading, { color: colors.ink, textAlign: 'center' }]}>
            This payment request is not supported. VOIDKIN pays USDC requests.
          </Text>
          <Button label="Back" onPress={() => router.back()} variant="soft" style={{ marginTop: 20, alignSelf: 'stretch' }} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Pay" />
      <Screen header>
        {/* Merchant profile */}
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Avatar label={label} size={72} seed={req.recipient} />
          <Text style={[type.title, { color: colors.ink, marginTop: 12 }]}>{label}</Text>
          <Text style={[type.caption, { color: colors.inkSoft }]}>{req.recipient.slice(0, 4)}…{req.recipient.slice(-4)}</Text>
          <Text style={[type.display, { color: colors.ink, marginTop: 20 }]}>{fmtUsd(amountUsd)}</Text>
          <Text style={[type.body, { color: colors.inkSoft }]}>{fmtAmount(amountUsd, 2)} USDC</Text>
          {req.message ? <Text style={[type.body, { color: colors.inkSoft, marginTop: 8 }]}>{req.message}</Text> : null}
        </Card>

        <Text style={[type.heading, { color: colors.ink, marginTop: 24, marginBottom: 12 }]}>Pay with</Text>
        {loadErr ? (
          <Text style={[type.body, { color: colors.riskHigh }]}>{loadErr}</Text>
        ) : !options ? (
          <ActivityIndicator color={colors.accent} />
        ) : options.length === 0 ? (
          <Text style={[type.body, { color: colors.inkSoft }]}>No priced tokens found in your wallet.</Text>
        ) : (
          <View style={{ gap: 10 }}>
            {options.map((o) => {
              const sel = o.address === selected;
              return (
                <Pressable
                  key={o.address}
                  disabled={!o.enough || busy}
                  onPress={() => setSelected(o.address)}
                  style={[styles.opt, sel && { borderColor: colors.accent, backgroundColor: colors.accentSoft }, !o.enough && { opacity: 0.45 }]}
                >
                  <Avatar uri={o.image} label={o.symbol} size={40} seed={o.address} />
                  <View style={{ flex: 1 }}>
                    <Text style={[type.heading, { color: colors.ink }]}>{o.symbol}</Text>
                    <Text style={[type.caption, { color: colors.inkSoft }]}>
                      {o.enough ? `Pay about ${fmtAmount(o.needed)} ${o.symbol}` : 'Not enough balance'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[type.body, { color: colors.ink, fontWeight: '600' }]}>{fmtUsd(o.balance * (o.priceUsd ?? 0))}</Text>
                    <Text style={[type.caption, { color: colors.inkSoft }]}>{fmtAmount(o.balance, 4)}</Text>
                  </View>
                  {sel ? <Ionicons name="checkmark-circle" size={22} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </View>
        )}

        {step ? <Text style={[type.caption, { color: colors.inkSoft, marginTop: 16, textAlign: 'center' }]}>{step}…</Text> : null}
        {err ? <Text style={[type.caption, { color: colors.riskHigh, marginTop: 12, textAlign: 'center' }]}>{err}</Text> : null}
        <Button
          label={pick ? `Pay ${fmtUsd(amountUsd)} with ${pick.symbol}` : 'Choose a token'}
          onPress={pay}
          loading={busy}
          disabled={!pick}
          style={{ marginTop: 20 }}
        />
        <Text style={[type.caption, { color: colors.inkSoft, textAlign: 'center', marginTop: 12 }]}>
          Prices from CoinGecko. The merchant always receives USDC.
        </Text>
      </Screen>

      <SuccessSheet
        visible={!!done}
        title="Payment sent"
        message={done ? `You paid ${fmtUsd(amountUsd)} to ${label} using ${done.symbol}.` : ''}
        secondaryLabel="View on Solscan"
        onSecondary={() => done && Linking.openURL(explorerUrl(done.sig))}
        onDone={() => {
          setDone(null);
          router.replace('/(tabs)');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 2, borderColor: 'transparent' },
});
