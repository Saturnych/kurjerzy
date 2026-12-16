import { describe, expect, it } from "vitest";
import { parseChatIds } from "./chat-ids.ts";

describe("parseChatIds", () => {
  it("splits, trims, and dedupes chat IDs", () => {
    expect(parseChatIds("111, 222, 111, -333")).toEqual(["111", "222", "-333"]);
  });

  it("rejects empty input", () => {
    expect(() => parseChatIds(" , , ")).toThrow(
      "TELEGRAM_CHAT_ID has no chat IDs",
    );
    expect(() => parseChatIds("")).toThrow("TELEGRAM_CHAT_ID has no chat IDs");
  });
});
