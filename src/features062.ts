// 0.6.2: group polls, content stock, external bridge (Supabase/Telegram).
// Persistence is local (localStorage). Bridge tokens/keys never leave the
// device except to the user's own Supabase project / Telegram Bot API.

import { newLocalId } from "./features061";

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
}
export interface BridgeMessage {
  id: string;
  sender: string;
  text: string;
  ts: number;
}
const BRIDGE_KEY = "maam_bridge_config_v1";
const BRIDGE_MSGS_KEY = "maam_bridge_messages_v1";

export function loadBridgeConfig(): BridgeConfig {
  const base: BridgeConfig = {
    mode: "supabase", supabaseUrl: "", supabaseAnonKey: "",
    telegramBotToken: "", telegramChatId: "", displayName: "Saya",
    tokenSaver: true, mentionOnly: true, autoPoll: true,
    supabaseSeq: 0, telegramOffset: 0,
  };
  try {
    const raw = localStorage.getItem(BRIDGE_KEY);
    if (raw) return { ...base, ...(JSON.parse(raw) as Partial<BridgeConfig>) };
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
      if (Array.isArray(parsed)) return parsed.slice(-100) as BridgeMessage[];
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

async function fetchSupabaseDoc(cfg: BridgeConfig): Promise<SupabaseDoc | null> {
  const base = cfg.supabaseUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}/rest/v1/app_data?key=eq.museBridge&select=value`, {
    headers: supabaseHeaders(cfg),
  });
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  const rows = (await res.json()) as Array<{ value?: string }>;
  if (!rows.length || !rows[0].value) return null;
  return JSON.parse(rows[0].value) as SupabaseDoc;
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
    const all = (doc.messages ?? []).map((m, i) => ({
      id: String(m.id ?? `sb-${i}`),
      sender: String(m.name ?? m.sender ?? "?"),
      text: String(m.text ?? m.content ?? ""),
      ts: Number(m.ts ?? m.createdAt ?? 0),
    })).filter((m) => m.text);
    // Token saver: keep only the tail locally; never forward full history.
    return {
      messages: cfg.tokenSaver ? all.slice(-30) : all.slice(-100),
      members: (doc.members ?? []).map((m) => String(m.name ?? "")).filter(Boolean),
      changed,
    };
  }
  // Telegram: cursor via offset -> only new updates are transferred.
  const url = `https://api.telegram.org/bot${cfg.telegramBotToken}/getUpdates?timeout=0&offset=${cfg.telegramOffset}&allowed_updates=${encodeURIComponent('["message"]')}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
  const data = (await res.json()) as {
    ok?: boolean;
    result?: Array<{ update_id: number; message?: { message_id: number; date: number; text?: string; chat?: { id: number }; from?: { first_name?: string; username?: string } } }>;
  };
  if (!data.ok) throw new Error("Telegram API error");
  const msgs: BridgeMessage[] = [];
  for (const u of data.result ?? []) {
    cfg.telegramOffset = Math.max(cfg.telegramOffset, u.update_id + 1);
    const m = u.message;
    if (!m?.text) continue;
    if (cfg.telegramChatId && String(m.chat?.id ?? "") !== cfg.telegramChatId.trim()) continue;
    msgs.push({
      id: `tg-${m.message_id}`,
      sender: m.from?.first_name ?? m.from?.username ?? "?",
      text: m.text,
      ts: m.date * 1000,
    });
  }
  return { messages: msgs, members: [], changed: msgs.length > 0 };
}

export async function bridgePost(cfg: BridgeConfig, text: string): Promise<void> {
  if (cfg.mode === "supabase") {
    const base = cfg.supabaseUrl.replace(/\/+$/, "");
    const doc = (await fetchSupabaseDoc(cfg)) ?? { seq: 0, messages: [], members: [] };
    const messages = Array.isArray(doc.messages) ? doc.messages : [];
    messages.push({ id: newLocalId("msg"), name: cfg.displayName || "Saya", text, ts: Date.now() });
    // Cap stored history growth when token saver is on.
    doc.messages = cfg.tokenSaver ? messages.slice(-200) : messages;
    doc.seq = Number(doc.seq ?? 0) + 1;
    cfg.supabaseSeq = doc.seq;
    const res = await fetch(`${base}/rest/v1/app_data?key=eq.museBridge`, {
      method: "PATCH",
      headers: { ...supabaseHeaders(cfg), Prefer: "return=minimal" },
      body: JSON.stringify({ value: JSON.stringify(doc) }),
    });
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
    return;
  }
  const res = await fetch(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: cfg.telegramChatId.trim(), text }),
  });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}`);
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
      };
    }
  } catch {}
  return { enabled: true, side: "right", bottomPx: null, opacity: 1, sizePx: 52, hideOnScroll: false, miniMode: false, focusHide: [], recentKeys: [] };
}
export function saveDockPrefs(prefs: DockPrefs): void {
  try {
    localStorage.setItem(DOCK_KEY, JSON.stringify(prefs));
  } catch {}
}
