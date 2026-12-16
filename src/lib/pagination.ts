/** Match upstream DataTables default page length. */
export const PAGE_SIZE = 10;

export function parsePageParam(raw: string | null | undefined): number {
  const n = Number.parseInt(String(raw ?? "1"), 10);
  if (!Number.isFinite(n) || n < 1) {
    return 1;
  }
  return Math.floor(n);
}

export function totalPages(totalItems: number, pageSize = PAGE_SIZE): number {
  if (totalItems <= 0) {
    return 1;
  }
  return Math.ceil(totalItems / pageSize);
}

export function clampPage(
  page: number,
  totalItems: number,
  pageSize = PAGE_SIZE,
): number {
  return Math.min(Math.max(1, page), totalPages(totalItems, pageSize));
}

export function slicePage<T>(
  items: T[],
  page: number,
  pageSize = PAGE_SIZE,
): T[] {
  const safe = clampPage(page, items.length, pageSize);
  const start = (safe - 1) * pageSize;
  return items.slice(start, start + pageSize);
}
