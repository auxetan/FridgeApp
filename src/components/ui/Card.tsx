import React from 'react';
import { View, StyleSheet, ViewStyle, ViewProps } from 'react-native';
import { colors, radius, shadows } from '../../theme';

type Props = ViewProps & {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  elevated?: boolean;
  bordered?: boolean;
  tone?: 'default' | 'primary' | 'accent' | 'dark';
};

export const Card: React.FC<Props> = ({
  children,
  style,
  padding = 20,
  elevated = true,
  bordered = false,
  tone = 'default',
  ...rest
}) => {
  const bg =
    tone === 'primary'
      ? colors.primary
      : tone === 'accent'
      ? colors.accent
      : tone === 'dark'
      ? colors.ink
      : colors.white;

  return (
    <View
      {...rest}
      style={[
        styles.base,
        { backgroundColor: bg, padding },
        bordered && { borderWidth: 1.5, borderColor: colors.cloud },
        elevated && shadows.md,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.xl,
  },
});

export default Card;
