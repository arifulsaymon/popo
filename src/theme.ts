import { TextStyle } from 'react-native';

export const colors = {
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  surfaceMuted: '#ECECF1',
  ink: '#16151A',
  inkSoft: '#6B6B78',
  line: '#E4E4EB',
  accent: '#7C5CFF',
  accentSoft: '#EFEAFF',
  hero: '#C4A1FF',
  mint: '#CFF5A0',
  mintInk: '#14532D',
  riskLow: '#1F9D55',
  riskMedium: '#D99A00',
  riskHigh: '#E5484D',
  white: '#FFFFFF',
};

export const radius = { sm: 12, md: 18, lg: 28, xl: 36, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, huge: 32 };

export const type: Record<string, TextStyle> = {
  display: { fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -1.2 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  button: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
};
