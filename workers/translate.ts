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

async function translateWithWorkersAi(
  ai: AiTranslator,
  text: string,
  target: TranslateTarget,
): Promise<string | null> {
  const result = await ai.run("@cf/meta/m2m100-1.2b", {
    text,
    source_lang: "pl",
    target_lang: target,
  });
  const translated = result.translated_text?.trim();
  return translated ? translated : null;
}

async function translateWithMyMemory(
  text: string,
  target: TranslateTarget,
): Promise<string | null> {
  const url = new URL(MYMEMORY_URL);
  url.searchParams.set("q", text);
  url.searchParams.set("langpair", `pl|${target}`);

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
  if (!translated) {
    return null;
  }
  // MyMemory sometimes echoes the query with a WARNING prefix on failure.
  if (/^MYMEMORY WARNING/i.test(translated)) {
    return null;
  }
  return translated;
}

/**
 * Translate Polish text to ru/en.
 * Prefers Cloudflare Workers AI; falls back to MyMemory (no API key).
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

  if (ai) {
    try {
      const fromAi = await translateWithWorkersAi(ai, trimmed, target);
      if (fromAi) return fromAi;
    } catch {
      // fall through to MyMemory
    }
  }

  try {
    const fromMemory = await translateWithMyMemory(trimmed, target);
    if (fromMemory) return fromMemory;
  } catch {
    // keep original
  }

  return trimmed;
}
