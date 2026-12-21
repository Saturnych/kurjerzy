import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseChatIds } from "../src/lib/chat-ids.ts";
import { fetchAllStatuses } from "../src/lib/fetch-all-statuses.ts";
import { localizeStatuses } from "../src/lib/localize-statuses.ts";
import {
  formatTelegramMessage,
  selectStatusesToNotify,
} from "../src/lib/notify-statuses.ts";
import {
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

async function loadPreviousState(
  trackNumber: string,
): Promise<StateFile | null> {
  try {
    const raw = await readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StateFile>;
    if (typeof parsed.fingerprint !== "string") {
      return null;
    }
    // A different TRACK_NUMBER must not reuse another parcel's marker.
    if (
      typeof parsed.trackNumber === "string" &&
      parsed.trackNumber !== trackNumber
    ) {
      return null;
    }
    return {
      fingerprint: parsed.fingerprint,
      trackNumber:
        typeof parsed.trackNumber === "string"
          ? parsed.trackNumber
          : trackNumber,
      status: parsed.status as TrackingStatus,
      notifiedAt:
        typeof parsed.notifiedAt === "string" ? parsed.notifiedAt : "",
    };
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

async function localizeForTelegram(
  statuses: TrackingStatus[],
): Promise<TrackingStatus[]> {
  // Fingerprint stays on Polish original; Telegram body is Russian.
  const { statuses: localized } = await localizeStatuses(
    statuses,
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
  return localized;
}

async function main(): Promise<void> {
  const trackNumber = requiredEnv("TRACK_NUMBER");
  const botToken = requiredEnv("TELEGRAM_BOT_TOKEN");
  const chatIds = parseChatIds(requiredEnv("TELEGRAM_CHAT_ID"));

  const statuses = await fetchStatuses(trackNumber);
  const previous = await loadPreviousState(trackNumber);
  const forceNotify = envFlag("FORCE_NOTIFY");
  const selected = selectStatusesToNotify(
    statuses,
    previous?.fingerprint ?? null,
    forceNotify,
  );

  if (!selected) {
    console.log(`No statuses found for ${trackNumber}; skipping notify.`);
    return;
  }

  if (selected.toSend.length === 0) {
    console.log("No new statuses since last notify; skipping Telegram notify.");
    return;
  }

  if (forceNotify && selected.toSend.length === 1) {
    const latestFp = statusFingerprint(selected.latest);
    if (previous?.fingerprint === latestFp) {
      console.log(
        "FORCE_NOTIFY enabled; sending Telegram notify despite unchanged status.",
      );
    }
  }

  const forMessage = await localizeForTelegram(selected.toSend);

  await sendTelegramToAll(
    botToken,
    chatIds,
    formatTelegramMessage(trackNumber, forMessage),
  );
  await saveState(
    trackNumber,
    selected.latest,
    statusFingerprint(selected.latest),
  );
  console.log(
    `Notified ${chatIds.length} chat(s) about ${selected.toSend.length} new status(es); latest: ${statusFingerprint(selected.latest)}`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
