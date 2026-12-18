# CI / GitHub Actions

## Workflows

| Файл                | Триггер                               | Действие                     |
| ------------------- | ------------------------------------- | ---------------------------- |
| `ci-tests.yml`      | **только** `pull_request`             | format + lint + test + build |
| `deploy-worker.yml` | push `develop` + `workflow_dispatch`  | build + wrangler deploy      |
| `notify-tgbot.yml`  | `workflow_dispatch` / `workflow_call` | `npm run notify`             |
| `cron-20mins.yml`   | `*/20 * * * *` + manual               | вызывает `notify-tgbot`      |

CI **не** гоняется на каждый push в ветку без PR — только на pull request.

## Локальный эквивалент CI

```bash
npm run check
```

## Secrets

См. таблицы в [telegram-notify.md](./telegram-notify.md) и [deploy.md](./deploy.md):

- `TRACK_NUMBER`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

## Concurrency

- Deploy: group `cloudflare-workers`, `cancel-in-progress: true`
- Notify cron: group `notify-tracking`, `cancel-in-progress: false`
- CI: group `ci-${{ github.workflow }}-${{ github.ref }}`
