# Telegram-уведомления

## Назначение

Раз в ~20 минут проверять статус трека и слать сообщение в Telegram **только при смене** (кроме принудительного запуска).

Скрипт: [`scripts/notify.ts`](../scripts/notify.ts).

## Workflows

| Файл                                                                          | Роль                                         |
| ----------------------------------------------------------------------------- | -------------------------------------------- |
| [`.github/workflows/cron-20mins.yml`](../.github/workflows/cron-20mins.yml)   | `*/20 * * * *` UTC + manual; вызывает notify |
| [`.github/workflows/notify-tgbot.yml`](../.github/workflows/notify-tgbot.yml) | reusable / manual; `FORCE_NOTIFY`            |

Ручной запуск (**Actions → Notify tracking status** или **Cron Notifications**) всегда шлёт сообщение (`FORCE_NOTIFY` / `force: true`).

## Алгоритм

1. `fetchAllStatuses(TRACK_NUMBER)`.
2. Взять `latestStatus` (первый элемент).
3. Сравнить fingerprint с `.last-status.json` (в Actions — cache restore/save).
4. Локализовать description/location на RU.
5. Отправить во все chat ID из `TELEGRAM_CHAT_ID` (через запятую).
6. Сохранить новое состояние.

Ссылка в сообщении: `appTrackingUrl(track)` → `https://kurjerzy.ru/{TRACK}` (`src/lib/site.ts`).

Несколько чатов: [`src/lib/chat-ids.ts`](../src/lib/chat-ids.ts).

## Secrets

| Secret               | Описание                                      |
| -------------------- | --------------------------------------------- |
| `TRACK_NUMBER`       | Трек-номер                                    |
| `TELEGRAM_BOT_TOKEN` | Токен от [@BotFather](https://t.me/BotFather) |
| `TELEGRAM_CHAT_ID`   | Один или несколько ID: `111,222,-100...`      |

Локально:

```bash
export TRACK_NUMBER=...
export TELEGRAM_BOT_TOKEN=...
export TELEGRAM_CHAT_ID=111,222
# optional:
export FORCE_NOTIFY=true
npm run notify
```

`.last-status.json` в `.gitignore` — не коммитить.
