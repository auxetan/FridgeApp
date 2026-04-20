import React from 'react';
import Svg, {
  G, Rect, Circle, Path, Line, Ellipse
} from 'react-native-svg';
import Animated, { SharedValue } from 'react-native-reanimated';

const AnimatedG = Animated.createAnimatedComponent(G);

interface MascotSVGProps {
  size?: number;
  // Animated values passed from MascotAnimated
  bodyTranslateY?: SharedValue<number>;
  bodyRotate?: SharedValue<number>;
  toqueRotate?: SharedValue<number>;
  pupilOffsetX?: SharedValue<number>;
  pupilOffsetY?: SharedValue<number>;
  eyelidOpacity?: SharedValue<number>;
  mouthY?: SharedValue<number>;
  cheekOpacity?: SharedValue<number>;
  star1Opacity?: SharedValue<number>;
  star2Opacity?: SharedValue<number>;
  star3Opacity?: SharedValue<number>;
  heartOpacity?: SharedValue<number>;
  heartScale?: SharedValue<number>;
  dot1Opacity?: SharedValue<number>;
  dot2Opacity?: SharedValue<number>;
  dot3Opacity?: SharedValue<number>;
  eyeStarMode?: boolean;
  mouthOMode?: boolean;
}

// Base dimensions for the SVG (scaled by size prop)
const BASE = 200;
const HEIGHT = 280;

export default function MascotSVG({ size = 150 }: MascotSVGProps) {
  const scale = size / BASE;
  const h = HEIGHT * scale;

  return (
    <Svg
      width={size}
      height={h}
      viewBox={`0 0 ${BASE} ${HEIGHT}`}
    >
      {/* Shadow */}
      <Ellipse cx={100} cy={272} rx={38} ry={6} fill="#94A3B8" opacity={0.25} />

      {/* Feet */}
      <Rect x={62} y={248} width={28} height={18} rx={9} fill="#60A5FA" />
      <Rect x={110} y={248} width={28} height={18} rx={9} fill="#60A5FA" />

      {/* Body */}
      <Rect x={30} y={80} width={140} height={170} rx={22} fill="#7DD3FC" />

      {/* Fridge line (separator) */}
      <Line x1={30} y1={175} x2={170} y2={175} stroke="#BAE6FD" strokeWidth={2.5} />

      {/* Handle */}
      <Rect x={74} y={100} width={52} height={14} rx={7} fill="#F0F9FF" />

      {/* Snowflake ❄ in lower compartment */}
      <Path
        d="M100,190 L100,215 M88,196 L112,209 M88,209 L112,196"
        stroke="#BAE6FD" strokeWidth={2.5} strokeLinecap="round"
      />
      <Circle cx={100} cy={190} r={3} fill="#BAE6FD" />
      <Circle cx={100} cy={215} r={3} fill="#BAE6FD" />
      <Circle cx={88} cy={196} r={3} fill="#BAE6FD" />
      <Circle cx={112} cy={196} r={3} fill="#BAE6FD" />
      <Circle cx={88} cy={209} r={3} fill="#BAE6FD" />
      <Circle cx={112} cy={209} r={3} fill="#BAE6FD" />

      {/* Toque base */}
      <Rect x={50} y={60} width={100} height={26} rx={8} fill="#FFFFFF" />

      {/* Toque bumps */}
      <Ellipse cx={72} cy={52} rx={18} ry={22} fill="#FFFFFF" />
      <Ellipse cx={100} cy={44} rx={22} ry={26} fill="#FFFFFF" />
      <Ellipse cx={128} cy={52} rx={18} ry={22} fill="#FFFFFF" />

      {/* Toque stripe */}
      <Rect x={50} y={68} width={100} height={8} rx={4} fill="#BFDBFE" />

      {/* Eyes — white */}
      <Circle cx={76} cy={120} r={17} fill="#FFFFFF" />
      <Circle cx={124} cy={120} r={17} fill="#FFFFFF" />

      {/* Pupils */}
      <Circle cx={78} cy={121} r={9} fill="#1E293B" />
      <Circle cx={126} cy={121} r={9} fill="#1E293B" />

      {/* Pupil shine */}
      <Circle cx={82} cy={117} r={3} fill="#FFFFFF" />
      <Circle cx={130} cy={117} r={3} fill="#FFFFFF" />

      {/* Eyelids (normally hidden) */}
      <Rect x={59} y={103} width={34} height={17} rx={8} fill="#7DD3FC" opacity={0} />
      <Rect x={107} y={103} width={34} height={17} rx={8} fill="#7DD3FC" opacity={0} />

      {/* Mouth — smile */}
      <Path
        d="M 82,148 Q 100,163 118,148"
        fill="none"
        stroke="#1E293B"
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Cheeks (normally hidden) */}
      <Circle cx={58} cy={138} r={10} fill="#FCA5A5" opacity={0} />
      <Circle cx={142} cy={138} r={10} fill="#FCA5A5" opacity={0} />
    </Svg>
  );
}
