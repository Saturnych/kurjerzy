import { fetchAllStatuses } from "../src/lib/fetch-all-statuses";
import { isLocale } from "../src/lib/i18n";
import {
  isTrackNumber,
  trackNumberFromPath,
  trackingUrl,
} from "../src/lib/parse-statuses";
import { PAGE_SIZE, clampPage, totalPages } from "../src/lib/pagination";
import type { TranslateTarget } from "../src/lib/translate-statuses";
import { translatePolishText, type AiTranslator } from "./translate";

export interface Env {
  ASSETS: Fetcher;
  AI?: AiTranslator;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
  "Access-Control-Max-Age": "86400",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function handleTrack(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (request.method !== "GET") {
    return json({ error: "Only GET is supported" }, 405);
  }

  const url = new URL(request.url);
  const trackNumber = url.searchParams.get("number")?.trim() ?? "";
  if (!trackNumber) {
    return json({ error: 'Missing "number" query parameter' }, 400);
  }

  if (!isTrackNumber(trackNumber)) {
    return json({ error: "Invalid track number" }, 400);
  }

  let statuses;
  try {
    statuses = await fetchAllStatuses(trackNumber, async (url) => {
      const upstream = await fetch(url, {
        headers: {
          "User-Agent": "kurjerzy-worker/1.0",
          Accept: "text/html,*/*",
        },
        redirect: "follow",
      });
      if (!upstream.ok) {
        throw new Error(`Upstream HTTP ${upstream.status}`);
      }
      return upstream.text();
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upstream error";
    return json({ error: message, trackNumber }, 502);
  }

  const pages = totalPages(statuses.length, PAGE_SIZE);

  // Always return Polish originals — client shows them immediately and
  // localizes via dictionary / localStorage / /api/translate.
  return json({
    trackNumber,
    source: trackingUrl(trackNumber),
    locale: "pl",
    translated: false,
    pageSize: PAGE_SIZE,
    total: statuses.length,
    totalPages: pages,
    page: clampPage(1, statuses.length, PAGE_SIZE),
    statuses,
  });
}
async function handleTranslate(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (request.method !== "POST") {
    return json({ error: "Only POST is supported" }, 405);
  }

  let body: { lang?: string; texts?: unknown };
  try {
    body = (await request.json()) as { lang?: string; texts?: unknown };
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const lang =
    typeof body.lang === "string" ? body.lang.trim().toLowerCase() : "";
  if (!isLocale(lang) || lang === "pl") {
    return json({ error: 'lang must be "ru" or "en"' }, 400);
  }

  if (!Array.isArray(body.texts)) {
    return json({ error: "texts must be an array of strings" }, 400);
  }

  const texts = [
    ...new Set(
      body.texts
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ].slice(0, 80);

  const target = lang as TranslateTarget;
  const translations: Record<string, string> = {};

  for (const text of texts) {
    translations[text] = await translatePolishText(text, target, env.AI);
  }

  return json({
    lang: target,
    translations,
  });
}

async function serveIndex(request: Request, env: Env): Promise<Response> {
  const indexUrl = new URL("/", request.url);
  return env.ASSETS.fetch(new Request(indexUrl, request));
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/track") {
      return handleTrack(request);
    }

    if (pathname === "/api/translate") {
      return handleTranslate(request, env);
    }

    // /{TRACK} → same SPA shell as `/`, client auto-runs lookup
    if (trackNumberFromPath(pathname)) {
      return serveIndex(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
