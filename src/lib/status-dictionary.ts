import type { TranslateTarget } from "./translate-statuses.ts";

/**
 * Common Kurjerzy / carrier status phrases (Polish → RU/EN).
 * Locations and rarer texts fall through to localStorage / API.
 */
export const STATUS_DICTIONARY: Record<
  TranslateTarget,
  Record<string, string>
> = {
  ru: {
    "Wyjechało z obiektu": "Выбыло из объекта",
    "Dotarło do obiektu": "Прибыло на объект",
    "Skan eksportowy": "Экспортный скан",
    "Skan odbioru": "Скан приёма",
    "Skan odbioru ": "Скан приёма",
    "Przesyłka doręczona": "Посылка доставлена",
    "W doręczeniu": "В доставке",
    "Wydana do doręczenia": "Выдана на доставку",
    "Przyjęta w oddziale": "Принята в отделении",
    "Oczekuje na odbiór": "Ожидает получения",
    "Zwrot do nadawcy": "Возврат отправителю",
    Awizo: "Авизо",
    Sortowanie: "Сортировка",
    "W drodze": "В пути",
    "Przekazano kurierowi": "Передано курьеру",
    "Nieudana próba doręczenia": "Неудачная попытка доставки",
    "Nadawca utworzył etykietę, firma UPS jeszcze nie odebrała paczki.":
      "Отправитель создал этикетку, UPS ещё не забрал посылку.",
    "Nadawca utworzył etykietę, firma UPS jeszcze nie odebrała paczki. ":
      "Отправитель создал этикетку, UPS ещё не забрал посылку.",
    Polska: "Польша",
    Niemcy: "Германия",
    Szwecja: "Швеция",
  },
  en: {
    "Wyjechało z obiektu": "Departed facility",
    "Dotarło do obiektu": "Arrived at facility",
    "Skan eksportowy": "Export scan",
    "Skan odbioru": "Pickup scan",
    "Skan odbioru ": "Pickup scan",
    "Przesyłka doręczona": "Package delivered",
    "W doręczeniu": "Out for delivery",
    "Wydana do doręczenia": "Released for delivery",
    "Przyjęta w oddziale": "Accepted at branch",
    "Oczekuje na odbiór": "Awaiting pickup",
    "Zwrot do nadawcy": "Return to sender",
    Awizo: "Delivery notice",
    Sortowanie: "Sorting",
    "W drodze": "In transit",
    "Przekazano kurierowi": "Handed to courier",
    "Nieudana próba doręczenia": "Failed delivery attempt",
    "Nadawca utworzył etykietę, firma UPS jeszcze nie odebrała paczki.":
      "Sender created a label; UPS has not picked up the package yet.",
    "Nadawca utworzył etykietę, firma UPS jeszcze nie odebrała paczki. ":
      "Sender created a label; UPS has not picked up the package yet.",
    Polska: "Poland",
    Niemcy: "Germany",
    Szwecja: "Sweden",
  },
};

export function dictionaryLookup(
  text: string,
  target: TranslateTarget,
): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const map = STATUS_DICTIONARY[target];
  if (map[text]) return map[text];
  if (map[trimmed]) return map[trimmed];

  // "Gdansk, Polska" → translate known country/city suffixes when whole string unknown
  const parts = trimmed.split(",").map((part) => part.trim());
  if (parts.length >= 2) {
    const translatedParts = parts.map((part) => map[part] ?? part);
    if (translatedParts.some((part, i) => part !== parts[i])) {
      return translatedParts.join(", ");
    }
  }

  return null;
}
