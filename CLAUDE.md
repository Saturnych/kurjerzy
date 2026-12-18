# CLAUDE.md

Каноничные инструкции проекта: [@AGENTS.md](./AGENTS.md).

Также:

- Документация: [`docs/`](./docs/README.md)
- GitHub Copilot: [`.github/copilot-instructions.md`](./.github/copilot-instructions.md)
- Cursor rules: [`.cursor/rules/`](./.cursor/rules/)
- Публичный обзор для веб-агентов: [`public/llms.txt`](./public/llms.txt) → https://kurjerzy.ru/llms.txt

Кратко:

- Базовая ветка: `develop`.
- Полный gate: `npm run check`.
- Worker + static assets: `workers/app.ts` + `wrangler.jsonc` (`run_worker_first`).
- Общая логика в `src/lib/*` (парсер, пагинация, переводы) — шарится с notify и клиентом.
- Шрифты — Astro Fonts API (без Google Fonts CDN); CSS инлайнится.
- Не коммитить секреты / `.last-status.json` / `dist/`.

@AGENTS.md
