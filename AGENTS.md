# AGENTS.md — Kurjerzy tracker

Инструкции для ИИ-агентов. Для людей — [README.md](./README.md) и подробные гайды в [`docs/`](./docs/README.md).

Этот файл — **каноничный** источник правил разработки. Дубли/адаптации:

| Файл                                                                   | Для кого                                          |
| ---------------------------------------------------------------------- | ------------------------------------------------- |
| [`docs/`](./docs/README.md)                                            | Человеческая документация проекта                 |
| [`CLAUDE.md`](./CLAUDE.md)                                             | Claude Code (`@AGENTS.md`)                        |
| [`.github/copilot-instructions.md`](./.github/copilot-instructions.md) | GitHub Copilot                                    |
| [`.cursor/rules/*.mdc`](./.cursor/rules/)                              | Cursor (always + path globs)                      |
| [`public/llms.txt`](./public/llms.txt)                                 | Внешние веб-агенты → https://kurjerzy.ru/llms.txt |

При смене архитектуры/команд/инвариантов обновляйте сначала `AGENTS.md` и соответствующий файл в `docs/`, затем краткие копии.

## Что это

Трекинг посылок [kurjerzy.pl](https://www.kurjerzy.pl):

1. **Веб-UI** — Astro static site, отдаётся Cloudflare Worker `kurjerzy`.
2. **API** — same-origin `/api/track` и `/api/translate` в том же Worker.
3. **Telegram notify** — GitHub Actions cron + `scripts/notify.ts`, уведомление при смене статуса.

Сайт: https://kurjerzy.ru (Workers.dev: https://kurjerzy.saturnych-d88.workers.dev).  
Репозиторий: https://github.com/Saturnych/kurjerzy  
Базовая ветка: **`develop`** (не `main`).

## Стек

| Слой             | Технологии                                                         |
| ---------------- | ------------------------------------------------------------------ |
| UI               | Astro 7, static `output`, TypeScript, Fonts API (self-hosted)      |
| Worker           | `workers/app.ts`, Wrangler 4, Workers AI binding `AI`              |
| Тесты / качество | Vitest, ESLint, Prettier                                           |
| Node             | `.nvmrc` → `24.22.1` (`engines`: `^22.23.4 \|\| ^24.22.1`)         |
| CI               | GitHub Actions (PR check, deploy на push в `develop`, notify cron) |

## Архитектура

```
Browser ──GET /{TRACK}?page=N──► Worker (run_worker_first)
                │                 ├─ /api/track     → fetchAllStatuses(kurjerzy.pl)
                │                 ├─ /api/translate → dictionary → AI m2m100 → MyMemory
                │                 └─ ASSETS (dist/)  → index.html для /{TRACK}
                │
GitHub Actions cron ──► scripts/notify.ts ──► Telegram (RU)
```

### Upstream (kurjerzy.pl)

- Страница: `https://www.kurjerzy.pl/t/{TRACK}` и `?page=N`.
- Статусы в HTML: `var statuses = [...]` — парсер `src/lib/parse-statuses.ts`.
- Upstream часто кладёт **весь** список уже на page 1 (клиентский DataTables); page 2+ может дублировать. Поэтому `fetchAllStatuses` дедупит по fingerprint и останавливается на пустой / дублирующей / короткой (< `PAGE_SIZE`) странице. Макс. 20 страниц.

### Наш UI

- Deep-link: `/{TRACK}` и `/{TRACK}?page=2` (например `https://kurjerzy.ru/KJ22002807965?page=2`).
- Worker для track-path отдаёт `index.html`; клиент (`src/scripts/track-form.ts`) сам дергает `/api/track`.
- API всегда возвращает **полный** список на польском; пагинация (по 10) — на клиенте (`src/lib/pagination.ts`, `PAGE_SIZE = 10`).
- Над таблицей — только счётчик событий («Найдено N событий»), **без** ссылки на источник. Ссылка на kurjerzy.pl остаётся в сообщении «не найдено».

### Переводы (PL → RU/EN)

Порядок на клиенте:

1. Показать польский оригинал сразу.
2. Словарь `src/lib/status-dictionary.ts`.
3. `localStorage` кеш `src/lib/translation-cache.ts`.
4. Догрузка неизвестных через `POST /api/translate` → `workers/translate.ts`. Если способ вернул исходный текст, пробуется следующий: словарь → Workers AI → MyMemory (`pl`) → для не-польских строк ещё `en`.

UI-строки (кнопки, мета): `src/lib/i18n.ts`, локали `ru` (default) / `en` / `pl`. Тема: `src/lib/theme.ts`.

Notify cron локализует статусы на **русский** как сайт: словарь → `SITE/api/translate`; если перевода нет, локальная цепочка в `workers/translate.ts`. Deep-link на наш сайт (`SITE` из `src/lib/site.ts`).

## Карта файлов

| Путь                                 | Роль                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| `src/pages/index.astro`              | Единственная страница                                                        |
| `src/components/YandexMetrika.astro` | Счётчик Яндекс.Метрики (`counterId`, default `115191361`)                    |
| `src/scripts/track-form.ts`          | Lookup, пагинация URL, progressive translate                                 |
| `src/scripts/ui-chrome.ts`           | Язык / тема                                                                  |
| `src/lib/parse-statuses.ts`          | Парсер, fingerprint, URL helpers, валидация трека                            |
| `src/lib/fetch-all-statuses.ts`      | Обход upstream `?page=N` + merge                                             |
| `src/lib/pagination.ts`              | `PAGE_SIZE`, slice/clamp                                                     |
| `src/lib/localize-statuses.ts`       | Словарь + кеш → отображаемые статусы                                         |
| `src/lib/site.ts`                    | `SITE = https://kurjerzy.ru` (Astro `site` + Telegram links)                 |
| `workers/app.ts`                     | `/api/track`, `/api/translate`, SPA rewrite                                  |
| `workers/translate.ts`               | Словарь → Workers AI → MyMemory; при эхе — следующий способ                  |
| `workers/kurjerzy-proxy.*`           | Отдельный legacy CORS-proxy Worker — деплоить отдельно                       |
| `src/lib/notify-statuses.ts`         | Выбор новых статусов после маркера + текст Telegram                          |
| `src/lib/notify-translate.ts`        | Перевод для Telegram: `/api/translate`, затем MyMemory                       |
| `scripts/notify.ts`                  | Cron: fingerprint, FORCE_NOTIFY, multi chat ID                               |
| `wrangler.jsonc`                     | Worker `kurjerzy`, `assets.directory=./dist`, `run_worker_first`, AI binding |
| `.env.example`                       | Шаблон для локального `npm run notify` / deploy                              |
| `AGENTS.md` / `CLAUDE.md`            | Инструкции для coding-агентов                                                |
| `.github/copilot-instructions.md`    | GitHub Copilot                                                               |
| `.cursor/rules/*.mdc`                | Cursor rules (core / workers / frontend)                                     |
| `public/llms.txt`                    | Публичный llms.txt для веб-агентов                                           |
| `docs/*.md`                          | Проектная документация                                                       |

Общая логика парсинга/пагинации/переводов живёт в `src/lib/*` и **импортируется** и Worker’ом, и notify — не дублировать.

## Команды

```bash
npm ci
npm run check          # format:check + lint + test + build — полный gate перед PR
npm run test           # Vitest (быстро)
npm run test:watch
npm run lint
npm run format
npm run build          # Astro → dist/
npm run deploy         # build + wrangler deploy
npm run notify         # локальный Telegram check (нужны env)
```

Локальный UI+API на одном origin:

```bash
npx wrangler dev
```

Только Astro UI (без Worker API): `npm run dev` (порт 6666).

Proxy (редко нужен):

```bash
npx wrangler deploy -c workers/kurjerzy-proxy.wrangler.jsonc
```

## CI / деплой / notify

| Workflow            | Когда                                  | Что делает                                                          |
| ------------------- | -------------------------------------- | ------------------------------------------------------------------- |
| `ci-tests.yml`      | **только** `pull_request`              | format + lint + test + build                                        |
| `deploy-worker.yml` | push в `develop` + `workflow_dispatch` | `npm ci` → build → `wrangler-action@v4 deploy`                      |
| `notify-tgbot.yml`  | `workflow_dispatch` / `workflow_call`  | `npm run notify`; fingerprint в Actions Cache (`.last-status.json`) |
| `cron-20mins.yml`   | `*/20 * * * *` UTC + ручной запуск     | вызывает `notify-tgbot` (`force=true` на manual)                    |

Secrets (Actions): `TRACK_NUMBER`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (через запятую), `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

Notify:

- Шлёт **только если есть статусы новее** сохранённого fingerprint, кроме `FORCE_NOTIFY=true` / ручного запуска (тогда без новых событий пересылает latest).
- В одно сообщение входят **все** новые статусы после предыдущего уведомления (`src/lib/notify-statuses.ts`).
- Несколько `TELEGRAM_CHAT_ID` — `src/lib/chat-ids.ts`.
- Ссылка в сообщении: `appTrackingUrl()` → `https://kurjerzy.ru/{TRACK}`.

## Инварианты (не ломать)

1. **Шрифты** — через Astro Fonts API (`astro.config.mjs` `fonts` + `<Font />`), не Google Fonts CDN. CSS инлайнится (`build.inlineStylesheets: "always"`) ради LCP.
2. **`wrangler.jsonc` → `assets.run_worker_first: true`** — иначе `/{TRACK}` уйдёт в 404 static вместо SPA rewrite.
3. **`/api/track` отдаёт полный PL-список** — пагинация UI и перевод на клиенте; не резать статусы на сервере без явной задачи.
4. **Дедуп upstream pages** — page 2 часто = page 1; не бесконечно крутить страницы.
5. **Не коммитить** `.env`, `.last-status.json`, `dist/`, `.wrangler/`.
6. После смены зависимостей — **обновлять `package-lock.json`** (`npm ci` в CI; рассинхрон ломает deploy).
7. Новые фразы статусов — в `status-dictionary.ts` (+ тесты), не хардкодить в UI.
8. Публичный origin для ссылок — только через `src/lib/site.ts` / Astro `site`.
9. Proxy Worker (`kurjerzy-proxy`) — отдельный деплой; основной продукт — `kurjerzy` + `workers/app.ts`.
10. **Яндекс.Метрика** — `src/components/YandexMetrika.astro`; официальный bootstrap не «чинить» под ESLint (файл в ignore).
11. **`public/llms.txt`** должен оставаться валидным llms.txt (H1 + summary + H2 file lists) и попадать в static deploy.

## Стиль изменений

- Минимальный diff по задаче; не рефакторить соседнее «заодно».
- Тесты рядом: `src/lib/*.test.ts`. Любая логика в `src/lib` / парсинг / пагинация / chat-ids / i18n — покрывать unit-тестами.
- Перед сдачей: `npm run check`.
- PR в **`develop`**. Сообщения коммитов — по сути изменения (англ. или рус., ясно).
- Не трогать секреты Cloudflare/Telegram; не просить пользователя вставлять токены в чат, если можно обойтись `.env` / Actions secrets.
- UI: существующий visual language (`global.css`, i18n/theme) — не вводить чужой дизайн-система «с нуля», если нет явной задачи на редизайн.

## Типичные задачи → куда смотреть

| Задача                     | Файлы                                     |
| -------------------------- | ----------------------------------------- |
| Парсинг / формат статуса   | `parse-statuses.ts`                       |
| Сбор всех страниц upstream | `fetch-all-statuses.ts`                   |
| UI pager / `?page=`        | `pagination.ts`, `track-form.ts`          |
| Словарь переводов          | `status-dictionary.ts`                    |
| API track/translate        | `workers/app.ts`, `workers/translate.ts`  |
| Telegram текст / force     | `notify-statuses.ts`, `scripts/notify.ts` |
| Строки UI / локаль         | `i18n.ts`, `ui-chrome.ts`                 |
| Домен ссылок               | `site.ts`                                 |
| CI / cron                  | `.github/workflows/`                      |
