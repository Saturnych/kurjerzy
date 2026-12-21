import { dictionaryLookup } from "../src/lib/status-dictionary.ts";
import type { TranslateTarget } from "../src/lib/translate-statuses.ts";

export type AiTranslator = {
  run(
    model: "@cf/meta/m2m100-1.2b",
    input: {
      text: string;
      source_lang: string;
      target_lang: string;
    },
  ): Promise<{ translated_text?: string }>;
};

const MYMEMORY_URL = "https://api.mymemory.translated.net/get";
const POLISH_MARKS = /[ąćęłńóśźż]/i;

/** True when the candidate is a real translation, not an echo or API warning. */
export function isUsefulTranslation(
  source: string,
  translated: string | null | undefined,
): translated is string {
  const from = source.trim();
  const to = translated?.trim() ?? "";
  if (!from || !to) return false;
  if (/^MYMEMORY WARNING/i.test(to)) return false;
  return from.toLocaleLowerCase("pl-PL") !== to.toLocaleLowerCase("pl-PL");
}

function looksPolish(text: string): boolean {
  return POLISH_MARKS.test(text);
}

async function translateWithWorkersAi(
  ai: AiTranslator,
  text: string,
  target: TranslateTarget,
  sourceLang: string,
): Promise<string | null> {
  const result = await ai.run("@cf/meta/m2m100-1.2b", {
    text,
    source_lang: sourceLang,
    target_lang: target,
  });
  const translated = result.translated_text?.trim();
  return isUsefulTranslation(text, translated) ? translated : null;
}

async function translateWithMyMemory(
  text: string,
  target: TranslateTarget,
  sourceLang: string,
): Promise<string | null> {
  const url = new URL(MYMEMORY_URL);
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", `${sourceLang}|${target}`);

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
  };

  if (body.responseStatus !== 200) {
    return null;
  }

  const translated = body.responseData?.translatedText?.trim();
  return isUsefulTranslation(text, translated) ? translated : null;
}

async function tryAi(
  ai: AiTranslator | undefined,
  text: string,
  target: TranslateTarget,
  sourceLang: string,
): Promise<string | null> {
  if (!ai) return null;
  try {
    return await translateWithWorkersAi(ai, text, target, sourceLang);
  } catch {
    return null;
  }
}

async function tryMyMemory(
  text: string,
  target: TranslateTarget,
  sourceLang: string,
): Promise<string | null> {
  try {
    return await translateWithMyMemory(text, target, sourceLang);
  } catch {
    return null;
  }
}

/**
 * Translate carrier status / location text to ru/en.
 * Tries dictionary, then Workers AI, then MyMemory; if a step echoes the
 * source, the next method is used. Non-Polish leftovers also try English.
 */
export async function translatePolishText(
  text: string,
  target: TranslateTarget,
  ai?: AiTranslator,
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    return text;
  }

  const fromDict = dictionaryLookup(trimmed, target);
  if (fromDict && isUsefulTranslation(trimmed, fromDict)) {
    return fromDict;
  }

  const fromAiPl = await tryAi(ai, trimmed, target, "pl");
  if (fromAiPl) return fromAiPl;

  const fromMemoryPl = await tryMyMemory(trimmed, target, "pl");
  if (fromMemoryPl) return fromMemoryPl;

  if (!looksPolish(trimmed)) {
    const fromAiEn = await tryAi(ai, trimmed, target, "en");
    if (fromAiEn) return fromAiEn;

    const fromMemoryEn = await tryMyMemory(trimmed, target, "en");
    if (fromMemoryEn) return fromMemoryEn;
  }

  return trimmed;
}
