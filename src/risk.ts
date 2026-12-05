import type { TokenIntel } from './api/coingecko';
import { fmtCompactUsd, fmtAge } from './format';

export type Level = 'Low' | 'Medium' | 'High';
export type Reason = { tone: 'good' | 'warn' | 'bad'; text: string };
export type Risk = { level: Level; score: number; headline: string; reasons: Reason[] };

export function assessRisk(t: TokenIntel): Risk {
  let score = 0;
  const reasons: Reason[] = [];
  const add = (pts: number, tone: Reason['tone'], text: string) => {
    score += pts;
    reasons.push({ tone, text });
  };

  // Liquidity: can you actually sell?
  const liq = t.liquidityUsd;
  if (liq == null) add(10, 'warn', 'We could not find liquidity data for this token.');
  else if (liq < 5_000) add(35, 'bad', `Very thin liquidity (${fmtCompactUsd(liq)}). You may not be able to sell.`);
  else if (liq < 50_000) add(20, 'warn', `Low liquidity (${fmtCompactUsd(liq)}). Large trades will move the price.`);
  else if (liq < 250_000) add(8, 'warn', `Moderate liquidity (${fmtCompactUsd(liq)}).`);
  else reasons.push({ tone: 'good', text: `Healthy liquidity (${fmtCompactUsd(liq)}).` });

  // Pool age
  const age = t.poolAgeMs;
  if (age != null) {
    const days = age / 864e5;
    if (days < 1) add(25, 'bad', `Brand new: trading for only ${fmtAge(age)}.`);
    else if (days < 7) add(15, 'warn', `Very new: trading for ${fmtAge(age)}.`);
    else if (days < 30) add(5, 'warn', `Fairly new: trading for ${fmtAge(age)}.`);
    else reasons.push({ tone: 'good', text: `Established: trading for ${fmtAge(age)}.` });
  }

  // Authorities
  if (t.mintAuthority === 'yes') add(20, 'bad', 'The creator can still mint new tokens, which can dilute your holding.');
  else if (t.mintAuthority === 'no') reasons.push({ tone: 'good', text: 'Mint authority is revoked: no new supply can be created.' });
  else add(5, 'warn', 'We could not verify the mint authority.');

  if (t.freezeAuthority === 'yes') add(20, 'bad', 'A freeze authority exists: the creator can freeze tokens in wallets.');
  else if (t.freezeAuthority === 'no') reasons.push({ tone: 'good', text: 'No freeze authority: your tokens cannot be frozen.' });
  else add(5, 'warn', 'We could not verify the freeze authority.');

  if (t.honeypot === 'yes') add(40, 'bad', 'Flagged as a honeypot: buying works but selling may not.');

  // Holder concentration (includes exchanges/treasury wallets)
  if (t.top10Pct != null) {
    if (t.top10Pct > 60) add(25, 'bad', `Top 10 wallets hold ${t.top10Pct.toFixed(0)}% of supply. A few holders can crash the price.`);
    else if (t.top10Pct > 40) add(12, 'warn', `Top 10 wallets hold ${t.top10Pct.toFixed(0)}% of supply.`);
    else reasons.push({ tone: 'good', text: `Supply is spread out: top 10 wallets hold ${t.top10Pct.toFixed(0)}%.` });
  }
  if (t.holdersCount != null && t.holdersCount < 100) add(10, 'warn', `Only ${t.holdersCount} holders so far.`);

  // Sell pressure
  const buys = t.buys24h ?? 0;
  const sells = t.sells24h ?? 0;
  const total = buys + sells;
  if (total >= 20) {
    const ratio = sells / total;
    if (ratio > 0.8) add(15, 'bad', `Heavy selling: ${(ratio * 100).toFixed(0)}% of trades in 24h were sells.`);
    else if (ratio > 0.65) add(10, 'warn', `More sellers than buyers: ${(ratio * 100).toFixed(0)}% of 24h trades were sells.`);
    else reasons.push({ tone: 'good', text: `Balanced trading: ${buys} buys vs ${sells} sells in 24h.` });
  } else if (total > 0) {
    reasons.push({ tone: 'warn', text: `Little trading activity (${total} trades in 24h).` });
  }

  if (t.gtScore != null && t.gtScore < 35) add(5, 'warn', `Low CoinGecko trust score (${t.gtScore.toFixed(0)}/100).`);

  const level: Level = score >= 45 ? 'High' : score >= 20 ? 'Medium' : 'Low';
  const headline =
    level === 'High'
      ? 'High risk. Only spend what you can afford to lose.'
      : level === 'Medium'
        ? 'Some warning signs. Double check before buying.'
        : 'No major red flags found. Always do your own research.';

  const order = { bad: 0, warn: 1, good: 2 } as const;
  reasons.sort((a, b) => order[a.tone] - order[b.tone]);
  return { level, score: Math.min(100, score), headline, reasons };
}
