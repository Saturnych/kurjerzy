import {
  formatTableRows,
  isTrackNumber,
  trackNumberFromPath,
  trackingUrl,
  type TrackingStatus,
} from "../lib/parse-statuses";
import { t, type Locale } from "../lib/i18n";
import {
  localizeStatuses,
  resolveLocalTranslations,
} from "../lib/localize-statuses";
import {
  PAGE_SIZE,
  clampPage,
  parsePageParam,
  slicePage,
  totalPages,
} from "../lib/pagination";
import type { TranslateTarget } from "../lib/translate-statuses";
import {
  loadBrowserTranslationCache,
  saveBrowserTranslationCache,
} from "../lib/translation-cache";
import { getActiveLocale, onLocaleChange } from "./ui-chrome";

type TrackApiResponse = {
  trackNumber?: string;
  source?: string;
  locale?: Locale;
  translated?: boolean;
  statuses?: TrackingStatus[];
  error?: string;
};

type TranslateApiResponse = {
  lang?: TranslateTarget;
  translations?: Record<string, string>;
  error?: string;
};

type LastResult =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | {
      kind: "success";
      trackNumber: string;
      source: string;
      page: number;
      /** Original Polish statuses from kurjerzy.pl (all pages merged). */
      statuses: TrackingStatus[];
      /** Localized view for the active locale (may equal originals while pending). */
      displayStatuses: TrackingStatus[];
      displayLocale: Locale;
    }
  | { kind: "idle" };

let lastResult: LastResult = { kind: "idle" };
let localizeSeq = 0;

function setMeta(
  el: HTMLElement,
  text: string,
  tone: "info" | "error" = "info",
): void {
  el.hidden = !text;
  el.dataset.tone = tone;
  el.textContent = text;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function currentPageFromUrl(): number {
  return parsePageParam(new URL(window.location.href).searchParams.get("page"));
}

function syncTrackPath(trackNumber: string, page = 1): void {
  const path = `/${encodeURIComponent(trackNumber)}`;
  const next =
    page <= 1 ? path : `${path}?page=${encodeURIComponent(String(page))}`;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current === next) {
    return;
  }
  window.history.pushState({ trackNumber, page }, "", next);
}

function renderPager(locale: Locale, page: number, pages: number): string {
  if (pages <= 1) {
    return "";
  }

  const prevDisabled = page <= 1 ? "disabled" : "";
  const nextDisabled = page >= pages ? "disabled" : "";

  return `
    <nav class="pager" aria-label="${escapeHtml(t(locale, "pageOf", { page, pages }))}">
      <button type="button" data-page-action="prev" ${prevDisabled}>
        ${escapeHtml(t(locale, "pagePrev"))}
      </button>
      <span class="pager-status">${escapeHtml(t(locale, "pageOf", { page, pages }))}</span>
      <button type="button" data-page-action="next" ${nextDisabled}>
        ${escapeHtml(t(locale, "pageNext"))}
      </button>
    </nav>
  `;
}

function renderTable(
  container: HTMLElement,
  statuses: TrackingStatus[],
  locale: Locale,
  page: number,
): void {
  const pages = totalPages(statuses.length, PAGE_SIZE);
  const safePage = clampPage(page, statuses.length, PAGE_SIZE);
  const rows = formatTableRows(slicePage(statuses, safePage, PAGE_SIZE));

  if (statuses.length === 0) {
    container.innerHTML = "";
    container.hidden = true;
    return;
  }

  const body = rows
    .map(
      (row) => `<tr>
        <td>${escapeHtml(row.data)}</td>
        <td>${escapeHtml(row.status)}</td>
        <td>${escapeHtml(row.miejsce)}</td>
      </tr>`,
    )
    .join("");

  container.hidden = false;
  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>${escapeHtml(t(locale, "colDate"))}</th>
            <th>${escapeHtml(t(locale, "colStatus"))}</th>
            <th>${escapeHtml(t(locale, "colPlace"))}</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
    ${renderPager(locale, safePage, pages)}
  `;
}

function apiUrl(trackNumber: string): string {
  const params = new URLSearchParams({ number: trackNumber });
  return `/api/track?${params.toString()}`;
}

async function lookup(
  trackNumber: string,
  locale: Locale,
): Promise<{
  statuses: TrackingStatus[];
  source: string;
}> {
  const response = await fetch(apiUrl(trackNumber), {
    headers: { Accept: "application/json" },
  });

  let payload: TrackApiResponse | null;
  try {
    payload = (await response.json()) as TrackApiResponse;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(
      payload?.error ?? t(locale, "lookupFailed", { status: response.status }),
    );
  }

  return {
    statuses: payload?.statuses ?? [],
    source: payload?.source ?? trackingUrl(trackNumber),
  };
}

async function fetchTranslations(
  texts: string[],
  target: TranslateTarget,
): Promise<Map<string, string>> {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ lang: target, texts }),
  });

  let payload: TranslateApiResponse | null;
  try {
    payload = (await response.json()) as TranslateApiResponse;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.error ?? `Translate HTTP ${response.status}`);
  }

  const map = new Map<string, string>();
  for (const [source, translated] of Object.entries(
    payload?.translations ?? {},
  )) {
    map.set(source, translated);
  }
  return map;
}

function paintResult(
  meta: HTMLElement,
  results: HTMLElement,
  locale: Locale,
  metaOverride?: string,
): void {
  if (lastResult.kind === "idle") {
    return;
  }
  if (lastResult.kind === "empty") {
    setMeta(meta, "", "info");
    renderTable(results, [], locale, 1);
    return;
  }
  if (lastResult.kind === "error") {
    setMeta(meta, lastResult.message, "error");
    renderTable(results, [], locale, 1);
    return;
  }

  const page = clampPage(
    lastResult.page,
    lastResult.displayStatuses.length,
    PAGE_SIZE,
  );
  renderTable(results, lastResult.displayStatuses, locale, page);
  setMeta(
    meta,
    metaOverride ??
      t(locale, "found", {
        count: lastResult.statuses.length,
      }),
  );
}

function setPage(
  page: number,
  meta: HTMLElement,
  results: HTMLElement,
  options: { syncPath?: boolean } = {},
): void {
  if (lastResult.kind !== "success") {
    return;
  }

  const nextPage = clampPage(page, lastResult.statuses.length, PAGE_SIZE);
  lastResult = { ...lastResult, page: nextPage };
  if (options.syncPath !== false) {
    syncTrackPath(lastResult.trackNumber, nextPage);
  }
  paintResult(meta, results, getActiveLocale());
}

/**
 * 1) Polish originals already on screen
 * 2) Instant dict + localStorage overlay
 * 3) Network only for unknown phrases, then refresh
 */
async function applyLocalization(
  meta: HTMLElement,
  results: HTMLElement,
  locale: Locale,
): Promise<void> {
  if (lastResult.kind !== "success") {
    return;
  }

  if (locale === "pl") {
    lastResult = {
      ...lastResult,
      displayStatuses: lastResult.statuses,
      displayLocale: "pl",
    };
    paintResult(meta, results, locale);
    return;
  }

  const seq = ++localizeSeq;
  const originals = lastResult.statuses;
  const store = loadBrowserTranslationCache();

  const local = resolveLocalTranslations(originals, locale, store);
  if (seq !== localizeSeq || lastResult.kind !== "success") {
    return;
  }
  lastResult = {
    ...lastResult,
    displayStatuses: local.statuses,
    displayLocale: locale,
  };
  paintResult(
    meta,
    results,
    locale,
    local.missing.length > 0 ? t(locale, "translating") : undefined,
  );

  if (local.missing.length === 0) {
    return;
  }

  try {
    const { statuses, store: nextStore } = await localizeStatuses(
      originals,
      locale,
      store,
      fetchTranslations,
    );
    if (seq !== localizeSeq || lastResult.kind !== "success") {
      return;
    }
    saveBrowserTranslationCache(nextStore);
    lastResult = {
      ...lastResult,
      displayStatuses: statuses,
      displayLocale: locale,
    };
    paintResult(meta, results, locale);
  } catch {
    if (seq !== localizeSeq || lastResult.kind !== "success") {
      return;
    }
    paintResult(meta, results, locale);
  }
}

async function runLookup(
  trackNumber: string,
  input: HTMLInputElement,
  button: HTMLButtonElement,
  meta: HTMLElement,
  results: HTMLElement,
  options: { syncPath?: boolean; page?: number } = {},
): Promise<void> {
  const locale = getActiveLocale();
  const normalized = trackNumber.trim();
  const page = options.page ?? currentPageFromUrl();

  if (!normalized) {
    lastResult = { kind: "error", message: t(locale, "enterTrack") };
    paintResult(meta, results, locale);
    return;
  }

  if (!isTrackNumber(normalized)) {
    lastResult = { kind: "error", message: t(locale, "enterTrack") };
    paintResult(meta, results, locale);
    return;
  }

  input.value = normalized;
  if (options.syncPath !== false) {
    syncTrackPath(normalized, page);
  }

  button.disabled = true;
  setMeta(meta, t(locale, "searching"));
  renderTable(results, [], locale, 1);

  try {
    const { statuses, source } = await lookup(normalized, locale);
    if (statuses.length === 0) {
      lastResult = {
        kind: "error",
        message: t(locale, "notFound", { track: normalized, source }),
      };
      paintResult(meta, results, locale);
      return;
    }

    const safePage = clampPage(page, statuses.length, PAGE_SIZE);
    lastResult = {
      kind: "success",
      trackNumber: normalized,
      source,
      page: safePage,
      statuses,
      displayStatuses: statuses,
      displayLocale: "pl",
    };
    if (options.syncPath !== false || safePage !== page) {
      syncTrackPath(normalized, safePage);
    }
    paintResult(meta, results, locale);

    if (locale !== "pl") {
      await applyLocalization(meta, results, locale);
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : t(locale, "searchError");
    lastResult = { kind: "error", message };
    paintResult(meta, results, locale);
  } finally {
    button.disabled = false;
  }
}

export function initTrackForm(root: ParentNode = document): void {
  const form = root.querySelector<HTMLFormElement>("[data-track-form]");
  const input = root.querySelector<HTMLInputElement>("[data-track-input]");
  const button = root.querySelector<HTMLButtonElement>("[data-track-submit]");
  const meta = root.querySelector<HTMLElement>("[data-track-meta]");
  const results = root.querySelector<HTMLElement>("[data-track-results]");

  if (!form || !input || !button || !meta || !results) {
    return;
  }

  onLocaleChange((locale) => {
    if (lastResult.kind !== "success") {
      paintResult(meta, results, locale);
      return;
    }

    paintResult(meta, results, locale);

    if (lastResult.displayLocale === locale) {
      return;
    }

    void applyLocalization(meta, results, locale);
  });

  results.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const action =
      target.closest<HTMLElement>("[data-page-action]")?.dataset.pageAction;
    if (!action || lastResult.kind !== "success") {
      return;
    }
    if (action === "prev") {
      setPage(lastResult.page - 1, meta, results);
      return;
    }
    if (action === "next") {
      setPage(lastResult.page + 1, meta, results);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void runLookup(input.value, input, button, meta, results, { page: 1 });
  });

  window.addEventListener("popstate", () => {
    const fromPath = trackNumberFromPath(window.location.pathname);
    if (fromPath) {
      if (
        lastResult.kind === "success" &&
        lastResult.trackNumber === fromPath
      ) {
        setPage(currentPageFromUrl(), meta, results, { syncPath: false });
        return;
      }
      void runLookup(fromPath, input, button, meta, results, {
        syncPath: false,
        page: currentPageFromUrl(),
      });
      return;
    }
    input.value = "";
    lastResult = { kind: "idle" };
    setMeta(meta, "");
    renderTable(results, [], getActiveLocale(), 1);
  });

  const initial = trackNumberFromPath(window.location.pathname);
  if (initial) {
    void runLookup(initial, input, button, meta, results, {
      syncPath: false,
      page: currentPageFromUrl(),
    });
  }
}
