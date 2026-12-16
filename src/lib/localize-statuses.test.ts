import { describe, expect, it, vi } from "vitest";
import type { TrackingStatus } from "./parse-statuses.ts";
import {
  localizeStatuses,
  resolveLocalTranslations,
} from "./localize-statuses.ts";

const statuses: TrackingStatus[] = [
  {
    status: "DP",
    location: "Gdansk, Polska",
    timestamp: "2026-12-11 20:14:00",
    description: "Wyjechało z obiektu",
  },
  {
    status: "XX",
    location: "Nowhere",
    timestamp: "2026-12-11 10:00:00",
    description: "Custom rare status",
  },
];

describe("resolveLocalTranslations", () => {
  it("applies dictionary instantly and lists misses", () => {
    const result = resolveLocalTranslations(statuses, "ru", {});
    expect(result.statuses[0]?.description).toBe("Выбыло из объекта");
    expect(result.missing.sort()).toEqual(
      ["Custom rare status", "Nowhere"].sort(),
    );
  });
});

describe("localizeStatuses", () => {
  it("uses dictionary and only fetches missing phrases", async () => {
    const translateBatch = vi.fn(async (texts: string[]) => {
      const map = new Map<string, string>();
      for (const text of texts) map.set(text, `T:${text}`);
      return map;
    });

    const result = await localizeStatuses(statuses, "ru", {}, translateBatch);

    expect(translateBatch).toHaveBeenCalledTimes(1);
    const missing = translateBatch.mock.calls[0]?.[0] as string[];
    expect(missing.sort()).toEqual(["Custom rare status", "Nowhere"].sort());
    expect(result.statuses[0]?.description).toBe("Выбыло из объекта");
    expect(result.statuses[0]?.location).toBe("Gdansk, Польша");
    expect(result.statuses[1]?.description).toBe("T:Custom rare status");
    expect(result.missingCount).toBe(2);
  });

  it("skips API when everything is cached", async () => {
    const translateBatch = vi.fn(async () => new Map<string, string>());
    const store = {
      ru: {
        "Custom rare status": "Редкий статус",
        Nowhere: "Нигде",
      },
    };

    const result = await localizeStatuses(
      statuses,
      "ru",
      store,
      translateBatch,
    );
    expect(translateBatch).not.toHaveBeenCalled();
    expect(result.missingCount).toBe(0);
    expect(result.statuses[1]?.description).toBe("Редкий статус");
  });
});
