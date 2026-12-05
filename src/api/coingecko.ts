import { CG_BASE, CG_KEY } from '../config';

export class CgError extends Error {
  status: number;
  constructor(status: number, path: string) {
    super(`CoinGecko ${status} on ${path}`);
    this.status = status;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const cache = new Map<string, { t: number; v: any }>();
const num = (v: any): number | undefined => {
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return typeof n === 'number' && isFinite(n) ? n : undefined;
};

async function cg<T = any>(path: string, params: Record<string, string | number | boolean> = {}, ttl = 15000): Promise<T> {
  const qs = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  const url = `${CG_BASE}${path}${qs ? `?${qs}` : ''}`;
  const hit = cache.get(url);
  if (hit && Date.now() - hit.t < ttl) return hit.v;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { accept: 'application/json', 'x-cg-pro-api-key': CG_KEY } });
    if (res.status === 429 && attempt < 2) {
      await sleep(1200 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new CgError(res.status, path);
    const json = await res.json();
    cache.set(url, { t: Date.now(), v: json });
    return json;
  }
  throw new CgError(429, path);
}

const NET = 'solana';

// ---------- Types ----------
export type Pool = {
  name: string;
  reserveUsd?: number;
  createdAt?: string;
  volume24h?: number;
  change24h?: number;
  buys24h: number;
  sells24h: number;
  buys1h: number;
  sells1h: number;
};

export type TokenIntel = {
  address: string;
  name: string;
  symbol: string;
  image?: string;
  decimals: number;
  priceUsd?: number;
  change24h?: number;
  marketCap?: number;
  fdv?: number;
  liquidityUsd?: number;
  volume24h?: number;
  poolAgeMs?: number;
  mintAuthority: 'yes' | 'no' | 'unknown';
  freezeAuthority: 'yes' | 'no' | 'unknown';
  honeypot: 'yes' | 'no' | 'unknown';
  holdersCount?: number;
  top10Pct?: number;
  gtScore?: number;
  buys24h: number;
  sells24h: number;
  buys1h: number;
  sells1h: number;
  topHolders?: { address: string; pct: number }[];
  pools: Pool[];
};

export type TokenLite = {
  address: string;
  symbol: string;
  name: string;
  image?: string;
  decimals: number;
  priceUsd?: number;
};

const authority = (v: any): 'yes' | 'no' | 'unknown' => {
  if (v == null || v === 'unknown') return 'unknown';
  if (v === 'no' || v === false) return 'no';
  return 'yes';
};

// ---------- Endpoints ----------
const getInfo = (a: string) => cg(`/onchain/networks/${NET}/tokens/${a}/info`);
const getData = (a: string) => cg(`/onchain/networks/${NET}/tokens/${a}`);
const getPools = (a: string) => cg(`/onchain/networks/${NET}/tokens/${a}/pools`, { page: 1 });
const getHolders = (a: string) => cg(`/onchain/networks/${NET}/tokens/${a}/top_holders`, { holders: 10 });
const getListed = (a: string) =>
  cg(`/simple/token_price/${NET}`, { contract_addresses: a, vs_currencies: 'usd', include_24hr_change: true });

/** Everything needed for the Scan & Buy risk screen, fetched in parallel. */
export async function getTokenIntel(address: string): Promise<TokenIntel> {
  const [info, data, pools, holders, listed] = await Promise.allSettled([
    getInfo(address),
    getData(address),
    getPools(address),
    getHolders(address),
    getListed(address),
  ]);

  const infoA = info.status === 'fulfilled' ? info.value?.data?.attributes : undefined;
  const dataA = data.status === 'fulfilled' ? data.value?.data?.attributes : undefined;
  const poolList: Pool[] =
    pools.status === 'fulfilled'
      ? (pools.value?.data ?? []).map((p: any) => {
          const a = p.attributes ?? {};
          const tx = a.transactions ?? {};
          return {
            name: a.name ?? '',
            reserveUsd: num(a.reserve_in_usd),
            createdAt: a.pool_created_at,
            volume24h: num(a.volume_usd?.h24),
            change24h: num(a.price_change_percentage?.h24),
            buys24h: tx.h24?.buys ?? 0,
            sells24h: tx.h24?.sells ?? 0,
            buys1h: tx.h1?.buys ?? 0,
            sells1h: tx.h1?.sells ?? 0,
          } as Pool;
        })
      : [];

  if (!infoA && !dataA && poolList.length === 0) {
    throw new Error('We could not find this token on Solana. Check the address and try again.');
  }

  poolList.sort((a, b) => (b.reserveUsd ?? 0) - (a.reserveUsd ?? 0));
  const top = poolList[0];

  // Price: prefer CoinGecko-listed price, fall back to onchain price
  let priceUsd = num(dataA?.price_usd);
  let change24h = num(top?.change24h);
  if (listed.status === 'fulfilled') {
    const first: any = Object.values(listed.value ?? {})[0];
    if (first?.usd != null) priceUsd = num(first.usd) ?? priceUsd;
    if (first?.usd_24h_change != null) change24h = num(first.usd_24h_change) ?? change24h;
  }

  const created = poolList.map((p) => (p.createdAt ? Date.parse(p.createdAt) : NaN)).filter((n) => isFinite(n));
  const poolAgeMs = created.length ? Date.now() - Math.min(...created) : undefined;
  const sum = (k: 'buys24h' | 'sells24h' | 'buys1h' | 'sells1h') =>
    poolList.slice(0, 5).reduce((s, p) => s + (p[k] ?? 0), 0);

  const dist = infoA?.holders?.distribution_percentage;
  const holdersArr = holders.status === 'fulfilled' ? holders.value?.data?.attributes?.holders : undefined;
  const topHolders = Array.isArray(holdersArr)
    ? holdersArr.map((h: any) => ({ address: h.address, pct: num(h.percentage) ?? 0 }))
    : undefined;
  const top10FromList = topHolders?.length ? topHolders.slice(0, 10).reduce((s, h) => s + h.pct, 0) : undefined;

  return {
    address,
    name: infoA?.name ?? dataA?.name ?? 'Unknown token',
    symbol: infoA?.symbol ?? dataA?.symbol ?? '?',
    image: infoA?.image_url ?? dataA?.image_url ?? undefined,
    decimals: dataA?.decimals ?? infoA?.decimals ?? 6,
    priceUsd,
    change24h,
    marketCap: num(dataA?.market_cap_usd) ?? undefined,
    fdv: num(dataA?.fdv_usd),
    liquidityUsd: num(dataA?.total_reserve_in_usd) ?? (poolList.length ? poolList.reduce((s, p) => s + (p.reserveUsd ?? 0), 0) : undefined),
    volume24h: num(dataA?.volume_usd?.h24),
    poolAgeMs,
    mintAuthority: authority(infoA?.mint_authority),
    freezeAuthority: authority(infoA?.freeze_authority),
    honeypot: infoA?.is_honeypot === 'yes' ? 'yes' : infoA?.is_honeypot === 'no' ? 'no' : 'unknown',
    holdersCount: num(infoA?.holders?.count),
    top10Pct: num(dist?.top_10) ?? top10FromList,
    gtScore: num(infoA?.gt_score),
    buys24h: sum('buys24h'),
    sells24h: sum('sells24h'),
    buys1h: sum('buys1h'),
    sells1h: sum('sells1h'),
    topHolders,
    pools: poolList,
  };
}

/** Symbols, logos, decimals and USD prices for many tokens in as few calls as possible. */
export async function getTokensMulti(addresses: string[]): Promise<Record<string, TokenLite>> {
  const uniq = Array.from(new Set(addresses));
  const out: Record<string, TokenLite> = {};
  for (let i = 0; i < uniq.length; i += 30) {
    const chunk = uniq.slice(i, i + 30);
    try {
      const res = await cg(`/onchain/networks/${NET}/tokens/multi/${chunk.join(',')}`);
      for (const d of res?.data ?? []) {
        const a = d.attributes ?? {};
        if (!a.address) continue;
        out[a.address] = {
          address: a.address,
          symbol: a.symbol ?? '?',
          name: a.name ?? a.symbol ?? 'Unknown',
          image: a.image_url ?? undefined,
          decimals: a.decimals ?? 6,
          priceUsd: num(a.price_usd),
        };
      }
    } catch {}
  }
  return out;
}

/** Fiat per 1 USDC (CoinGecko "usd-coin"), keyed by lowercase currency code. */
export async function getFiatRates(): Promise<Record<string, number>> {
  const res = await cg('/simple/price', {
    ids: 'usd-coin',
    vs_currencies: 'usd,eur,gbp,inr,ngn,jpy,brl',
  }, 60000);
  return res?.['usd-coin'] ?? { usd: 1 };
}
