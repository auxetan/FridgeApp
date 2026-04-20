import React, { useRef } from 'react';
import { Pressable, Animated, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, shadows } from '../../theme';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  tone?: 'default' | 'primary' | 'dark' | 'ghost';
  size?: number;
  style?: ViewStyle;
};

export const IconButton: React.FC<Props> = ({
  children,
  onPress,
  tone = 'default',
  size = 48,
  style,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const press = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();

  const bg = {
    default: colors.white,
    primary: colors.primary,
    dark: colors.ink,
    ghost: 'transparent',
  }[tone];

  const borderColor = tone === 'ghost' ? colors.cloud : 'transparent';

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => press(0.92)}
        onPressOut={() => press(1)}
        style={[
          styles.base,
          {
            width: size,
            height: size,
            backgroundColor: bg,
            borderWidth: tone === 'ghost' ? 1.5 : 0,
            borderColor,
          },
          tone !== 'ghost' && shadows.sm,
        ]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default IconButton;
