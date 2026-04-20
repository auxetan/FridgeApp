import { Platform } from 'react-native';

const shadow = (elevation: number, color = '#000000') => {
  if (Platform.OS === 'ios') {
    return {
      shadowColor: color,
      shadowOffset: { width: 0, height: elevation * 0.5 },
      shadowOpacity: 0.08 + elevation * 0.02,
      shadowRadius: elevation * 1.5,
    };
  }
  return { elevation };
};

export const Shadows = {
  none: {},
  sm: shadow(2),
  md: shadow(4),
  lg: shadow(8),
  xl: shadow(12),
  card: shadow(3),
  modal: shadow(16),
};
