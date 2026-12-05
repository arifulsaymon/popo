import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { RPC_URL } from '../config';
import { SOL_MINT } from '../tokens';

export const connection = new Connection(RPC_URL, 'confirmed');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Holding = { mint: string; amount: number; decimals: number };

/** SOL + every SPL token the wallet holds (balance > 0). */
export async function getHoldings(owner: PublicKey): Promise<Holding[]> {
  const [lamports, spl, spl22] = await Promise.all([
    connection.getBalance(owner),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }).catch(() => ({ value: [] as any[] })),
  ]);
  const byMint = new Map<string, Holding>();
  for (const acc of [...spl.value, ...spl22.value]) {
    const info = (acc.account.data as any)?.parsed?.info;
    if (!info) continue;
    const amount = Number(info.tokenAmount?.uiAmountString ?? 0);
    if (!(amount > 0)) continue;
    const prev = byMint.get(info.mint);
    byMint.set(info.mint, {
      mint: info.mint,
      amount: (prev?.amount ?? 0) + amount,
      decimals: info.tokenAmount.decimals,
    });
  }
  return [{ mint: SOL_MINT, amount: lamports / 1e9, decimals: 9 }, ...byMint.values()];
}

/** Polls until the signature is confirmed. Throws if the transaction failed on chain. */
export async function waitForSignature(sig: string, timeoutMs = 60000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const { value } = await connection.getSignatureStatuses([sig], { searchTransactionHistory: true });
    const s = value[0];
    if (s?.err) throw new Error('Transaction failed on chain. You were not charged beyond network fees.');
    if (s && (s.confirmationStatus === 'confirmed' || s.confirmationStatus === 'finalized')) return;
    await sleep(1500);
  }
  throw new Error('Still waiting for confirmation. Check your wallet or Solscan for the result.');
}

export const explorerUrl = (sig: string) => `https://solscan.io/tx/${sig}`;
