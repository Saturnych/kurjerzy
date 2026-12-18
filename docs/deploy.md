# Деплой

## Основной Worker `kurjerzy`

Конфиг: [`wrangler.jsonc`](../wrangler.jsonc).

- `main`: `workers/app.ts`
- `assets.directory`: `./dist` (Astro build)
- `assets.run_worker_first`: **true** (обязательно для `/{TRACK}`)
- Binding `AI` — Workers AI для `/api/translate`

### Автоматически

Push в `develop` → [`.github/workflows/deploy-worker.yml`](../.github/workflows/deploy-worker.yml):

1. `npm ci`
2. `npm run build`
3. `cloudflare/wrangler-action@v4` → `wrangler deploy`

Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

### Вручную

```bash
npm run deploy
# = npm run build && wrangler deploy
```

Нужен Cloudflare login или токен в окружении.

## Домен

Прод: https://kurjerzy.ru  
Workers.dev: https://kurjerzy.saturnych-d88.workers.dev

Кастомный домен: Cloudflare Dashboard → Workers → `kurjerzy` → Domains & Routes  
(или CNAME на `*.workers.dev`, домен в Cloudflare).

Публичный origin в коде: [`src/lib/site.ts`](../src/lib/site.ts) (`SITE`), подключен в `astro.config.mjs`.

## Legacy proxy `kurjerzy-proxy`

Отдельный Worker: `workers/kurjerzy-proxy.js` + `workers/kurjerzy-proxy.wrangler.jsonc`.

```bash
npx wrangler deploy -c workers/kurjerzy-proxy.wrangler.jsonc
```

Основной продукт — `kurjerzy`, не proxy.

## После деплоя

- Проверить `/`, `/{TRACK}`, `/api/track?number=...`
- Проверить `/llms.txt` и Метрику
- Убедиться, что `package-lock.json` синхронен (`npm ci` в CI)
