import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, isLocale, t } from "./i18n.ts";

describe("i18n", () => {
  it("recognizes supported locales", () => {
    expect(isLocale("ru")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("pl")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it("interpolates message variables", () => {
    expect(t("en", "found", { count: 2, source: "https://example.com" })).toBe(
      "Found 2 events · source: https://example.com",
    );
  });

  it("defaults to Russian locale constant", () => {
    expect(DEFAULT_LOCALE).toBe("ru");
  });
});
