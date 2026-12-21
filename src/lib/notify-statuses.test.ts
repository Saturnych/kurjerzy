import { describe, expect, it } from "vitest";
import { statusFingerprint, type TrackingStatus } from "./parse-statuses.ts";
import { SITE } from "./site.ts";
import {
  TELEGRAM_TEXT_LIMIT,
  formatTelegramMessage,
  selectStatusesToNotify,
  statusesNewerThan,
} from "./notify-statuses.ts";

function status(
  timestamp: string,
  description: string,
  code = "IN_TRANSIT",
): TrackingStatus {
  return {
    status: code,
    location: "Warsaw",
    timestamp,
    description,
  };
}

const newest = status("2026-03-18 10:00:00", "Out for delivery");
const middle = status("2026-03-17 10:00:00", "Arrived at facility");
const older = status("2026-03-16 10:00:00", "Departed facility");
const oldest = status("2026-03-15 10:00:00", "Label created");

const snapshot = [newest, middle, older, oldest];

describe("statusesNewerThan", () => {
  it("returns only the latest status on first run", () => {
    expect(statusesNewerThan(snapshot, null)).toEqual([newest]);
  });

  it("returns empty when the latest fingerprint was already notified", () => {
    expect(statusesNewerThan(snapshot, statusFingerprint(newest))).toEqual([]);
  });

  it("returns every status after the previous fingerprint", () => {
    expect(statusesNewerThan(snapshot, statusFingerprint(older))).toEqual([
      newest,
      middle,
    ]);
  });

  it("falls back to latest when the previous fingerprint is missing", () => {
    expect(statusesNewerThan(snapshot, "missing|fingerprint")).toEqual([
      newest,
    ]);
  });

  it("returns empty for an empty snapshot", () => {
    expect(statusesNewerThan([], null)).toEqual([]);
  });
});

describe("selectStatusesToNotify", () => {
  it("skips when nothing is new and force is off", () => {
    expect(
      selectStatusesToNotify(snapshot, statusFingerprint(newest), false),
    ).toEqual({ toSend: [], latest: newest });
  });

  it("resends latest when force is on and nothing is new", () => {
    expect(
      selectStatusesToNotify(snapshot, statusFingerprint(newest), true),
    ).toEqual({ toSend: [newest], latest: newest });
  });

  it("returns all new statuses even when force is on", () => {
    expect(
      selectStatusesToNotify(snapshot, statusFingerprint(oldest), true),
    ).toEqual({
      toSend: [newest, middle, older],
      latest: newest,
    });
  });

  it("returns null when there are no statuses", () => {
    expect(selectStatusesToNotify([], null, false)).toBeNull();
  });
});

describe("formatTelegramMessage", () => {
  const track = "KJ22002807965";
  const link = `${SITE.replace(/\/$/, "")}/${track}`;

  it("keeps the single-status layout", () => {
    const text = formatTelegramMessage(track, [newest]);
    expect(text).toContain(`Kurjerzy: новый статус для ${track}`);
    expect(text).toContain("Статус: Out for delivery");
    expect(text).toContain(link);
  });

  it("lists every new status newest-first", () => {
    const text = formatTelegramMessage(track, [newest, middle]);
    expect(text).toContain(`Kurjerzy: новые статусы для ${track} (2)`);
    expect(text.indexOf("Out for delivery")).toBeLessThan(
      text.indexOf("Arrived at facility"),
    );
    expect(text).toContain("1)");
    expect(text).toContain("2)");
    expect(text).toContain(link);
  });

  it("stays within the Telegram length limit", () => {
    const long = Array.from({ length: 80 }, (_, i) =>
      status(
        `2026-03-18 10:${String(i).padStart(2, "0")}:00`,
        `Status ${i} ${"x".repeat(80)}`,
      ),
    );
    const text = formatTelegramMessage(track, long);
    expect(text.length).toBeLessThanOrEqual(TELEGRAM_TEXT_LIMIT);
    expect(text).toContain("Status 0");
  });
});
