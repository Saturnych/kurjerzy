# Разработка

## Команды

```bash
npm ci
npm run dev            # Astro UI :6666
npx wrangler dev       # UI + API
npm run build
npm run preview
npm run test           # Vitest once
npm run test:watch
npm run lint
npm run lint:fix
npm run format
npm run format:check
npm run check          # format:check + lint + test + build
npm run notify
npm run deploy
```

## Тесты

- Фреймворк: Vitest
- Файлы: `src/lib/*.test.ts` рядом с модулями
- Любая логика в `src/lib` (парсер, пагинация, chat-ids, i18n, словари, fetch-all) — покрывать unit-тестами

## Стиль

- Prettier (+ `prettier-plugin-astro`)
- ESLint (typescript-eslint, eslint-plugin-astro)
- `src/components/YandexMetrika.astro` в ESLint ignore — официальный сниппет Метрики
- `public/llms.txt` в `.prettierignore` (нет parser для `.txt`)

## Git / PR

- Базовая ветка: **`develop`**
- Минимальный diff по задаче
- Перед PR: `npm run check`
- Не коммитить: `.env`, `.last-status.json`, `dist/`, `.wrangler/`, секреты
- После смены зависимостей — обновить `package-lock.json`

## Инварианты

Полный список — в [AGENTS.md](../AGENTS.md). Критичные:

1. `run_worker_first: true`
2. Self-hosted fonts, inline CSS
3. `/api/track` отдаёт полный PL-список
4. Дедуп upstream pages
5. `SITE` только через `src/lib/site.ts`
