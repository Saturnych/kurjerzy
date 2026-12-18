# Frontend (Astro UI)

## Страница

Единственная страница: [`src/pages/index.astro`](../src/pages/index.astro).

Клиент:

- [`src/scripts/track-form.ts`](../src/scripts/track-form.ts) — lookup, пагинация URL, progressive translate
- [`src/scripts/ui-chrome.ts`](../src/scripts/ui-chrome.ts) — язык и тема
- Стили: [`src/styles/global.css`](../src/styles/global.css)

## Пагинация UI

- `PAGE_SIZE = 10` — [`src/lib/pagination.ts`](../src/lib/pagination.ts)
- URL: `/{TRACK}` и `/{TRACK}?page=N`
- Данные всегда полные с API; slice на клиенте

Над таблицей показывается только счётчик событий («Найдено N событий»), **без** ссылки на kurjerzy.pl. Ссылка на источник остаётся в сообщении «не найдено».

## Шрифты и LCP

- Self-host через Astro Fonts API (`astro.config.mjs` + `<Font />`)
- Fraunces (brand / LCP) + Source Sans 3 (body, latin / latin-ext / cyrillic)
- `build.inlineStylesheets: "always"` — CSS инлайнится, без render-blocking `/_astro/*.css`
- **Не** подключать Google Fonts CDN

## Тема и локаль

- Тема light/dark: `src/lib/theme.ts`, ключ `kurjerzy-theme` в `localStorage`
- Ранний inline-скрипт в `<head>` ставит тему/язык до paint
- Локали UI: см. [i18n-and-translations.md](./i18n-and-translations.md)

## Аналитика

Яндекс.Метрика: [`src/components/YandexMetrika.astro`](../src/components/YandexMetrika.astro) — см. [analytics.md](./analytics.md).

## Публичные static-файлы

| Файл                 | URL            |
| -------------------- | -------------- |
| `public/favicon.svg` | `/favicon.svg` |
| `public/llms.txt`    | `/llms.txt`    |

На странице есть `<link rel="describedby" href="/llms.txt">`.
