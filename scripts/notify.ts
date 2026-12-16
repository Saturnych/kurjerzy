import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  appTrackingUrl,
  latestStatus,
  parseStatuses,
  statusFingerprint,
  trackingUrl,
  type TrackingStatus,
} from "../src/lib/parse-statuses.ts";

const STATE_FILE = path.resolve(process.cwd(), ".last-status.json");

type StateFile = {
  fingerprint: string;
  trackNumber: string;
  status: TrackingStatus;
  notifiedAt: string;
};

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** Parse comma-separated Telegram chat IDs from TELEGRAM_CHAT_ID. */
function parseChatIds(raw: string): string[] {
  const ids = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (ids.length === 0) {
    throw new Error("TELEGRAM_CHAT_ID has no chat IDs");
  }
  return [...new Set(ids)];
}

async function loadPreviousFingerprint(): Promise<string | null> {
  try {
    const raw = await readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StateFile>;
    return typeof parsed.fingerprint === "string" ? parsed.fingerprint : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function saveState(
  trackNumber: string,
  status: TrackingStatus,
  fingerprint: string,
): Promise<void> {
  const payload: StateFile = {
    fingerprint,
    trackNumber,
    status,
    notifiedAt: new Date().toISOString(),
  };
  await writeFile(STATE_FILE, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

async function fetchStatuses(trackNumber: string): Promise<TrackingStatus[]> {
  const response = await fetch(trackingUrl(trackNumber), {
    headers: {
      "User-Agent": "kurjerzy-tracker-notify/1.0 (+github-actions)",
      Accept: "text/html,*/*",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch tracking page: HTTP ${response.status} ${response.statusText}`,
    );
  }

  const html = await response.text();
  return parseStatuses(html);
}

function formatTelegramMessage(
  trackNumber: string,
  status: TrackingStatus,
): string {
  return [
    `Kurjerzy: новый статус для ${trackNumber}`,
    "",
    `Дата: ${status.timestamp}`,
    `Статус: ${status.description}`,
    `Место: ${status.location}`,
    `Код: ${status.status}`,
    "",
    appTrackingUrl(trackNumber),
  ].join("\n");
}

async function sendTelegram(
  token: string,
  chatId: string,
  text: string,
): Promise<void> {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });

  const body = (await response.json()) as {
    ok?: boolean;
    description?: string;
  };

  if (!response.ok || !body.ok) {
    throw new Error(
      `Telegram sendMessage failed: ${body.description ?? response.statusText}`,
    );
  }
}

async function sendTelegramToAll(
  token: string,
  chatIds: string[],
  text: string,
): Promise<void> {
  const failures: string[] = [];

  for (const chatId of chatIds) {
    try {
      await sendTelegram(token, chatId, text);
      console.log(`Sent Telegram notify to chat ${chatId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${chatId}: ${message}`);
      console.error(`Failed Telegram notify to chat ${chatId}: ${message}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `Telegram notify failed for ${failures.length}/${chatIds.length} chat(s): ${failures.join("; ")}`,
    );
  }
}

async function main(): Promise<void> {
  const trackNumber = requiredEnv("TRACK_NUMBER");
  const botToken = requiredEnv("TELEGRAM_BOT_TOKEN");
  const chatIds = parseChatIds(requiredEnv("TELEGRAM_CHAT_ID"));

  const statuses = await fetchStatuses(trackNumber);
  const latest = latestStatus(statuses);

  if (!latest) {
    console.log(`No statuses found for ${trackNumber}; skipping notify.`);
    return;
  }

  const fingerprint = statusFingerprint(latest);
  const previous = await loadPreviousFingerprint();

  if (previous === fingerprint) {
    console.log("Latest status unchanged; skipping Telegram notify.");
    return;
  }

  await sendTelegramToAll(
    botToken,
    chatIds,
    formatTelegramMessage(trackNumber, latest),
  );
  await saveState(trackNumber, latest, fingerprint);
  console.log(
    `Notified ${chatIds.length} chat(s) about new status: ${fingerprint}`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
