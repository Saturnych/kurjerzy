# Документация Kurjerzy

Трекинг посылок [kurjerzy.pl](https://www.kurjerzy.pl): сайт https://kurjerzy.ru, Cloudflare Worker API и Telegram-уведомления.

Краткий старт для людей — [README.md](../README.md) в корне.  
Правила для coding-агентов — [AGENTS.md](../AGENTS.md).

## Содержание

| Документ                                               | О чём                                                       |
| ------------------------------------------------------ | ----------------------------------------------------------- |
| [getting-started.md](./getting-started.md)             | Установка, локальный запуск, Node, env                      |
| [architecture.md](./architecture.md)                   | Общая схема: UI + Worker + cron                             |
| [api.md](./api.md)                                     | `/api/track`, `/api/translate`, deep-links                  |
| [frontend.md](./frontend.md)                           | Astro UI, пагинация, шрифты, тема                           |
| [i18n-and-translations.md](./i18n-and-translations.md) | Локали UI и перевод статусов PL→RU/EN                       |
| [upstream.md](./upstream.md)                           | Как парсим kurjerzy.pl и пагинацию upstream                 |
| [telegram-notify.md](./telegram-notify.md)             | Cron, все новые статусы, FORCE_NOTIFY, secrets              |
| [deploy.md](./deploy.md)                               | Cloudflare Workers, домен, proxy                            |
| [ci.md](./ci.md)                                       | GitHub Actions workflows                                    |
| [development.md](./development.md)                     | Команды, тесты, стиль, PR                                   |
| [analytics.md](./analytics.md)                         | Яндекс.Метрика                                              |
| [agents.md](./agents.md)                               | Файлы для ИИ-агентов (AGENTS / Copilot / Cursor / llms.txt) |

## Полезные ссылки

- Сайт: https://kurjerzy.ru
- Workers.dev: https://kurjerzy.saturnych-d88.workers.dev
- Репозиторий: https://github.com/Saturnych/kurjerzy
- Публичный llms.txt: https://kurjerzy.ru/llms.txt
- Базовая ветка: `develop`
