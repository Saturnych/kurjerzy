# CLAUDE.md

Проектные инструкции для агентов — в [@AGENTS.md](./AGENTS.md).

Кратко:

- Базовая ветка: `develop`.
- Полный gate: `npm run check`.
- Worker + static assets: `workers/app.ts` + `wrangler.jsonc` (`run_worker_first`).
- Общая логика в `src/lib/*` (парсер, пагинация, переводы) — шарится с notify и клиентом.
- Не коммитить секреты / `.last-status.json` / `dist/`.

@AGENTS.md
