# Документы для ИИ-агентов

Каноничные **правила разработки** — корневой [`AGENTS.md`](../AGENTS.md). Человеческая документация продукта — эта папка [`docs/`](./README.md).

## Набор файлов

| Файл                                                                    | Назначение                                                           |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [`AGENTS.md`](../AGENTS.md)                                             | Канон для coding-агентов (архитектура, команды, инварианты)          |
| [`CLAUDE.md`](../CLAUDE.md)                                             | Claude Code; импортирует `@AGENTS.md`                                |
| [`.github/copilot-instructions.md`](../.github/copilot-instructions.md) | GitHub Copilot                                                       |
| [`.cursor/rules/*.mdc`](../.cursor/rules/)                              | Cursor: always-on core + globs workers/frontend                      |
| [`public/llms.txt`](../public/llms.txt)                                 | Публичный обзор сайта для веб-агентов → https://kurjerzy.ru/llms.txt |
| [`docs/`](./README.md)                                                  | Подробные MD-гайды для людей и агентов                               |

## Как обновлять

1. Меняете поведение/команды/инварианты → правьте **`AGENTS.md`** и соответствующий файл в **`docs/`**.
2. Краткие копии (CLAUDE / Copilot / Cursor rules / `llms.txt`) синхронизируйте по смыслу, без копипасты всей простыни.
3. `public/llms.txt` должен оставаться валидным [llms.txt](https://llmstxt.org/) (H1, summary, Base URL, H2 file lists).

## Публичное обнаружение

На странице сайта:

```html
<link rel="describedby" href="/llms.txt" />
```
