# Аналитика

## Яндекс.Метрика

Компонент: [`src/components/YandexMetrika.astro`](../src/components/YandexMetrika.astro).

- Counter ID по умолчанию: **`115191361`**
- Подключён в конце `<body>` на главной странице
- Опции init: `ssr`, `webvisor`, `clickmap`, `ecommerce: "dataLayer"`, `accurateTrackBounce`, `trackLinks`
- Async tag: `https://mc.yandex.ru/metrika/tag.js?id=...`
- Noscript pixel: `https://mc.yandex.ru/watch/{id}`

Проп:

```astro
<YandexMetrika />
<!-- или -->
<YandexMetrika counterId={115191361} />
```

## Замечания

- Официальный bootstrap (`arguments` / `var`) сохранён; файл в ESLint ignore.
- Не «очищать» сниппет ради стиля линтера — риск сломать очередь `ym`.
- Метрика третья сторона: учитывайте при Lighthouse / privacy; это осознанное продуктовое решение.
