# Telegram-уведомления

## Назначение

Раз в ~20 минут проверять статус трека и слать сообщение в Telegram **только если появились новые события** (кроме принудительного запуска). За один интервал их может быть несколько — в сообщение попадают **все** статусы после предыдущего уведомления.

Скрипт: [`scripts/notify.ts`](../scripts/notify.ts).

## Workflows

| Файл                                                                          | Роль                                         |
| ----------------------------------------------------------------------------- | -------------------------------------------- |
| [`.github/workflows/cron-20mins.yml`](../.github/workflows/cron-20mins.yml)   | `*/20 * * * *` UTC + manual; вызывает notify |
| [`.github/workflows/notify-tgbot.yml`](../.github/workflows/notify-tgbot.yml) | reusable / manual; `FORCE_NOTIFY`            |

Ручной запуск (**Actions → Notify tracking status** или **Cron Notifications**) всегда шлёт сообщение (`FORCE_NOTIFY` / `force: true`).

## Алгоритм

1. `fetchAllStatuses(TRACK_NUMBER)` — полный список, новые события первыми.
2. Прочитать fingerprint из `.last-status.json` (в Actions — cache restore/save). Это маркер **последнего уже отправленного** latest.
3. Собрать все статусы **новее** этого fingerprint (`statusesNewerThan`). Первый запуск без маркера шлёт только latest, чтобы не выгрузить всю историю.
4. Если новых нет и `FORCE_NOTIFY` выключен — ничего не слать. Manual `FORCE_NOTIFY` без новых событий пересылает latest.
5. Локализовать description/location всех выбранных статусов на RU той же цепочкой, что сайт: словарь → `/api/translate`; если перевода нет — локальные запасные способы в `workers/translate.ts`.
6. Отправить одно сообщение во все chat ID из `TELEGRAM_CHAT_ID` (через запятую): один новый статус — прежний формат; несколько — список newest-first.
7. Сохранить fingerprint текущего latest.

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
