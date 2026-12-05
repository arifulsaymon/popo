const commas = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function fmtUsd(n?: number | null): string {
  if (n == null || !isFinite(n)) return '–';
  const a = Math.abs(n);
  if (a >= 1) return (n < 0 ? '-$' : '$') + commas(a.toFixed(2));
  if (a === 0) return '$0.00';
  if (a >= 0.01) return (n < 0 ? '-$' : '$') + a.toFixed(4);
  return (n < 0 ? '-$' : '$') + a.toFixed(8).replace(/0+$/, '');
}

export function fmtCompactUsd(n?: number | null): string {
  if (n == null || !isFinite(n)) return '–';
  const a = Math.abs(n);
  if (a >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function fmtPct(n?: number | null, digits = 2): string {
  if (n == null || !isFinite(n)) return '–';
  return `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`;
}

export function fmtAmount(n?: number | null, max = 6): string {
  if (n == null || !isFinite(n)) return '–';
  if (n >= 1000) return commas(n.toFixed(2));
  return String(Number(n.toFixed(max)));
}

export function fmtAge(ms?: number | null): string {
  if (ms == null) return '–';
  const h = ms / 3.6e6;
  if (h < 1) return `${Math.max(1, Math.round(ms / 6e4))} min`;
  if (h < 48) return `${Math.round(h)} h`;
  const d = h / 24;
  if (d < 90) return `${Math.round(d)} days`;
  if (d < 730) return `${Math.round(d / 30)} months`;
  return `${(d / 365).toFixed(1)} years`;
}
