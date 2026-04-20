import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import { colors, radius, shadows, typography } from '../../theme';

type Props = {
  text: string;
  tail?: 'left' | 'right' | 'none';
};

export const SpeechBubble: React.FC<Props> = ({ text, tail = 'left' }) => {
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        speed: 14,
        bounciness: 10,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [text]);

  return (
    <Animated.View
      style={[
        styles.wrap,
        { opacity, transform: [{ scale }] },
      ]}
    >
      <View style={[styles.bubble, shadows.md]}>
        <Text style={styles.text}>{text}</Text>
      </View>
      {tail !== 'none' && (
        <View
          style={[
            styles.tail,
            tail === 'left' ? { left: 22 } : { right: 22 },
          ]}
        />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    marginTop: 8,
  },
  bubble: {
    backgroundColor: colors.white,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: radius.xl,
    maxWidth: 280,
  },
  text: {
    ...typography.bodyBold,
    color: colors.ink,
    textAlign: 'center',
  },
  tail: {
    position: 'absolute',
    bottom: -6,
    width: 18,
    height: 18,
    backgroundColor: colors.white,
    borderRadius: 4,
    transform: [{ rotate: '45deg' }],
  },
});

export default SpeechBubble;
