import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../src/components/Button';
import { Input } from '../../src/components/ui';
import { parseScan } from '../../src/solanapay';
import { colors, radius, type } from '../../src/theme';

export default function Scan() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [perm, requestPerm] = useCameraPermissions();
  const [active, setActive] = useState(false);
  const [torch, setTorch] = useState(false);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const handled = useRef(false);

  useFocusEffect(
    useCallback(() => {
      handled.current = false;
      setActive(true);
      return () => setActive(false);
    }, []),
  );

  const route = (raw: string) => {
    const r = parseScan(raw);
    if (!r) {
      setMsg('That does not look like a Solana token address or payment request.');
      handled.current = false;
      return;
    }
    setMsg(null);
    if (r.kind === 'pay') router.push({ pathname: '/payment', params: { uri: r.uri } });
    else router.push({ pathname: '/token/[address]', params: { address: r.address } });
  };

  const onScan = ({ data }: { data: string }) => {
    if (handled.current) return;
    handled.current = true;
    route(data);
    setTimeout(() => (handled.current = false), 2500);
  };

  const paste = async () => {
    const t = await Clipboard.getStringAsync();
    if (t) {
      setText(t.trim());
      route(t);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <Text style={[type.title, { color: colors.ink, textAlign: 'center' }]}>Scan</Text>

      <View style={styles.camera}>
        {perm?.granted ? (
          active ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onScan}
            />
          ) : null
        ) : (
          <View style={styles.permBox}>
            <Text style={[type.heading, { color: colors.white, textAlign: 'center' }]}>Camera access needed</Text>
            <Text style={[type.body, { color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 6 }]}>
              Allow the camera to scan token and payment QR codes.
            </Text>
            <Button label="Allow camera" onPress={requestPerm} variant="soft" style={{ marginTop: 16, alignSelf: 'stretch' }} />
          </View>
        )}
        <View style={styles.frame} pointerEvents="none" />
        <Pressable onPress={() => setTorch(!torch)} style={styles.torch} accessibilityLabel="Toggle flashlight">
          <Ionicons name={torch ? 'flash' : 'flash-outline'} size={20} color={colors.white} />
        </Pressable>
      </View>

      <View style={styles.bottom}>
        <Text style={[type.caption, { color: colors.inkSoft, textAlign: 'center' }]}>
          Point at a token QR or a payment request, or paste an address
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input
            value={text}
            onChangeText={setText}
            placeholder="Token address"
            autoCapitalize="none"
            autoCorrect={false}
            style={{ flex: 1 }}
            onSubmitEditing={() => route(text)}
          />
          <Pressable onPress={paste} style={styles.pasteBtn} accessibilityLabel="Paste">
            <Ionicons name="clipboard-outline" size={22} color={colors.ink} />
          </Pressable>
        </View>
        {msg ? <Text style={[type.caption, { color: colors.riskHigh }]}>{msg}</Text> : null}
        <Button label="Check token" onPress={() => route(text)} disabled={!text.trim()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16 },
  camera: { flex: 1, marginTop: 16, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  permBox: { padding: 28, alignSelf: 'stretch' },
  frame: { width: 230, height: 230, borderRadius: 32, borderWidth: 3, borderColor: 'rgba(255,255,255,0.85)' },
  torch: { position: 'absolute', right: 16, bottom: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  bottom: { paddingVertical: 16, gap: 12 },
  pasteBtn: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
});
