import { describe, expect, it } from "vitest";
import {
  appTrackingUrl,
  formatTableRows,
  isTrackNumber,
  latestStatus,
  parseStatuses,
  statusFingerprint,
  trackingUrl,
  trackNumberFromPath,
  type TrackingStatus,
} from "./parse-statuses.ts";
import { SITE } from "./site.ts";

const sample: TrackingStatus = {
  status: "DELIVERED",
  location: "Warsaw",
  timestamp: "2026-03-16 12:00:00",
  description: "Delivered to recipient",
};

describe("parseStatuses", () => {
  it("parses var statuses from HTML", () => {
    const html = `
      <html><script>
        var statuses = ${JSON.stringify([sample])};
      </script></html>
    `;
    expect(parseStatuses(html)).toEqual([sample]);
  });

  it("returns empty array when statuses are missing or invalid", () => {
    expect(parseStatuses("<html></html>")).toEqual([]);
    expect(parseStatuses("var statuses = {};")).toEqual([]);
    expect(parseStatuses('var statuses = [{"status":1}];')).toEqual([]);
  });
});

describe("status helpers", () => {
  it("takes the first status as latest", () => {
    expect(latestStatus([])).toBeNull();
    expect(latestStatus([sample])).toEqual(sample);
  });

  it("builds a stable fingerprint", () => {
    expect(statusFingerprint(sample)).toBe(
      "2026-03-16 12:00:00|DELIVERED|Delivered to recipient|Warsaw",
    );
  });

  it("maps statuses to table rows", () => {
    expect(formatTableRows([sample])).toEqual([
      {
        data: sample.timestamp,
        status: sample.description,
        miejsce: sample.location,
      },
    ]);
  });
});

describe("tracking URLs", () => {
  it("builds the upstream tracking URL", () => {
    expect(trackingUrl(" KJ22002807965 ")).toBe(
      "https://www.kurjerzy.pl/t/KJ22002807965",
    );
  });

  it("builds the app deep-link from SITE", () => {
    expect(appTrackingUrl("KJ22002807965")).toBe(
      `${SITE.replace(/\/$/, "")}/KJ22002807965`,
    );
  });
});

describe("track number helpers", () => {
  it("validates track numbers", () => {
    expect(isTrackNumber("KJ22002807965")).toBe(true);
    expect(isTrackNumber("ab")).toBe(false);
    expect(isTrackNumber("bad value!")).toBe(false);
  });

  it("extracts track numbers from pathnames", () => {
    expect(trackNumberFromPath("/KJ22002807965")).toBe("KJ22002807965");
    expect(trackNumberFromPath("/KJ22002807965/")).toBe("KJ22002807965");
    expect(trackNumberFromPath("/api")).toBeNull();
    expect(trackNumberFromPath("/favicon.svg")).toBeNull();
    expect(trackNumberFromPath("KJ22002807965")).toBeNull();
  });
});
