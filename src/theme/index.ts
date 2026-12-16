import { StyleSheet } from 'react-native';

export const colors = {
  background: '#0D0D0D',
  surface: '#1C1C1E',
  border: '#38383C',
  primary: '#285FC6',
  accent: '#90B9FF',
  danger: '#FF8989',
  text: '#FFFFFF',
  muted: '#B6B6BF',
};

export const spacing = { xs: 8, sm: 12, md: 16, lg: 20, xl: 24 };
export const radius = { sm: 12, md: 18 };

export const typography = StyleSheet.create({
  brand: { color: colors.accent, fontWeight: '900', letterSpacing: 3 },
  title: { color: colors.text, fontWeight: '900', fontSize: 32 },
  heading: { color: colors.text, fontSize: 24, fontWeight: '800' },
  label: { color: colors.text, fontSize: 17, fontWeight: '700' },
  detail: { color: colors.muted, fontSize: 16 },
});
