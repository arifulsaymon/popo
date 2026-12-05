import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { Chip, Input } from './ui';
import { useWallet } from '../wallet/WalletProvider';
import { buildSwapTx, getQuote, Quote } from '../api/jupiter';
import { waitForSignature } from '../api/solana';
import type { TokenIntel } from '../api/coingecko';
import type { Risk } from '../risk';
import { SOL_MINT, USDC_MINT, toRaw } from '../tokens';
import { fmtAmount } from '../format';
import { friendlyError } from '../errors';
import { colors, radius, type } from '../theme';

type Props = {
  visible: boolean;
  intel: TokenIntel;
  risk: Risk;
  onClose: () => void;
  onDone: (sig: string, outAmount: number, spentLabel: string) => void;
};

const QUICK = { SOL: ['0.05', '0.1', '0.5', '1'], USDC: ['5', '10', '25', '100'] };

export function BuySheet({ visible, intel, risk, onClose, onDone }: Props) {
  const { address, withWallet } = useWallet();
  const [pay, setPay] = useState<'SOL' | 'USDC'>('SOL');
  const [amount, setAmount] = useState('0.1');
  const [slip, setSlip] = useState(100);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [qErr, setQErr] = useState<string | null>(null);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const inMint = pay === 'SOL' ? SOL_MINT : USDC_MINT;
  const inDec = pay === 'SOL' ? 9 : 6;
  const needsAck = risk.level === 'High';

  useEffect(() => {
    setQuote(null);
    setQErr(null);
    setErr(null);
    const n = Number(amount);
    if (!visible || !(n > 0)) return;
    let cancelled = false;
    setQuoting(true);
    const t = setTimeout(async () => {
      try {
        const q = await getQuote({ inputMint: inMint, outputMint: intel.address, amount: toRaw(amount, inDec).toString(), slippageBps: slip });
        if (!cancelled) setQuote(q);
      } catch (e: any) {
        if (!cancelled) setQErr(friendlyError(e));
      } finally {
        if (!cancelled) setQuoting(false);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [amount, pay, slip, visible]);

  const out = quote ? Number(quote.outAmount) / 10 ** intel.decimals : undefined;
  const minOut = quote ? Number(quote.otherAmountThreshold) / 10 ** intel.decimals : undefined;
  const impact = quote?.priceImpactPct != null ? Number(quote.priceImpactPct) * 100 : undefined;

  const confirm = async () => {
    if (!address) return;
    setBusy(true);
    setErr(null);
    try {
      // Fresh quote right before signing so the route never goes stale
      const fresh = await getQuote({ inputMint: inMint, outputMint: intel.address, amount: toRaw(amount, inDec).toString(), slippageBps: slip });
      const tx = await buildSwapTx(fresh, address);
      const sig = await withWallet(async (w) => (await w.signAndSendTransactions({ transactions: [tx] }))[0]);
      await waitForSignature(sig);
      onDone(sig, Number(fresh.outAmount) / 10 ** intel.decimals, `${amount} ${pay}`);
    } catch (e: any) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={busy ? () => {} : onClose}>
      <Text style={[type.title, { color: colors.ink, marginBottom: 16 }]}>Buy {intel.symbol}</Text>

      <View style={styles.row}>
        <Chip label="Pay with SOL" selected={pay === 'SOL'} onPress={() => { setPay('SOL'); setAmount('0.1'); }} />
        <Chip label="Pay with USDC" selected={pay === 'USDC'} onPress={() => { setPay('USDC'); setAmount('10'); }} />
      </View>

      <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={`Amount in ${pay}`} style={{ marginTop: 12 }} />
      <View style={[styles.row, { marginTop: 10 }]}>
        {QUICK[pay].map((q) => (
          <Chip key={q} label={q} selected={amount === q} onPress={() => setAmount(q)} />
        ))}
      </View>

      <View style={styles.quote}>
        {quoting ? (
          <Text style={[type.body, { color: colors.inkSoft }]}>Finding the best price…</Text>
        ) : qErr ? (
          <Text style={[type.body, { color: colors.riskHigh }]}>{qErr}</Text>
        ) : out != null ? (
          <>
            <Text style={[type.caption, { color: colors.inkSoft }]}>You receive about</Text>
            <Text style={[type.title, { color: colors.ink }]}>{fmtAmount(out)} {intel.symbol}</Text>
            <Text style={[type.caption, { color: colors.inkSoft, marginTop: 6 }]}>
              Minimum {fmtAmount(minOut)} · Price impact {impact != null ? `${impact.toFixed(2)}%` : '–'}
            </Text>
            {impact != null && impact > 5 ? (
              <Text style={[type.caption, { color: colors.riskHigh, marginTop: 6 }]}>High price impact. Try a smaller amount.</Text>
            ) : null}
          </>
        ) : (
          <Text style={[type.body, { color: colors.inkSoft }]}>Enter an amount to see a quote.</Text>
        )}
      </View>

      <View style={[styles.row, { marginTop: 12, alignItems: 'center' }]}>
        <Text style={[type.caption, { color: colors.inkSoft }]}>Slippage</Text>
        {[50, 100, 300].map((b) => (
          <Chip key={b} label={`${b / 100}%`} selected={slip === b} onPress={() => setSlip(b)} />
        ))}
      </View>

      {needsAck ? (
        <Pressable onPress={() => setAck(!ack)} style={styles.ack}>
          <Ionicons name={ack ? 'checkbox' : 'square-outline'} size={22} color={ack ? colors.accent : colors.inkSoft} />
          <Text style={[type.caption, { color: colors.ink, flex: 1 }]}>I understand this token is high risk and I could lose everything I spend.</Text>
        </Pressable>
      ) : null}

      {err ? <Text style={[type.caption, { color: colors.riskHigh, marginTop: 12 }]}>{err}</Text> : null}

      <Button
        label="Buy with wallet"
        onPress={confirm}
        loading={busy}
        disabled={!quote || quoting || (needsAck && !ack)}
        style={{ marginTop: 16 }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  quote: { marginTop: 16, backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 16, minHeight: 84, justifyContent: 'center' },
  ack: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 14 },
});
