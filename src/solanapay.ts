import { PublicKey } from '@solana/web3.js';
import { USDC_MINT } from './tokens';

export type PayRequest = {
  recipient: string;
  amount: string; // decimal USDC
  splToken?: string;
  label?: string;
  message?: string;
};

export function buildPayUri(r: { recipient: string; amountUsdc: number; label?: string; message?: string }): string {
  const amount = r.amountUsdc.toFixed(6).replace(/\.?0+$/, '');
  const q = [`amount=${amount}`, `spl-token=${USDC_MINT}`];
  if (r.label) q.push(`label=${encodeURIComponent(r.label)}`);
  if (r.message) q.push(`message=${encodeURIComponent(r.message)}`);
  return `solana:${r.recipient}?${q.join('&')}`;
}

export function parsePayUri(uri: string): PayRequest | null {
  const m = uri.trim().match(/^solana:([1-9A-HJ-NP-Za-km-z]{32,44})(?:\?(.*))?$/);
  if (!m) return null;
  try { new PublicKey(m[1]); } catch { return null; }
  const params: Record<string, string> = {};
  (m[2] ?? '').split('&').filter(Boolean).forEach((kv) => {
    const i = kv.indexOf('=');
    const k = i < 0 ? kv : kv.slice(0, i);
    const v = i < 0 ? '' : kv.slice(i + 1);
    try { params[k] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch { params[k] = v; }
  });
  if (!params.amount) return null;
  return {
    recipient: m[1],
    amount: params.amount,
    splToken: params['spl-token'],
    label: params.label,
    message: params.message,
  };
}

export type ScanResult =
  | { kind: 'pay'; uri: string }
  | { kind: 'token'; address: string };

/** Understands Solana Pay links, plain addresses, and URLs that contain a token address. */
export function parseScan(raw: string): ScanResult | null {
  const text = (raw ?? '').trim();
  if (!text) return null;
  if (text.startsWith('solana:') && parsePayUri(text)) return { kind: 'pay', uri: text };
  const found = text.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) ?? [];
  for (const cand of found) {
    try {
      new PublicKey(cand);
      return { kind: 'token', address: cand };
    } catch {}
  }
  return null;
}
