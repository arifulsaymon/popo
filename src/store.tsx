import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TokenRef = { address: string; symbol: string; name: string; image?: string };
export type Payment = {
  id: string;
  kind: 'sent' | 'received' | 'buy';
  title: string;
  subtitle?: string;
  usd?: number;
  sig?: string;
  ts: number;
};
type State = { watchlist: TokenRef[]; recents: TokenRef[]; payments: Payment[]; merchantName: string };
const KEY = 'voidkin.state.v1';
const EMPTY: State = { watchlist: [], recents: [], payments: [], merchantName: '' };

type Ctx = State & {
  toggleWatch: (t: TokenRef) => void;
  isWatched: (address: string) => boolean;
  addRecent: (t: TokenRef) => void;
  addPayment: (p: Omit<Payment, 'id' | 'ts'>) => void;
  setMerchantName: (n: string) => void;
};
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState({ ...EMPTY, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state]);

  const toggleWatch = useCallback((t: TokenRef) => {
    setState((s) => ({
      ...s,
      watchlist: s.watchlist.some((w) => w.address === t.address)
        ? s.watchlist.filter((w) => w.address !== t.address)
        : [t, ...s.watchlist],
    }));
  }, []);
  const addRecent = useCallback((t: TokenRef) => {
    setState((s) => ({ ...s, recents: [t, ...s.recents.filter((r) => r.address !== t.address)].slice(0, 12) }));
  }, []);
  const addPayment = useCallback((p: Omit<Payment, 'id' | 'ts'>) => {
    setState((s) => ({
      ...s,
      payments: [{ ...p, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ts: Date.now() }, ...s.payments].slice(0, 100),
    }));
  }, []);
  const setMerchantName = useCallback((merchantName: string) => setState((s) => ({ ...s, merchantName })), []);
  const isWatched = useCallback((a: string) => state.watchlist.some((w) => w.address === a), [state.watchlist]);

  const value = useMemo(
    () => ({ ...state, toggleWatch, isWatched, addRecent, addPayment, setMerchantName }),
    [state, toggleWatch, isWatched, addRecent, addPayment, setMerchantName],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const v = useContext(StoreCtx);
  if (!v) throw new Error('useStore must be used inside <StoreProvider>');
  return v;
};
