import type { TranslateTarget } from "./translate-statuses.ts";

export const TRANSLATION_CACHE_KEY = "kurjerzy-tr-v1";

export type TranslationCacheStore = Partial<
  Record<TranslateTarget, Record<string, string>>
>;

export function readTranslationCache(
  raw: string | null,
): TranslationCacheStore {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {};
    }
    return parsed as TranslationCacheStore;
  } catch {
    return {};
  }
}

export function cacheLookup(
  store: TranslationCacheStore,
  target: TranslateTarget,
  text: string,
): string | null {
  const trimmed = text.trim();
  const bucket = store[target];
  if (!bucket) return null;
  return bucket[text] ?? bucket[trimmed] ?? null;
}

export function cachePut(
  store: TranslationCacheStore,
  target: TranslateTarget,
  source: string,
  translated: string,
): TranslationCacheStore {
  const key = source.trim();
  const value = translated.trim();
  if (!key || !value) return store;
  // Echoed originals are misses — keep them out of cache so the next lookup retries.
  if (key.toLocaleLowerCase("pl-PL") === value.toLocaleLowerCase("pl-PL")) {
    return store;
  }
  const bucket = { ...(store[target] ?? {}) };
  bucket[key] = value;
  return { ...store, [target]: bucket };
}

export function cachePutMany(
  store: TranslationCacheStore,
  target: TranslateTarget,
  pairs: Iterable<[string, string]>,
): TranslationCacheStore {
  let next = store;
  for (const [source, translated] of pairs) {
    next = cachePut(next, target, source, translated);
  }
  return next;
}

/** Browser localStorage helpers (no-op safe outside window). */
export function loadBrowserTranslationCache(): TranslationCacheStore {
  try {
    return readTranslationCache(localStorage.getItem(TRANSLATION_CACHE_KEY));
  } catch {
    return {};
  }
}

export function saveBrowserTranslationCache(
  store: TranslationCacheStore,
): void {
  try {
    localStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(store));
  } catch {
    // quota / private mode
  }
}
