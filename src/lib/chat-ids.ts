/** Parse comma-separated Telegram chat IDs from TELEGRAM_CHAT_ID. */
export function parseChatIds(raw: string): string[] {
  const ids = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (ids.length === 0) {
    throw new Error("TELEGRAM_CHAT_ID has no chat IDs");
  }
  return [...new Set(ids)];
}
