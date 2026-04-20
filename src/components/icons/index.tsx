import React from 'react';
import Svg, { Path, Circle, Rect, Line, Polyline, G } from 'react-native-svg';

export type IconProps = {
  size?: number;
  color?: string;
  strokeWidth?: number;
};

const baseProps = (size: number = 24) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none' as const,
});

const p = (color: string = '#0D0D12', strokeWidth: number = 2.2) => ({
  stroke: color,
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const HomeIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M3 11.5 12 4l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-4V15h-7v6.5h-4A1.5 1.5 0 0 1 3 20v-8.5Z" {...p(color, strokeWidth)} />
  </Svg>
);

export const FridgeIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Rect x="5" y="2.5" width="14" height="19" rx="3" {...p(color, strokeWidth)} />
    <Line x1="5" y1="10" x2="19" y2="10" {...p(color, strokeWidth)} />
    <Line x1="8" y1="6" x2="8" y2="7.5" {...p(color, strokeWidth)} />
    <Line x1="8" y1="13" x2="8" y2="15" {...p(color, strokeWidth)} />
  </Svg>
);

export const ChefHatIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M6 13.5c-1.8 0-3-1.4-3-3s1.2-3 3-3c.4-2 2.1-3.5 4.3-3.5 1.2 0 2.3.5 3.1 1.3.7-.8 1.8-1.3 3-1.3 2.2 0 3.9 1.5 4.3 3.5 1.8 0 3 1.4 3 3s-1.2 3-3 3" {...p(color, strokeWidth)} />
    <Path d="M6 13.5h12v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5Z" {...p(color, strokeWidth)} />
    <Line x1="9.5" y1="16" x2="9.5" y2="18.5" {...p(color, strokeWidth)} />
    <Line x1="14.5" y1="16" x2="14.5" y2="18.5" {...p(color, strokeWidth)} />
  </Svg>
);

export const UserIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Circle cx="12" cy="8" r="4" {...p(color, strokeWidth)} />
    <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" {...p(color, strokeWidth)} />
  </Svg>
);

export const PlusIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Line x1="12" y1="5" x2="12" y2="19" {...p(color, strokeWidth)} />
    <Line x1="5" y1="12" x2="19" y2="12" {...p(color, strokeWidth)} />
  </Svg>
);

export const SearchIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Circle cx="11" cy="11" r="7" {...p(color, strokeWidth)} />
    <Line x1="16.5" y1="16.5" x2="21" y2="21" {...p(color, strokeWidth)} />
  </Svg>
);

export const CameraIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2l1.5-2h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-9Z" {...p(color, strokeWidth)} />
    <Circle cx="12" cy="13" r="3.5" {...p(color, strokeWidth)} />
  </Svg>
);

export const ClockIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Circle cx="12" cy="12" r="9" {...p(color, strokeWidth)} />
    <Polyline points="12 7 12 12 15.5 14" {...p(color, strokeWidth)} />
  </Svg>
);

export const HeartIcon = ({ size, color, strokeWidth, filled }: IconProps & { filled?: boolean }) => (
  <Svg {...baseProps(size)}>
    <Path
      d="M12 20.5s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.2-7.5 10.2Z"
      stroke={color || '#0D0D12'}
      strokeWidth={strokeWidth || 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={filled ? color || '#FF3B5C' : 'none'}
    />
  </Svg>
);

export const SparkleIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" {...p(color, strokeWidth)} />
  </Svg>
);

export const BoltIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" {...p(color, strokeWidth)} />
  </Svg>
);

export const CheckIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Polyline points="4 12.5 10 18 20 6" {...p(color, strokeWidth)} />
  </Svg>
);

export const CloseIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Line x1="6" y1="6" x2="18" y2="18" {...p(color, strokeWidth)} />
    <Line x1="18" y1="6" x2="6" y2="18" {...p(color, strokeWidth)} />
  </Svg>
);

export const ChevronRightIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Polyline points="9 5 16 12 9 19" {...p(color, strokeWidth)} />
  </Svg>
);

export const ChevronLeftIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Polyline points="15 5 8 12 15 19" {...p(color, strokeWidth)} />
  </Svg>
);

export const FlameIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M12 3s4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 1-3s-3 2-3 6a6 6 0 0 0 12 0c0-5-6-11-6-11Z" {...p(color, strokeWidth)} />
  </Svg>
);

export const LeafIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M20 4S9 4 6 10c-2 4 0 8 2 9 1-4 4-8 9-10" {...p(color, strokeWidth)} />
    <Path d="M20 4c0 7-3 12-9 14" {...p(color, strokeWidth)} />
  </Svg>
);

export const BasketIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M4 9h16l-1.5 10a2 2 0 0 1-2 1.8H7.5a2 2 0 0 1-2-1.8L4 9Z" {...p(color, strokeWidth)} />
    <Path d="M8 9 12 3l4 6" {...p(color, strokeWidth)} />
    <Line x1="10" y1="13" x2="10" y2="17" {...p(color, strokeWidth)} />
    <Line x1="14" y1="13" x2="14" y2="17" {...p(color, strokeWidth)} />
  </Svg>
);

export const SettingsIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Circle cx="12" cy="12" r="3" {...p(color, strokeWidth)} />
    <Path d="M19.4 14.5a1.7 1.7 0 0 0 .4 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.4 1.7 1.7 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .4-1.9 1.7 1.7 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.4-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.4H10a1.7 1.7 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.4 1.9V10a1.7 1.7 0 0 0 1.5 1H20a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" {...p(color, strokeWidth)} />
  </Svg>
);

export const TrashIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Polyline points="3 6 5 6 21 6" {...p(color, strokeWidth)} />
    <Path d="M19 6v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" {...p(color, strokeWidth)} />
    <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" {...p(color, strokeWidth)} />
    <Line x1="10" y1="11" x2="10" y2="17" {...p(color, strokeWidth)} />
    <Line x1="14" y1="11" x2="14" y2="17" {...p(color, strokeWidth)} />
  </Svg>
);

export const StarIcon = ({ size, color, strokeWidth, filled }: IconProps & { filled?: boolean }) => (
  <Svg {...baseProps(size)}>
    <Path
      d="M12 3.5 14.6 9l6 .9-4.3 4.2 1 6-5.3-2.8L6.7 20l1-6-4.3-4.2 6-.9L12 3.5Z"
      stroke={color || '#0D0D12'}
      strokeWidth={strokeWidth || 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={filled ? color || '#FFB800' : 'none'}
    />
  </Svg>
);

export const BellIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" {...p(color, strokeWidth)} />
    <Path d="M10 19a2 2 0 0 0 4 0" {...p(color, strokeWidth)} />
  </Svg>
);

export const GridIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Rect x="3.5" y="3.5" width="7" height="7" rx="2" {...p(color, strokeWidth)} />
    <Rect x="13.5" y="3.5" width="7" height="7" rx="2" {...p(color, strokeWidth)} />
    <Rect x="3.5" y="13.5" width="7" height="7" rx="2" {...p(color, strokeWidth)} />
    <Rect x="13.5" y="13.5" width="7" height="7" rx="2" {...p(color, strokeWidth)} />
  </Svg>
);

export const ArrowRightIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Line x1="4" y1="12" x2="19" y2="12" {...p(color, strokeWidth)} />
    <Polyline points="13 6 19 12 13 18" {...p(color, strokeWidth)} />
  </Svg>
);

export const FilterIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M3.5 5h17l-6.5 8v6l-4-2v-4L3.5 5Z" {...p(color, strokeWidth)} />
  </Svg>
);

// Ingredient mini-icons — abstract, SVG only, no emoji
export const CarrotGlyph = ({ size = 28, color = '#FF5B3E' }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M7 17 17 7" stroke={color} strokeWidth="3" strokeLinecap="round" />
    <Path d="M6.5 17.5c-1.5-1.5-1.5-4 0-5.5l5.5-5.5c1.5-1.5 4-1.5 5.5 0s1.5 4 0 5.5l-5.5 5.5c-1.5 1.5-4 1.5-5.5 0Z" fill={color} opacity="0.18" />
    <Path d="M14 4l2 2M17 3l2 2M16 6l3 1" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export const EggGlyph = ({ size = 28, color = '#FFB800' }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M12 3c-4 0-7 5-7 10a7 7 0 1 0 14 0c0-5-3-10-7-10Z" fill={color} opacity="0.2" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
  </Svg>
);

export const MilkGlyph = ({ size = 28, color = '#00D4A8' }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M8 3h8l1.5 3v14a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V6L8 3Z" fill={color} opacity="0.15" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
    <Line x1="7" y1="10" x2="17" y2="10" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </Svg>
);

export const TomatoGlyph = ({ size = 28, color = '#FF3B5C' }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Circle cx="12" cy="14" r="7" fill={color} opacity="0.2" stroke={color} strokeWidth="2.2" />
    <Path d="M9 7l3 1 3-1M12 8V5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const BreadGlyph = ({ size = 28, color = '#FF9A3C' }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M4 10c0-3 4-5 8-5s8 2 8 5c0 1.5-1 2-2 2v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5c-1 0-2-.5-2-2Z" fill={color} opacity="0.2" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
    <Line x1="9" y1="13" x2="9" y2="17" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Line x1="15" y1="13" x2="15" y2="17" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export const CheeseGlyph = ({ size = 28, color = '#FFB800' }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Path d="M3 14 14 5l7 3v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3Z" fill={color} opacity="0.2" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
    <Circle cx="9" cy="14" r="1.2" fill={color} />
    <Circle cx="14" cy="16" r="1.2" fill={color} />
    <Circle cx="17" cy="12" r="1" fill={color} />
  </Svg>
);

// ── Time/flow icons ─────────────────────────────────────────────────────
// Casserole avec vapeur — pour "Posé / 30-60 min".
export const PotIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    {/* Steam */}
    <Path d="M9 3c0 1-1 1.5-1 2.5s1 1.5 1 2.5" {...p(color, strokeWidth)} />
    <Path d="M12 2c0 1-1 1.5-1 2.5s1 1.5 1 2.5" {...p(color, strokeWidth)} />
    <Path d="M15 3c0 1-1 1.5-1 2.5s1 1.5 1 2.5" {...p(color, strokeWidth)} />
    {/* Lid line */}
    <Line x1="3" y1="10" x2="21" y2="10" {...p(color, strokeWidth)} />
    {/* Body */}
    <Path d="M5 10h14v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8Z" {...p(color, strokeWidth)} />
    {/* Handles */}
    <Line x1="3" y1="13" x2="5" y2="13" {...p(color, strokeWidth)} />
    <Line x1="19" y1="13" x2="21" y2="13" {...p(color, strokeWidth)} />
  </Svg>
);

// Sablier — pour "Prends ton temps / 1h+".
export const HourglassIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Line x1="5" y1="3" x2="19" y2="3" {...p(color, strokeWidth)} />
    <Line x1="5" y1="21" x2="19" y2="21" {...p(color, strokeWidth)} />
    <Path d="M6 3c0 5 6 7 6 9s-6 4-6 9" {...p(color, strokeWidth)} />
    <Path d="M18 3c0 5-6 7-6 9s6 4 6 9" {...p(color, strokeWidth)} />
  </Svg>
);

// Cercle barré — pour "Pas touche".
export const NoEntryIcon = ({ size, color, strokeWidth }: IconProps) => (
  <Svg {...baseProps(size)}>
    <Circle cx="12" cy="12" r="9" {...p(color, strokeWidth)} />
    <Line x1="5.6" y1="5.6" x2="18.4" y2="18.4" {...p(color, strokeWidth)} />
  </Svg>
);
