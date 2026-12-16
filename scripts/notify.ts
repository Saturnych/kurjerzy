import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseChatIds } from "../src/lib/chat-ids.ts";
import { fetchAllStatuses } from "../src/lib/fetch-all-statuses.ts";
import { localizeStatuses } from "../src/lib/localize-statuses.ts";
import {
  appTrackingUrl,
  latestStatus,
  statusFingerprint,
  type TrackingStatus,
} from "../src/lib/parse-statuses.ts";
import { translatePolishText } from "../workers/translate.ts";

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

function envFlag(name: string): boolean {
  const value = process.env[name]?.trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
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
  return fetchAllStatuses(trackNumber, async (url) => {
    const response = await fetch(url, {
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

    return response.text();
  });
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
  const forceNotify = envFlag("FORCE_NOTIFY");

  if (!forceNotify && previous === fingerprint) {
    console.log("Latest status unchanged; skipping Telegram notify.");
    return;
  }

  if (forceNotify && previous === fingerprint) {
    console.log(
      "FORCE_NOTIFY enabled; sending Telegram notify despite unchanged status.",
    );
  }

  // Fingerprint stays on Polish original; Telegram body is Russian.
  const { statuses: localized } = await localizeStatuses(
    [latest],
    "ru",
    {},
    async (texts) => {
      const map = new Map<string, string>();
      for (const text of texts) {
        map.set(text, await translatePolishText(text, "ru"));
      }
      return map;
    },
  );
  const forMessage = localized[0] ?? latest;

  await sendTelegramToAll(
    botToken,
    chatIds,
    formatTelegramMessage(trackNumber, forMessage),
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
