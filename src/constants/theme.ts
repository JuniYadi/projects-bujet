import { Platform } from 'react-native';

export const Colors = {
  light: {
    primary: '#FF6B81',
    secondary: '#FF8A65',
    background: '#FFF8F2',
    surface: '#FFFFFF',
    accent: '#FFD54F',
    success: '#7ED957',
    danger: '#FF6B6B',
    text: '#2B2B2B',
    textSecondary: '#6F625B',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#FFE6EC',
    border: '#F2D8CE',
  },
  dark: {
    primary: '#FF8A9A',
    secondary: '#FFAB91',
    background: '#181210',
    surface: '#241B18',
    accent: '#FFD54F',
    success: '#9BE37A',
    danger: '#FF8A8A',
    text: '#FFF8F2',
    textSecondary: '#D8C6BC',
    backgroundElement: '#2D211D',
    backgroundSelected: '#4A2B33',
    border: '#4A3933',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 8,
  two: 12,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
  touchTarget: 48,
} as const;

export const Radius = {
  card: 26,
  button: 999,
  input: 20,
  sheet: 32,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
