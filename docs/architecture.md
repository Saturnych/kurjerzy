# Архитектура

## Обзор

```
Browser ──GET /{TRACK}?page=N──► Worker kurjerzy (run_worker_first)
                │                 ├─ /api/track     → fetchAllStatuses(kurjerzy.pl)
                │                 ├─ /api/translate → dictionary → AI m2m100 → MyMemory
                │                 └─ ASSETS (dist/)  → index.html для /{TRACK}
                │
GitHub Actions cron ──► scripts/notify.ts ──► Telegram (RU)
```

Три роли продукта:

1. **Static UI** — Astro (`output: "static"`), одна страница `src/pages/index.astro`.
2. **Worker** — `workers/app.ts`: API + раздача `dist/` + rewrite `/{TRACK}` → `index.html`.
3. **Notify** — `scripts/notify.ts` в GitHub Actions: смена статуса → Telegram.

Общая доменная логика живёт в `src/lib/*` и **импортируется** Worker’ом, notify и клиентом (без дублирования).

## Стек

| Слой      | Технологии                                         |
| --------- | -------------------------------------------------- |
| UI        | Astro 7, TypeScript, self-hosted fonts (Fonts API) |
| Worker    | Wrangler 4, Workers AI binding `AI`                |
| Качество  | Vitest, ESLint, Prettier                           |
| CI/CD     | GitHub Actions → Cloudflare Workers                |
| Аналитика | Яндекс.Метрика                                     |

## Ключевые каталоги

| Путь                 | Роль                                               |
| -------------------- | -------------------------------------------------- |
| `src/pages/`         | Astro pages                                        |
| `src/scripts/`       | Клиентский TS (форма, chrome)                      |
| `src/lib/`           | Парсер, пагинация, i18n, переводы, site            |
| `src/components/`    | Astro-компоненты (Метрика)                         |
| `workers/`           | Cloudflare Worker entry + translate + legacy proxy |
| `scripts/`           | Notify CLI для Actions / локально                  |
| `public/`            | Static assets (`favicon.svg`, `llms.txt`)          |
| `docs/`              | Эта документация                                   |
| `.github/workflows/` | CI, deploy, cron notify                            |

## Потоки данных

### Поиск на сайте

1. Пользователь вводит трек или открывает `/{TRACK}`.
2. Клиент → `GET /api/track?number=...`.
3. Worker обходит upstream `?page=N`, мержит уникальные статусы.
4. Ответ — полный список на польском; UI режет страницы по 10 и переводит постепенно.

### Уведомление

1. Cron каждые 20 минут запускает `npm run notify`.
2. Тот же `fetchAllStatuses`; fingerprint latest vs `.last-status.json` (Actions Cache).
3. В Telegram уходят **все** статусы новее маркера (их может быть несколько), на русском, со ссылкой на kurjerzy.ru. `FORCE_NOTIFY` без новых событий пересылает latest.

См. также: [upstream.md](./upstream.md), [api.md](./api.md), [telegram-notify.md](./telegram-notify.md).
