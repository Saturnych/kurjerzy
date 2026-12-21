import {
  appTrackingUrl,
  latestStatus,
  statusFingerprint,
  type TrackingStatus,
} from "./parse-statuses.ts";

/** Telegram sendMessage text limit. */
export const TELEGRAM_TEXT_LIMIT = 4096;

export type NotifySelection = {
  /** Statuses to include in the Telegram body (newest first). */
  toSend: TrackingStatus[];
  /** Latest status of the current snapshot (saved as the new marker). */
  latest: TrackingStatus;
};

/**
 * Statuses newer than the last notified fingerprint.
 * `statuses` is newest-first (same order as parse/fetch).
 *
 * - No previous fingerprint (first run): only the latest status, so the
 *   full history is not dumped.
 * - Previous fingerprint missing from the list: only the latest status.
 * - Otherwise: every status before the previous fingerprint in the list.
 */
export function statusesNewerThan(
  statuses: TrackingStatus[],
  previousFingerprint: string | null,
): TrackingStatus[] {
  const latest = latestStatus(statuses);
  if (!latest) {
    return [];
  }

  if (!previousFingerprint) {
    return [latest];
  }

  const index = statuses.findIndex(
    (status) => statusFingerprint(status) === previousFingerprint,
  );
  if (index === -1) {
    return [latest];
  }

  return statuses.slice(0, index);
}

/**
 * Decide what to send. Empty `toSend` means skip (unless the caller already
 * returned on missing statuses).
 *
 * `FORCE_NOTIFY` with no new events resends the latest status so a manual
 * run still produces a message.
 */
export function selectStatusesToNotify(
  statuses: TrackingStatus[],
  previousFingerprint: string | null,
  forceNotify: boolean,
): NotifySelection | null {
  const latest = latestStatus(statuses);
  if (!latest) {
    return null;
  }

  const newer = statusesNewerThan(statuses, previousFingerprint);
  if (newer.length > 0) {
    return { toSend: newer, latest };
  }

  if (forceNotify) {
    return { toSend: [latest], latest };
  }

  return { toSend: [], latest };
}

function formatStatusBlock(status: TrackingStatus, index?: number): string[] {
  const prefix = index === undefined ? [] : [`${index})`];
  return [
    ...prefix,
    `Дата: ${status.timestamp}`,
    `Статус: ${status.description}`,
    `Место: ${status.location}`,
    `Код: ${status.status}`,
  ];
}

/**
 * Russian Telegram body. One status keeps the previous single-event layout;
 * several new events are listed newest-first.
 */
export function formatTelegramMessage(
  trackNumber: string,
  statuses: TrackingStatus[],
): string {
  if (statuses.length === 0) {
    return "";
  }

  const full = buildTelegramMessage(trackNumber, statuses);
  if (full.length <= TELEGRAM_TEXT_LIMIT) {
    return full;
  }

  // Drop oldest of the new batch until the body fits; keep the newest.
  for (let keep = statuses.length - 1; keep >= 1; keep -= 1) {
    const omitted = statuses.length - keep;
    const note = `\n\n… и ещё ${omitted} более ранних статус(ов)`;
    const candidate = `${buildTelegramMessage(trackNumber, statuses.slice(0, keep))}${note}`;
    if (candidate.length <= TELEGRAM_TEXT_LIMIT) {
      return candidate;
    }
  }

  return `${full.slice(0, TELEGRAM_TEXT_LIMIT - 1)}…`;
}

function buildTelegramMessage(
  trackNumber: string,
  statuses: TrackingStatus[],
): string {
  const link = appTrackingUrl(trackNumber);

  if (statuses.length === 1) {
    const status = statuses[0]!;
    return [
      `Kurjerzy: новый статус для ${trackNumber}`,
      "",
      ...formatStatusBlock(status),
      "",
      link,
    ].join("\n");
  }

  const blocks = statuses.flatMap((status, i) => [
    "",
    ...formatStatusBlock(status, i + 1),
  ]);

  return [
    `Kurjerzy: новые статусы для ${trackNumber} (${statuses.length})`,
    ...blocks,
    "",
    link,
  ].join("\n");
}
