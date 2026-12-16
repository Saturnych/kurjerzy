import { isLocale, type Locale } from "../src/lib/i18n";
import {
  isTrackNumber,
  parseStatuses,
  trackNumberFromPath,
  trackingUrl,
  type TrackingStatus,
} from "../src/lib/parse-statuses";
import {
  translateStatuses,
  type TranslateTarget,
} from "../src/lib/translate-statuses";
import { translatePolishText, type AiTranslator } from "./translate";

export interface Env {
  ASSETS: Fetcher;
  AI?: AiTranslator;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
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

function localeFromRequest(request: Request): Locale {
  const url = new URL(request.url);
  const lang = url.searchParams.get("lang")?.trim().toLowerCase();
  return isLocale(lang) ? lang : "pl";
}

async function maybeTranslateStatuses(
  statuses: TrackingStatus[],
  locale: Locale,
  ai?: AiTranslator,
): Promise<{ statuses: TrackingStatus[]; translated: boolean }> {
  if (locale === "pl" || statuses.length === 0) {
    return { statuses, translated: false };
  }

  const target = locale as TranslateTarget;
  const translated = await translateStatuses(statuses, (text) =>
    translatePolishText(text, target, ai),
  );
  return { statuses: translated, translated: true };
}

async function handleTrack(request: Request, env: Env): Promise<Response> {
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

  const locale = localeFromRequest(request);

  const upstream = await fetch(trackingUrl(trackNumber), {
    headers: {
      "User-Agent": "kurjerzy-worker/1.0",
      Accept: "text/html,*/*",
    },
    redirect: "follow",
  });

  if (!upstream.ok) {
    return json(
      {
        error: `Upstream HTTP ${upstream.status}`,
        trackNumber,
      },
      502,
    );
  }

  const html = await upstream.text();
  const parsed = parseStatuses(html);
  const { statuses, translated } = await maybeTranslateStatuses(
    parsed,
    locale,
    env.AI,
  );

  return json({
    trackNumber,
    source: trackingUrl(trackNumber),
    locale,
    translated,
    statuses,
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
      return handleTrack(request, env);
    }

    // /{TRACK} → same SPA shell as `/`, client auto-runs lookup
    if (trackNumberFromPath(pathname)) {
      return serveIndex(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
