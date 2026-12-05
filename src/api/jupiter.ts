import { Buffer } from 'buffer';
import { VersionedTransaction } from '@solana/web3.js';
import { JUP_KEY, JUP_URL } from '../config';

const headers = (): Record<string, string> => ({
  'Content-Type': 'application/json',
  ...(JUP_KEY ? { 'x-api-key': JUP_KEY } : {}),
});

export type Quote = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  priceImpactPct?: string;
  swapMode: 'ExactIn' | 'ExactOut';
  [k: string]: any;
};

export async function getQuote(p: {
  inputMint: string;
  outputMint: string;
  amount: string; // raw units
  slippageBps: number;
  mode?: 'ExactIn' | 'ExactOut';
}): Promise<Quote> {
  const qs = new URLSearchParams({
    inputMint: p.inputMint,
    outputMint: p.outputMint,
    amount: p.amount,
    slippageBps: String(p.slippageBps),
    swapMode: p.mode ?? 'ExactIn',
  });
  const res = await fetch(`${JUP_URL}/quote?${qs.toString()}`, { headers: headers() });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    const msg = String(json?.error ?? `Quote failed (${res.status})`);
    if (/no routes|could not find any route|not tradable|cannot be traded/i.test(msg)) {
      throw new Error('No swap route found for this token right now.');
    }
    throw new Error(msg);
  }
  return json as Quote;
}

export async function buildSwapTx(quote: Quote, userPublicKey: string, destinationTokenAccount?: string) {
  const body: any = {
    quoteResponse: quote,
    userPublicKey,
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: { priorityLevelWithMaxLamports: { maxLamports: 1_000_000, priorityLevel: 'high' } },
  };
  if (destinationTokenAccount) body.destinationTokenAccount = destinationTokenAccount;
  const res = await fetch(`${JUP_URL}/swap`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json?.swapTransaction) {
    throw new Error(String(json?.error ?? `Could not build the swap (${res.status})`));
  }
  return VersionedTransaction.deserialize(Buffer.from(json.swapTransaction, 'base64'));
}
