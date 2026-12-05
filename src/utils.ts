export const shortAddress = (a?: string | null, n = 4) =>
  a ? `${a.slice(0, n)}…${a.slice(-n)}` : '';
