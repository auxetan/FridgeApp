import React from 'react';
import { Pressable, Text, View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  tone?: 'default' | 'primary' | 'accent' | 'warning' | 'danger' | 'dark';
  style?: ViewStyle;
};

export const Chip: React.FC<Props> = ({
  label,
  selected,
  onPress,
  icon,
  tone = 'default',
  style,
}) => {
  const palette = {
    default: {
      bg: selected ? colors.ink : colors.paper,
      fg: selected ? colors.white : colors.ink,
      border: selected ? colors.ink : colors.cloud,
    },
    primary: {
      bg: selected ? colors.primary : colors.primaryLight,
      fg: selected ? colors.white : colors.primaryDark,
      border: 'transparent',
    },
    accent: {
      bg: selected ? colors.accent : colors.accentLight,
      fg: selected ? colors.white : colors.accentDark,
      border: 'transparent',
    },
    warning: {
      bg: colors.warningLight,
      fg: colors.warningInk,
      border: 'transparent',
    },
    danger: {
      bg: colors.dangerLight,
      fg: colors.danger,
      border: 'transparent',
    },
    dark: {
      bg: colors.ink,
      fg: colors.white,
      border: 'transparent',
    },
  }[tone];

  const content = (
    <View
      style={[
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: 1.5,
        },
        style,
      ]}
    >
      {icon ? <View style={{ marginRight: 6 }}>{icon}</View> : null}
      <Text style={[styles.label, { color: palette.fg }]}>{label}</Text>
    </View>
  );

  if (onPress) {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }
  return content;
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
});

export default Chip;
