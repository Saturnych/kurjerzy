import type { TranslateTarget } from "./translate-statuses.ts";

/**
 * Common Kurjerzy / carrier status phrases (Polish → RU/EN).
 * Locations and rarer texts fall through to localStorage / API.
 * Lookup is trim + case-insensitive so "DORĘCZONO " matches.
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
    "Przesyłka doręczona": "Посылка доставлена",
    DORĘCZONO: "Доставлено",
    Doręczono: "Доставлено",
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
    "Paczka znajduje się w magazynie.": "Посылка находится на складе.",
    "Nadawca utworzył etykietę, firma UPS jeszcze nie odebrała paczki.":
      "Отправитель создал этикетку, UPS ещё не забрал посылку.",
    "Adres jest niekompletny. Może to spowodować opóźnienie doręczenia. Próbujemy zaktualizować adres. / Firma UPS potrzebuje numeru telefonu dla adresu doręczenia.":
      "Адрес неполный. Это может задержать доставку. Пытаемся обновить адрес. / UPS нужен номер телефона для адреса доставки.",
    Polska: "Польша",
    Niemcy: "Германия",
    Szwecja: "Швеция",
    Armenia: "Армения",
    Yerevan: "Ереван",
  },
  en: {
    "Wyjechało z obiektu": "Departed facility",
    "Dotarło do obiektu": "Arrived at facility",
    "Skan eksportowy": "Export scan",
    "Skan odbioru": "Pickup scan",
    "Przesyłka doręczona": "Package delivered",
    DORĘCZONO: "Delivered",
    Doręczono: "Delivered",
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
    "Paczka znajduje się w magazynie.": "The package is at the warehouse.",
    "Nadawca utworzył etykietę, firma UPS jeszcze nie odebrała paczki.":
      "Sender created a label; UPS has not picked up the package yet.",
    "Adres jest niekompletny. Może to spowodować opóźnienie doręczenia. Próbujemy zaktualizować adres. / Firma UPS potrzebuje numeru telefonu dla adresu doręczenia.":
      "The address is incomplete. This may delay delivery. We are trying to update the address. / UPS needs a phone number for the delivery address.",
    Polska: "Poland",
    Niemcy: "Germany",
    Szwecja: "Sweden",
    Armenia: "Armenia",
    Yerevan: "Yerevan",
  },
};

function normalizeKey(text: string): string {
  return text.trim().toLocaleLowerCase("pl-PL");
}

const LOOKUP_INDEX: Record<TranslateTarget, Map<string, string>> = {
  ru: indexDictionary(STATUS_DICTIONARY.ru),
  en: indexDictionary(STATUS_DICTIONARY.en),
};

function indexDictionary(map: Record<string, string>): Map<string, string> {
  const index = new Map<string, string>();
  for (const [key, value] of Object.entries(map)) {
    index.set(normalizeKey(key), value);
  }
  return index;
}

function lookupExactOrFolded(
  text: string,
  target: TranslateTarget,
): string | null {
  return LOOKUP_INDEX[target].get(normalizeKey(text)) ?? null;
}

export function dictionaryLookup(
  text: string,
  target: TranslateTarget,
): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const direct = lookupExactOrFolded(trimmed, target);
  if (direct) return direct;

  // "Gdansk, Polska" → translate known country/city suffixes when whole string unknown
  const parts = trimmed.split(",").map((part) => part.trim());
  if (parts.length >= 2) {
    const translatedParts = parts.map(
      (part) => lookupExactOrFolded(part, target) ?? part,
    );
    if (translatedParts.some((part, i) => part !== parts[i])) {
      return translatedParts.join(", ");
    }
  }

  return null;
}
