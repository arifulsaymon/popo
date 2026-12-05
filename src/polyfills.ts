// Must be imported before anything that touches @solana/web3.js
import 'react-native-get-random-values';
import { Buffer } from 'buffer';

if (typeof global.Buffer === 'undefined') {
  (global as any).Buffer = Buffer;
}
