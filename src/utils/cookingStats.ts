import type { CookedEntry } from '../context/AppContext';

const DAY_MS = 86400000;

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Returns the set of unique calendar days (as start-of-day timestamps) on
 * which the user cooked.
 */
export function cookedDays(history: CookedEntry[]): Set<number> {
  const out = new Set<number>();
  for (const e of history) out.add(startOfDay(e.at));
  return out;
}

/**
 * Streak = number of consecutive days ending today (or yesterday if user
 * hasn't cooked today yet) on which the user cooked at least once.
 * Returns 0 if the most recent cooking day is older than yesterday.
 */
export function computeStreak(history: CookedEntry[], now = Date.now()): number {
  if (history.length === 0) return 0;
  const days = cookedDays(history);
  const today = startOfDay(now);
  const yesterday = today - DAY_MS;

  // Walk backwards from today; if today not cooked but yesterday is, start there.
  let cursor = days.has(today) ? today : days.has(yesterday) ? yesterday : null;
  if (cursor === null) return 0;

  let count = 0;
  while (days.has(cursor)) {
    count++;
    cursor -= DAY_MS;
  }
  return count;
}

/** Returns a display label like "3 jours d'affilée". */
export function streakLabel(streak: number): string {
  if (streak <= 0) return '';
  if (streak === 1) return '1 jour';
  return `${streak} jours`;
}

/** Returns the top-N most-cooked recipe IDs. */
export function topCookedRecipes(history: CookedEntry[], n = 5): string[] {
  const counts: Record<string, number> = {};
  for (const e of history) counts[e.recipeId] = (counts[e.recipeId] ?? 0) + 1;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id]) => id);
}
