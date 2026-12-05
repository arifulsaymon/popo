import '../src/polyfills'; // keep first
import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WalletProvider, useWallet } from '../src/wallet/WalletProvider';
import { StoreProvider } from '../src/store';

function Gate() {
  const { isReady, address } = useWallet();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isReady) return;
    const onConnect = (segments as string[])[0] === 'connect';
    if (!address && !onConnect) router.replace('/connect');
    if (address && onConnect) router.replace('/(tabs)');
  }, [isReady, address, segments]);

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F5F5F7' } }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <WalletProvider>
          <StatusBar style="dark" />
          <Gate />
        </WalletProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
