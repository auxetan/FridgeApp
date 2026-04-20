import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Colors } from '../../styles/colors';
import { BorderRadius } from '../../styles/spacing';

interface Props {
  progress: number; // 0 to 1
  color?: string;
  height?: number;
  style?: ViewStyle;
  indeterminate?: boolean;
}

export default function ProgressBar({
  progress, color = Colors.primary, height = 6, style, indeterminate,
}: Props) {
  const width = useSharedValue(0);
  const translateX = useSharedValue(-200);

  useEffect(() => {
    if (indeterminate) {
      // Sliding animation for indeterminate
      translateX.value = withTiming(400, { duration: 1200 });
    } else {
      width.value = withTiming(Math.min(Math.max(progress, 0), 1), { duration: 500 });
    }
  }, [progress, indeterminate, width, translateX]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${width.value * 100}%`,
  }));

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }, style]}>
      {indeterminate ? (
        <Animated.View
          style={[styles.bar, { height, backgroundColor: color, width: '40%', borderRadius: height / 2 }]}
        />
      ) : (
        <Animated.View
          style={[styles.bar, { height, backgroundColor: color, borderRadius: height / 2 }, barStyle]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: Colors.border,
    overflow: 'hidden',
    width: '100%',
  },
  bar: {},
});
