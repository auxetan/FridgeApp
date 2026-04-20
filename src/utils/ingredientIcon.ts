import { IngredientCategory } from '../context/AppContext';

// Normalize for matching: lowercase, strip accents, collapse whitespace.
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Keyword → emoji. Order matters: more specific keywords must come BEFORE generic ones.
// Matching uses substring on the normalized ingredient name, so "tomates cerises" hits "cerise" first.
const KEYWORD_ICONS: Array<[string[], string]> = [
  // ── Fruits (specifics first) ─────────────────────────────────────────
  [['fraise', 'strawberry'], '🍓'],
  [['framboise', 'mure', 'blackberry', 'raspberry'], '🫐'],
  [['myrtille', 'blueberry'], '🫐'],
  [['cerise', 'cherry'], '🍒'],
  [['raisin', 'grape'], '🍇'],
  [['pasteque', 'watermelon'], '🍉'],
  [['melon'], '🍈'],
  [['ananas', 'pineapple'], '🍍'],
  [['mangue', 'mango'], '🥭'],
  [['peche', 'peach', 'nectarine', 'abricot', 'apricot'], '🍑'],
  [['poire', 'pear'], '🍐'],
  [['pomme', 'apple'], '🍎'],
  [['banane', 'banana'], '🍌'],
  [['citron vert', 'lime'], '🍋'],
  [['citron', 'lemon'], '🍋'],
  [['orange', 'clementine', 'mandarine', 'tangerine'], '🍊'],
  [['kiwi'], '🥝'],
  [['noix de coco', 'coconut'], '🥥'],
  [['avocat', 'avocado'], '🥑'],
  [['olive'], '🫒'],

  // ── Légumes ─────────────────────────────────────────────────────────
  [['tomate cerise', 'cherry tomato'], '🍅'],
  [['tomate', 'tomato'], '🍅'],
  [['aubergine', 'eggplant'], '🍆'],
  [['pomme de terre', 'potato', 'patate'], '🥔'],
  [['carotte', 'carrot'], '🥕'],
  [['mais', 'corn', 'sweetcorn'], '🌽'],
  [['piment', 'chili', 'chilli'], '🌶️'],
  [['poivron', 'bell pepper', 'pepper'], '🫑'],
  [['concombre', 'cucumber', 'cornichon', 'pickle'], '🥒'],
  [['laitue', 'salade', 'salad', 'lettuce', 'roquette', 'arugula', 'mache', 'epinard', 'spinach', 'kale', 'chou kale'], '🥬'],
  [['brocoli', 'broccoli'], '🥦'],
  [['chou fleur', 'cauliflower', 'chou'], '🥬'],
  [['ail', 'garlic'], '🧄'],
  [['oignon', 'onion', 'echalote', 'shallot'], '🧅'],
  [['champignon', 'mushroom', 'cepe', 'girolle', 'shiitake'], '🍄'],
  [['courgette', 'zucchini'], '🥒'],
  [['citrouille', 'potiron', 'pumpkin', 'butternut', 'courge'], '🎃'],
  [['radis', 'radish', 'navet', 'turnip', 'betterave', 'beetroot'], '🥕'],
  [['asperge', 'asparagus'], '🥬'],
  [['artichaut', 'artichoke'], '🥬'],
  [['haricot vert', 'green bean'], '🫛'],
  [['petit pois', 'pea'], '🫛'],

  // ── Herbes ──────────────────────────────────────────────────────────
  [['basilic', 'basil', 'menthe', 'mint', 'coriandre', 'cilantro', 'persil', 'parsley', 'ciboulette', 'chive', 'thym', 'thyme', 'romarin', 'rosemary', 'laurier', 'bay leaf', 'estragon', 'tarragon'], '🌿'],

  // ── Protéines ───────────────────────────────────────────────────────
  [['oeuf', 'egg'], '🥚'],
  [['poulet', 'chicken', 'volaille', 'dinde', 'turkey'], '🍗'],
  [['steak', 'boeuf', 'beef', 'veau', 'veal', 'porc', 'pork', 'jambon', 'ham', 'bacon', 'lardon', 'saucisse', 'sausage', 'agneau', 'lamb'], '🥩'],
  [['crevette', 'shrimp', 'prawn', 'gambas'], '🦐'],
  [['saumon', 'salmon', 'thon', 'tuna', 'cabillaud', 'cod', 'merlu', 'dorade', 'bar', 'truite', 'trout', 'sardine', 'maquereau', 'poisson', 'fish'], '🐟'],
  [['crabe', 'crab', 'homard', 'lobster'], '🦀'],
  [['moule', 'mussel', 'huitre', 'oyster', 'coquille', 'scallop'], '🦪'],
  [['calamar', 'squid', 'poulpe', 'octopus'], '🦑'],
  [['tofu', 'tempeh', 'seitan'], '🥡'],

  // ── Laitier ─────────────────────────────────────────────────────────
  [['lait', 'milk'], '🥛'],
  [['beurre', 'butter'], '🧈'],
  [['yaourt', 'yogurt', 'yoghurt', 'fromage blanc', 'skyr'], '🥛'],
  [['creme', 'cream'], '🥛'],
  [['parmesan', 'pecorino', 'grana'], '🧀'],
  [['mozzarella', 'burrata', 'feta', 'chevre', 'goat cheese', 'camembert', 'brie', 'comte', 'gruyere', 'emmental', 'cheddar', 'bleu', 'blue cheese', 'roquefort', 'gorgonzola', 'fromage', 'cheese'], '🧀'],

  // ── Féculents / Pains ───────────────────────────────────────────────
  [['riz', 'rice'], '🍚'],
  [['pates', 'pasta', 'spaghetti', 'tagliatelle', 'penne', 'fusilli', 'farfalle', 'macaroni', 'lasagne', 'ravioli', 'tortellini', 'gnocchi'], '🍝'],
  [['nouille', 'noodle', 'ramen', 'udon', 'soba'], '🍜'],
  [['quinoa', 'boulgour', 'bulgur', 'semoule', 'couscous', 'polenta'], '🌾'],
  [['avoine', 'oat', 'muesli', 'granola'], '🌾'],
  [['pain', 'bread', 'baguette', 'brioche', 'toast', 'biscotte'], '🍞'],
  [['croissant'], '🥐'],
  [['bagel'], '🥯'],
  [['tortilla', 'wrap', 'pita', 'naan'], '🫓'],
  [['farine', 'flour'], '🌾'],
  [['lentille', 'lentil', 'pois chiche', 'chickpea', 'haricot', 'bean', 'fève'], '🫘'],

  // ── Condiments / Épices / Oils ─────────────────────────────────────
  [['huile', 'oil'], '🫒'],
  [['vinaigre', 'vinegar'], '🍶'],
  [['sauce soja', 'soy sauce', 'tamari', 'sauce hoisin', 'hoisin', 'sauce poisson', 'fish sauce', 'teriyaki', 'sriracha', 'tabasco'], '🥢'],
  [['ketchup', 'mayonnaise', 'mayo', 'moutarde', 'mustard'], '🍯'],
  [['miel', 'honey'], '🍯'],
  [['confiture', 'jam', 'marmelade', 'marmalade'], '🍯'],
  [['sirop', 'syrup'], '🍯'],
  [['sel', 'salt', 'poivre', 'pepper', 'paprika', 'curry', 'cumin', 'cannelle', 'cinnamon', 'muscade', 'nutmeg', 'safran', 'saffron', 'gingembre', 'ginger', 'curcuma', 'turmeric'], '🧂'],
  [['sucre', 'sugar'], '🧂'],

  // ── Boissons ────────────────────────────────────────────────────────
  [['jus', 'juice'], '🧃'],
  [['biere', 'beer'], '🍺'],
  [['vin', 'wine', 'champagne'], '🍷'],
  [['eau', 'water'], '💧'],
  [['cafe', 'coffee'], '☕'],
  [['the', 'tea'], '🍵'],
  [['soda', 'coca', 'cola', 'limonade'], '🥤'],

  // ── Divers ──────────────────────────────────────────────────────────
  [['chocolat', 'chocolate', 'cacao', 'cocoa'], '🍫'],
  [['gateau', 'cake', 'tarte', 'pie', 'cookie', 'biscuit'], '🍰'],
  [['glace', 'ice cream'], '🍦'],
  [['pizza'], '🍕'],
  [['burger', 'hamburger'], '🍔'],
  [['sushi', 'maki', 'sashimi'], '🍣'],
  [['amande', 'almond', 'noisette', 'hazelnut', 'noix', 'walnut', 'cajou', 'cashew', 'pistache', 'pistachio'], '🥜'],
];

// Category fallback — used when no keyword matches.
const CATEGORY_FALLBACK: Record<IngredientCategory, string> = {
  légumes: '🥦',
  fruits: '🍎',
  laitier: '🧀',
  protéines: '🍗',
  féculents: '🌾',
  condiments: '🧂',
  autre: '🍽️',
};

/**
 * Resolve the best emoji for an ingredient based on its name (priority)
 * then its category (fallback). Works on French and English names.
 */
export function getIngredientEmoji(name: string, category: IngredientCategory): string {
  const n = normalize(name);
  if (n.length > 0) {
    for (const [keywords, emoji] of KEYWORD_ICONS) {
      for (const kw of keywords) {
        if (n.includes(kw)) return emoji;
      }
    }
  }
  return CATEGORY_FALLBACK[category] ?? '🍽️';
}
