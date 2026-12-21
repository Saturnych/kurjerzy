# HTTP API

Все эндпоинты — same-origin на Worker `kurjerzy`. CORS: `Access-Control-Allow-Origin: *` (GET/POST/OPTIONS). Ответы JSON с `Cache-Control: no-store`.

## `GET /api/track`

Параметры:

| Query    | Обязательный | Описание                               |
| -------- | ------------ | -------------------------------------- |
| `number` | да           | Трек-номер (валидация `isTrackNumber`) |

Успех (200):

```json
{
  "trackNumber": "KJ22002807965",
  "source": "https://www.kurjerzy.pl/t/KJ22002807965",
  "locale": "pl",
  "translated": false,
  "pageSize": 10,
  "total": 12,
  "totalPages": 2,
  "page": 1,
  "statuses": [
    {
      "status": "...",
      "location": "...",
      "timestamp": "...",
      "description": "..."
    }
  ]
}
```

Важно: `statuses` — **полный** список на польском. Поля `page` / `totalPages` / `pageSize` — метаданные для клиента; сервер список не режет.

Ошибки:

| HTTP | Когда                           |
| ---- | ------------------------------- |
| 400  | Нет `number` / невалидный номер |
| 405  | Не GET                          |
| 502  | Ошибка upstream / сети          |

## `POST /api/translate`

Body JSON:

```json
{
  "lang": "ru",
  "texts": ["Wyjechało z obiektu", "Polska"]
}
```

- `lang`: только `"ru"` или `"en"` (не `"pl"`).
- `texts`: массив строк; дедуп, trim, максимум **80** уникальных фраз за запрос.

Успех (200):

```json
{
  "lang": "ru",
  "translations": {
    "Wyjechało z obiektu": "Выбыло из объекта"
  }
}
```

Перевод: словарь → Workers AI `@cf/meta/m2m100-1.2b` → MyMemory (`workers/translate.ts`). Если шаг вернул исходный текст, берётся следующий способ; строки без польских букв дополнительно пробуют пару `en`.

## Deep-links (не API, но маршруты Worker)

| URL               | Поведение                                                |
| ----------------- | -------------------------------------------------------- |
| `/`               | Static `index.html`                                      |
| `/{TRACK}`        | Rewrite → `index.html`, клиент сам вызывает `/api/track` |
| `/{TRACK}?page=2` | То же + клиентская страница таблицы                      |

Нужен `wrangler.jsonc` → `assets.run_worker_first: true`, иначе `/{TRACK}` даст 404 static.

Пример: https://kurjerzy.ru/KJ22002807965?page=2
