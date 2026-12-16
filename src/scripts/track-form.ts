import {
  formatTableRows,
  trackingUrl,
  type TrackingStatus,
} from "../lib/parse-statuses";

type TrackApiResponse = {
  trackNumber?: string;
  source?: string;
  statuses?: TrackingStatus[];
  error?: string;
};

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

function apiUrl(trackNumber: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const root = base.endsWith("/") ? base : `${base}/`;
  return `${root}api/track?number=${encodeURIComponent(trackNumber)}`;
}

async function lookup(trackNumber: string): Promise<{
  statuses: TrackingStatus[];
  source: string;
}> {
  const response = await fetch(apiUrl(trackNumber), {
    headers: { Accept: "application/json" },
  });

  let payload: TrackApiResponse | null = null;
  try {
    payload = (await response.json()) as TrackApiResponse;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(
      payload?.error ?? `Не удалось загрузить статус (${response.status})`,
    );
  }

  return {
    statuses: payload?.statuses ?? [],
    source: payload?.source ?? trackingUrl(trackNumber),
  };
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
      const { statuses, source } = await lookup(trackNumber);
      if (statuses.length === 0) {
        setMeta(
          meta,
          `Статусы для ${trackNumber} не найдены. Проверьте номер на ${source}`,
          "error",
        );
        return;
      }

      renderTable(results, statuses);
      setMeta(
        meta,
        `Найдено ${statuses.length} событий · источник: ${source}`,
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
