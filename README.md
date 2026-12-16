# Kurjerzy tracker

Трекинг посылок [kurjerzy.pl](https://www.kurjerzy.pl): веб-форма на Astro и cron в GitHub Actions с уведомлением в Telegram при смене статуса.

## Веб-форма (GitHub Pages)

1. Введите трек-номер (например `KJ22002807965`).
2. Страница через `fetch` загружает HTML трекинга через CORS-proxy (GitHub Pages — статика) и показывает таблицу `Data / Status / Miejsce`.

Сайт после деплоя: `https://saturnych.github.io/kurjerzy/`

По умолчанию используется Cloudflare Worker [`kurjerzy-proxy`](https://kurjerzy-proxy.saturnych-d88.workers.dev/?url=) из [`workers/track-proxy.js`](workers/track-proxy.js) — только `https://www.kurjerzy.pl/t/*`.

Локально:

```bash
npm ci
npm run dev
```

Сборка:

```bash
npm run build
npm run preview
```

Опционально задайте `PUBLIC_CORS_PROXY` на этапе сборки, чтобы сменить proxy-prefix.

## Telegram-уведомления (каждые 2 часа)

Workflow [`.github/workflows/notify.yml`](.github/workflows/notify.yml) раз в 2 часа:

1. тянет `https://www.kurjerzy.pl/t/$TRACK_NUMBER`
2. берёт самый свежий статус
3. сравнивает fingerprint с предыдущим запуском (Actions Cache)
4. шлёт сообщение в Telegram **только если статус изменился**

### Secrets репозитория

В **Settings → Secrets and variables → Actions** добавьте:

| Secret | Описание |
| --- | --- |
| `TRACK_NUMBER` | Трек-номер посылки |
| `TELEGRAM_BOT_TOKEN` | Токен бота от [@BotFather](https://t.me/BotFather) |
| `TELEGRAM_CHAT_ID` | Chat ID получателя |

Локальная проверка (нужны те же переменные в окружении или `.env` через ваш shell):

```bash
export TRACK_NUMBER=...
export TELEGRAM_BOT_TOKEN=...
export TELEGRAM_CHAT_ID=...
npm run notify
```

Можно также запустить workflow вручную: **Actions → Notify tracking status → Run workflow**.

## Деплой Pages

Workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) собирает Astro и публикует на GitHub Pages при push в `develop`.

Один раз в репозитории: **Settings → Pages → Build and deployment → Source = GitHub Actions**.

## Структура

- `src/lib/parse-statuses.ts` — общий парсер `var statuses = [...]`
- `src/pages/index.astro` + `src/scripts/track-form.ts` — форма
- `scripts/notify.ts` — cron-скрипт для Telegram
- `.github/workflows/` — Pages deploy + notify cron
