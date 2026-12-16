import {
  formatTableRows,
  isTrackNumber,
  trackNumberFromPath,
  trackingUrl,
  type TrackingStatus,
} from "../lib/parse-statuses";
import { t, type Locale } from "../lib/i18n";
import { getActiveLocale, onLocaleChange } from "./ui-chrome";

type TrackApiResponse = {
  trackNumber?: string;
  source?: string;
  locale?: Locale;
  translated?: boolean;
  statuses?: TrackingStatus[];
  error?: string;
};

type LastResult =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | {
      kind: "success";
      trackNumber: string;
      source: string;
      locale: Locale;
      statuses: TrackingStatus[];
    }
  | { kind: "idle" };

let lastResult: LastResult = { kind: "idle" };

function setMeta(
  el: HTMLElement,
  text: string,
  tone: "info" | "error" = "info",
): void {
  el.hidden = !text;
  el.dataset.tone = tone;
  el.textContent = text;
}

function renderTable(
  container: HTMLElement,
  statuses: TrackingStatus[],
  locale: Locale,
): void {
  const rows = formatTableRows(statuses);
  if (rows.length === 0) {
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
  `;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function apiUrl(trackNumber: string, locale: Locale): string {
  const params = new URLSearchParams({
    number: trackNumber,
    lang: locale,
  });
  return `/api/track?${params.toString()}`;
}

function syncTrackPath(trackNumber: string): void {
  const next = `/${encodeURIComponent(trackNumber)}`;
  if (window.location.pathname === next) {
    return;
  }
  window.history.pushState({ trackNumber }, "", next);
}

async function lookup(
  trackNumber: string,
  locale: Locale,
): Promise<{
  statuses: TrackingStatus[];
  source: string;
  locale: Locale;
}> {
  const response = await fetch(apiUrl(trackNumber, locale), {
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
    locale: payload?.locale ?? locale,
  };
}

function paintResult(
  meta: HTMLElement,
  results: HTMLElement,
  locale: Locale,
): void {
  if (lastResult.kind === "idle") {
    return;
  }
  if (lastResult.kind === "empty") {
    setMeta(meta, "", "info");
    renderTable(results, [], locale);
    return;
  }
  if (lastResult.kind === "error") {
    setMeta(meta, lastResult.message, "error");
    renderTable(results, [], locale);
    return;
  }

  renderTable(results, lastResult.statuses, locale);
  setMeta(
    meta,
    t(locale, "found", {
      count: lastResult.statuses.length,
      source: lastResult.source,
    }),
  );
}

async function runLookup(
  trackNumber: string,
  input: HTMLInputElement,
  button: HTMLButtonElement,
  meta: HTMLElement,
  results: HTMLElement,
  options: { syncPath?: boolean } = {},
): Promise<void> {
  const locale = getActiveLocale();
  const normalized = trackNumber.trim();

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
    syncTrackPath(normalized);
  }

  button.disabled = true;
  setMeta(meta, t(locale, locale === "pl" ? "searching" : "translating"));
  renderTable(results, [], locale);

  try {
    const {
      statuses,
      source,
      locale: responseLocale,
    } = await lookup(normalized, locale);
    if (statuses.length === 0) {
      lastResult = {
        kind: "error",
        message: t(locale, "notFound", { track: normalized, source }),
      };
      paintResult(meta, results, locale);
      return;
    }

    lastResult = {
      kind: "success",
      trackNumber: normalized,
      source,
      locale: responseLocale,
      statuses,
    };
    paintResult(meta, results, locale);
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
    if (lastResult.kind === "success" && lastResult.locale !== locale) {
      void runLookup(lastResult.trackNumber, input, button, meta, results, {
        syncPath: false,
      });
      return;
    }
    paintResult(meta, results, locale);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void runLookup(input.value, input, button, meta, results);
  });

  window.addEventListener("popstate", () => {
    const fromPath = trackNumberFromPath(window.location.pathname);
    if (fromPath) {
      void runLookup(fromPath, input, button, meta, results, {
        syncPath: false,
      });
      return;
    }
    input.value = "";
    lastResult = { kind: "idle" };
    setMeta(meta, "");
    renderTable(results, [], getActiveLocale());
  });

  const initial = trackNumberFromPath(window.location.pathname);
  if (initial) {
    void runLookup(initial, input, button, meta, results, { syncPath: false });
  }
}
