export type Locale = "ru" | "en" | "pl";

export const LOCALES: Locale[] = ["ru", "en", "pl"];
export const DEFAULT_LOCALE: Locale = "ru";
export const LOCALE_STORAGE_KEY = "kurjerzy-locale";

export type MessageKey =
  | "documentTitle"
  | "documentDescription"
  | "lede"
  | "panelAria"
  | "numberLabel"
  | "find"
  | "enterTrack"
  | "searching"
  | "translating"
  | "notFound"
  | "found"
  | "lookupFailed"
  | "searchError"
  | "colDate"
  | "colStatus"
  | "colPlace"
  | "pagePrev"
  | "pageNext"
  | "pageOf"
  | "themeToLight"
  | "themeToDark"
  | "githubLabel"
  | "langLabel";

const messages: Record<Locale, Record<MessageKey, string>> = {
  ru: {
    documentTitle: "Kurjerzy tracker",
    documentDescription: "Трекинг посылок KurJerzy по номеру отправления",
    lede: "Введите трек-номер — статусы подтянутся со страницы отслеживания kurjerzy.pl и отобразятся в таблице ниже.",
    panelAria: "Поиск посылки",
    numberLabel: "Номер",
    find: "Найти",
    enterTrack: "Введите трек-номер",
    searching: "Ищем статусы…",
    translating: "Переводим статусы…",
    notFound: "Статусы для {track} не найдены. Проверьте номер на {source}",
    found: "Найдено {count} событий",
    lookupFailed: "Не удалось загрузить статус ({status})",
    searchError: "Ошибка поиска",
    colDate: "Дата",
    colStatus: "Статус",
    colPlace: "Место",
    pagePrev: "Назад",
    pageNext: "Далее",
    pageOf: "Страница {page} из {pages}",
    themeToLight: "Включить светлую тему",
    themeToDark: "Включить тёмную тему",
    githubLabel: "Репозиторий на GitHub",
    langLabel: "Язык",
  },
  en: {
    documentTitle: "Kurjerzy tracker",
    documentDescription: "Track KurJerzy shipments by tracking number",
    lede: "Enter a tracking number — statuses are fetched from the kurjerzy.pl tracking page and shown in the table below.",
    panelAria: "Shipment search",
    numberLabel: "Number",
    find: "Track",
    enterTrack: "Enter a tracking number",
    searching: "Looking up statuses…",
    translating: "Translating statuses…",
    notFound: "No statuses found for {track}. Check the number at {source}",
    found: "Found {count} events",
    lookupFailed: "Failed to load status ({status})",
    searchError: "Lookup error",
    colDate: "Date",
    colStatus: "Status",
    colPlace: "Place",
    pagePrev: "Previous",
    pageNext: "Next",
    pageOf: "Page {page} of {pages}",
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
    githubLabel: "GitHub repository",
    langLabel: "Language",
  },
  pl: {
    documentTitle: "Kurjerzy tracker",
    documentDescription: "Śledzenie przesyłek KurJerzy po numerze",
    lede: "Wpisz numer przesyłki — statusy zostaną pobrane ze strony śledzenia kurjerzy.pl i wyświetlone w tabeli poniżej.",
    panelAria: "Wyszukiwanie przesyłki",
    numberLabel: "Numer",
    find: "Szukaj",
    enterTrack: "Wpisz numer przesyłki",
    searching: "Szukamy statusów…",
    translating: "Tłumaczymy statusy…",
    notFound: "Nie znaleziono statusów dla {track}. Sprawdź numer na {source}",
    found: "Znaleziono {count} zdarzeń",
    lookupFailed: "Nie udało się wczytać statusu ({status})",
    searchError: "Błąd wyszukiwania",
    colDate: "Data",
    colStatus: "Status",
    colPlace: "Miejsce",
    pagePrev: "Wstecz",
    pageNext: "Dalej",
    pageOf: "Strona {page} z {pages}",
    themeToLight: "Włącz jasny motyw",
    themeToDark: "Włącz ciemny motyw",
    githubLabel: "Repozytorium na GitHub",
    langLabel: "Język",
  },
};

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "ru" || value === "en" || value === "pl";
}

export function t(
  locale: Locale,
  key: MessageKey,
  vars: Record<string, string | number> = {},
): string {
  let text = messages[locale][key] ?? messages.ru[key] ?? key;
  for (const [name, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
