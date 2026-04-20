import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, {
  Path,
  Circle,
  Rect,
  Ellipse,
  LinearGradient,
  Stop,
  Defs,
  RadialGradient,
} from 'react-native-svg';
import { colors } from '../../theme';

export type MascotMood = 'idle' | 'happy' | 'excited' | 'sleeping' | 'thinking';

type Props = {
  size?: number;
  mood?: MascotMood;
};

/**
 * Chef Fridge — simplified cute fridge mascot.
 * Clean, readable silhouette with subtle bounce, blink, cheek pulse, and a floating heart.
 */
export const ChefFridge: React.FC<Props> = ({ size = 220, mood = 'idle' }) => {
  const bob = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(0)).current;
  const cheek = useRef(new Animated.Value(0)).current;
  const heart = useRef(new Animated.Value(0)).current;
  const hatWobble = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );

    const blinkLoop = () => {
      if (cancelled) return;
      Animated.sequence([
        Animated.delay(2800),
        Animated.timing(blink, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 0, duration: 80, useNativeDriver: true }),
        Animated.delay(140),
        Animated.timing(blink, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 0, duration: 80, useNativeDriver: true }),
      ]).start(() => { if (!cancelled) blinkLoop(); });
    };

    const cheekLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cheek, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(cheek, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    const heartLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2200),
        Animated.timing(heart, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(heart, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(800),
      ])
    );
    const hatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(hatWobble, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(hatWobble, { toValue: -1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );

    bobLoop.start();
    cheekLoop.start();
    heartLoop.start();
    hatLoop.start();
    blinkLoop();

    return () => {
      cancelled = true;
      bobLoop.stop();
      cheekLoop.stop();
      heartLoop.stop();
      hatLoop.stop();
    };
  }, []);

  // ── Interpolations ──
  const bodyY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const hatY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });
  const shadowScale = bob.interpolate({ inputRange: [0, 1], outputRange: [1, 0.82] });
  const shadowOpacity = bob.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.1] });
  const eyelidScale = blink.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const cheekOpacity = cheek.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const heartY = heart.interpolate({ inputRange: [0, 1], outputRange: [0, -60] });
  const heartOpacity = heart.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 1, 0] });
  const heartScale = heart.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.5, 1, 0.8] });
  const hatRotate = hatWobble.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Ground shadow — reacts to bob */}
      <Animated.View
        style={[
          styles.shadow,
          {
            width: size * 0.45,
            height: size * 0.06,
            bottom: size * 0.06,
            opacity: shadowOpacity,
            transform: [{ scaleX: shadowScale }],
          },
        ]}
      />

      {/* Body + face (single SVG, bobs together) */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateY: bodyY }] }]}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient id="bodyFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#F0F1F6" />
            </LinearGradient>
            <LinearGradient id="apron" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FF6A52" />
              <Stop offset="1" stopColor="#E63D1F" />
            </LinearGradient>
          </Defs>

          {/* Rounded body (single soft rectangle, no divider clutter) */}
          <Rect x="48" y="58" width="124" height="126" rx="34" fill="#E7E9F1" />
          <Rect x="50" y="60" width="120" height="122" rx="32" fill="url(#bodyFill)" />

          {/* Soft apron at bottom */}
          <Path
            d="M50 152 Q50 182 82 182 L138 182 Q170 182 170 152 Z"
            fill="url(#apron)"
          />
          {/* Apron pocket */}
          <Rect x="98" y="162" width="24" height="14" rx="4" fill={colors.primaryDark} opacity="0.35" />

          {/* Eyes — big, friendly, round */}
          <Circle cx="90" cy="100" r="8" fill="#0D0D12" />
          <Circle cx="130" cy="100" r="8" fill="#0D0D12" />
          {/* Eye shine */}
          <Circle cx="93" cy="97" r="2.6" fill="#FFFFFF" />
          <Circle cx="133" cy="97" r="2.6" fill="#FFFFFF" />

          {/* Cute smile */}
          <Path
            d="M96 124 Q110 136 124 124"
            stroke="#0D0D12"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Cheeks — pulsing blush */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: cheekOpacity, transform: [{ translateY: bodyY }] }]}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <RadialGradient id="blush" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#FF8B72" stopOpacity="0.85" />
              <Stop offset="1" stopColor="#FF8B72" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="78" cy="116" rx="11" ry="6" fill="url(#blush)" />
          <Ellipse cx="142" cy="116" rx="11" ry="6" fill="url(#blush)" />
        </Svg>
      </Animated.View>

      {/* Eyelids (blink) */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateY: bodyY }, { scaleY: eyelidScale }] }]}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Rect x="81" y="93" width="18" height="15" rx="6" fill="#F0F1F6" />
          <Rect x="121" y="93" width="18" height="15" rx="6" fill="#F0F1F6" />
        </Svg>
      </Animated.View>

      {/* Chef hat — clean 2-lobe silhouette, wobbles slightly */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateY: hatY }, { rotate: hatRotate }] }]}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient id="hatFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#ECECF2" />
            </LinearGradient>
          </Defs>
          {/* Hat band */}
          <Rect x="76" y="52" width="68" height="12" rx="6" fill="#E7E9F1" />
          {/* Hat puff — soft cloud shape */}
          <Path
            d="M78 52
               Q60 52 60 32
               Q60 14 82 14
               Q90 2 110 2
               Q130 2 138 14
               Q160 14 160 32
               Q160 52 142 52 Z"
            fill="url(#hatFill)"
            stroke="#DEDFE7"
            strokeWidth="1.5"
          />
        </Svg>
      </Animated.View>

      {/* Floating heart (rises, fades) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: heartOpacity,
            transform: [{ translateY: heartY }, { scale: heartScale }],
          },
        ]}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Path
            d="M158 60
               Q158 50 168 50
               Q175 50 175 58
               Q175 50 182 50
               Q192 50 192 60
               Q192 72 175 84
               Q158 72 158 60 Z"
            fill={colors.primary}
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    backgroundColor: 'rgba(13, 13, 18, 1)',
    borderRadius: 999,
  },
});

export default ChefFridge;
