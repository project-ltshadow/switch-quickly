// 0.6.5: Telegram multi-bot discussion.
// Telegram bots cannot read each other's messages, so Switch Quickly is the
// orchestrator: it asks each linked local agent in turn (compressed context
// only) and posts the reply to the group via that bot's own token.
// Bot tokens live only in localStorage on this device, never logged.

import { newLocalId } from "./features061";
import { compressBridgeText, estimateTokens, type BridgeMessage } from "./features062";
/** Fetch dengan timeout: koneksi menggantung tidak boleh mengunci polling selamanya. */
async function fetchT(url: string, init: RequestInit = {}, ms = 15000): Promise<Response> {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctrl.signal }); }
  finally { clearTimeout(to); }
}


export interface TgDiscussionBot {
  id: string;
  name: string;      // display name in the Telegram group
  token: string;     // BotFather token, local only
  memberKey: string; // "providerId:uuid" of the linked local group member
}

export interface TgMultiBotConfig {
  bots: TgDiscussionBot[];
  chatId: string;          // shared Telegram group chat id
  hopLimit: number;        // default 5, max 20
  delaySecs: number;       // pause between turns
  topicDraft: string;
  autoStartOnHuman: boolean; // start discussion when a human message arrives
  humanOffset: number;     // getUpdates cursor of the first bot
  processedHumanIds: string[]; // dedupe: human messages already used as seed
  postedReplyIds: string[];    // dedupe: local replies already posted
}

const MULTIBOT_KEY = "maam_telegram_multibot_v1";
export const MAX_TG_BOTS = 8;

export function emptyTgBot(): TgDiscussionBot {
  return { id: newLocalId("tgbot"), name: "", token: "", memberKey: "" };
}

export function loadTgMultiBotConfig(): TgMultiBotConfig {
  const base: TgMultiBotConfig = {
    bots: [], chatId: "", hopLimit: 5, delaySecs: 3, topicDraft: "",
    autoStartOnHuman: false, humanOffset: 0, processedHumanIds: [], postedReplyIds: [],
  };
  try {
    const raw = localStorage.getItem(MULTIBOT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TgMultiBotConfig>;
      const merged = { ...base, ...parsed };
      merged.bots = (Array.isArray(merged.bots) ? merged.bots : [])
        .filter((b) => b && typeof b.id === "string")
        .slice(0, MAX_TG_BOTS)
        .map((b) => ({
          id: b.id,
          name: String(b.name ?? "").slice(0, 40),
          token: String(b.token ?? ""),
          memberKey: String(b.memberKey ?? ""),
        }));
      merged.chatId = typeof merged.chatId === "string" ? merged.chatId : "";
      merged.topicDraft = typeof merged.topicDraft === "string" ? merged.topicDraft : "";
      merged.autoStartOnHuman = merged.autoStartOnHuman === true;
      merged.humanOffset = typeof merged.humanOffset === "number" && Number.isFinite(merged.humanOffset)
        ? Math.max(0, merged.humanOffset) : 0;
      merged.hopLimit = Math.max(1, Math.min(20, Math.round(merged.hopLimit) || 5));
      merged.delaySecs = Math.max(0, Math.min(30, Math.round(merged.delaySecs) || 0));
      merged.processedHumanIds = Array.isArray(merged.processedHumanIds)
        ? merged.processedHumanIds.filter((x): x is string => typeof x === "string").slice(-200) : [];
      merged.postedReplyIds = Array.isArray(merged.postedReplyIds)
        ? merged.postedReplyIds.filter((x): x is string => typeof x === "string").slice(-200) : [];
      return merged;
    }
  } catch {}
  return base;
}

export function saveTgMultiBotConfig(cfg: TgMultiBotConfig): void {
  try { localStorage.setItem(MULTIBOT_KEY, JSON.stringify(cfg)); } catch {}
}

/** Bots that can actually take a turn: token + linked member + name. */
export function readyTgBots(cfg: TgMultiBotConfig): TgDiscussionBot[] {
  return cfg.bots.filter((b) => b.token.trim() && b.memberKey && b.name.trim());
}

/**
 * Turn order: bots @mentioned (by bot name or linked alias) in the seed go
 * first, in mention order; the rest follow round-robin in panel order.
 */
export function tgTurnOrder(
  bots: TgDiscussionBot[], seedText: string, aliasOf: (bot: TgDiscussionBot) => string
): TgDiscussionBot[] {
  const mentioned: Array<{ bot: TgDiscussionBot; at: number }> = [];
  for (const bot of bots) {
    const names = [bot.name.trim(), aliasOf(bot).trim()].filter(Boolean);
    let at = -1;
    for (const name of names) {
      // Batas kata + bukan email: @Budianto tidak memanggil Budi, email@all.com bukan mention.
      const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = new RegExp(`(^|[^\\w.-])[@＠]\\s*\\*{0,2}${esc}(?![\\w-])(?!\\.[A-Za-z0-9])`, "i").exec(seedText);
      const idx = m ? m.index : -1;
      if (idx >= 0 && (at < 0 || idx < at)) at = idx;
    }
    if (at >= 0) mentioned.push({ bot, at });
  }
  mentioned.sort((a, b) => a.at - b.at);
  const first = mentioned.map((m) => m.bot);
  const rest = bots.filter((b) => !first.includes(b));
  return [...first, ...rest];
}

/**
 * Compressed per-turn prompt: topic + last turn only (<=300 chars), never the
 * whole group history, so cost stays flat however long the discussion runs.
 */
export function buildTgTurnPrompt(opts: {
  alias: string;
  topic: string;
  lastSpeaker: string | null;
  lastText: string | null;
  maxWords: number;
  labels: { header: string; topic: string; lastTurn: string; instruction: string };
}): string {
  // Nama polos tanpa @: mention otomatis tidak membangunkan akun tidur.
  const parts = [opts.alias, opts.labels.header];
  if (opts.topic.trim()) parts.push(`${opts.labels.topic}${compressBridgeText(opts.topic, 200)}`);
  if (opts.lastText) {
    parts.push(`${opts.labels.lastTurn} (${opts.lastSpeaker ?? "?"}): ${compressBridgeText(opts.lastText, 300)}`);
  }
  parts.push(opts.labels.instruction.replace("{0}", String(opts.maxWords)));
  return parts.join("\n");
}

export function tgTurnEstimate(prompt: string): number {
  return estimateTokens(prompt);
}

/** Post one reply to the shared group as this bot. */
export async function telegramSendAsBot(token: string, chatId: string, text: string): Promise<void> {
  const res = await fetchT(`https://api.telegram.org/bot${token.trim()}/sendMessage`, {
    method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId.trim(), text: text.slice(0, 4096) }),
  });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
  if (data.ok === false) throw new Error(data.description || "Telegram API error");
}

/**
 * Fetch fresh human messages via the first bot (bots never see other bots,
 * which is exactly why the app orchestrates). Advances cfg.humanOffset.
 */
export async function telegramFetchHuman(
  cfg: TgMultiBotConfig
): Promise<BridgeMessage[]> {
  const first = readyTgBots(cfg)[0] ?? cfg.bots.find((b) => b.token.trim());
  if (!first) throw new Error("no bot token");
  const url = `https://api.telegram.org/bot${first.token.trim()}/getUpdates?timeout=0&offset=${cfg.humanOffset}&allowed_updates=${encodeURIComponent('["message"]')}`;
  const res = await fetchT(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
  const data = (await res.json()) as {
    ok?: boolean;
    result?: Array<{ update_id: number; message?: { message_id: number; date: number; text?: string; chat?: { id: number }; from?: { first_name?: string; username?: string; is_bot?: boolean } } }>;
  };
  if (!data.ok) throw new Error("Telegram API error");
  const msgs: BridgeMessage[] = [];
  for (const u of data.result ?? []) {
    cfg.humanOffset = Math.max(cfg.humanOffset, u.update_id + 1);
    const m = u.message;
    if (!m?.text || m.from?.is_bot) continue;
    if (cfg.chatId.trim() && String(m.chat?.id ?? "") !== cfg.chatId.trim()) continue;
    msgs.push({
      id: `tg-${m.chat?.id ?? cfg.chatId}-${m.message_id}`,
      sender: m.from?.first_name ?? m.from?.username ?? "?",
      text: m.text,
      ts: m.date * 1000,
      isBot: false,
    });
  }
  return msgs;
}
