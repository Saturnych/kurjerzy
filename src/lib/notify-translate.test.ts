import { beforeEach, describe, expect, it, vi } from "vitest";
import { SITE } from "./site.ts";

vi.mock("../../workers/translate.ts", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../workers/translate.ts")>();
  return {
    ...actual,
    translatePolishText: vi.fn(async (text: string) => `FB:${text}`),
  };
});

import { translatePolishText } from "../../workers/translate.ts";
import { translateTextsForNotify } from "./notify-translate.ts";

describe("translateTextsForNotify", () => {
  beforeEach(() => {
    vi.mocked(translatePolishText).mockClear();
  });

  it("uses the site /api/translate response", async () => {
    const fetchImpl = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          lang: "ru",
          translations: { DORĘCZONO: "Доставлено" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const map = await translateTextsForNotify(["DORĘCZONO"], "ru", fetchImpl);
    expect(map.get("DORĘCZONO")).toBe("Доставлено");
    expect(translatePolishText).not.toHaveBeenCalled();
    expect(fetchImpl).toHaveBeenCalledWith(
      `${SITE.replace(/\/$/, "")}/api/translate`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("falls back when the site API fails", async () => {
    const fetchImpl = vi.fn(async () => {
      return new Response("nope", { status: 502 });
    }) as unknown as typeof fetch;

    const map = await translateTextsForNotify(["DORĘCZONO"], "ru", fetchImpl);
    expect(translatePolishText).toHaveBeenCalledWith("DORĘCZONO", "ru");
    expect(map.get("DORĘCZONO")).toBe("FB:DORĘCZONO");
  });

  it("falls back when the site API echoes the source text", async () => {
    const fetchImpl = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          lang: "ru",
          translations: { "Yerevan, Armenia": "Yerevan, Armenia" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const map = await translateTextsForNotify(
      ["Yerevan, Armenia"],
      "ru",
      fetchImpl,
    );
    expect(translatePolishText).toHaveBeenCalledWith("Yerevan, Armenia", "ru");
    expect(map.get("Yerevan, Armenia")).toBe("FB:Yerevan, Armenia");
  });
});
