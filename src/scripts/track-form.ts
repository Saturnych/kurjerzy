import {
  formatTableRows,
  parseStatuses,
  trackingUrl,
  type TrackingStatus,
} from "../lib/parse-statuses";

// Own Cloudflare Worker proxy (GitHub Pages is static and cannot bypass CORS alone).
const DEFAULT_CORS_PROXY =
  "https://kurjerzy-proxy.saturnych-d88.workers.dev/?url=";

function corsProxyBase(): string {
  const fromEnv = import.meta.env.PUBLIC_CORS_PROXY;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return fromEnv.trim();
  }
  return DEFAULT_CORS_PROXY;
}

function proxiedUrl(target: string): string {
  return `${corsProxyBase()}${encodeURIComponent(target)}`;
}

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
            <th>Data</th>
            <th>Status</th>
            <th>Miejsce</th>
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

async function lookup(trackNumber: string): Promise<TrackingStatus[]> {
  const target = trackingUrl(trackNumber);
  const response = await fetch(proxiedUrl(target), {
    headers: { Accept: "text/html,*/*" },
  });

  if (!response.ok) {
    throw new Error(`Не удалось загрузить статус (${response.status})`);
  }

  const html = await response.text();
  return parseStatuses(html);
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

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const trackNumber = input.value.trim();
    if (!trackNumber) {
      setMeta(meta, "Введите трек-номер", "error");
      renderTable(results, []);
      return;
    }

    button.disabled = true;
    setMeta(meta, "Ищем статусы…");
    renderTable(results, []);

    try {
      const statuses = await lookup(trackNumber);
      if (statuses.length === 0) {
        setMeta(
          meta,
          `Статусы для ${trackNumber} не найдены. Проверьте номер на ${trackingUrl(trackNumber)}`,
          "error",
        );
        return;
      }

      renderTable(results, statuses);
      setMeta(
        meta,
        `Найдено ${statuses.length} событий · источник: ${trackingUrl(trackNumber)}`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Ошибка поиска";
      setMeta(meta, message, "error");
    } finally {
      button.disabled = false;
    }
  });
}
