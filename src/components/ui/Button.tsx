import React, { useRef } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
  Animated,
} from 'react-native';
import { radius, spacing, typography, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';

type Variant = 'primary' | 'secondary' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export const Button: React.FC<Props> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  fullWidth = true,
  disabled,
  style,
}) => {
  const colors = useColors();
  const scale = useRef(new Animated.Value(1)).current;

  const press = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();

  const bg: Record<Variant, string> = {
    primary: colors.primary,
    secondary: colors.primaryLight,
    ghost: 'transparent',
    dark: colors.ink,
  };
  // primary/dark buttons always use pure white text regardless of theme,
  // because the background (coral / near-black) is constant.
  const fg: Record<Variant, string> = {
    primary: '#FFFFFF',
    secondary: colors.primary,
    ghost: colors.ink,
    dark: colors.snow,
  };
  const borderColor: Record<Variant, string> = {
    primary: 'transparent',
    secondary: 'transparent',
    ghost: colors.cloud,
    dark: 'transparent',
  };

  const padV: Record<Size, number> = { sm: 10, md: 14, lg: 18 };
  const padH: Record<Size, number> = { sm: 16, md: 20, lg: 24 };
  const fontSize: Record<Size, number> = { sm: 14, md: 16, lg: 17 };

  const colored =
    variant === 'primary'
      ? shadows.colored(colors.primary)
      : variant === 'dark'
      ? shadows.colored(colors.ink)
      : shadows.sm;

  return (
    <Animated.View
      style={[
        fullWidth ? { width: '100%' } : undefined,
        { transform: [{ scale }] },
        disabled ? { opacity: 0.5 } : undefined,
        style,
      ]}
    >
      <Pressable
        onPressIn={() => press(0.97)}
        onPressOut={() => press(1)}
        onPress={onPress}
        disabled={disabled}
        style={[
          styles.base,
          {
            backgroundColor: bg[variant],
            borderColor: borderColor[variant],
            borderWidth: variant === 'ghost' ? 1.5 : 0,
            paddingVertical: padV[size],
            paddingHorizontal: padH[size],
          },
          colored,
        ]}
      >
        {icon ? <View style={{ marginRight: 10 }}>{icon}</View> : null}
        <Text
          style={[
            styles.label,
            { color: fg[variant], fontSize: fontSize[size] },
          ]}
        >
          {label}
        </Text>
        {iconRight ? <View style={{ marginLeft: 10 }}>{iconRight}</View> : null}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '800',
    letterSpacing: -0.2,
  },
});

export default Button;
