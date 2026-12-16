import type { TrackingStatus } from "./parse-statuses.ts";

export type TranslateTarget = "ru" | "en";

export type TranslateFn = (text: string) => Promise<string>;

/** Collect unique non-empty strings that should be translated for the table. */
export function collectTranslatableTexts(statuses: TrackingStatus[]): string[] {
  const unique = new Set<string>();
  for (const status of statuses) {
    const description = status.description.trim();
    const location = status.location.trim();
    if (description) unique.add(description);
    if (location) unique.add(location);
  }
  return [...unique];
}

/** Apply a text→translation map to status description/location fields. */
export function applyTranslations(
  statuses: TrackingStatus[],
  translations: Map<string, string>,
): TrackingStatus[] {
  return statuses.map((status) => ({
    ...status,
    description:
      translations.get(status.description.trim()) ?? status.description,
    location: translations.get(status.location.trim()) ?? status.location,
  }));
}

/**
 * Translate status description + location with the provided translator.
 * Identical strings are translated once.
 */
export async function translateStatuses(
  statuses: TrackingStatus[],
  translate: TranslateFn,
): Promise<TrackingStatus[]> {
  const texts = collectTranslatableTexts(statuses);
  const translations = new Map<string, string>();

  for (const text of texts) {
    try {
      const translated = (await translate(text)).trim();
      translations.set(text, translated || text);
    } catch {
      translations.set(text, text);
    }
  }

  return applyTranslations(statuses, translations);
}
