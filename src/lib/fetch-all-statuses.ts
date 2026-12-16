import {
  parseStatuses,
  statusFingerprint,
  trackingUrl,
  type TrackingStatus,
} from "./parse-statuses.ts";
import { PAGE_SIZE } from "./pagination.ts";

const MAX_UPSTREAM_PAGES = 20;

export function mergeUniqueStatuses(
  batches: TrackingStatus[][],
): TrackingStatus[] {
  const seen = new Set<string>();
  const out: TrackingStatus[] = [];
  for (const batch of batches) {
    for (const status of batch) {
      const fingerprint = statusFingerprint(status);
      if (seen.has(fingerprint)) {
        continue;
      }
      seen.add(fingerprint);
      out.push(status);
    }
  }
  return out;
}

export function upstreamTrackingUrl(trackNumber: string, page: number): string {
  const base = trackingUrl(trackNumber);
  if (page <= 1) {
    return base;
  }
  return `${base}?page=${page}`;
}

/**
 * Fetch every upstream page and merge unique statuses.
 * Stops when a page is empty, adds nothing new, or is shorter than PAGE_SIZE.
 */
export async function fetchAllStatuses(
  trackNumber: string,
  fetchHtml: (url: string) => Promise<string>,
): Promise<TrackingStatus[]> {
  const batches: TrackingStatus[][] = [];

  for (let page = 1; page <= MAX_UPSTREAM_PAGES; page += 1) {
    const html = await fetchHtml(upstreamTrackingUrl(trackNumber, page));
    const batch = parseStatuses(html);
    if (batch.length === 0) {
      break;
    }

    const before = mergeUniqueStatuses(batches).length;
    batches.push(batch);
    const after = mergeUniqueStatuses(batches).length;
    if (after === before) {
      break;
    }
    if (batch.length < PAGE_SIZE) {
      break;
    }
  }

  return mergeUniqueStatuses(batches);
}
