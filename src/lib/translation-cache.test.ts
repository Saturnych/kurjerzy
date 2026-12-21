import { describe, expect, it } from "vitest";
import {
  cacheLookup,
  cachePut,
  cachePutMany,
  readTranslationCache,
} from "./translation-cache.ts";

describe("translation cache", () => {
  it("reads and looks up stored translations", () => {
    const store = readTranslationCache(
      JSON.stringify({ ru: { "Wyjechało z obiektu": "Выбыло из объекта" } }),
    );
    expect(cacheLookup(store, "ru", "Wyjechało z obiektu")).toBe(
      "Выбыло из объекта",
    );
    expect(cacheLookup(store, "en", "Wyjechało z obiektu")).toBeNull();
  });

  it("puts and merges translations", () => {
    let store = cachePut({}, "en", "Awizo", "Delivery notice");
    store = cachePutMany(store, "en", [["Sortowanie", "Sorting"]]);
    expect(cacheLookup(store, "en", "Awizo")).toBe("Delivery notice");
    expect(cacheLookup(store, "en", "Sortowanie")).toBe("Sorting");
  });

  it("tolerates invalid JSON", () => {
    expect(readTranslationCache("{")).toEqual({});
    expect(readTranslationCache(null)).toEqual({});
  });

  it("does not cache an echoed original", () => {
    const store = cachePut({}, "ru", "DORĘCZONO", "DORĘCZONO");
    expect(cacheLookup(store, "ru", "DORĘCZONO")).toBeNull();
  });
});
