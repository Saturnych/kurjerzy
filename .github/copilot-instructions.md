# GitHub Copilot — Kurjerzy

Каноничные инструкции: [`AGENTS.md`](../AGENTS.md). Подробные гайды: [`docs/`](../docs/README.md). Ниже — краткий operational checklist для Copilot.

## Project

- Astro 7 static UI + Cloudflare Worker (`workers/app.ts`) serving `/api/track`, `/api/translate`, and `/{TRACK}` SPA rewrite.
- Shared logic in `src/lib/*` (parser, pagination, translations) — used by Worker, notify script, and browser. Do not duplicate.
- Default branch: **`develop`**. Site: https://kurjerzy.ru

## Before finishing

1. Prefer minimal diffs scoped to the task.
2. Add/update `src/lib/*.test.ts` for logic changes.
3. Run `npm run check` (format + lint + test + build).
4. Never commit `.env`, `.last-status.json`, `dist/`, or secrets.
5. Keep `package-lock.json` in sync after dependency changes (`npm ci` in CI).

## Do not break

- `wrangler.jsonc` → `assets.run_worker_first: true` (required for `/{TRACK}`).
- Self-hosted fonts via Astro Fonts API — no Google Fonts CDN; CSS stays inlined (`inlineStylesheets: "always"`).
- `/api/track` returns the full Polish status list; UI paginates client-side (`PAGE_SIZE = 10`).
- Upstream `?page=N` merge must dedupe fingerprints (`fetch-all-statuses.ts`).
- Public links go through `src/lib/site.ts` (`SITE`).
- Yandex.Metrika lives in `src/components/YandexMetrika.astro` — keep the vendor bootstrap intact.

## Where to edit

| Task                 | Files                                                |
| -------------------- | ---------------------------------------------------- |
| Parse / fingerprints | `src/lib/parse-statuses.ts`                          |
| Upstream pages       | `src/lib/fetch-all-statuses.ts`                      |
| UI pager             | `src/lib/pagination.ts`, `src/scripts/track-form.ts` |
| API                  | `workers/app.ts`, `workers/translate.ts`             |
| Telegram notify      | `scripts/notify.ts`, `.github/workflows/`            |
| i18n / theme         | `src/lib/i18n.ts`, `src/scripts/ui-chrome.ts`        |
