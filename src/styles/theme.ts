import { Colors } from './colors';
import { Typography } from './typography';
import { Spacing, BorderRadius } from './spacing';
import { Shadows } from './shadows';

export const Theme = {
  colors: Colors,
  typography: Typography,
  spacing: Spacing,
  borderRadius: BorderRadius,
  shadows: Shadows,
};

export type ThemeType = typeof Theme;
