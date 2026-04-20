// Flavor pairing data based on FlavorGraph (Sony AI / Korea University)
export const FLAVOR_PAIRINGS: Record<string, string[]> = {
  strawberry: ['basil', 'balsamic_vinegar', 'black_pepper', 'chocolate', 'mint', 'vanilla', 'cream'],
  chocolate: ['chili', 'orange', 'coffee', 'avocado', 'blue_cheese', 'raspberry', 'cardamom'],
  carrot: ['cumin', 'orange', 'ginger', 'honey', 'coconut', 'coriander', 'cinnamon'],
  tomato: ['basil', 'mozzarella', 'watermelon', 'peach', 'vanilla', 'anchovy', 'capers'],
  chicken: ['lemon', 'tarragon', 'mushroom', 'coconut_milk', 'miso', 'sumac', 'yogurt'],
  egg: ['truffle', 'asparagus', 'smoked_salmon', 'curry', 'avocado', 'anchovy', 'dill'],
  potato: ['rosemary', 'truffle', 'chorizo', 'blue_cheese', 'saffron', 'anchovy', 'cream'],
  mushroom: ['thyme', 'parmesan', 'soy_sauce', 'walnut', 'cream', 'truffle', 'miso'],
  avocado: ['lime', 'cilantro', 'mango', 'pomegranate', 'sesame', 'chocolate', 'shrimp'],
  lemon: ['thyme', 'honey', 'ginger', 'poppy_seed', 'lavender', 'tahini', 'anchovy'],
  apple: ['cinnamon', 'caramel', 'walnut', 'blue_cheese', 'pork', 'calvados', 'sage'],
  beef: ['mushroom', 'red_wine', 'blue_cheese', 'horseradish', 'anchovy', 'coffee', 'rosemary'],
  salmon: ['dill', 'lemon', 'capers', 'cream_cheese', 'cucumber', 'soy_sauce', 'miso'],
  cheese: ['honey', 'fig', 'walnut', 'pear', 'quince', 'truffle', 'prosciutto'],
  onion: ['balsamic_vinegar', 'thyme', 'blue_cheese', 'apple', 'anchovy', 'cumin', 'cardamom'],
  garlic: ['lemon', 'anchovy', 'miso', 'honey', 'rosemary', 'tahini', 'parmesan'],
  pepper: ['strawberry', 'mango', 'chocolate', 'vanilla', 'anchovy', 'coffee', 'bourbon'],
  banana: ['chocolate', 'peanut_butter', 'rum', 'cardamom', 'miso', 'tahini', 'coffee'],
  pork: ['apple', 'fennel', 'sage', 'mustard', 'miso', 'soy_sauce', 'ginger'],
  lamb: ['mint', 'cumin', 'pomegranate', 'yogurt', 'anchovy', 'rosemary', 'harissa'],
  coconut: ['lime', 'lemongrass', 'ginger', 'chili', 'mango', 'pandan', 'cardamom'],
  ginger: ['lemon', 'honey', 'soy_sauce', 'miso', 'pear', 'chocolate', 'carrot'],
  cauliflower: ['truffle', 'hazelnut', 'anchovy', 'curry', 'blue_cheese', 'miso', 'tahini'],
  beet: ['goat_cheese', 'orange', 'walnut', 'balsamic_vinegar', 'horseradish', 'dill', 'cumin'],
  corn: ['butter', 'lime', 'chili', 'cotija', 'mayo', 'smoked_paprika', 'jalapeño'],
  mango: ['chili', 'lime', 'coconut', 'black_pepper', 'avocado', 'ginger', 'cilantro'],
  pear: ['blue_cheese', 'walnut', 'honey', 'ginger', 'chocolate', 'arugula', 'prosciutto'],
  fig: ['prosciutto', 'blue_cheese', 'honey', 'walnut', 'balsamic_vinegar', 'arugula', 'goat_cheese'],
  coffee: ['chocolate', 'cardamom', 'vanilla', 'bourbon', 'orange', 'beef', 'chili'],
  lamb_leg: ['rosemary', 'garlic', 'anchovy', 'mint', 'yogurt', 'pomegranate', 'cumin'],
  spinach: ['nutmeg', 'garlic', 'lemon', 'feta', 'pine_nut', 'anchovy', 'sesame'],
};

export function findSurprisingPairings(ingredients: string[]): Array<{ pair: [string, string]; score: number }> {
  const normalizedIngredients = ingredients.map(i => i.toLowerCase().replace(/\s+/g, '_'));
  const pairings: Array<{ pair: [string, string]; score: number }> = [];

  for (let i = 0; i < normalizedIngredients.length; i++) {
    const ingA = normalizedIngredients[i];
    const known = FLAVOR_PAIRINGS[ingA] || [];
    for (let j = i + 1; j < normalizedIngredients.length; j++) {
      const ingB = normalizedIngredients[j];
      if (known.includes(ingB)) {
        pairings.push({ pair: [ingA, ingB], score: 0.8 });
      }
    }
  }

  return pairings.sort((a, b) => b.score - a.score);
}

export function getSuggestedPairings(ingredient: string, excludeIngredients: string[]): string[] {
  const normalized = ingredient.toLowerCase().replace(/\s+/g, '_');
  const pairings = FLAVOR_PAIRINGS[normalized] || [];
  const excluded = excludeIngredients.map(i => i.toLowerCase().replace(/\s+/g, '_'));
  return pairings.filter(p => !excluded.includes(p)).slice(0, 3);
}
