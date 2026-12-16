import { describe, expect, it } from "vitest";
import {
  clampPage,
  parsePageParam,
  slicePage,
  totalPages,
} from "./pagination.ts";

describe("pagination helpers", () => {
  it("parses page query values", () => {
    expect(parsePageParam(null)).toBe(1);
    expect(parsePageParam("2")).toBe(2);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("nope")).toBe(1);
  });

  it("computes total pages and clamps", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(10)).toBe(1);
    expect(totalPages(11)).toBe(2);
    expect(clampPage(99, 25)).toBe(3);
  });

  it("slices items for a page", () => {
    const items = Array.from({ length: 12 }, (_, i) => i + 1);
    expect(slicePage(items, 1)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(slicePage(items, 2)).toEqual([11, 12]);
  });
});
