import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_STORAGE_KEY,
  isLocale,
  t,
  type Locale,
  type MessageKey,
} from "../lib/i18n";
import {
  applyTheme,
  persistTheme,
  readStoredTheme,
  resolveTheme,
  type Theme,
} from "../lib/theme";

const LOCALE_EVENT = "kurjerzy:locale";

function readStoredLocale(): Locale {
  try {
    const value = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

function persistLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore
  }
}

function currentLocale(): Locale {
  const fromHtml = document.documentElement.lang;
  return isLocale(fromHtml) ? fromHtml : DEFAULT_LOCALE;
}

function applyStaticCopy(locale: Locale): void {
  document.documentElement.lang = locale;
  document.title = t(locale, "documentTitle");

  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.setAttribute("content", t(locale, "documentDescription"));
  }

  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = el.dataset.i18n as MessageKey | undefined;
    if (!key) continue;
    el.textContent = t(locale, key);
  }

  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n-aria]")) {
    const key = el.dataset.i18nAria as MessageKey | undefined;
    if (!key) continue;
    el.setAttribute("aria-label", t(locale, key));
  }

  const themeButton = document.querySelector<HTMLButtonElement>(
    "[data-theme-toggle]",
  );
  if (themeButton) {
    const theme = (document.documentElement.dataset.theme as Theme) || "light";
    themeButton.setAttribute(
      "aria-label",
      t(locale, theme === "dark" ? "themeToLight" : "themeToDark"),
    );
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "[data-locale]",
  )) {
    const value = button.dataset.locale;
    const active = value === locale;
    button.setAttribute("aria-pressed", active ? "true" : "false");
    button.classList.toggle("is-active", active);
  }
}

function setLocale(locale: Locale): void {
  persistLocale(locale);
  applyStaticCopy(locale);
  window.dispatchEvent(new CustomEvent(LOCALE_EVENT, { detail: { locale } }));
}

function setTheme(theme: Theme): void {
  applyTheme(theme);
  persistTheme(theme);
  const locale = currentLocale();
  const themeButton = document.querySelector<HTMLButtonElement>(
    "[data-theme-toggle]",
  );
  if (themeButton) {
    themeButton.dataset.themeState = theme;
    themeButton.setAttribute(
      "aria-label",
      t(locale, theme === "dark" ? "themeToLight" : "themeToDark"),
    );
  }
}

export function initUiChrome(root: ParentNode = document): void {
  const initialLocale = readStoredLocale();
  const initialTheme = resolveTheme(readStoredTheme());
  setTheme(initialTheme);
  applyStaticCopy(initialLocale);

  root.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
    const next: Theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
  });

  for (const button of root.querySelectorAll<HTMLButtonElement>(
    "[data-locale]",
  )) {
    button.addEventListener("click", () => {
      const value = button.dataset.locale;
      if (isLocale(value)) {
        setLocale(value);
      }
    });
  }
}

export function getActiveLocale(): Locale {
  return currentLocale();
}

export function onLocaleChange(handler: (locale: Locale) => void): () => void {
  const listener = (event: Event) => {
    const locale = (event as CustomEvent<{ locale: Locale }>).detail?.locale;
    if (isLocale(locale)) {
      handler(locale);
    }
  };
  window.addEventListener(LOCALE_EVENT, listener);
  return () => window.removeEventListener(LOCALE_EVENT, listener);
}

export { LOCALES };
