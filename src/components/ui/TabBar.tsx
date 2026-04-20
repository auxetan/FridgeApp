import React, { useRef, useEffect } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Animated,
  Text,
  Easing,
} from 'react-native';
import { colors, radius, shadows } from '../../theme';
import { useColors } from '../../theme/useColors';
import {
  HomeIcon,
  FridgeIcon,
  ChefHatIcon,
  UserIcon,
  PlusIcon,
} from '../icons';

export type TabKey = 'home' | 'fridge' | 'recipes' | 'profile';

type Tab = {
  key: TabKey;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
};

const TABS: Tab[] = [
  { key: 'home', label: 'Accueil', Icon: HomeIcon },
  { key: 'fridge', label: 'Frigo', Icon: FridgeIcon },
  { key: 'recipes', label: 'Recettes', Icon: ChefHatIcon },
  { key: 'profile', label: 'Profil', Icon: UserIcon },
];

type Props = {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  onCenterPress?: () => void;
};

export const TabBar: React.FC<Props> = ({ active, onChange, onCenterPress }) => {
  const themeColors = useColors();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={[styles.bar, shadows.lg, { backgroundColor: themeColors.white }]}>
        {TABS.slice(0, 2).map((t) => (
          <TabItem
            key={t.key}
            tab={t}
            active={active === t.key}
            onPress={() => onChange(t.key)}
          />
        ))}

        {/* Centered FAB */}
        <View style={styles.fabSpace}>
          <FabButton onPress={onCenterPress} />
        </View>

        {TABS.slice(2).map((t) => (
          <TabItem
            key={t.key}
            tab={t}
            active={active === t.key}
            onPress={() => onChange(t.key)}
          />
        ))}
      </View>
    </View>
  );
};

const TabItem: React.FC<{
  tab: Tab;
  active: boolean;
  onPress: () => void;
}> = ({ tab, active, onPress }) => {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: active ? 1 : 0,
      useNativeDriver: false,
      speed: 16,
      bounciness: 10,
    }).start();
  }, [active]);

  const indicatorScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });
  const indicatorOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const labelOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const iconTranslate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  const themeColors = useColors();
  const color = active ? themeColors.primary : themeColors.mist;

  return (
    <Pressable onPress={onPress} style={styles.tabBtn}>
      <Animated.View
        style={[
          styles.indicator,
          {
            opacity: indicatorOpacity,
            transform: [{ scale: indicatorScale }],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ translateY: iconTranslate }] }}>
        <tab.Icon size={24} color={color} strokeWidth={2.4} />
      </Animated.View>
      <Animated.Text
        style={[
          styles.tabLabel,
          { color, opacity: labelOpacity },
        ]}
      >
        {tab.label}
      </Animated.Text>
    </Pressable>
  );
};

const FabButton: React.FC<{ onPress?: () => void }> = ({ onPress }) => {
  const themeColors = useColors();
  const scale = useRef(new Animated.Value(1)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(rotate, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(rotate, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const rotateInterp = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-6deg', '6deg'],
  });

  const press = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 40,
      bounciness: 10,
    }).start();

  return (
    <Animated.View
      style={{
        transform: [{ scale }, { rotate: rotateInterp }],
      }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => press(0.9)}
        onPressOut={() => press(1)}
        style={[styles.fab, shadows.colored(colors.primary), { borderColor: themeColors.white }]}
      >
        <PlusIcon size={28} color="#FFFFFF" strokeWidth={3} />
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: radius.xxl,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: '100%',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: -0.1,
  },
  indicator: {
    position: 'absolute',
    top: 4,
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  fabSpace: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 62,
    height: 62,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    borderWidth: 4,
    borderColor: colors.white,
  },
});

export default TabBar;
