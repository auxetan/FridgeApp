// One-off catalog seeder. Parses src/config/commonFoods.ts, infers
// categories from section comments, and bulk-upserts into
// public.ingredients_catalog via the Supabase Management API.
//
// Usage: SUPABASE_PAT=xxx node scripts/seed_catalog.js

const fs = require('fs');
const path = require('path');

const token = process.env.SUPABASE_PAT;
const ref = process.env.SUPABASE_REF || 'ntjoskpeupgyyjydjgmt';
if (!token) { console.error('SUPABASE_PAT required'); process.exit(1); }

const srcPath = path.join(__dirname, '..', 'src', 'config', 'commonFoods.ts');
const src = fs.readFileSync(srcPath, 'utf8');

const catMap = {
  'Légumes': 'vegetables',
  'Fruits': 'fruits',
  'Viandes': 'meat',
  'Poissons & fruits de mer': 'seafood',
  'Œufs & produits laitiers': 'dairy',
  'Féculents': 'grains',
  'Noix & graines': 'nuts',
  'Végétal & alternatives': 'plant_based',
  'Herbes & aromates': 'herbs',
  'Épices': 'spices',
  'Sauces & condiments': 'condiments',
  'Sucré & divers': 'sweets',
};

const items = [];
let currentCat = 'other';
for (const rawLine of src.split('\n')) {
  const h = rawLine.match(/^\s*\/\/\s*(.+?)\s*$/);
  if (h && catMap[h[1]]) { currentCat = catMap[h[1]]; continue; }
  // Match `emoji: '...', label: '...'` or with double quotes.
  const m = rawLine.match(/emoji:\s*(['"])(.+?)\1\s*,\s*label:\s*(['"])(.+?)\3/);
  if (m) items.push({ emoji: m[2], label: m[4], category: currentCat });
}

console.log('Parsed:', items.length);

// Dedupe by lowercased label (unique constraint is on name_fr exact text,
// but "Tomate" + "tomate" would still collide after lowercasing upstream).
const seen = new Set();
const deduped = [];
for (const it of items) {
  const key = it.label.toLowerCase().trim();
  if (seen.has(key)) continue;
  seen.add(key);
  deduped.push(it);
}
console.log('Deduped:', deduped.length);
items.length = 0;
items.push(...deduped);

const byCat = items.reduce((a, x) => (a[x.category] = (a[x.category] || 0) + 1, a), {});
console.log('By category:', byCat);

function sqlLit(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }

// Build a single bulk INSERT with ON CONFLICT DO NOTHING.
// Using name_fr as the conflict key; we add a unique constraint below first.
const values = items.map(i =>
  `(${sqlLit(i.label)}, ${sqlLit(i.label)}, ${sqlLit(i.category)}, ${sqlLit(i.emoji)})`
).join(',\n');

const sql = `
-- Ensure idempotent reruns: unique on name_fr.
CREATE UNIQUE INDEX IF NOT EXISTS ingredients_catalog_name_fr_unique
  ON public.ingredients_catalog (name_fr);

INSERT INTO public.ingredients_catalog (name_fr, name_en, category, icon) VALUES
${values}
ON CONFLICT (name_fr) DO UPDATE
  SET category = EXCLUDED.category,
      icon     = EXCLUDED.icon;
`;

(async () => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  console.log('status', r.status);
  console.log(await r.text());

  const check = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'SELECT count(*) FROM public.ingredients_catalog;' }),
  });
  console.log('count:', await check.text());
})();
