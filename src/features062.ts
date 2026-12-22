// 0.6.2: group polls, content stock, external bridge (Supabase/Telegram).
// Persistence is local (localStorage). Bridge tokens/keys never leave the
// device except to the user's own Supabase project / Telegram Bot API.

import { newLocalId } from "./features061";
/** Fetch dengan timeout: koneksi menggantung tidak boleh mengunci polling selamanya. */
async function fetchT(url: string, init: RequestInit = {}, ms = 15000): Promise<Response> {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctrl.signal }); }
  finally { clearTimeout(to); }
}


// ---------- token saving helpers ----------
/** Rough token estimate: ~4 chars/token latin, ~1.5 chars/token CJK. */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  let cjk = 0;
  for (const ch of text) if (ch >= "　" && ch <= "鿿") cjk += 1;
  const rest = text.length - cjk;
  return Math.max(1, Math.ceil(cjk / 1.5 + rest / 4));
}

/** Compact context forwarded to agents: last messages, hard char cap. */
export function summarizeContext(
  messages: Array<{ sender: string; text: string }>,
  maxChars = 500
): string {
  const lines: string[] = [];
  let total = 0;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const line = `${messages[i].sender}: ${messages[i].text.replace(/\s+/g, " ").trim()}`;
    if (total + line.length > maxChars && lines.length > 0) break;
    lines.unshift(line.slice(0, maxChars));
    total += line.length + 1;
  }
  const joined = lines.join("\n");
  return joined.length > maxChars ? `…${joined.slice(joined.length - maxChars + 1)}` : joined;
}

/** Adaptive bridge polling: fast right after activity, backoff when idle. */
export function adaptivePollMs(idleRounds: number): number {
  if (idleRounds <= 0) return 5000;
  if (idleRounds <= 2) return 10000;
  if (idleRounds <= 5) return 20000;
  if (idleRounds <= 10) return 45000;
  return 90000;
}

// ---------- group polls ----------
export interface GroupPoll {
  id: string;
  question: string;
  options: string[];
  votes: Record<string, number>; // voter name -> option index
  closed: boolean;
  createdAtMs: number;
}
const POLLS_KEY = "maam_group_polls_v1";

function loadRecord<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, T>;
    }
  } catch {}
  return {};
}

export function loadGroupPolls(groupId: string): GroupPoll[] {
  const list = loadRecord<GroupPoll[]>(POLLS_KEY)[groupId];
  return Array.isArray(list)
    ? list.filter((p) => p && typeof p.id === "string" && Array.isArray(p.options))
    : [];
}
export function saveGroupPolls(groupId: string, polls: GroupPoll[]): void {
  try {
    const all = loadRecord<GroupPoll[]>(POLLS_KEY);
    all[groupId] = polls.slice(0, 30);
    localStorage.setItem(POLLS_KEY, JSON.stringify(all));
  } catch {}
}

/** Parse agent votes: "PILIH: 2", "VOTE: 1", "投票：2", or exact option text. */
export function parseAgentVotes(
  poll: GroupPoll,
  messages: Array<{ senderName: string; content: string; createdAtMs: number }>
): Record<string, number> {
  const votes: Record<string, number> = {};
  for (const msg of messages) {
    if (msg.createdAtMs < poll.createdAtMs || !msg.senderName) continue;
    const m = msg.content.match(/(?:PILIH|VOTE|投票|选择)\s*[:：]?\s*(\d{1,2})/i);
    if (m) {
      const idx = Number(m[1]) - 1;
      if (idx >= 0 && idx < poll.options.length) votes[msg.senderName] = idx;
      continue;
    }
    const exact = poll.options.findIndex(
      (o) => o.trim() && msg.content.trim().toLowerCase() === o.trim().toLowerCase()
    );
    if (exact >= 0) votes[msg.senderName] = exact;
  }
  return votes;
}

// ---------- content stock ----------
export interface ContentStockItem {
  id: string;
  title: string;
  body: string;
  tags: string[];
  updatedAtMs: number;
}
const STOCK_KEY = "maam_content_stock_v1";

export function loadContentStock(): ContentStockItem[] {
  try {
    const raw = localStorage.getItem(STOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed))
        return parsed.filter(
          (x): x is ContentStockItem =>
            Boolean(x) && typeof (x as ContentStockItem).id === "string" && typeof (x as ContentStockItem).body === "string"
        );
    }
  } catch {}
  return [];
}
export function saveContentStock(items: ContentStockItem[]): void {
  try { localStorage.setItem(STOCK_KEY, JSON.stringify(items.slice(0, 500))); } catch {}
}
export function exportContentStock(items: ContentStockItem[]): string {
  return JSON.stringify({ app: "switch-quickly", kind: "content-stock", version: 1, items }, null, 2);
}
export function importContentStock(json: string): ContentStockItem[] {
  const parsed = JSON.parse(json) as { kind?: string; items?: unknown };
  if (!parsed || parsed.kind !== "content-stock" || !Array.isArray(parsed.items)) throw new Error("kind");
  return parsed.items
    .filter((x): x is ContentStockItem => Boolean(x) && typeof (x as ContentStockItem).body === "string")
    .map((x) => ({
      id: newLocalId("stock"),
      title: String(x.title ?? "").slice(0, 120),
      body: String(x.body).slice(0, 8000),
      tags: Array.isArray(x.tags) ? x.tags.map(String).slice(0, 10) : [],
      updatedAtMs: Date.now(),
    }));
}

// ---------- external bridge ----------
export type BridgeMode = "supabase" | "telegram";
export interface BridgeConfig {
  mode: BridgeMode;
  supabaseUrl: string;
  supabaseAnonKey: string;
  telegramBotToken: string;
  telegramChatId: string;
  displayName: string;
  tokenSaver: boolean;      // default ON
  mentionOnly: boolean;     // only mentioned local agents reply
  autoPoll: boolean;
  supabaseSeq: number;      // cursor: last seen doc seq
  telegramOffset: number;   // cursor: getUpdates offset
  // 0.6.5 token budget engine
  autoForward: boolean;     // debounce-batch fresh messages into one turn
  batchWindowSecs: number;  // collect window before auto-forward
  ignoreNoise: boolean;     // bot/system/short-ack filtering
  maxRepliesPerHour: number;
  perSenderPerHour: number;
  confirmOverTokens: number; // ask before forwarding above this estimate
  replyMaxWords: number;
  groupId: string;          // grup tujuan auto-forward (dipakai juga saat panel tertutup)
  forwardedIds: string[];   // delta cursor: never resend these
  replyLog: number[];       // timestamps of agent turns forwarded
  senderLog: Record<string, number[]>;
}
export interface BridgeMessage {
  id: string;
  sender: string;
  text: string;
  ts: number;
  isBot?: boolean;
}
const BRIDGE_KEY = "maam_bridge_config_v1";
const BRIDGE_MSGS_KEY = "maam_bridge_messages_v1";

export function loadBridgeConfig(): BridgeConfig {
  const base: BridgeConfig = {
    mode: "supabase", supabaseUrl: "", supabaseAnonKey: "",
    telegramBotToken: "", telegramChatId: "", displayName: "Saya",
    tokenSaver: true, mentionOnly: true, autoPoll: true,
    supabaseSeq: 0, telegramOffset: 0,
    autoForward: false, batchWindowSecs: 20, ignoreNoise: true,
    maxRepliesPerHour: 20, perSenderPerHour: 5,
    confirmOverTokens: 300, replyMaxWords: 80, groupId: "",
    forwardedIds: [], replyLog: [], senderLog: {},
  };
  try {
    const raw = localStorage.getItem(BRIDGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BridgeConfig>;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return base;
      const merged = { ...base, ...parsed };
      const str = (v: unknown, d = "") => typeof v === "string" ? v : d;
      const num = (v: unknown, d: number, lo: number, hi: number) =>
        typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
      merged.mode = merged.mode === "telegram" ? "telegram" : "supabase";
      merged.supabaseUrl = str(merged.supabaseUrl); merged.supabaseAnonKey = str(merged.supabaseAnonKey);
      merged.telegramBotToken = str(merged.telegramBotToken); merged.telegramChatId = str(merged.telegramChatId);
      merged.displayName = str(merged.displayName, "Saya"); merged.groupId = str(merged.groupId);
      merged.tokenSaver = merged.tokenSaver !== false; merged.mentionOnly = merged.mentionOnly !== false;
      merged.autoPoll = merged.autoPoll !== false; merged.autoForward = merged.autoForward === true;
      merged.ignoreNoise = merged.ignoreNoise !== false;
      merged.supabaseSeq = num(merged.supabaseSeq, 0, 0, Number.MAX_SAFE_INTEGER);
      merged.telegramOffset = num(merged.telegramOffset, 0, 0, Number.MAX_SAFE_INTEGER);
      merged.batchWindowSecs = num(merged.batchWindowSecs, 20, 5, 600);
      merged.maxRepliesPerHour = num(merged.maxRepliesPerHour, 20, 1, 200);
      merged.perSenderPerHour = num(merged.perSenderPerHour, 5, 1, 50);
      merged.confirmOverTokens = num(merged.confirmOverTokens, 300, 0, 5000);
      merged.replyMaxWords = num(merged.replyMaxWords, 80, 20, 500);
      merged.forwardedIds = Array.isArray(merged.forwardedIds)
        ? merged.forwardedIds.filter((x): x is string => typeof x === "string").slice(-500) : [];
      merged.replyLog = Array.isArray(merged.replyLog)
        ? merged.replyLog.filter((x): x is number => typeof x === "number" && Number.isFinite(x)).slice(-200) : [];
      merged.senderLog = merged.senderLog && typeof merged.senderLog === "object" && !Array.isArray(merged.senderLog)
        ? Object.fromEntries(Object.entries(merged.senderLog).map(([k, v]) =>
            [k, Array.isArray(v) ? v.filter((x): x is number => typeof x === "number").slice(-50) : []]))
        : {};
      return merged;
    }
  } catch {}
  return base;
}
export function saveBridgeConfig(cfg: BridgeConfig): void {
  try { localStorage.setItem(BRIDGE_KEY, JSON.stringify(cfg)); } catch {}
}
export function loadBridgeMessages(): BridgeMessage[] {
  try {
    const raw = localStorage.getItem(BRIDGE_MSGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed.filter((m: any) =>
        m && typeof m.id === "string" && typeof m.sender === "string" && typeof m.text === "string"
      ).slice(-100) as BridgeMessage[];
    }
  } catch {}
  return [];
}
export function saveBridgeMessages(msgs: BridgeMessage[]): void {
  try { localStorage.setItem(BRIDGE_MSGS_KEY, JSON.stringify(msgs.slice(-100))); } catch {}
}

interface SupabaseDoc {
  seq?: number;
  messages?: Array<{ id?: string; name?: string; sender?: string; text?: string; content?: string; ts?: number; createdAt?: number }>;
  members?: Array<{ name?: string; role?: string }>;
}

function supabaseHeaders(cfg: BridgeConfig): Record<string, string> {
  return {
    apikey: cfg.supabaseAnonKey,
    Authorization: `Bearer ${cfg.supabaseAnonKey}`,
    "Content-Type": "application/json",
  };
}

async function fetchSupabaseRow(cfg: BridgeConfig): Promise<{ doc: SupabaseDoc; raw: string } | null> {
  const base = cfg.supabaseUrl.replace(/\/+$/, "");
  const res = await fetchT(`${base}/rest/v1/app_data?key=eq.museBridge&select=value`, {
    headers: supabaseHeaders(cfg), cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  const rows = (await res.json()) as Array<{ value?: string }>;
  if (!rows.length || !rows[0].value) return null;
  return { doc: JSON.parse(rows[0].value) as SupabaseDoc, raw: rows[0].value };
}
async function fetchSupabaseDoc(cfg: BridgeConfig): Promise<SupabaseDoc | null> {
  return (await fetchSupabaseRow(cfg))?.doc ?? null;
}

export async function bridgeFetch(
  cfg: BridgeConfig
): Promise<{ messages: BridgeMessage[]; members: string[]; changed: boolean }> {
  if (cfg.mode === "supabase") {
    const doc = await fetchSupabaseDoc(cfg);
    if (!doc) return { messages: [], members: [], changed: false };
    const seq = Number(doc.seq ?? 0);
    const changed = seq !== cfg.supabaseSeq;
    cfg.supabaseSeq = seq;
    const all = (doc.messages ?? []).map((m) => {
      const sender = String(m.name ?? m.sender ?? "?");
      const text = String(m.text ?? m.content ?? "");
      const ts = Number(m.ts ?? m.createdAt ?? 0);
      return {
        // Stable content-hash id: index-based ids shift when history is capped.
        id: String(m.id ?? `sb-${hashText(`${sender}|${ts}|${text}`)}`),
        sender, text, ts,
        isBot: /bot$/i.test(sender.trim()),
      };
    }).filter((m) => m.text);
    // Simpan ekor 100: batas 30 lama membuang pesan bila >30 masuk antar poll.
    return {
      messages: all.slice(-100),
      members: (doc.members ?? []).map((m) => String(m.name ?? "")).filter(Boolean),
      changed,
    };
  }
  // Telegram: cursor via offset -> only new updates are transferred.
  const url = `https://api.telegram.org/bot${cfg.telegramBotToken}/getUpdates?timeout=0&offset=${cfg.telegramOffset}&allowed_updates=${encodeURIComponent('["message"]')}`;
  const res = await fetchT(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
  const data = (await res.json()) as {
    ok?: boolean;
    result?: Array<{ update_id: number; message?: { message_id: number; date: number; text?: string; chat?: { id: number }; from?: { first_name?: string; username?: string; is_bot?: boolean } } }>;
  };
  if (!data.ok) throw new Error("Telegram API error");
  const msgs: BridgeMessage[] = [];
  for (const u of data.result ?? []) {
    cfg.telegramOffset = Math.max(cfg.telegramOffset, u.update_id + 1);
    const m = u.message;
    if (!m?.text) continue;
    if (cfg.telegramChatId && String(m.chat?.id ?? "") !== cfg.telegramChatId.trim()) continue;
    msgs.push({
      id: `tg-${m.chat?.id ?? cfg.telegramChatId}-${m.message_id}`,
      sender: m.from?.first_name ?? m.from?.username ?? "?",
      text: m.text,
      ts: m.date * 1000,
      isBot: m.from?.is_bot === true,
    });
  }
  return { messages: msgs, members: [], changed: msgs.length > 0 };
}

export async function bridgePost(cfg: BridgeConfig, text: string): Promise<void> {
  if (cfg.mode === "supabase") {
    const base = cfg.supabaseUrl.replace(/\/+$/, "");
    // Optimistic concurrency: PATCH hanya bila value masih sama seperti dibaca;
    // 0 baris = penulis lain menang / baris belum ada -> coba lagi / insert.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const row = await fetchSupabaseRow(cfg);
      const doc = row?.doc ?? { seq: 0, messages: [], members: [] };
      const messages = Array.isArray(doc.messages) ? [...doc.messages] : [];
      messages.push({ id: newLocalId("msg"), name: cfg.displayName || "Saya", text, ts: Date.now() });
      doc.messages = cfg.tokenSaver ? messages.slice(-200) : messages.slice(-500);
      doc.seq = Number(doc.seq ?? 0) + 1;
      const value = JSON.stringify(doc);
      if (!row) {
        const res = await fetchT(`${base}/rest/v1/app_data`, {
          method: "POST", cache: "no-store",
          headers: { ...supabaseHeaders(cfg), Prefer: "return=representation" },
          body: JSON.stringify({ key: "museBridge", value }),
        });
        if (res.ok) {
          const rows = (await res.json().catch(() => [])) as unknown[];
          if (Array.isArray(rows) && rows.length) { cfg.supabaseSeq = doc.seq; return; }
          throw new Error("Supabase: baris bridge tidak tersimpan");
        }
        if (res.status === 409) continue; // baris dibuat penulis lain: ulangi sebagai PATCH
        throw new Error(`Supabase HTTP ${res.status}`);
      }
      const res = await fetchT(
        `${base}/rest/v1/app_data?key=eq.museBridge&value=eq.${encodeURIComponent(row.raw)}`, {
          method: "PATCH", cache: "no-store",
          headers: { ...supabaseHeaders(cfg), Prefer: "return=representation" },
          body: JSON.stringify({ value }),
        });
      if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
      const rows = (await res.json().catch(() => [])) as unknown[];
      if (Array.isArray(rows) && rows.length) { cfg.supabaseSeq = doc.seq; return; }
      // 0 baris: value berubah di tengah (posting bersamaan) -> baca ulang & ulangi.
    }
    throw new Error("Supabase: konflik penulisan bersamaan, coba lagi");
  }
  const res = await fetchT(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
    method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: cfg.telegramChatId.trim(), text }),
  });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
}


// ---------- 0.6.5 bridge token budget engine ----------
export function hashText(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Merge by id; returns only genuinely new messages (delta). */
export function dedupeBridgeMessages(
  existing: BridgeMessage[], incoming: BridgeMessage[]
): { merged: BridgeMessage[]; fresh: BridgeMessage[] } {
  const known = new Set(existing.map((m) => m.id));
  const fresh: BridgeMessage[] = [];
  for (const m of incoming) {
    if (known.has(m.id)) continue;
    known.add(m.id);
    fresh.push(m);
  }
  return { merged: [...existing, ...fresh].slice(-100), fresh };
}

const ACK_RE = /^(ok+|oke|siap|baik|makasih|terima kasih|thanks?|thank you|mantap|gas|lanjut|setuju|iya+|ya+|yep|yes|no|tidak|nggak|wkwk+|haha+|lol|👍|🙏|🔥|❤️|😂)[\s!.…]*$/i;
const SYSTEM_RE = /(joined the group|left the group|pinned a message|bergabung|keluar dari grup|menyematkan)/i;

/** Noise that should never burn an agent turn. */
export function bridgeNoiseReason(m: BridgeMessage, cfg: BridgeConfig): string | null {
  const text = m.text.trim();
  if (!text) return "empty";
  if (cfg.displayName && m.sender.trim().toLowerCase() === cfg.displayName.trim().toLowerCase()) return "own";
  if (!cfg.ignoreNoise) return null;
  if (m.isBot || /bot$/i.test(m.sender.trim())) return "bot";
  if (SYSTEM_RE.test(text) && text.length < 120) return "system";
  if (/^\/(start|help|ping|id)\b/i.test(text)) return "command";
  if (ACK_RE.test(text)) return "ack";
  if (!/[a-z0-9]/i.test(text) && text.length <= 8) return "emoji";
  return null;
}

/** Compress one message: URLs, code blocks, repeats, greetings stripped;
 *  long text reduced to its question sentences + head. */
export function compressBridgeText(text: string, maxChars = 280): string {
  let out = text
    .replace(/```[\s\S]*?```/g, (b) => `[kode ${b.length} kar]`)
    .replace(/https?:\/\/\S+/g, "[tautan]")
    .replace(/(.)\1{4,}/g, "$1$1$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(halo|hai|hi|hello|permisi|assalamualaikum)[\s,!.:-]*/i, "");
  if (out.length > maxChars) {
    const questions = out.match(/[^.!?]*\?/g)?.map((q) => q.trim()).filter((q) => q.length > 8) ?? [];
    out = questions.length
      ? `${out.slice(0, 120)}… ${questions.join(" ")}`.slice(0, maxChars)
      : `${out.slice(0, maxChars - 1)}…`;
  }
  return out;
}

/** Adaptive cap: small deltas stay tiny, big batches capped hard. */
export function compressBridgeContext(messages: BridgeMessage[], cfg: BridgeConfig): string {
  if (!cfg.tokenSaver) return summarizeContext(messages.map((m) => ({ sender: m.sender, text: m.text })), 4000);
  const cap = Math.min(600, 200 + messages.length * 70);
  const perMsg = Math.max(120, Math.floor(cap / Math.max(1, messages.length)));
  const lines = messages.map((m) => `${m.sender}: ${compressBridgeText(m.text, perMsg)}`);
  const joined = lines.join("\n");
  return joined.length > cap ? `…${joined.slice(joined.length - cap + 1)}` : joined;
}

// Summary cache: same delta never recompressed/re-estimated twice.
const SUMMARY_CACHE_KEY = "maam_bridge_summary_cache_v1";
export function cachedBridgeContext(messages: BridgeMessage[], cfg: BridgeConfig): string {
  const key = hashText(messages.map((m) => m.id).join(",") + (cfg.tokenSaver ? "s" : "f"));
  try {
    const parsedCache = JSON.parse(localStorage.getItem(SUMMARY_CACHE_KEY) ?? "{}");
    const cache: Record<string, string> =
      parsedCache && typeof parsedCache === "object" && !Array.isArray(parsedCache) ? parsedCache : {};
    if (cache[key]) return cache[key];
    const ctx = compressBridgeContext(messages, cfg);
    const keys = Object.keys(cache);
    if (keys.length > 20) delete cache[keys[0]];
    cache[key] = ctx;
    localStorage.setItem(SUMMARY_CACHE_KEY, JSON.stringify(cache));
    return ctx;
  } catch {
    return compressBridgeContext(messages, cfg);
  }
}

export interface BridgeForwardPlan {
  delta: BridgeMessage[];          // messages that would be sent (new only)
  skippedNoise: number;
  skippedRateLimited: number;
  mentionedAliases: string[];      // strict @alias matches
  context: string;
  estTokens: number;
  blocked: "none" | "empty" | "mention" | "budget";
  repliesLastHour: number;
}

/** Plan one agent turn from unforwarded messages only. Pure; no side effects. */
export function planBridgeForward(
  messages: BridgeMessage[], cfg: BridgeConfig, memberAliases: string[], now = Date.now(),
  agentCount = 1
): BridgeForwardPlan {
  const agents = Math.max(1, Math.floor(agentCount) || 1);
  const forwarded = new Set(cfg.forwardedIds);
  const hourAgo = now - 3600_000;
  const repliesLastHour = cfg.replyLog.filter((ts) => ts > hourAgo).length;
  let skippedNoise = 0;
  let skippedRateLimited = 0;
  const candidates: BridgeMessage[] = [];
  const inBatch = new Map<string, number>(); // hitung juga pesan se-batch, bukan hanya log lama
  for (const m of messages) {
    if (forwarded.has(m.id)) continue;
    if (bridgeNoiseReason(m, cfg)) { skippedNoise += 1; continue; }
    const senderCount = (cfg.senderLog[m.sender] ?? []).filter((ts) => ts > hourAgo).length
      + (inBatch.get(m.sender) ?? 0);
    if (cfg.tokenSaver && senderCount >= Math.max(1, cfg.perSenderPerHour)) { skippedRateLimited += 1; continue; }
    inBatch.set(m.sender, (inBatch.get(m.sender) ?? 0) + 1);
    candidates.push(m);
  }
  // Strict mention: @alias batas kata (email@all.com bukan mention), atau @semua/@all.
  const mentionRe = (name: string) => new RegExp(
    `(^|[^\\w.-])[@＠]\\s*\\*{0,2}${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])(?!\\.[A-Za-z0-9])`, "i");
  const allRe = mentionRe("(?:semua(?:\\s+anggota)?|all|everyone|everybody|全体成员|所有人|全体)");
  const mentioned = new Set<string>();
  let mentionAll = false;
  for (const m of candidates) {
    if (allRe.test(m.text)) mentionAll = true;
    for (const alias of memberAliases) {
      if (mentionRe(alias).test(m.text)) mentioned.add(alias);
    }
  }
  const mentionedAliases = mentionAll ? [...memberAliases] : [...mentioned];
  let delta = candidates;
  let blocked: BridgeForwardPlan["blocked"] = "none";
  if (cfg.mentionOnly) {
    if (mentionedAliases.length === 0) blocked = candidates.length ? "mention" : "empty";
    // Only mentioning messages are forwarded, not the whole backlog.
    delta = candidates.filter((m) =>
      allRe.test(m.text) || mentionedAliases.some((a) => mentionRe(a).test(m.text)));
  }
  if (!delta.length && blocked === "none") blocked = "empty";
  // Budget menghitung jumlah agen yang akan membalas, bukan 1 per batch.
  if (cfg.tokenSaver && repliesLastHour + agents > Math.max(1, cfg.maxRepliesPerHour)) blocked = "budget";
  const context = delta.length ? cachedBridgeContext(delta, cfg) : "";
  return {
    delta, skippedNoise, skippedRateLimited, mentionedAliases, context,
    estTokens: context ? (estimateTokens(context) + 40) * agents : 0,
    blocked, repliesLastHour,
  };
}

/** Record a forwarded turn: delta cursor + budget/sender logs (pruned). */
export function recordBridgeForward(
  cfg: BridgeConfig, delta: BridgeMessage[], now = Date.now(), agentCount = 1
): void {
  const agents = Math.max(1, Math.floor(agentCount) || 1);
  cfg.forwardedIds = [...cfg.forwardedIds, ...delta.map((m) => m.id)].slice(-500);
  const hourAgo = now - 3600_000;
  cfg.replyLog = [...cfg.replyLog.filter((ts) => ts > hourAgo),
    ...Array.from({ length: agents }, () => now)].slice(-200);
  for (const m of delta) {
    cfg.senderLog[m.sender] = [...(cfg.senderLog[m.sender] ?? []).filter((ts) => ts > hourAgo), now].slice(-50);
  }
}

// ---------- floating account dock ----------
export interface DockPrefs {
  enabled: boolean;
  side: "left" | "right";
  bottomPx: number | null;
  opacity: number; // 0.4 - 1
  sizePx: number; // 44 - 64
  hideOnScroll: boolean;
  miniMode: boolean; // shrink to dot when idle
  focusHide: string[]; // screens where bubble hidden: vpn|me|contacts|groups
  recentKeys: string[]; // providerId:uuid, most recent first
  overlayEnabled: boolean; // system bubble over other apps (Android, default off)
}
const DOCK_KEY = "maam_floating_dock_v1";
export function loadDockPrefs(): DockPrefs {
  try {
    const raw = localStorage.getItem(DOCK_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<DockPrefs>;
      return {
        enabled: p.enabled !== false,
        side: p.side === "left" ? "left" : "right",
        bottomPx: typeof p.bottomPx === "number" && p.bottomPx >= 0 ? p.bottomPx : null,
        opacity: typeof p.opacity === "number" ? Math.max(0.4, Math.min(1, p.opacity)) : 1,
        sizePx: typeof p.sizePx === "number" ? Math.max(44, Math.min(64, p.sizePx)) : 52,
        hideOnScroll: p.hideOnScroll === true,
        miniMode: p.miniMode === true,
        focusHide: Array.isArray(p.focusHide) ? p.focusHide.filter((k) => ["vpn","me","contacts","groups"].includes(k as string)) : [],
        recentKeys: Array.isArray(p.recentKeys) ? p.recentKeys.filter((k) => typeof k === "string").slice(0, 12) : [],
        overlayEnabled: p.overlayEnabled === true,
      };
    }
  } catch {}
  return { enabled: true, side: "right", bottomPx: null, opacity: 1, sizePx: 52, hideOnScroll: false, miniMode: false, focusHide: [], recentKeys: [], overlayEnabled: false };
}
export function saveDockPrefs(prefs: DockPrefs): void {
  try {
    localStorage.setItem(DOCK_KEY, JSON.stringify(prefs));
  } catch {}
}
