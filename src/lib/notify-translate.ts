import { SITE } from "./site.ts";
import type { TranslateTarget } from "./translate-statuses.ts";
import {
  isUsefulTranslation,
  translatePolishText,
} from "../../workers/translate.ts";

const TRANSLATE_PATH = "/api/translate";

type TranslateApiResponse = {
  translations?: Record<string, string>;
};

/**
 * Translate notify texts the same way the site does after the dictionary:
 * `POST /api/translate` (dictionary → Workers AI → MyMemory → English pair),
 * then the same local chain for leftovers if the Worker echoed the source
 * or was unavailable.
 */
export async function translateTextsForNotify(
  texts: string[],
  target: TranslateTarget,
  fetchImpl: typeof fetch = fetch,
): Promise<Map<string, string>> {
  const unique = [...new Set(texts.map((text) => text.trim()).filter(Boolean))];
  const result = new Map<string, string>();
  if (unique.length === 0) {
    return result;
  }

  const fromApi = await translateViaSiteApi(unique, target, fetchImpl);
  const missing: string[] = [];

  for (const text of unique) {
    const translated = fromApi.get(text)?.trim();
    if (isUsefulTranslation(text, translated)) {
      result.set(text, translated);
    } else {
      missing.push(text);
    }
  }

  for (const text of missing) {
    const fallback = (await translatePolishText(text, target)).trim();
    result.set(text, fallback || text);
  }

  return result;
}

async function translateViaSiteApi(
  texts: string[],
  target: TranslateTarget,
  fetchImpl: typeof fetch,
): Promise<Map<string, string>> {
  const origin = SITE.replace(/\/$/, "");
  try {
    const response = await fetchImpl(`${origin}${TRANSLATE_PATH}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ lang: target, texts }),
    });
    if (!response.ok) {
      console.error(
        `Notify translate API HTTP ${response.status}; falling back to local translators.`,
      );
      return new Map();
    }
    const body = (await response.json()) as TranslateApiResponse;
    const map = new Map<string, string>();
    for (const [key, value] of Object.entries(body.translations ?? {})) {
      if (typeof value === "string" && value.trim()) {
        map.set(key, value.trim());
      }
    }
    return map;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Notify translate API failed: ${message}`);
    return new Map();
  }
}
