import { describe, expect, it } from "vitest";
import { isTheme, resolveTheme } from "./theme.ts";

describe("theme", () => {
  it("recognizes theme values", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("system")).toBe(false);
    expect(isTheme(undefined)).toBe(false);
  });

  it("prefers a stored theme over system default", () => {
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
  });

  it("falls back to light when nothing is stored", () => {
    expect(resolveTheme(null)).toBe("light");
  });
});
