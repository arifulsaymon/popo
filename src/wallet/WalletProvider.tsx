import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import {
  transact,
  Web3MobileWallet,
} from '@solana-mobile/mobile-wallet-adapter-protocol-web3js';
import { toUint8Array } from 'js-base64';
import * as SecureStore from 'expo-secure-store';

export const APP_IDENTITY = {
  name: 'VOIDKIN',
  uri: 'https://voidkin.app',
  icon: 'favicon.ico',
};
const CHAIN = 'solana:mainnet';
const STORE_KEY = 'voidkin.session';

type Session = { authToken: string; address: string };

type WalletCtx = {
  isReady: boolean;
  address: string | null;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<boolean>;
  disconnect: () => Promise<void>;
  /** Run any wallet action (sign tx, sign message) inside one MWA session. */
  withWallet: <T>(fn: (wallet: Web3MobileWallet, pk: PublicKey) => Promise<T>) => Promise<T>;
};

const Ctx = createContext<WalletCtx | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setReady] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(STORE_KEY);
        if (raw) setSession(JSON.parse(raw));
      } catch {}
      setReady(true);
    })();
  }, []);

  const persist = useCallback(async (s: Session | null) => {
    setSession(s);
    try {
      if (s) await SecureStore.setItemAsync(STORE_KEY, JSON.stringify(s));
      else await SecureStore.deleteItemAsync(STORE_KEY);
    } catch {}
  }, []);

  const withWallet = useCallback(
    async <T,>(fn: (wallet: Web3MobileWallet, pk: PublicKey) => Promise<T>): Promise<T> => {
      return transact(async (wallet: Web3MobileWallet) => {
        let auth;
        try {
          auth = await wallet.authorize({
            chain: CHAIN,
            identity: APP_IDENTITY,
            auth_token: session?.authToken,
          });
        } catch {
          // Stale token: fall back to a fresh authorization
          auth = await wallet.authorize({ chain: CHAIN, identity: APP_IDENTITY });
        }
        const pk = new PublicKey(toUint8Array(auth.accounts[0].address));
        await persist({ authToken: auth.auth_token, address: pk.toBase58() });
        return fn(wallet, pk);
      });
    },
    [session, persist],
  );

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      await withWallet(async () => null);
      return true;
    } catch (e: any) {
      setError(
        e?.message?.includes('NOT_FOUND') || e?.name === 'SolanaMobileWalletAdapterError'
          ? 'No wallet found. Install a Solana wallet (Seeker has one built in) and try again.'
          : 'Connection cancelled. Tap Connect wallet to try again.',
      );
      return false;
    } finally {
      setConnecting(false);
    }
  }, [withWallet]);

  const disconnect = useCallback(async () => {
    const token = session?.authToken;
    await persist(null);
    if (token) {
      try {
        await transact(async (wallet: Web3MobileWallet) => {
          await wallet.deauthorize({ auth_token: token });
        });
      } catch {}
    }
  }, [session, persist]);

  const value = useMemo(
    () => ({ isReady, address: session?.address ?? null, connecting, error, connect, disconnect, withWallet }),
    [isReady, session, connecting, error, connect, disconnect, withWallet],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useWallet = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useWallet must be used inside <WalletProvider>');
  return v;
};
