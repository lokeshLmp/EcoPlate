import { IngredientCategory } from '@/types';

/**
 * Illustrative category-average cradle-to-retail greenhouse gas emission factors
 * (kg CO2e per kg of edible food mass), adapted from broad lifecycle synthesis ranges
 * (e.g., Poore & Nemecek 2018 / FAO food wastage footprint literature).
 *
 * IMPORTANT: These are transparent household estimation averages, NOT laboratory or
 * site-specific measurements for a particular brand, farm, or cooking method.
 */
export const CATEGORY_CO2E_PER_KG: Record<IngredientCategory, number> = {
  Produce: 0.9,
  Protein: 6.5, // Mixed household protein baseline (legumes/poultry/fish/meat blend)
  Dairy: 3.2,
  Pantry: 1.4,
  Grains: 1.2,
  Beverages: 1.1,
  Other: 1.8,
};

export const ENVIRONMENTAL_METHODOLOGY_NOTES = {
  baselineSummary:
    'Estimated CO2e figures multiply normalized food mass (kg) by category-level lifecycle emission averages.',
  unitAssumptions:
    'Weight inputs (g, kg) are exact. Volume inputs assume 1 L ≈ 1 kg water density. Discrete counts (pcs ≈ 150 g, bunch ≈ 200 g, pack ≈ 350 g) use conservative household averages.',
  caveat:
    'Values are directional educational estimates intended to highlight high-impact food groups rather than certified carbon accounting.',
};

export function estimateCo2eKg(normalizedKg: number, category: IngredientCategory): number {
  if (!Number.isFinite(normalizedKg) || normalizedKg <= 0) return 0;
  const factor = CATEGORY_CO2E_PER_KG[category];
  return Number((normalizedKg * factor).toFixed(2));
}