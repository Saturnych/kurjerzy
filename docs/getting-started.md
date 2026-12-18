# Быстрый старт

## Требования

- Node из [`.nvmrc`](../.nvmrc) (`24.22.1`; также допустим `^22.23.4` по `package.json` `engines`)
- npm (через `npm ci`)
- Для полного API локально — [Wrangler](https://developers.cloudflare.com/workers/wrangler/) (уже в `devDependencies`)

## Установка

```bash
git clone https://github.com/Saturnych/kurjerzy.git
cd kurjerzy
git checkout develop
npm ci
```

Скопируйте env при необходимости:

```bash
cp .env.example .env
```

Переменные из [`.env.example`](../.env.example) нужны для `npm run notify` и локального `wrangler deploy`. В GitHub Actions используются repository secrets.

## Запуск

Только Astro UI (порт **6666**, без Worker API):

```bash
npm run dev
```

UI + `/api/track` + `/api/translate` на одном origin:

```bash
npx wrangler dev
```

Сборка static assets:

```bash
npm run build
```

Превью собранного сайта:

```bash
npm run preview
```

## Проверка качества

```bash
npm run check   # format:check + lint + test + build
```

Подробнее: [development.md](./development.md).

## Что дальше

- Как устроено: [architecture.md](./architecture.md)
- API: [api.md](./api.md)
- Деплой: [deploy.md](./deploy.md)
- Telegram: [telegram-notify.md](./telegram-notify.md)
