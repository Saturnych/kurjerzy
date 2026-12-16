import { describe, expect, it, vi } from "vitest";
import {
  fetchAllStatuses,
  mergeUniqueStatuses,
  upstreamTrackingUrl,
} from "./fetch-all-statuses.ts";
import type { TrackingStatus } from "./parse-statuses.ts";

function status(
  partial: Partial<TrackingStatus> & Pick<TrackingStatus, "timestamp">,
): TrackingStatus {
  return {
    status: "DP",
    location: "Gdansk",
    description: "Wyjechało z obiektu",
    ...partial,
  };
}

function htmlWith(statuses: TrackingStatus[]): string {
  return `<script>var statuses = ${JSON.stringify(statuses)};</script>`;
}

describe("mergeUniqueStatuses", () => {
  it("dedupes by fingerprint across pages", () => {
    const a = status({ timestamp: "2026-01-01 10:00:00" });
    const b = status({ timestamp: "2026-01-02 10:00:00" });
    expect(mergeUniqueStatuses([[a, b], [b]])).toEqual([a, b]);
  });
});

describe("upstreamTrackingUrl", () => {
  it("adds page query from the second page", () => {
    expect(upstreamTrackingUrl("KJ22002807965", 1)).toBe(
      "https://www.kurjerzy.pl/t/KJ22002807965",
    );
    expect(upstreamTrackingUrl("KJ22002807965", 2)).toBe(
      "https://www.kurjerzy.pl/t/KJ22002807965?page=2",
    );
  });
});

describe("fetchAllStatuses", () => {
  it("stops when a page adds no new statuses", async () => {
    const page1 = Array.from({ length: 10 }, (_, i) =>
      status({ timestamp: `2026-01-01 ${String(i).padStart(2, "0")}:00:00` }),
    );
    const fetchHtml = vi.fn(async (url: string) => {
      if (url.includes("page=2")) return htmlWith(page1);
      return htmlWith(page1);
    });

    const result = await fetchAllStatuses("KJ22002807965", fetchHtml);
    expect(result).toHaveLength(10);
    expect(fetchHtml).toHaveBeenCalledTimes(2);
  });

  it("merges distinct pages until a short final page", async () => {
    const page1 = Array.from({ length: 10 }, (_, i) =>
      status({ timestamp: `2026-01-01 ${String(i).padStart(2, "0")}:00:00` }),
    );
    const page2 = [
      status({ timestamp: "2026-01-02 10:00:00" }),
      status({ timestamp: "2026-01-02 11:00:00" }),
    ];
    const fetchHtml = vi.fn(async (url: string) => {
      if (url.includes("page=2")) return htmlWith(page2);
      return htmlWith(page1);
    });

    const result = await fetchAllStatuses("KJ22002807965", fetchHtml);
    expect(result).toHaveLength(12);
    expect(fetchHtml).toHaveBeenCalledTimes(2);
  });
});
