import { describe, expect, it } from "vitest";
import { dictionaryLookup } from "./status-dictionary.ts";

describe("dictionaryLookup", () => {
  it("translates known status phrases", () => {
    expect(dictionaryLookup("Wyjechało z obiektu", "ru")).toBe(
      "Выбыло из объекта",
    );
    expect(dictionaryLookup("Dotarło do obiektu", "en")).toBe(
      "Arrived at facility",
    );
  });

  it("translates country part inside location strings", () => {
    expect(dictionaryLookup("Gdansk, Polska", "ru")).toBe("Gdansk, Польша");
    expect(dictionaryLookup("Koeln, Niemcy", "en")).toBe("Koeln, Germany");
  });

  it("returns null for unknown phrases", () => {
    expect(dictionaryLookup("Nieznany status XYZ", "ru")).toBeNull();
  });

  it("matches delivered status regardless of case and trailing space", () => {
    expect(dictionaryLookup("DORĘCZONO ", "ru")).toBe("Доставлено");
    expect(dictionaryLookup("doręczono", "en")).toBe("Delivered");
  });

  it("translates Yerevan, Armenia as a location", () => {
    expect(dictionaryLookup("Yerevan, Armenia", "ru")).toBe("Ереван, Армения");
  });
});
