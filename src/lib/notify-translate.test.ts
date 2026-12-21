import { beforeEach, describe, expect, it, vi } from "vitest";
import { SITE } from "./site.ts";

vi.mock("../../workers/translate.ts", () => ({
  translatePolishText: vi.fn(async (text: string) => `FB:${text}`),
}));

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
});
