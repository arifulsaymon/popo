export const SOL_MINT = 'So11111111111111111111111111111111111111112';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const USDC_DECIMALS = 6;
export const FIATS = ['USDC', 'USD', 'EUR', 'GBP', 'INR', 'NGN', 'JPY', 'BRL'] as const;
export type Fiat = (typeof FIATS)[number];

/** "1.25" + 6 decimals -> 1250000n, without float errors */
export function toRaw(amount: string, decimals: number): bigint {
  const [w, f = ''] = amount.trim().replace(',', '.').split('.');
  const frac = (f + '0'.repeat(decimals)).slice(0, decimals);
  return BigInt((w || '0') + frac);
}
