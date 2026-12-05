export function friendlyError(e: any): string {
  const m = String(e?.message ?? e ?? '').toLowerCase();
  if (m.includes('declin') || m.includes('cancel') || m.includes('reject')) return 'Cancelled in your wallet.';
  if (m.includes('insufficient') || m.includes('0x1')) return 'Not enough balance for this amount (plus network fees).';
  if (m.includes('not_found') || m.includes('no wallet')) return 'No compatible wallet found on this device.';
  if (m.includes('slippage') || m.includes('0x1771')) return 'Price moved too much. Try again or raise slippage.';
  if (m.includes('network request failed')) return 'No connection. Check your internet and retry.';
  if (m.includes('blockhash')) return 'The transaction expired. Please try again.';
  return String(e?.message ?? 'Something went wrong. Please try again.').slice(0, 140);
}
