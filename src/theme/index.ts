/**
 * FridgeApp Design System
 * Bold · Rounded · Modern · Minimalist
 */

export const colors = {
  // Primary — warm coral (signature color, bold and appetite-inviting)
  primary: '#FF5B3E',
  primaryDark: '#E63D1F',
  primaryLight: '#FFE4DD',

  // Accent — fresh mint (for success, freshness)
  accent: '#00D4A8',
  accentDark: '#00A884',
  accentLight: '#D6F9F0',

  // Warning — sunshine yellow (for expiring items)
  warning: '#FFB800',
  warningLight: '#FFF4D6',
  warningInk: '#8A6200',

  // Danger — deep red (for expired items)
  danger: '#FF3B5C',
  dangerLight: '#FFE0E5',

  // Neutrals — warm, bold
  ink: '#0D0D12',          // near-black, used for bold text
  charcoal: '#1F1F2A',
  graphite: '#3C3C4A',
  slate: '#6B6B7B',
  mist: '#9EA0AE',
  cloud: '#D5D7E0',
  paper: '#F4F5F9',
  snow: '#FAFBFD',
  white: '#FFFFFF',

  // Overlays
  shadow: 'rgba(13, 13, 18, 0.08)',
  shadowStrong: 'rgba(13, 13, 18, 0.18)',
  overlay: 'rgba(13, 13, 18, 0.55)',
};

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  xxl: 36,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const typography = {
  display: {
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900' as const,
    letterSpacing: -1.2,
  },
  h1: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900' as const,
    letterSpacing: -0.8,
  },
  h2: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
  },
  h3: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800' as const,
    letterSpacing: -0.3,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  bodyBold: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as const,
  },
  tiny: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700' as const,
    letterSpacing: 0.6,
  },
};

export const shadows = {
  sm: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 5,
  },
  lg: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },
  colored: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 8,
  }),
};

export const darkColors: typeof colors = {
  primary: '#FF6A50',
  primaryDark: '#FF5B3E',
  primaryLight: '#3D1A14',
  accent: '#00D4A8',
  accentDark: '#00A884',
  accentLight: '#0A2420',
  warning: '#FFD60A',
  warningLight: '#2A2000',
  warningInk: '#1A1200',
  danger: '#FF453A',
  dangerLight: '#2D0A0A',
  ink: '#F5F5F7',
  charcoal: '#E5E5EA',
  graphite: '#AEAEB2',
  slate: '#8E8E93',
  mist: '#636366',
  cloud: '#3A3A3C',
  paper: '#1C1C1E',
  snow: '#0D0D0D',
  white: '#2C2C2E',
  shadow: 'rgba(0,0,0,0.6)',
  shadowStrong: 'rgba(0,0,0,0.8)',
  overlay: 'rgba(0,0,0,0.85)',
};

export const theme = { colors, radius, spacing, typography, shadows };
export type Theme = typeof theme;
