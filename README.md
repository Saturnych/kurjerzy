# Kurjerzy tracker

Трекинг посылок [kurjerzy.pl](https://www.kurjerzy.pl): веб-форма на Astro и cron в GitHub Actions с уведомлением в Telegram при смене статуса.

**Документация:** [docs/](./docs/README.md)  
**Для ИИ-агентов:** [AGENTS.md](./AGENTS.md) · [CLAUDE.md](./CLAUDE.md) · [docs/agents.md](./docs/agents.md) · https://kurjerzy.ru/llms.txt

## Веб-форма (Cloudflare Workers)

1. Введите трек-номер (например `KJ22001234567`) или откройте `/{TRACK}` / `/{TRACK}?page=2` напрямую.
2. Браузер делает `fetch` на same-origin `/api/track` — Worker собирает **все** страницы статусов с kurjerzy.pl (`?page=N`) и отдаёт полный список.
3. Таблица у нас тоже с пагинацией по 10 строк: `https://kurjerzy.ru/{TRACK}?page=2`.
4. Для RU/EN клиент мгновенно подставляет словарь + `localStorage`-кеш; неизвестные фразы догружает через `/api/translate` (если способ не дал перевод — следующий: словарь, Workers AI `m2m100`, MyMemory) и сохраняет удачный перевод в кеш.

Сайт: https://kurjerzy.saturnych-d88.workers.dev  
Пример: https://kurjerzy.saturnych-d88.workers.dev/KJ22002807965

Кастомный домен (например `kurjerzy.ru`): в Cloudflare Dashboard → Workers → `kurjerzy` → Domains & Routes, либо CNAME на `kurjerzy.saturnych-d88.workers.dev` (домен должен быть в Cloudflare).

Локально:

```bash
npm ci
npm run dev          # только Astro UI (API в dev — через wrangler)
npx wrangler dev     # UI + /api/track на одном origin
```

Качество кода:

```bash
npm run format       # Prettier
npm run lint         # ESLint
npm run test         # Vitest
npm run check        # format:check + lint + test + build
```

Сборка и деплой:

```bash
npm run build
npm run deploy       # нужен Cloudflare login / API token
```

## Telegram-уведомления (каждые 20 минут)

Workflow [`.github/workflows/cron-20mins.yml`](.github/workflows/cron-20mins.yml) вызывает reusable [`.github/workflows/notify-tgbot.yml`](.github/workflows/notify-tgbot.yml):

1. собирает статусы с `https://www.kurjerzy.pl/t/$TRACK_NUMBER` (все `?page=N`)
2. сравнивает fingerprint последнего статуса с предыдущим запуском (Actions Cache)
3. собирает **все** статусы, появившиеся после предыдущего уведомления (их может быть несколько)
4. переводит статус/место на русский той же цепочкой, что сайт (словарь → `/api/translate` → локальные запасные способы) и шлёт в Telegram **только если есть новые события**

### Secrets репозитория

В **Settings → Secrets and variables → Actions** добавьте:

| Secret                  | Описание                                              |
| ----------------------- | ----------------------------------------------------- |
| `TRACK_NUMBER`          | Трек-номер посылки                                    |
| `TELEGRAM_BOT_TOKEN`    | Токен бота от [@BotFather](https://t.me/BotFather)    |
| `TELEGRAM_CHAT_ID`      | Chat ID получателя(ей), через запятую: `111,222,-333` |
| `CLOUDFLARE_API_TOKEN`  | API token с правом Workers Edit                       |
| `CLOUDFLARE_ACCOUNT_ID` | ID аккаунта Cloudflare                                |

Локальная проверка notify:

```bash
export TRACK_NUMBER=...
export TELEGRAM_BOT_TOKEN=...
export TELEGRAM_CHAT_ID=111,222
npm run notify
```

Можно также запустить workflow вручную: **Actions → Notify tracking status** или **Cron Notifications**. Ручной запуск **всегда** шлёт сообщение в Telegram, даже если статус не изменился (`FORCE_NOTIFY`).

## Деплой Workers

Workflow [`.github/workflows/deploy-worker.yml`](.github/workflows/deploy-worker.yml) на push в `develop`:

1. `npm ci && npm run build`
2. `wrangler deploy` (Worker `kurjerzy` + static assets из `dist/`)

## Структура

- `src/lib/parse-statuses.ts` — общий парсер `var statuses = [...]`
- `src/lib/*.test.ts` — unit-тесты (Vitest)
- `src/pages/index.astro` + `src/scripts/track-form.ts` — форма
- `workers/app.ts` — Cloudflare Worker: `/api/track` + раздача Astro assets
- `workers/kurjerzy-proxy.js` — отдельный CORS-proxy Worker (`kurjerzy-proxy`), снимок с Cloudflare
- `scripts/notify.ts` — cron-скрипт для Telegram
- `.github/workflows/` — CI (PR-only), deploy на `develop`, notify cron (`cron-20mins.yml`)
- `docs/` — проектная документация (MD)
- `AGENTS.md` / `CLAUDE.md` / `.github/copilot-instructions.md` / `.cursor/rules/` — инструкции для ИИ-агентов
- `public/llms.txt` — публичный llms.txt (https://kurjerzy.ru/llms.txt)

Деплой proxy отдельно:

```bash
npx wrangler deploy -c workers/kurjerzy-proxy.wrangler.jsonc
```
