# Локализация и переводы

## UI-строки

Файл: [`src/lib/i18n.ts`](../src/lib/i18n.ts).

| Locale | Роль    |
| ------ | ------- |
| `ru`   | Default |
| `en`   | English |
| `pl`   | Polish  |

Ключ хранения: `kurjerzy-locale`. Переключатель в topbar (`ui-chrome.ts`).

## Статусы посылки (PL → RU/EN)

API всегда отдаёт польский оригинал. На клиенте:

1. Сразу показать PL.
2. Словарь [`src/lib/status-dictionary.ts`](../src/lib/status-dictionary.ts).
3. Кеш браузера [`src/lib/translation-cache.ts`](../src/lib/translation-cache.ts) (`localStorage`).
4. Неизвестные фразы → `POST /api/translate` (Workers AI → MyMemory).

Оркестрация: [`src/lib/localize-statuses.ts`](../src/lib/localize-statuses.ts) + `track-form.ts`.

## Notify (Telegram)

Cron локализует все новые статусы на **русский**: словарь, затем `POST https://kurjerzy.ru/api/translate` (Workers AI), запасной вариант — MyMemory. Так доставка вроде `DORĘCZONO` не зависит от дневного лимита MyMemory в GitHub Actions.

## Правила для разработчиков

- Новые частые фразы статусов — в `status-dictionary.ts` (+ unit-тесты).
- Не хардкодить переводы в разметке UI.
- Не переводить на сервере весь список в `/api/track` без явной задачи — клиентский progressive UX намеренный.
