/**
 * Cloudflare Worker: kurjerzy-proxy
 * Live name: kurjerzy-proxy (workers.dev subdomain currently disabled)
 *
 * Usage: GET /?url=https://www.kurjerzy.pl/t/{TRACK}
 * Only https://www.kurjerzy.pl/t/* and https://kurjerzy.pl/t/* are allowed.
 */
const ALLOWED_HOSTS = new Set(["www.kurjerzy.pl", "kurjerzy.pl"]);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
  "Access-Control-Max-Age": "86400",
};

function badRequest(message, status = 400) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (request.method !== "GET") {
      return badRequest("Only GET is supported", 405);
    }

    const requestUrl = new URL(request.url);
    const target = requestUrl.searchParams.get("url");
    if (!target) {
      return badRequest("Missing url query parameter");
    }

    let parsed;
    try {
      parsed = new URL(target);
    } catch {
      return badRequest("Invalid url");
    }

    if (parsed.protocol !== "https:") {
      return badRequest("Only https URLs are allowed");
    }

    if (!ALLOWED_HOSTS.has(parsed.hostname)) {
      return badRequest("Host is not allowed");
    }

    if (!parsed.pathname.startsWith("/t/")) {
      return badRequest("Only /t/{track} paths are allowed");
    }

    const upstream = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "kurjerzy-track-proxy/1.0",
        Accept: "text/html,*/*",
      },
      redirect: "follow",
    });

    const body = await upstream.arrayBuffer();
    const headers = new Headers(CORS);
    headers.set(
      "Content-Type",
      upstream.headers.get("Content-Type") || "text/html; charset=utf-8",
    );
    headers.set("Cache-Control", "no-store");

    return new Response(body, {
      status: upstream.status,
      headers,
    });
  },
};
