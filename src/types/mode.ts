export type GenerationMode = 'no_shopping' | 'with_shopping' | 'surprise';

export interface ModeConfig {
  mode: GenerationMode;
  maxExtraIngredients: number;
  minMatchPercent: number;
  allowFlavorPairingWildCard: boolean;
  recipeLabels: string[];
}

export const MODE_CONFIGS: Record<GenerationMode, ModeConfig> = {
  no_shopping: {
    mode: 'no_shopping',
    maxExtraIngredients: 0,
    minMatchPercent: 0.85,
    allowFlavorPairingWildCard: false,
    recipeLabels: ['safe_bet', 'chefs_touch', 'wild_card'],
  },
  with_shopping: {
    mode: 'with_shopping',
    maxExtraIngredients: 5,
    minMatchPercent: 0.60,
    allowFlavorPairingWildCard: false,
    recipeLabels: ['crowd_pleaser', 'adventure', 'showstopper'],
  },
  surprise: {
    mode: 'surprise',
    maxExtraIngredients: 5,
    minMatchPercent: 0.50,
    allowFlavorPairingWildCard: true,
    recipeLabels: ['quick_fix', 'weekend_project', 'wild_experiment'],
  },
};
