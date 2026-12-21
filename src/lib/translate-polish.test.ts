import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isUsefulTranslation,
  translatePolishText,
  type AiTranslator,
} from "../../workers/translate.ts";

describe("isUsefulTranslation", () => {
  it("rejects echoes and MyMemory warnings", () => {
    expect(isUsefulTranslation("DORĘCZONO", "DORĘCZONO")).toBe(false);
    expect(isUsefulTranslation("DORĘCZONO", "doręczono")).toBe(false);
    expect(
      isUsefulTranslation("DORĘCZONO", "MYMEMORY WARNING: QUOTA EXCEEDED"),
    ).toBe(false);
    expect(isUsefulTranslation("DORĘCZONO", "Доставлено")).toBe(true);
  });
});

describe("translatePolishText", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the dictionary before network translators", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(translatePolishText("DORĘCZONO ", "ru")).resolves.toBe(
      "Доставлено",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls through when Workers AI echoes the source", async () => {
    const ai: AiTranslator = {
      run: vi.fn(async () => ({ translated_text: "Rzadki status testowy" })),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        return new Response(
          JSON.stringify({
            responseStatus: 200,
            responseData: { translatedText: "Редкий тестовый статус" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );

    await expect(
      translatePolishText("Rzadki status testowy", "ru", ai),
    ).resolves.toBe("Редкий тестовый статус");
  });

  it("retries English MyMemory when Polish pair does not translate a location", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("langpair=pl%7Cru") || url.includes("langpair=pl|ru")) {
        return new Response(
          JSON.stringify({
            responseStatus: 200,
            responseData: { translatedText: "Unknown City, Freedonia" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          responseStatus: 200,
          responseData: { translatedText: "Неизвестный город, Фридония" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      translatePolishText("Unknown City, Freedonia", "ru"),
    ).resolves.toBe("Неизвестный город, Фридония");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
