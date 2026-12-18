import { MeasurementUnit } from '@/types';

export interface ParsedVoiceIngredient {
  rawTranscript: string;
  ingredientName: string;
  detectedQuantity?: number;
  detectedUnit?: MeasurementUnit;
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  half: 0.5,
  quarter: 0.25,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  fifty: 50,
  hundred: 100,
};

const UNIT_ALIASES: Record<string, MeasurementUnit> = {
  g: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kilo: 'kg',
  kilos: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ml: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  millilitre: 'ml',
  millilitres: 'ml',
  l: 'L',
  liter: 'L',
  liters: 'L',
  litre: 'L',
  litres: 'L',
  pc: 'pcs',
  pcs: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  bunch: 'bunch',
  bunches: 'bunch',
  cup: 'cup',
  cups: 'cup',
  tbsp: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  pack: 'pack',
  packs: 'pack',
  packet: 'pack',
  packets: 'pack',
  package: 'pack',
  packages: 'pack',
};

function parseQuantityToken(token: string): number | null {
  const lower = token.toLowerCase();
  if (lower in NUMBER_WORDS) {
    return NUMBER_WORDS[lower] ?? null;
  }
  if (/^\d+\/\d+$/.test(lower)) {
    const [numStr, denStr] = lower.split('/');
    const num = Number(numStr);
    const den = Number(denStr);
    if (den > 0 && Number.isFinite(num / den)) {
      return Number((num / den).toFixed(3));
    }
    return null;
  }
  if (/^\d+(?:\.\d+)?$/.test(lower)) {
    const parsed = Number(lower);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function formatIngredientCasing(text: string): string {
  const cleaned = text.trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Conservatively parses ordinary and structured voice ingredient dictation.
 * Only extracts quantities and units when an explicit supported MeasurementUnit
 * follows a valid positive quantity; ambiguous phrases stay intact as text.
 */
export function parseVoiceIngredientTranscript(rawTranscript: string): ParsedVoiceIngredient {
  const raw = rawTranscript.trim();
  const stripped = raw.replace(/[.!?]+$/g, '').trim();

  if (!stripped) {
    return { rawTranscript: raw, ingredientName: '' };
  }

  const tokens = stripped.split(/\s+/);
  // Match optional "a half" / "one half" prefix + unit, or single number token + unit
  let qty: number | null = null;
  let unitTokenIdx = -1;

  if (
    tokens.length >= 4 &&
    (tokens[0]?.toLowerCase() === 'a' || tokens[0]?.toLowerCase() === 'one') &&
    tokens[1]?.toLowerCase() === 'half'
  ) {
    qty = 0.5;
    unitTokenIdx = 2;
  } else if (tokens.length >= 3) {
    qty = parseQuantityToken(tokens[0] ?? '');
    unitTokenIdx = 1;
  }

  if (qty !== null && unitTokenIdx > 0 && qty > 0 && qty <= 100000) {
    const unitWord = (tokens[unitTokenIdx] ?? '').toLowerCase();
    // Require explicit supported unit immediately before "of ..." or ingredient name
    const mappedUnit = UNIT_ALIASES[unitWord];
    // Handle "half a kilo of carrots" phrasing cleanly
    let adjustedUnitIdx = unitTokenIdx;
    let resolvedUnit = mappedUnit;
    if (!resolvedUnit && tokens[unitTokenIdx]?.toLowerCase() === 'a' && tokens[unitTokenIdx + 1]) {
      adjustedUnitIdx = unitTokenIdx + 1;
      resolvedUnit = UNIT_ALIASES[tokens[adjustedUnitIdx]!.toLowerCase()];
    }

    if (resolvedUnit) {
      let nameStartIdx = adjustedUnitIdx + 1;
      if (tokens[nameStartIdx]?.toLowerCase() === 'of') {
        nameStartIdx += 1;
      }
      const remainingName = tokens.slice(nameStartIdx).join(' ').trim();
      if (remainingName.length > 0 && remainingName.length <= 80) {
        return {
          rawTranscript: raw,
          ingredientName: formatIngredientCasing(remainingName),
          detectedQuantity: qty,
          detectedUnit: resolvedUnit,
        };
      }
    }
  }

  return {
    rawTranscript: raw,
    ingredientName: formatIngredientCasing(stripped),
  };
}
