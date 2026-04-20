import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polygon, Circle } from 'react-native-svg';
import { RecipeData } from '../context/AppContext';
import { getIngredientEmoji } from '../utils/ingredientIcon';
import { colors, radius, shadows } from '../theme';

// Deterministic hash (multiply-31) so the same recipe id always yields the
// same variant + layout — stable across reopens.
const hashString = (s: string): number => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

// Seeded PRNG (linear congruential) for secondary layout choices.
const prng = (seed: number) => {
  let s = seed || 1;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
};

// Gather distinct emojis from ingredients (+ title fallback) with kitchen pads.
function collectEmojis(recipe: RecipeData, n = 6): string[] {
  const sources = recipe.matchIngredients.length > 0
    ? recipe.matchIngredients
    : [recipe.title, recipe.subtitle];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const name of sources) {
    const e = getIngredientEmoji(name, 'autre');
    if (!seen.has(e)) { seen.add(e); out.push(e); }
    if (out.length >= n) break;
  }
  const pads = ['🍳', '🌿', '🧂', '🥄', '🍋', '🧄'];
  for (const p of pads) {
    if (out.length >= n) break;
    if (!seen.has(p)) { seen.add(p); out.push(p); }
  }
  return out;
}

// ── V7 — PATTERN GRID ────────────────────────────────────────────────────
const PatternGrid: React.FC<{ emojis: string[]; height: number; seed: number }> = ({ emojis, height, seed }) => {
  const rnd = prng(seed + 7);
  const hero = emojis[0];
  const cols = 5;
  const rows = 4;
  const cellSize = height / rows;
  const total = cols * rows;
  const tiles = Array.from({ length: total }, (_, i) => emojis[i % emojis.length]);

  const badgeSize = height * 0.52;
  const ringSize = badgeSize + 18;
  const tilt = -4 + (rnd() - 0.5) * 8;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.accent, overflow: 'hidden' }]}>
      <View style={styles.gridWrap}>
        {tiles.map((e, i) => (
          <View
            key={i}
            style={{
              width: cellSize,
              height: cellSize,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 0.3,
            }}
          >
            <Text style={{ fontSize: cellSize * 0.52, lineHeight: cellSize }}>{e}</Text>
          </View>
        ))}
      </View>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
      >
        <View
          style={{
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderWidth: 2,
            borderColor: '#FFFFFF',
            borderStyle: 'dashed',
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: `${tilt}deg` }],
          }}
        >
          <View
            style={[
              {
                width: badgeSize,
                height: badgeSize,
                borderRadius: badgeSize / 2,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              },
              shadows.md,
            ]}
          >
            <Text style={{ fontSize: badgeSize * 0.58, lineHeight: badgeSize }}>{hero}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// ── V8 — MEMPHIS / BAUHAUS ───────────────────────────────────────────────
const Memphis: React.FC<{ emojis: string[]; height: number; seed: number }> = ({ emojis, height, seed }) => {
  const rnd = prng(seed + 8);
  const hero = emojis[0];
  const sats = [emojis[1], emojis[2], emojis[3]].filter(Boolean) as string[];
  const scale = height / 160;

  const circleSize = 180 * scale;
  const triSize = 120 * scale;
  const squareSize = 70 * scale;
  const heroSize = 72 * scale;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFE8D6', overflow: 'hidden' }]}>
      {/* Coral circle top-right */}
      <View
        style={{
          position: 'absolute',
          top: -40 * scale,
          right: -40 * scale,
          width: circleSize,
          height: circleSize,
          borderRadius: circleSize / 2,
          backgroundColor: colors.primary,
          opacity: 0.9,
        }}
      />

      {/* Mint triangle bottom-left */}
      <View
        style={{
          position: 'absolute',
          bottom: 10 * scale,
          left: 8 * scale,
          width: triSize,
          height: triSize,
          transform: [{ rotate: '-20deg' }],
        }}
      >
        <Svg width={triSize} height={triSize} viewBox="0 0 100 100">
          <Polygon points="50,6 94,92 6,92" fill={colors.accent} />
        </Svg>
      </View>

      {/* Yellow rounded square bottom-right */}
      <View
        style={{
          position: 'absolute',
          bottom: 14 * scale,
          right: 16 * scale,
          width: squareSize,
          height: squareSize,
          borderRadius: radius.md,
          backgroundColor: colors.warning,
          transform: [{ rotate: '15deg' }],
        }}
      />

      {/* Ink dot middle-left */}
      <View
        style={{
          position: 'absolute',
          top: '52%',
          left: 22 * scale,
          width: 16 * scale,
          height: 16 * scale,
          borderRadius: 8 * scale,
          backgroundColor: colors.ink,
        }}
      />

      {/* 3×4 dot grid top-left */}
      <View
        style={{
          position: 'absolute',
          top: 14 * scale,
          left: 14 * scale,
          flexDirection: 'row',
          flexWrap: 'wrap',
          width: 44 * scale,
        }}
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <View
            key={i}
            style={{
              width: 4 * scale,
              height: 4 * scale,
              borderRadius: 2 * scale,
              backgroundColor: colors.ink,
              margin: 3 * scale,
              opacity: 0.6,
            }}
          />
        ))}
      </View>

      {/* Hero emoji centered */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
      >
        <View
          style={[
            {
              width: heroSize + 24 * scale,
              height: heroSize + 24 * scale,
              borderRadius: (heroSize + 24 * scale) / 2,
              backgroundColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: `${-4 + (rnd() - 0.5) * 8}deg` }],
            },
            shadows.md,
          ]}
        >
          <Text style={{ fontSize: heroSize * 0.85, lineHeight: heroSize + 16 * scale }}>{hero}</Text>
        </View>
      </View>

      {/* Satellite emojis */}
      {sats[0] ? (
        <Text
          style={{
            position: 'absolute',
            top: 22 * scale,
            right: 26 * scale,
            fontSize: 28 * scale,
            transform: [{ rotate: '8deg' }],
          }}
        >
          {sats[0]}
        </Text>
      ) : null}
      {sats[1] ? (
        <Text
          style={{
            position: 'absolute',
            bottom: 26 * scale,
            left: 96 * scale,
            fontSize: 26 * scale,
            transform: [{ rotate: '-10deg' }],
          }}
        >
          {sats[1]}
        </Text>
      ) : null}
      {sats[2] ? (
        <Text
          style={{
            position: 'absolute',
            top: 70 * scale,
            right: 70 * scale,
            fontSize: 24 * scale,
            transform: [{ rotate: '14deg' }],
          }}
        >
          {sats[2]}
        </Text>
      ) : null}
    </View>
  );
};

// ── V9 — BENTO MOSAÏQUE ──────────────────────────────────────────────────
const Bento: React.FC<{ emojis: string[]; height: number; seed: number }> = ({ emojis, height, seed }) => {
  const rnd = prng(seed + 9);
  const gap = 4;
  const pad = 6;

  const cellBg = [colors.primary, colors.accent, colors.warning, colors.paper, '#FFE8D6', colors.primaryLight];
  const order = [0, 1, 2, 3, 4, 5].sort(() => (rnd() - 0.5));

  const heroEmoji = emojis[0];
  const e2 = emojis[1] ?? emojis[0];
  const e3 = emojis[2] ?? emojis[0];
  const e4 = emojis[3] ?? emojis[0];
  const e5 = emojis[4] ?? emojis[0];

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.ink, padding: pad }]}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {/* Left column — big cell + small cell */}
        <View style={{ flex: 2, marginRight: gap }}>
          <View
            style={[
              styles.bentoCell,
              { flex: 2, backgroundColor: cellBg[order[0]], marginBottom: gap },
            ]}
          >
            <Text style={{ fontSize: Math.min(height * 0.45, 68), lineHeight: Math.min(height * 0.55, 80) }}>
              {heroEmoji}
            </Text>
          </View>
          <View style={[styles.bentoCell, { flex: 1, backgroundColor: cellBg[order[1]] }]}>
            <Text style={{ fontSize: height * 0.22, lineHeight: height * 0.28 }}>{e2}</Text>
          </View>
        </View>

        {/* Right column — three stacked cells */}
        <View style={{ flex: 1 }}>
          <View
            style={[
              styles.bentoCell,
              { flex: 1, backgroundColor: cellBg[order[2]], marginBottom: gap },
            ]}
          >
            <Text style={{ fontSize: height * 0.2, lineHeight: height * 0.26 }}>{e3}</Text>
          </View>
          <View
            style={[
              styles.bentoCell,
              { flex: 1, backgroundColor: cellBg[order[3]], marginBottom: gap },
            ]}
          >
            <Text style={{ fontSize: height * 0.2, lineHeight: height * 0.26 }}>{e4}</Text>
          </View>
          <View style={[styles.bentoCell, { flex: 1, backgroundColor: cellBg[order[4]] }]}>
            <Text style={{ fontSize: height * 0.2, lineHeight: height * 0.26 }}>{e5}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// ── Public component ─────────────────────────────────────────────────────
export type RecipeCoverProps = {
  recipe: RecipeData;
  height?: number;
};

type Variant = 'pattern' | 'memphis' | 'bento';

export default function RecipeCover({ recipe, height = 160 }: RecipeCoverProps) {
  const seed = hashString(recipe.id);
  const emojis = React.useMemo(() => collectEmojis(recipe), [recipe]);
  const variants: Variant[] = ['pattern', 'memphis', 'bento'];
  const variant = variants[seed % variants.length];

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      {variant === 'pattern' ? (
        <PatternGrid emojis={emojis} height={height} seed={seed} />
      ) : variant === 'memphis' ? (
        <Memphis emojis={emojis} height={height} seed={seed} />
      ) : (
        <Bento emojis={emojis} height={height} seed={seed} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoCell: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
