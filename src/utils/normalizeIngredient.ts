// Normalize French ingredient names for robust matching.
// Handles: accents, case, plural/singular variants, common articles.

const ACCENT_MAP: Record<string, string> = {
  à: 'a', â: 'a', ä: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  î: 'i', ï: 'i',
  ô: 'o', ö: 'o',
  ù: 'u', û: 'u', ü: 'u',
  ç: 'c', ÿ: 'y',
};

function stripAccents(s: string): string {
  return s
    .split('')
    .map((c) => ACCENT_MAP[c.toLowerCase()] ?? c.toLowerCase())
    .join('');
}

const STOPWORDS = new Set([
  'de', 'du', 'des', 'le', 'la', 'les', 'l', 'un', 'une',
  'd', 'en', 'au', 'aux',
  'frais', 'fraiche', 'fraiches', 'sec', 'seche', 'seches',
  'entier', 'entiere', 'coupe', 'coupee',
]);

export function normalizeIngredient(raw: string): string {
  let s = stripAccents(raw).trim();
  s = s.replace(/['’]/g, ' ');
  s = s.replace(/[^a-z0-9\s-]/g, '');
  s = s.split(/\s+/).filter((w) => w && !STOPWORDS.has(w)).join(' ');
  // Strip common plural suffix "s" (but keep roots like "os", "pays" rare here).
  s = s.replace(/\b(\w{3,})s\b/g, '$1');
  return s.trim();
}

// Fuzzy "does A match B?" — either inclusion or very close tokens.
export function ingredientsMatch(a: string, b: string): boolean {
  const na = normalizeIngredient(a);
  const nb = normalizeIngredient(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  // Token-level match: "pommes de terre" vs "pomme terre"
  const ta = new Set(na.split(' '));
  const tb = new Set(nb.split(' '));
  let shared = 0;
  ta.forEach((t) => { if (tb.has(t)) shared++; });
  return shared >= Math.min(ta.size, tb.size);
}
