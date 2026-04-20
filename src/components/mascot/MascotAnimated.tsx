import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withSequence,
  withTiming, withDelay, withSpring, Easing, cancelAnimation,
  runOnJS,
} from 'react-native-reanimated';
import Svg, { G, Rect, Circle, Path, Ellipse, Line } from 'react-native-svg';
import { MascotState, MASCOT_SIZES, MascotSize } from '../../types/mascot';

interface Props {
  state: MascotState;
  size?: MascotSize;
}

const BASE = 200;
const ASPECT = 280 / 200;

export default function MascotAnimated({ state, size = 'medium' }: Props) {
  const px = MASCOT_SIZES[size];
  const ph = px * ASPECT;

  // Animation values
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);
  const toqueRotate = useSharedValue(0);
  const eyelidOpacity = useSharedValue(0);
  const cheekOpacity = useSharedValue(0);
  const mouthCurve = useSharedValue(163); // Y control point of quadratic bezier: 163=smile, 148=neutral, 133=sad
  const scale = useSharedValue(1);
  const vibrateX = useSharedValue(0);

  const blink = () => {
    eyelidOpacity.value = withSequence(
      withTiming(1, { duration: 80 }),
      withTiming(0, { duration: 120 })
    );
  };

  const scheduleNextBlink = () => {
    const delay = 2500 + Math.random() * 1500;
    setTimeout(() => {
      blink();
      scheduleNextBlink();
    }, delay);
  };

  useEffect(() => {
    // Cancel running animations
    cancelAnimation(translateY);
    cancelAnimation(rotate);
    cancelAnimation(toqueRotate);
    cancelAnimation(vibrateX);
    cancelAnimation(scale);

    switch (state) {
      case 'idle': {
        mouthCurve.value = withTiming(163, { duration: 300 });
        cheekOpacity.value = withTiming(0, { duration: 300 });
        rotate.value = withRepeat(
          withSequence(
            withTiming(-2, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
            withTiming(2, { duration: 1000, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        );
        translateY.value = withTiming(0, { duration: 300 });
        scheduleNextBlink();
        break;
      }

      case 'happy': {
        mouthCurve.value = withTiming(178, { duration: 200 });
        cheekOpacity.value = withTiming(0.5, { duration: 250 });
        translateY.value = withSequence(
          withSpring(-18, { damping: 6, stiffness: 180 }),
          withSpring(0, { damping: 8, stiffness: 120 })
        );
        eyelidOpacity.value = 0;
        break;
      }

      case 'curious': {
        mouthCurve.value = withTiming(158, { duration: 300 });
        cheekOpacity.value = withTiming(0, { duration: 300 });
        rotate.value = withRepeat(
          withSequence(
            withTiming(8, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
            withTiming(-2, { duration: 1000, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        );
        translateY.value = withTiming(0, { duration: 300 });
        break;
      }

      case 'sad': {
        mouthCurve.value = withTiming(133, { duration: 300 });
        cheekOpacity.value = withTiming(0, { duration: 300 });
        rotate.value = withTiming(-8, { duration: 400 });
        translateY.value = withTiming(6, { duration: 400 });
        break;
      }

      case 'loading': {
        mouthCurve.value = withTiming(148, { duration: 200 });
        cheekOpacity.value = withTiming(0, { duration: 200 });
        toqueRotate.value = withRepeat(
          withTiming(360, { duration: 1200, easing: Easing.linear }),
          -1,
          false
        );
        vibrateX.value = withRepeat(
          withSequence(
            withTiming(1.5, { duration: 80 }),
            withTiming(-1.5, { duration: 80 })
          ),
          -1,
          true
        );
        // Rapid blink
        eyelidOpacity.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 80 }),
            withDelay(700, withTiming(0, { duration: 80 }))
          ),
          -1,
          false
        );
        break;
      }

      case 'celebration': {
        mouthCurve.value = withTiming(182, { duration: 200 });
        cheekOpacity.value = withTiming(0.7, { duration: 200 });
        translateY.value = withSequence(
          withSpring(-28, { damping: 5, stiffness: 200 }),
          withSpring(-14, { damping: 8, stiffness: 140 }),
          withSpring(0, { damping: 10, stiffness: 120 })
        );
        scale.value = withSequence(
          withTiming(1.08, { duration: 150 }),
          withTiming(1, { duration: 300 })
        );
        eyelidOpacity.value = 0;
        break;
      }
    }

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(rotate);
      cancelAnimation(toqueRotate);
      cancelAnimation(vibrateX);
      cancelAnimation(scale);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
      { translateX: vibrateX.value },
      { scale: scale.value },
    ],
  }));

  const toqueStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${toqueRotate.value}deg` },
    ],
  }));

  // Interpolate mouth Y from shared value
  // We'll embed SVG directly here for full control
  const svgW = px;
  const svgH = ph;
  const s = px / BASE;

  return (
    <View style={{ width: svgW, height: svgH }}>
      <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]}>
        <Svg width={svgW} height={svgH} viewBox={`0 0 ${BASE} 280`}>
          {/* Shadow */}
          <Ellipse cx={100} cy={272} rx={38} ry={6} fill="#94A3B8" opacity={0.22} />

          {/* Feet */}
          <Rect x={62} y={248} width={28} height={18} rx={9} fill="#60A5FA" />
          <Rect x={110} y={248} width={28} height={18} rx={9} fill="#60A5FA" />

          {/* Body */}
          <Rect x={30} y={80} width={140} height={170} rx={22} fill="#7DD3FC" />

          {/* Fridge divider */}
          <Line x1={30} y1={175} x2={170} y2={175} stroke="#BAE6FD" strokeWidth={2.5} />

          {/* Handle */}
          <Rect x={74} y={100} width={52} height={14} rx={7} fill="#F0F9FF" />

          {/* Snowflake */}
          <Path d="M100,190 L100,215 M88,196 L112,209 M88,209 L112,196"
            stroke="#BAE6FD" strokeWidth={2.5} strokeLinecap="round" />
          <Circle cx={100} cy={190} r={3} fill="#BAE6FD" />
          <Circle cx={100} cy={215} r={3} fill="#BAE6FD" />

          {/* Toque — group with rotation around top-center */}
          <G
            transform={state === 'loading' ? `rotate(${toqueRotate}, 100, 60)` : undefined}
            origin="100, 60"
          >
            <Rect x={50} y={60} width={100} height={26} rx={8} fill="#FFFFFF" />
            <Ellipse cx={72} cy={52} rx={18} ry={22} fill="#FFFFFF" />
            <Ellipse cx={100} cy={44} rx={22} ry={26} fill="#FFFFFF" />
            <Ellipse cx={128} cy={52} rx={18} ry={22} fill="#FFFFFF" />
            <Rect x={50} y={68} width={100} height={8} rx={4} fill="#BFDBFE" />
          </G>

          {/* Eye whites */}
          <Circle cx={76} cy={120} r={17} fill="#FFFFFF" />
          <Circle cx={124} cy={120} r={17} fill="#FFFFFF" />

          {/* Pupils */}
          <Circle
            cx={76 + (state === 'curious' ? 2 : state === 'sad' ? 0 : 0)}
            cy={120 + (state === 'sad' ? 2 : 0)}
            r={9}
            fill="#1E293B"
          />
          <Circle
            cx={124 + (state === 'curious' ? 2 : 0)}
            cy={120 + (state === 'sad' ? 2 : 0)}
            r={9}
            fill="#1E293B"
          />

          {/* Shine */}
          <Circle cx={80} cy={116} r={3} fill="#FFFFFF" />
          <Circle cx={128} cy={116} r={3} fill="#FFFFFF" />

          {/* Star eyes for celebration */}
          {state === 'celebration' && (
            <>
              <Path d="M76,112 L78,118 L84,118 L79,122 L81,128 L76,124 L71,128 L73,122 L68,118 L74,118 Z"
                fill="#FBBF24" />
              <Path d="M124,112 L126,118 L132,118 L127,122 L129,128 L124,124 L119,128 L121,122 L116,118 L122,118 Z"
                fill="#FBBF24" />
            </>
          )}

          {/* Eyelids */}
          <Rect x={59} y={104} width={34} height={16} rx={8} fill="#7DD3FC"
            opacity={state === 'loading' ? 1 : 0} />
          <Rect x={107} y={104} width={34} height={16} rx={8} fill="#7DD3FC"
            opacity={state === 'loading' ? 1 : 0} />

          {/* Mouth */}
          <Path
            d={
              state === 'sad'
                ? 'M 82,155 Q 100,143 118,155'
                : state === 'celebration' || state === 'happy'
                  ? 'M 80,148 Q 100,168 120,148'
                  : state === 'curious'
                    ? 'M 84,150 Q 100,158 116,150'
                    : state === 'loading'
                      ? 'M 84,150 L 116,150'
                      : 'M 82,148 Q 100,163 118,148'
            }
            fill="none"
            stroke="#1E293B"
            strokeWidth={3}
            strokeLinecap="round"
          />

          {/* Open mouth O for celebration */}
          {state === 'celebration' && (
            <Ellipse cx={100} cy={155} rx={12} ry={9} fill="#1E293B" />
          )}

          {/* Cheeks */}
          <Circle cx={58} cy={136} r={11} fill="#FCA5A5"
            opacity={state === 'happy' || state === 'celebration' ? 0.5 : 0} />
          <Circle cx={142} cy={136} r={11} fill="#FCA5A5"
            opacity={state === 'happy' || state === 'celebration' ? 0.5 : 0} />

          {/* Stars for celebration */}
          {state === 'celebration' && (
            <>
              <Path d="M 28,60 L 31,68 L 39,68 L 33,73 L 35,81 L 28,76 L 21,81 L 23,73 L 17,68 L 25,68 Z"
                fill="#FBBF24" opacity={0.9} />
              <Path d="M 172,60 L 175,68 L 183,68 L 177,73 L 179,81 L 172,76 L 165,81 L 167,73 L 161,68 L 169,68 Z"
                fill="#FBBF24" opacity={0.9} />
              <Path d="M 100,12 L 102,18 L 108,18 L 103,22 L 105,28 L 100,24 L 95,28 L 97,22 L 92,18 L 98,18 Z"
                fill="#EF4444" opacity={0.9} />
            </>
          )}

          {/* Loading dots */}
          {state === 'loading' && (
            <>
              <Circle cx={88} cy={168} r={5} fill="#64748B" opacity={0.9} />
              <Circle cx={100} cy={168} r={5} fill="#64748B" opacity={0.9} />
              <Circle cx={112} cy={168} r={5} fill="#64748B" opacity={0.9} />
            </>
          )}

          {/* Curious eyebrow */}
          {state === 'curious' && (
            <Path
              d="M 114,104 Q 126,98 138,104"
              fill="none"
              stroke="#1E293B"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}
