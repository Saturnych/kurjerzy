export type TrackingStatus = {
  status: string;
  location: string;
  timestamp: string;
  description: string;
};

export type TableRow = {
  data: string;
  status: string;
  miejsce: string;
};

const STATUSES_RE = /var\s+statuses\s*=\s*(\[[\s\S]*?\]);/;

export function parseStatuses(html: string): TrackingStatus[] {
  const match = STATUSES_RE.exec(html);
  if (!match?.[1]) {
    return [];
  }

  const parsed: unknown = JSON.parse(match[1]);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter(isTrackingStatus);
}

function isTrackingStatus(value: unknown): value is TrackingStatus {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const row = value as Record<string, unknown>;
  return (
    typeof row.status === "string" &&
    typeof row.location === "string" &&
    typeof row.timestamp === "string" &&
    typeof row.description === "string"
  );
}

export function latestStatus(
  statuses: TrackingStatus[],
): TrackingStatus | null {
  return statuses[0] ?? null;
}

export function statusFingerprint(status: TrackingStatus): string {
  return [
    status.timestamp,
    status.status,
    status.description,
    status.location,
  ].join("|");
}

export function formatTableRows(statuses: TrackingStatus[]): TableRow[] {
  return statuses.map((item) => ({
    data: item.timestamp,
    status: item.description,
    miejsce: item.location,
  }));
}

export function trackingUrl(trackNumber: string): string {
  const normalized = trackNumber.trim();
  return `https://www.kurjerzy.pl/t/${encodeURIComponent(normalized)}`;
}
