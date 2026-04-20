export type TipAction = 'add' | 'recipes' | 'fridge' | 'none';

export type DailyTip = {
  title: string;       // main text, one or two short lines. Use '\n' for break.
  cta?: string;        // button label (optional)
  action?: TipAction;  // which handler to fire on cta press
};

export type MealTime = 'breakfast' | 'lunch' | 'afternoon' | 'dinner' | 'late';

export function getMealTime(now: Date = new Date()): MealTime {
  const h = now.getHours();
  if (h < 10) return 'breakfast';
  if (h < 14) return 'lunch';
  if (h < 17) return 'afternoon';
  if (h < 22) return 'dinner';
  return 'late';
}

// Contextual tips tied to the time of day — personalizes the hero feel.
const MEAL_TIPS: Record<MealTime, DailyTip[]> = {
  breakfast: [
    { title: 'Un petit-déj rapide ?\nŒuf, avocat, pain = 5 min.', cta: 'Idées petit-déj', action: 'recipes' },
    { title: 'Smoothie banane-avoine :\nénergie longue durée.' },
    { title: 'Le yaourt grec + miel =\nle combo protéiné du matin.' },
  ],
  lunch: [
    { title: 'Midi rapide ? Bowl tiède\navec tes restes du frigo.', cta: 'Générer', action: 'recipes' },
    { title: 'Salade composée :\n3 légumes + 1 protéine + 1 féculent.' },
    { title: 'Le batch cooking de dimanche\nsauve les midis pressés.' },
  ],
  afternoon: [
    { title: 'Une pause pâtisserie ?\nCookies 15 min au four.', cta: 'Voir les recettes', action: 'recipes' },
    { title: 'Le goûter idéal :\nfruits + oléagineux + eau.' },
  ],
  dinner: [
    { title: 'On cuisine quoi ce soir ?\nL\'IA a 3 idées pour toi.', cta: 'Générer', action: 'recipes' },
    { title: 'Dîner léger = sommeil profond.\nÉvite les plats trop gras.' },
    { title: 'Une poêlée express :\nlégumes + protéine + herbes.', cta: 'Recettes rapides', action: 'recipes' },
  ],
  late: [
    { title: 'Un en-cas léger :\nfromage blanc + fruit.' },
    { title: 'Tisane + magnésium =\nbonne nuit garantie.' },
  ],
};

// Pool used when the fridge is empty — encourage adding ingredients.
const EMPTY_TIPS: DailyTip[] = [
  { title: 'Ajoute tes ingrédients pour\ndes recettes sur-mesure.', cta: 'Ajouter maintenant', action: 'add' },
  { title: 'Scanne ton frigo en 3 s :\nl\'IA détecte tout.', cta: 'Scanner', action: 'add' },
  { title: 'Plus tu remplis, plus\ntes recettes deviennent précises.', cta: 'Commencer', action: 'add' },
  { title: 'Pas d\'idée ? Ajoute 5 ingrédients\net laisse l\'IA te surprendre.', cta: 'Ajouter', action: 'add' },
];

// Pool used when some ingredients are expiring soon — urgency + action.
const EXPIRING_TIPS: DailyTip[] = [
  { title: 'Des ingrédients expirent bientôt.\nGénère une recette maintenant.', cta: 'Générer', action: 'recipes' },
  { title: 'Zéro gaspi :\non cuisine ce qui part en premier.', cta: 'Voir les recettes', action: 'recipes' },
  { title: 'Priorité aux ingrédients\nqui partent dans 2 jours.', cta: 'Cuisiner', action: 'recipes' },
  { title: 'Une recette anti-gaspi\nt\'attend.', cta: 'Découvrir', action: 'recipes' },
];

// General cooking tips when the fridge is healthy — vary the content.
const GENERAL_TIPS: DailyTip[] = [
  { title: 'Salez toujours l\'eau des pâtes :\n10 g de sel par litre.', cta: 'Voir les recettes', action: 'recipes' },
  { title: 'Sortez le beurre du frigo\n30 min avant de pâtisser.' },
  { title: 'Un filet d\'acide réveille\nun plat trop riche.' },
  { title: 'Torréfiez les épices à sec\navant de les moudre.' },
  { title: 'L\'ail écrasé au plat du couteau\nlibère plus d\'arôme.' },
  { title: 'Déglacez à froid :\nla réduction est plus nette.' },
  { title: 'Reposez la viande 5 min\navant de la trancher.' },
  { title: 'L\'huile chaude = ingrédient froid.\nPour un saisissement parfait.' },
  { title: 'Un trait de miso transforme\nune vinaigrette classique.' },
  { title: 'La cuisson al dente garde\nle gluten ferme et digeste.' },
  { title: 'Plongez les légumes verts\ndans l\'eau glacée après cuisson.' },
  { title: 'Une pincée de sel dans\nle café adoucit l\'amertume.' },
  { title: 'Un citron vert change\nun plat thaï en street food.' },
  { title: 'Les herbes fraîches se\najoutent toujours en fin de cuisson.' },
  { title: 'Un œuf à 62 °C = jaune crémeux,\nblanc tout juste pris.' },
  { title: 'Écumez le bouillon :\nil sera plus clair et fin.' },
  { title: 'Tes restes = la recette\nla plus créative de la semaine.', cta: 'Générer avec l\'IA', action: 'recipes' },
  { title: 'Une bonne poêle en fonte\nne se lave qu\'à l\'eau chaude.' },
  { title: 'Le sucre fait caraméliser —\nsaler vient après.' },
  { title: 'Pesez la farine :\n1 tasse ≠ 1 tasse selon le tassage.' },
];

type FridgeState = {
  ingredientCount: number;
  expiringCount: number;
  cookingStreak?: number;
};

// Rotates once a day (stable for the current calendar day). Uses day-of-year
// as index so the same device shows the same tip all day but a different one
// tomorrow.
function dayOfYearIndex(pool: DailyTip[]): DailyTip {
  const now = new Date();
  const start = Date.UTC(now.getFullYear(), 0, 0);
  const diff = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - start;
  const day = Math.floor(diff / 86400000);
  return pool[day % pool.length];
}

// Rotates within the current half-day window — so a user opening the app
// multiple times at lunch sees the same tip, but evening gets a fresh one.
function halfDayIndex(pool: DailyTip[]): DailyTip {
  const now = new Date();
  const halfDay = Math.floor(now.getTime() / (12 * 3600 * 1000));
  return pool[halfDay % pool.length];
}

// Tip priority:
// 1. Streak milestone (2, 5, 10, 30 days) — celebrate
// 2. Fridge empty → add-tips
// 3. Expiring soon → urgency tips
// 4. Otherwise → a rotating mix of meal-time + general tips
export function getDailyTip(state: FridgeState): DailyTip {
  // Streak celebration
  const streak = state.cookingStreak ?? 0;
  if (streak === 2 || streak === 5 || streak === 10 || streak === 30) {
    const msg =
      streak === 30 ? `30 jours d'affilée !\nTu es un·e vrai·e chef.` :
      streak === 10 ? `10 jours d'affilée 🔥\nTon frigo t'adore.` :
      streak === 5  ? `5 jours consécutifs !\nOn continue sur cette lancée ?` :
                      `2 jours de suite.\nOn vise 3 ?`;
    return { title: msg, cta: 'Générer une recette', action: 'recipes' };
  }
  if (state.ingredientCount === 0) return dayOfYearIndex(EMPTY_TIPS);
  if (state.expiringCount > 0) return dayOfYearIndex(EXPIRING_TIPS);

  // Mix of meal-time (more relevant) and general tips — alternate per half-day.
  const mealPool = MEAL_TIPS[getMealTime()];
  const pool = [...mealPool, ...GENERAL_TIPS];
  return halfDayIndex(pool);
}
