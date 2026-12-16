import { DEFAULT_PREFERENCES, PREFERENCES_STORAGE_KEY } from '@/constants';
import { Theme, UserPreferences } from '@/types';

const VALID_THEMES: Theme[] = ['light', 'dark', 'system'];

export function sanitizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;

  const theme = VALID_THEMES.includes(obj.theme as Theme)
    ? (obj.theme as Theme)
    : DEFAULT_PREFERENCES.theme;

  const threshold =
    typeof obj.useSoonDaysThreshold === 'number' &&
    Number.isInteger(obj.useSoonDaysThreshold) &&
    obj.useSoonDaysThreshold >= 1 &&
    obj.useSoonDaysThreshold <= 14
      ? obj.useSoonDaysThreshold
      : DEFAULT_PREFERENCES.useSoonDaysThreshold;

  const servings =
    typeof obj.defaultHouseholdServings === 'number' &&
    Number.isInteger(obj.defaultHouseholdServings) &&
    obj.defaultHouseholdServings >= 1 &&
    obj.defaultHouseholdServings <= 12
      ? obj.defaultHouseholdServings
      : DEFAULT_PREFERENCES.defaultHouseholdServings;

  const sampleDataLoaded =
    typeof obj.sampleDataLoaded === 'boolean'
      ? obj.sampleDataLoaded
      : DEFAULT_PREFERENCES.sampleDataLoaded;

  return {
    theme,
    useSoonDaysThreshold: threshold,
    sampleDataLoaded,
    defaultHouseholdServings: servings,
  };
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      // Check legacy ZeroPoint settings once
      const legacyRaw = window.localStorage.getItem('zp_settings');
      if (legacyRaw) {
        const parsedLegacy = JSON.parse(legacyRaw) as Record<string, unknown>;
        return sanitizePreferences({ theme: parsedLegacy?.theme });
      }
      return { ...DEFAULT_PREFERENCES };
    }
    return sanitizePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): UserPreferences {
  const sanitized = sanitizePreferences(prefs);
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
  return sanitized;
}