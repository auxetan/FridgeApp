import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../styles/colors';
import { Typography } from '../../styles/typography';
import { Spacing, BorderRadius } from '../../styles/spacing';

type Color = 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'gray';

interface Props {
  label: string;
  color?: Color;
  style?: ViewStyle;
}

const BG: Record<Color, string> = {
  blue: Colors.primaryLight,
  green: Colors.greenLight,
  yellow: Colors.yellowLight,
  red: Colors.redLight,
  purple: Colors.purpleLight,
  gray: Colors.borderLight,
};

const TEXT: Record<Color, string> = {
  blue: Colors.primary,
  green: Colors.green,
  yellow: '#92400E',
  red: Colors.red,
  purple: Colors.purple,
  gray: Colors.textSecondary,
};

export default function Badge({ label, color = 'blue', style }: Props) {
  return (
    <View style={[styles.badge, { backgroundColor: BG[color] }, style]}>
      <Text style={[styles.text, { color: TEXT[color] }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
  },
  text: {
    ...Typography.label,
    fontSize: 10,
  },
});
