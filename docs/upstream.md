# Upstream: kurjerzy.pl

## URL

- Страница трека: `https://www.kurjerzy.pl/t/{TRACK}`
- Пагинация: `?page=N` (начиная с 2)

Helper’ы: [`src/lib/parse-statuses.ts`](../src/lib/parse-statuses.ts) (`trackingUrl`), [`src/lib/fetch-all-statuses.ts`](../src/lib/fetch-all-statuses.ts) (`upstreamTrackingUrl`).

## Парсинг

В HTML встроен JS-массив:

```js
var statuses = [/* ... */];
```

Парсер `parseStatuses(html)` вытаскивает JSON-подобную структуру и фильтрует объекты вида:

```ts
{
  status: string;
  location: string;
  timestamp: string;
  description: string;
}
```

Fingerprint для дедупа / notify:

```ts
`${timestamp}|${status}|${description}|${location}`;
```

## Сбор всех страниц

`fetchAllStatuses(trackNumber, fetchHtml)`:

1. Идёт с `page = 1` до макс. **20**.
2. Мержит уникальные статусы по fingerprint.
3. Останавливается, если страница пустая, **не добавила** новых событий или короче `PAGE_SIZE` (10).

Почему так: upstream часто кладёт **весь** список уже на page 1 (DataTables на клиенте), а `?page=2` может дублировать page 1. Без дедупа и ранней остановки возможен лишний трафик.

## User-Agent

- Worker: `kurjerzy-worker/1.0`
- Notify: `kurjerzy-tracker-notify/1.0 (+github-actions)`

Не скрейпить агрессивно; уважать upstream.
