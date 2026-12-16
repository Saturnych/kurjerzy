import { describe, expect, it, vi } from "vitest";
import type { TrackingStatus } from "./parse-statuses.ts";
import {
  applyTranslations,
  collectTranslatableTexts,
  translateStatuses,
} from "./translate-statuses.ts";

const statuses: TrackingStatus[] = [
  {
    status: "OK",
    location: "Warszawa",
    timestamp: "2026-03-16 12:00:00",
    description: "Przesyłka doręczona",
  },
  {
    status: "OK",
    location: "Warszawa",
    timestamp: "2026-03-15 10:00:00",
    description: "W doręczeniu",
  },
];

describe("collectTranslatableTexts", () => {
  it("dedupes description and location strings", () => {
    expect(collectTranslatableTexts(statuses).sort()).toEqual(
      ["Przesyłka doręczona", "W doręczeniu", "Warszawa"].sort(),
    );
  });
});

describe("applyTranslations", () => {
  it("replaces description and location when mapped", () => {
    const map = new Map([
      ["Przesyłka doręczona", "Посылка доставлена"],
      ["Warszawa", "Варшава"],
    ]);
    expect(applyTranslations(statuses, map)[0]).toMatchObject({
      description: "Посылка доставлена",
      location: "Варшава",
    });
  });
});

describe("translateStatuses", () => {
  it("translates unique strings once", async () => {
    const translate = vi.fn(async (text: string) => `T:${text}`);
    const result = await translateStatuses(statuses, translate);

    expect(translate).toHaveBeenCalledTimes(3);
    expect(result[0]?.description).toBe("T:Przesyłka doręczona");
    expect(result[0]?.location).toBe("T:Warszawa");
    expect(result[1]?.location).toBe("T:Warszawa");
  });

  it("keeps original text when a translation call fails", async () => {
    const translate = vi.fn(async (text: string) => {
      if (text === "Warszawa") throw new Error("boom");
      return `T:${text}`;
    });
    const result = await translateStatuses(statuses, translate);
    expect(result[0]?.location).toBe("Warszawa");
    expect(result[0]?.description).toBe("T:Przesyłka doręczona");
  });
});
