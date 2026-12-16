import { dictionaryLookup } from "./status-dictionary.ts";
import {
  applyTranslations,
  collectTranslatableTexts,
  type TranslateTarget,
} from "./translate-statuses.ts";
import type { TrackingStatus } from "./parse-statuses.ts";
import {
  cacheLookup,
  cachePutMany,
  type TranslationCacheStore,
} from "./translation-cache.ts";

export type TranslateBatchFn = (
  texts: string[],
  target: TranslateTarget,
) => Promise<Map<string, string>>;

/** Instant lookup from built-in dictionary + browser cache (no network). */
export function resolveLocalTranslations(
  statuses: TrackingStatus[],
  target: TranslateTarget,
  store: TranslationCacheStore,
): {
  statuses: TrackingStatus[];
  missing: string[];
} {
  const texts = collectTranslatableTexts(statuses);
  const resolved = new Map<string, string>();
  const missing: string[] = [];

  for (const text of texts) {
    const fromDict = dictionaryLookup(text, target);
    if (fromDict) {
      resolved.set(text, fromDict);
      continue;
    }
    const fromCache = cacheLookup(store, target, text);
    if (fromCache) {
      resolved.set(text, fromCache);
      continue;
    }
    missing.push(text);
  }

  return {
    statuses: applyTranslations(statuses, resolved),
    missing,
  };
}

/**
 * Resolve translations from dictionary + cache; call translateBatch only for misses.
 */
export async function localizeStatuses(
  statuses: TrackingStatus[],
  target: TranslateTarget,
  store: TranslationCacheStore,
  translateBatch: TranslateBatchFn,
): Promise<{
  statuses: TrackingStatus[];
  store: TranslationCacheStore;
  missingCount: number;
}> {
  const local = resolveLocalTranslations(statuses, target, store);
  let nextStore = store;
  const resolved = new Map<string, string>();

  // Seed with whatever local resolution already applied via applyTranslations:
  // re-collect by comparing missing set only.
  if (local.missing.length === 0) {
    return {
      statuses: local.statuses,
      store: nextStore,
      missingCount: 0,
    };
  }

  const fetched = await translateBatch(local.missing, target);
  for (const text of local.missing) {
    resolved.set(text, fetched.get(text) ?? text);
  }
  nextStore = cachePutMany(nextStore, target, fetched);

  // Merge local (dict/cache) + fetched: apply fetched on top of originals again
  // with a full map built from both sources.
  const texts = collectTranslatableTexts(statuses);
  const full = new Map<string, string>();
  for (const text of texts) {
    const fromDict = dictionaryLookup(text, target);
    if (fromDict) {
      full.set(text, fromDict);
      continue;
    }
    const fromCache = cacheLookup(nextStore, target, text);
    if (fromCache) {
      full.set(text, fromCache);
      continue;
    }
    full.set(text, resolved.get(text) ?? text);
  }

  return {
    statuses: applyTranslations(statuses, full),
    store: nextStore,
    missingCount: local.missing.length,
  };
}
