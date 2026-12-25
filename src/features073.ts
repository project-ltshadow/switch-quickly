// Switch Quickly 0.7.3 — fitur adaptasi Muse Pro + perbaikan bubble.
// Semua data lokal perangkat; tidak menyalin aset/kode aplikasi lain.
import { invoke } from "@tauri-apps/api/core";
import { escapeHtml, t } from "./i18n";
import { panelHelpHtml } from "./panelHelp";
import { loadDockPrefs, saveDockPrefs } from "./features062";
import { notifyWebhook070 } from "./features070";
import type { AccountRecord, ManagerSnapshot } from "./types";

const PREF_KEY = "sq073_prefs_v1";
const SCHED_KEY = "sq073_schedules_v1";
const QUEUE_KEY = "sq073_queue_v1";
const BUBBLE_RESET_KEY = "sq073_bubble_reset_v1";
const QUOTA_STATE_KEY = "sq073_quota_warn_state_v1";

export interface Prefs073 {
  sleeping: string[]; warmMins: number;
  screenshotBlock: boolean; biometric: boolean;
  mascot: string; wallpaper: string; wallpaperDim: number; wallpaperBlur: number;
  quotaWarn1: number; quotaWarn2: number;
}
const DEFAULTS: Prefs073 = {
  sleeping: [], warmMins: 0, screenshotBlock: false, biometric: false,
  mascot: "🌙", wallpaper: "none", wallpaperDim: 55, wallpaperBlur: 0, quotaWarn1: 30, quotaWarn2: 10,
};
export function loadPrefs073(): Prefs073 {
  // Prefs korup (tipe salah) tidak boleh crash / mengacaukan UI.
  try {
    const raw = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") as Partial<Prefs073>;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...DEFAULTS };
    const num = (v: unknown, d: number, lo: number, hi: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
    return {
      sleeping: Array.isArray(raw.sleeping) ? raw.sleeping.filter((k): k is string => typeof k === "string") : [],
      warmMins: num(raw.warmMins, 0, 0, 120),
      screenshotBlock: raw.screenshotBlock === true,
      biometric: raw.biometric === true,
      mascot: typeof raw.mascot === "string" ? raw.mascot.slice(0, 8) : DEFAULTS.mascot,
      wallpaper: typeof raw.wallpaper === "string" ? raw.wallpaper : "none",
      wallpaperDim: num(raw.wallpaperDim, 55, 0, 90),
      wallpaperBlur: num(raw.wallpaperBlur, 0, 0, 20),
      quotaWarn1: num(raw.quotaWarn1, 30, 1, 90),
      quotaWarn2: num(raw.quotaWarn2, 10, 1, 90),
    };
  } catch { return { ...DEFAULTS }; }
}
function savePrefs073(p: Prefs073): boolean {
  let ok = true;
  try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { ok = false; }
  applyLook073(p);
  return ok;
}
export const MASCOTS073 = ["🌙", "🦊", "🐱", "🤖", "🦉", "🐼", "🚀", "⭐", "🔥", "💜", "🍀", "👾"];
export const WALLPAPERS073: Record<string, string> = {
  none: "", sunset: "linear-gradient(160deg,#3b1d5a,#b33a5b 55%,#f97316)",
  ocean: "linear-gradient(160deg,#062a4a,#0e7490 60%,#22d3ee)",
  forest: "linear-gradient(160deg,#052e22,#166534 60%,#84cc16)",
  galaxy: "linear-gradient(160deg,#0b0620,#4c1d95 55%,#db2777)",
  mono: "linear-gradient(160deg,#111827,#374151)",
};
const WALL_IMG_KEY = "sq074_wallpaper_img_v1";
export function customWallpaper073(): string { try { return localStorage.getItem(WALL_IMG_KEY) || ""; } catch { return ""; } }
export function applyLook073(p = loadPrefs073()) {
  const custom = p.wallpaper === "custom" ? customWallpaper073() : "";
  const dim = Math.max(0, Math.min(90, p.wallpaperDim ?? 55)) / 100;
  const preset = WALLPAPERS073[p.wallpaper] || "";
  // Dim+blur lewat ::before untuk custom DAN preset (blur preset dulu mati).
  const bg = custom ? `url("${custom}") center/cover no-repeat fixed` : preset;
  void dim;
  ensureStackStyle073();
  document.documentElement.style.setProperty("--sq073-wallpaper", bg || "none");
  document.documentElement.style.setProperty("--sq074-wall-dim", String(Math.max(0, Math.min(90, p.wallpaperDim ?? 55)) / 100));
  document.documentElement.style.setProperty("--sq074-wall-blur", `${Math.max(0, Math.min(20, p.wallpaperBlur ?? 0))}px`);
  document.body.classList.toggle("sq073-has-wallpaper", Boolean(bg));
  document.body.classList.toggle("sq074-has-custom-wallpaper", Boolean(custom));
  let el = document.getElementById("sq073-mascot");
  if (!el) {
    el = document.createElement("div");
    el.id = "sq073-mascot";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  el.textContent = p.mascot || "";
  el.style.display = p.mascot ? "" : "none";
}

/** Stacking tanpa mengubah styles.css: dock di bawah panel, modal di atas panel. */
export function ensureStackStyle073() {
  if (document.getElementById("sq-stack-style")) return;
  const st = document.createElement("style");
  st.id = "sq-stack-style";
  st.textContent = [
    ".floating-dock{z-index:150!important}",
    "#sq070-panel,#sq071-panel,#sq073-panel{z-index:250!important}",
    ".inline-modal{z-index:350!important}",
    "#sq071-panel pre,#sq070-panel pre{max-width:100%;overflow:auto;white-space:pre-wrap;word-break:break-word}",
    "@media (min-width:768px){.me-cell{padding-right:12px!important}}",
  ].join("\n");
  document.head.appendChild(st);
}

// ---------- bubble: reset state basi sekali ----------
export function resetBubble073() {
  const prefs = loadDockPrefs();
  prefs.enabled = true;
  prefs.focusHide = [];
  prefs.miniMode = false;
  prefs.hideOnScroll = false;
  prefs.bottomPx = null;
  prefs.opacity = 1;
  if (prefs.sizePx < 48) prefs.sizePx = 52;
  saveDockPrefs(prefs);
}
function bubbleResetOnce() {
  try {
    if (localStorage.getItem(BUBBLE_RESET_KEY)) return;
    resetBubble073();
    localStorage.setItem(BUBBLE_RESET_KEY, "1");
  } catch { /* abaikan */ }
}
export function bubbleStatusText073(): string {
  const p = loadDockPrefs();
  const parts = [p.enabled ? t("Bubble dalam aplikasi: tampil") : t("Bubble dalam aplikasi: sembunyi")];
  parts.push(p.overlayEnabled ? t("Bubble sistem: aktif") : t("Bubble sistem: mati"));
  if (p.focusHide.length) parts.push(t("Mode fokus menyembunyikan di: {0}", p.focusHide.join(", ")));
  return parts.join(" · ");
}

// ---------- kuota dua ambang ----------
export function remaining073(acc: AccountRecord): number | null {
  // Rumus sama dengan accountRemainingQuotaPercent di main.ts (termasuk kuota ekstra).
  const d: any = (acc as any).quotaDetail;
  if (d) {
    const planRem = typeof d.planUsedPercent === "number"
      ? Math.max(0, Math.min(100, 100 - d.planUsedPercent)) : null;
    const extraIsCap = Boolean(d.extraLabel && /月|周|monthly|weekly/i.test(d.extraLabel));
    if (extraIsCap && typeof d.extraUsedPercent === "number") {
      const extraRem = Math.max(0, Math.min(100, 100 - d.extraUsedPercent));
      return planRem === null ? extraRem : Math.min(planRem, extraRem);
    }
    if (planRem !== null) return planRem;
  }
  return typeof acc.quotaPercent === "number"
    ? Math.max(0, Math.min(100, acc.quotaPercent)) : null;
}
let quotaCheckRunning073 = false;
export function checkQuota073(snap: ManagerSnapshot, toast: (msg: string) => void) {
  if (quotaCheckRunning073) return; // toast memicu rerender -> cegah rekursi
  quotaCheckRunning073 = true;
  try {
    const p = loadPrefs073();
    if (snap.accounts.length && p.sleeping.length) {
      const valid = new Set(snap.accounts.map((a) => `${a.providerId}:${a.uuid}`));
      const kept = p.sleeping.filter((k) => valid.has(k));
      if (kept.length !== p.sleeping.length) { p.sleeping = kept; savePrefs073(p); }
    }
    const hi = Math.max(p.quotaWarn1, p.quotaWarn2);
    const lo = Math.min(p.quotaWarn1, p.quotaWarn2);
    let state: Record<string, number> = {};
    try {
      const parsed = JSON.parse(localStorage.getItem(QUOTA_STATE_KEY) || "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) state = parsed;
    } catch { state = {}; }
    const seen = new Set<string>();
    const pending: string[] = [];
    let changed = false;
    for (const acc of snap.accounts) {
      const key = `${acc.providerId}:${acc.uuid}`;
      seen.add(key);
      const rem = remaining073(acc);
      if (rem === null) continue;
      const level = rem <= lo ? 2 : rem <= hi ? 1 : 0;
      if (level > (state[key] || 0)) {
        pending.push(level === 2
          ? t("Peringatan kuota: {0} tersisa {1}% (ambang kritis)", acc.alias, Math.round(rem))
          : t("Kuota {0} tersisa {1}%", acc.alias, Math.round(rem)));
      }
      if ((state[key] || 0) !== level) { state[key] = level; changed = true; }
    }
    for (const key of Object.keys(state)) if (!seen.has(key)) { delete state[key]; changed = true; }
    // Simpan state SEBELUM toast: toast rerender sinkron, tanpa ini rekursi tak berujung.
    if (changed) { try { localStorage.setItem(QUOTA_STATE_KEY, JSON.stringify(state)); } catch {} }
    void syncWidget073(snap);
    for (const msg of pending) toast(msg);
  } finally { quotaCheckRunning073 = false; }
}
let lastWidgetText073 = "";
// Wiring native: state gerbang VPN disinkron ke native lewat payload
// android_extras_action (update-widget/flag-secure) agar jendela akun native
// ikut tergerbangi. Diisi main.ts (tpVpnRequiredEnabled/zoneLock/bypass).
let getVpnGateState073: () => { vpnRequired: boolean; vpnBypass: boolean; vpnBypassUntilMs: number } = () => {
  try {
    return {
      vpnRequired: localStorage.getItem("maam_tp_vpn_required_v1") === "1"
        || localStorage.getItem("maam_vpn_zone_lock_enabled_v1") === "1",
      vpnBypass: false, vpnBypassUntilMs: 0,
    };
  } catch { return { vpnRequired: false, vpnBypass: false, vpnBypassUntilMs: 0 }; }
};
export function sanitizeDownloadSubfolder073(raw: string): string {
  return (raw || "").replace(/\\/g, "/").split("/")
    .map((s) => s.trim().replace(/[<>:"|?*\u0000-\u001f]/g, "").replace(/^[. ]+|[. ]+$/g, ""))
    .filter((s) => s && s !== "." && s !== "..").slice(0, 4)
    .map((s) => s.slice(0, 60)).join("/");
}
export function downloadFolderPrefs073(): { mode: string; subfolder: string; label: string } {
  let mode = ""; let subfolder = "Switch Quickly"; let label = "";
  try {
    mode = localStorage.getItem("sq_download_folder_mode_v1") || "";
    const sub = localStorage.getItem("sq_download_subfolder_v1");
    if (sub !== null) subfolder = sanitizeDownloadSubfolder073(sub);
    label = localStorage.getItem("sq_download_saf_label_v1") || "";
    if (!["gallery", "downloads", "custom"].includes(mode)) {
      mode = localStorage.getItem("sq_download_gallery_v1") === "0" ? "downloads" : "gallery";
    }
  } catch { mode = "gallery"; }
  return { mode, subfolder, label };
}
function vpnGatePayload073() { let autoApprove = false; let autoApproveUnknown = false; try { autoApprove = localStorage.getItem("sq_auto_approve_v1") === "1"; autoApproveUnknown = localStorage.getItem("sq_auto_approve_unknown_v1") === "1"; } catch {} const dl = downloadFolderPrefs073(); return { ...getVpnGateState073(), downloadGallery: dl.mode === "gallery", downloadFolderMode: dl.mode, downloadSubfolder: dl.subfolder, autoApprove, autoApproveUnknown }; }
/** Paksa sinkron state gerbang ke native sekarang (toggle/bypass berubah). */
export async function syncVpnGateNative073(): Promise<void> {
  try {
    await invoke("android_extras_action", {
      action: "flag-secure",
      payload: { enabled: loadPrefs073().screenshotBlock, ...vpnGatePayload073() },
    });
  } catch { /* desktop / belum didukung */ }
}
export async function syncWidget073(snap: ManagerSnapshot, force = false) {
  const quotas = snap.accounts.map(remaining073).filter((v): v is number => v !== null);
  const avg = quotas.length ? Math.round(quotas.reduce((a, b) => a + b, 0) / quotas.length) : null;
  const low = quotas.filter((v) => v <= loadPrefs073().quotaWarn2).length;
  const text = avg === null
    ? t("Belum ada data kuota")
    : t("Rata-rata sisa kuota {0}% · {1} akun kritis · {2} akun", avg, low, snap.accounts.length);
  const gate = vpnGatePayload073();
  const dedupeKey = `${text}|${gate.vpnRequired}|${gate.vpnBypass}|${gate.autoApprove}|${gate.autoApproveUnknown}`;
  if (!force && dedupeKey === lastWidgetText073) return; // dedupe: jangan spam IPC tiap render
  lastWidgetText073 = dedupeKey;
  try {
    await invoke("android_extras_action", {
      action: "update-widget", payload: { text, ...gate },
    });
  } catch { lastWidgetText073 = ""; /* desktop / belum didukung */ }
}

// ---------- keamanan perangkat ----------
export async function applyScreenshotBlock073(on: boolean): Promise<boolean> {
  try {
    const r: any = await invoke("android_extras_action", {
      action: "flag-secure", payload: { enabled: on, ...vpnGatePayload073() },
    });
    return Boolean(r?.supported);
  } catch { return false; }
}
let biometricBusy073 = false;
export async function biometricUnlock073(): Promise<boolean> {
  if (biometricBusy073) return false; // guard klik ganda
  biometricBusy073 = true;
  try {
    const r: any = await invoke("android_extras_action", {
      action: "biometric-auth",
      payload: { title: t("Buka kunci Switch Quickly"), subtitle: t("Gunakan sidik jari atau wajah"), ...vpnGatePayload073() },
    });
    return Boolean(r?.authenticated);
  } catch { return false; } finally { biometricBusy073 = false; }
}
export function biometricEnabled073(): boolean { return loadPrefs073().biometric; }

// ---------- jadwal broadcast + antrian tugas ----------
export interface Sched073 {
  id: string; time: string; message: string; groupId: string; enabled: boolean; lastRun: string;
  attempts?: number; nextRetryAt?: number; warnedRun?: string;
}
export interface Queue073 { id: string; title: string; groupId: string; status: "pending" | "sent" | "done" | "failed" }
export const MAX_LIST073 = 100;
export const MAX_MSG073 = 4000;
function loadList<T>(key: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((x) => x && typeof x === "object" && typeof (x as any).id === "string") as T[];
  } catch { return []; }
}
function saveList(key: string, v: unknown[]): boolean {
  try { localStorage.setItem(key, JSON.stringify(v.slice(0, MAX_LIST073))); return true; }
  catch { return false; }
}
export const loadSched073 = () => loadList<Sched073>(SCHED_KEY);
export const loadQueue073 = () => loadList<Queue073>(QUEUE_KEY);

let getSnapshot: () => ManagerSnapshot | null = () => null;
let toastFn: (msg: string) => void = () => {};
let timersStarted = false;
let queueRunning = false;

const ALL_WORDS073 = ["semua anggota", "semua", "everyone", "everybody", "全体成员", "所有人", "全体", "all"];
const isWord073 = (ch: string | undefined) => Boolean(ch && /[A-Za-z0-9_]/.test(ch));
/** Varian nama yang dikenali backend: alias persis, basis sebelum "(", spasi/hyphen/underscore, nama depan unik, lokal email. */
function aliasVariants073(alias: string): string[] {
  const base = alias.trim().split(/[(（]/)[0].trim();
  const spaced = base.replace(/[-_.]/g, " ").replace(/\s+/g, " ").trim();
  const out = new Set<string>([alias.trim(), base, spaced,
    spaced.replace(/ /g, ""), spaced.replace(/ /g, "_"), spaced.replace(/ /g, "-")]);
  const first = spaced.split(" ")[0];
  if (first && first.length >= 3) out.add(first);
  const local = base.split("@")[0];
  if (local && local !== base) out.add(local);
  return [...out].filter((v) => v.length >= 2);
}
interface MentionHit073 { start: number; end: number; all: boolean; key?: string }
/** Scan @mention dengan batas kata: email@all.com & @Budianto (untuk Budi) BUKAN mention. */
function scanMentions073(
  content: string,
  members: { key: string; alias: string }[],
): MentionHit073[] {
  const owners = new Map<string, number>();
  const perMember = members.map((m) => {
    const vs = aliasVariants073(m.alias);
    for (const v of vs) owners.set(v.toLowerCase(), (owners.get(v.toLowerCase()) ?? 0) + 1);
    return vs;
  });
  const tokens: { token: string; key: string }[] = [];
  members.forEach((m, i) => {
    for (const v of perMember[i]) {
      // Varian ambigu (dimiliki >1 anggota) hanya diterima bila alias persis.
      if ((owners.get(v.toLowerCase()) ?? 0) === 1 || v === m.alias.trim()) tokens.push({ token: v, key: m.key });
    }
  });
  tokens.sort((a, b) => b.token.length - a.token.length);
  const hits: MentionHit073[] = [];
  let i = 0;
  while (i < content.length) {
    const ch = content[i];
    // @ sesudah huruf/angka/titik = bagian email/username, bukan mention.
    if ((ch !== "@" && ch !== "＠") || isWord073(content[i - 1]) || content[i - 1] === ".") { i += 1; continue; }
    const restRaw = content.slice(i + 1);
    const rest = restRaw.replace(/^[ \t]+/, "").replace(/^[*_`]+/, "");
    const prefixLen = 1 + (restRaw.length - rest.length);
    const restLower = rest.toLowerCase();
    const boundaryOk = (len: number) => {
      const after = rest[len];
      if (isWord073(after)) return false;
      // @all.com / @Budi-anto: kelanjutan domain/nama lebih panjang, bukan mention.
      if ((after === "." || after === "-") && isWord073(rest[len + 1])) return false;
      return true;
    };
    let matched = false;
    for (const kw of ALL_WORDS073) {
      if (restLower.startsWith(kw) && boundaryOk(kw.length)) {
        hits.push({ start: i, end: i + prefixLen + kw.length, all: true });
        i += prefixLen + kw.length; matched = true; break;
      }
    }
    if (matched) continue;
    for (const tok of tokens) {
      if (restLower.startsWith(tok.token.toLowerCase()) && boundaryOk(tok.token.length)) {
        hits.push({ start: i, end: i + prefixLen + tok.token.length, all: false, key: tok.key });
        i += prefixLen + tok.token.length; matched = true; break;
      }
    }
    if (!matched) i += 1;
  }
  return hits;
}
/**
 * Mention otomatis (poll/skill/bridge/relay): ubah @Nama/@semua jadi nama polos
 * agar tidak dianggap mention eksplisit pembangun akun tidur. Email tidak disentuh.
 */
export function neutralizeAutoMentions073(content: string, aliases: string[]): string {
  const members = aliases.map((alias, idx) => ({ key: String(idx), alias }));
  const hits = scanMentions073(content, members);
  if (!hits.length) return content;
  let out = ""; let cursor = 0;
  for (const h of hits) {
    out += content.slice(cursor, h.start);
    out += content.slice(h.start, h.end).replace(/^[@＠][ \t]*[*_`]*/, "");
    cursor = h.end;
  }
  return out + content.slice(cursor);
}

/** Tidur/bangun massal (hub akun): hanya daftar lokal, sesi tidak disentuh. */
export function setSleeping073(keys: string[], sleep: boolean): void {
  const p = loadPrefs073();
  const set = new Set(p.sleeping);
  for (const k of keys) { if (sleep) set.add(k); else set.delete(k); }
  p.sleeping = [...set];
  savePrefs073(p);
}
export function sleepingMemberIds073(): { providerId: string; uuid: string }[] {
  return loadPrefs073().sleeping.flatMap((k) => {
    const i = k.indexOf(":");
    return i > 0 ? [{ providerId: k.slice(0, i), uuid: k.slice(i + 1) }] : [];
  });
}
export function filterSleeping073(
  snap: ManagerSnapshot | null, groupId: string, content: string,
  targets: { providerId: string; uuid: string }[] | null,
  opts?: { autoContent?: boolean },
): { content: string; targets: { providerId: string; uuid: string }[] | null; blocked: boolean } {
  const group = snap?.groupChats.find((g) => g.id === groupId);
  if (!group) return { content, targets, blocked: false };
  const sleeping = new Set(loadPrefs073().sleeping);
  if (!sleeping.size) return { content, targets, blocked: false };
  const key = (m: { providerId: string; uuid: string }) => `${m.providerId}:${m.uuid}`;
  const aliasOf = (m: { providerId: string; uuid: string }) =>
    snap?.accounts.find((a) => a.providerId === m.providerId && a.uuid === m.uuid)?.alias || "";
  const hits = scanMentions073(content, group.members.map((m) => ({ key: key(m), alias: aliasOf(m) })));
  // Mention eksplisit @Nama dari pengguna boleh membangunkan; @semua/@all
  // menghormati tidur. Isi OTOMATIS (skill, topik/balasan multi-bot, tugas)
  // tidak pernah membangunkan: @NamaTidur di dalamnya dinetralkan
  // (regresi 0.7.6 #3).
  const explicitKeys = opts?.autoContent
    ? new Set<string>()
    : new Set(hits.filter((h) => !h.all && h.key).map((h) => h.key as string));
  let cleaned = content;
  const allHits = hits.filter((h) => h.all ||
    (opts?.autoContent && h.key && sleeping.has(h.key)));
  if (allHits.length) {
    let out = ""; let cursor = 0;
    for (const h of allHits) {
      out += content.slice(cursor, h.start) +
        (h.all ? "@anggota-bangun" : content.slice(h.start, h.end).replace(/^[@＠][ \t]*[*_`]*/, ""));
      cursor = h.end;
    }
    cleaned = out + content.slice(cursor);
  }
  const base = targets && targets.length ? targets : group.members;
  const kept = base.filter((m) => !sleeping.has(key(m)) || explicitKeys.has(key(m)));
  const merged = [...kept];
  for (const m of group.members) {
    if (explicitKeys.has(key(m)) && !merged.some((x) => key(x) === key(m))) merged.push(m);
  }
  return { content: cleaned, targets: merged, blocked: merged.length === 0 };
}

async function sendToGroup073(groupId: string, content: string): Promise<boolean> {
  if (content.length > MAX_MSG073) {
    toastFn(t("Pesan melebihi {0} karakter, pengiriman dibatalkan", MAX_MSG073));
    return false;
  }
  const snap = getSnapshot();
  const group = snap?.groupChats.find((g) => g.id === groupId);
  if (!group) { toastFn(t("Grup tujuan tidak ditemukan, pengiriman dibatalkan")); return false; }
  const f = filterSleeping073(snap, group.id, content, null);
  if (f.blocked || !f.targets?.length) {
    toastFn(t("Semua anggota grup sedang tidur, pengiriman dilewati"));
    return false;
  }
  try {
    await invoke("send_group_message", {
      groupId: group.id, content: f.content,
      targetMembers: f.targets, autoChannels: null, sleepingMemberIds: sleepingMemberIds073(),
    });
    return true;
  } catch { return false; }
}

const CATCHUP_MINS073 = 180; // jadwal terlewat <=3 jam tetap dijalankan saat app dibuka
async function tick073() {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const list = loadSched073();
  for (const s of list) {
    if (!s.enabled || typeof s.time !== "string") continue;
    const [hh, mm] = s.time.split(":").map(Number);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
    const schedMins = hh * 60 + mm;
    const retryDue = Boolean(s.nextRetryAt && s.nextRetryAt <= Date.now() && (s.attempts ?? 0) < 3);
    const firstDue = s.lastRun !== today && nowMins >= schedMins && nowMins - schedMins <= CATCHUP_MINS073;
    if (!retryDue && !firstDue) continue;
    // Validasi dulu: grup hilang / pesan >4000 tidak membakar lastRun hari itu.
    const snap = getSnapshot();
    const groupOk = Boolean(s.groupId && snap?.groupChats.some((g) => g.id === s.groupId));
    if (!groupOk || !s.message || s.message.length > MAX_MSG073) {
      if (s.warnedRun !== today) {
        s.warnedRun = today; saveList(SCHED_KEY, list);
        toastFn(!groupOk
          ? t("Jadwal broadcast dilewati: grup tujuan tidak ditemukan")
          : t("Jadwal broadcast dilewati: pesan melebihi {0} karakter", MAX_MSG073));
      }
      continue;
    }
    s.lastRun = today;
    s.attempts = retryDue ? (s.attempts ?? 0) + 1 : 1;
    s.nextRetryAt = undefined;
    saveList(SCHED_KEY, list); // simpan dulu: cegah kirim dobel bila pengiriman lama
    const ok = await sendToGroup073(s.groupId, s.message);
    // Daftar mungkin berubah saat kirim (edit/hapus): tulis ke salinan terbaru.
    const fresh = loadSched073();
    const cur = fresh.find((x) => x.id === s.id);
    if (cur) {
      cur.lastRun = today; cur.attempts = s.attempts;
      cur.nextRetryAt = ok ? undefined : (s.attempts < 3 ? Date.now() + 5 * 60_000 : undefined);
      saveList(SCHED_KEY, fresh);
    }
    if (ok) void notifyWebhook070("scheduled-broadcast", s.message.slice(0, 200));
    toastFn(ok ? t("Broadcast terjadwal terkirim")
      : s.attempts < 3 ? t("Broadcast terjadwal gagal, dicoba lagi dalam 5 menit")
      : t("Broadcast terjadwal gagal terkirim"));
  }
}

export async function runQueue073(): Promise<void> {
  if (queueRunning) return;
  queueRunning = true;
  try {
    for (;;) {
      const list = loadQueue073();
      const next = list.find((q) => q.status === "pending");
      if (!next) break;
      const ok = await sendToGroup073(next.groupId, next.title);
      const fresh = loadQueue073();
      const cur = fresh.find((q) => q.id === next.id);
      if (cur) { cur.status = ok ? "sent" : "failed"; saveList(QUEUE_KEY, fresh); }
      toastFn(ok ? t("Tugas antrian terkirim: {0}", next.title.slice(0, 60)) : t("Tugas antrian gagal: {0}", next.title.slice(0, 60)));
      await new Promise((r) => setTimeout(r, 2000)); // berurutan, beri jeda antar tugas
    }
  } finally { queueRunning = false; }
}

// ---------- prompt pack ----------
export const PROMPT_PACKS073 = [
  { id: "konten", label: "Konten / caption", fields: ["topik", "gaya", "panjang"],
    build: (f: Record<string, string>) => `Buatkan konten tentang ${f.topik || "…"}. Gaya: ${f.gaya || "santai"}. Panjang: ${f.panjang || "sedang"}. Beri 3 pilihan hook di awal, lalu isi, lalu ajakan komentar di akhir.` },
  { id: "kode", label: "Bantu kode", fields: ["tujuan", "bahasa", "batasan"],
    build: (f: Record<string, string>) => `Bantu saya membuat ${f.tujuan || "…"} dengan ${f.bahasa || "JavaScript"}. Batasan: ${f.batasan || "tanpa library tambahan"}. Jelaskan singkat cara kerjanya lalu beri kode lengkap yang bisa langsung dijalankan.` },
  { id: "riset", label: "Riset topik", fields: ["topik", "sudut", "format"],
    build: (f: Record<string, string>) => `Riset topik: ${f.topik || "…"}. Sudut pandang: ${f.sudut || "umum"}. Format jawaban: ${f.format || "poin-poin"}. Pisahkan fakta, perkiraan, dan hal yang belum pasti.` },
  { id: "bisnis", label: "Ide bisnis", fields: ["produk", "target", "modal"],
    build: (f: Record<string, string>) => `Buatkan rencana bisnis sederhana untuk ${f.produk || "…"}. Target pasar: ${f.target || "umum"}. Modal awal: ${f.modal || "kecil"}. Sertakan langkah 30 hari pertama dan risiko utamanya.` },
];

export function initFeatures073(opts: {
  getSnapshot: () => ManagerSnapshot | null;
  toast: (msg: string) => void;
  getVpnGateState?: () => { vpnRequired: boolean; vpnBypass: boolean; vpnBypassUntilMs: number };
}) {
  getSnapshot = opts.getSnapshot;
  toastFn = opts.toast;
  if (opts.getVpnGateState) getVpnGateState073 = opts.getVpnGateState;
  bubbleResetOnce();
  applyLook073();
  const p = loadPrefs073();
  if (p.screenshotBlock) void applyScreenshotBlock073(true);
  if (!timersStarted) {
    timersStarted = true;
    window.setInterval(() => { void tick073(); }, 30_000);
    let lastWarm = Date.now(); // sinkron pertama setelah interval penuh, bukan ±30 dtk
    window.setInterval(() => {
      const prefs = loadPrefs073();
      if (prefs.warmMins <= 0) return;
      const accounts = getSnapshot()?.accounts ?? [];
      const awake = accounts.filter((a) => !prefs.sleeping.includes(`${a.providerId}:${a.uuid}`));
      if (!awake.length) return; // semua tidur: jangan sentuh kuota
      if (Date.now() - lastWarm < prefs.warmMins * 60_000) return;
      lastWarm = Date.now();
      void invoke("trigger_quota_sync", { sleepingMemberIds: sleepingMemberIds073() }).catch(() => {});
    }, 30_000);
  }
}

export const MAX_WALL_FILE073 = 12 * 1024 * 1024;
async function compressWallpaper074(file: File): Promise<string> {
  if (file.size > MAX_WALL_FILE073) throw new Error("file-too-large"); // batas sebelum decode (OOM)
  const bmp = await createImageBitmap(file);
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#20242c"; // PNG transparan tidak jadi hitam pekat
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  let url = canvas.toDataURL("image/jpeg", 0.82);
  if (url.length > 2_800_000) url = canvas.toDataURL("image/jpeg", 0.6);
  if (url.length > 3_800_000) throw new Error("too-large");
  return url;
}

// Draft panel dipertahankan melewati rerender (tidur/maskot/wallpaper/dll).
const draft073: Record<string, string> = {};
let draftScroll073 = 0;
function captureDraft073() {
  const el = document.getElementById("sq073-panel");
  if (!el) return;
  el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "#sq073-sched-time,#sq073-sched-msg,#sq073-sched-group,#sq073-queue-title,#sq073-queue-group," +
    "#sq073-pack,#sq073-pack-out,#sq073-pack-group,[data-pack-field]",
  ).forEach((i) => {
    const key = i.id || `field:${(i as HTMLInputElement).dataset.packField}`;
    draft073[key] = i.value;
  });
  draftScroll073 = el.querySelector(".sq070-card")?.scrollTop ?? 0;
}
function restoreDraft073(el: HTMLElement) {
  el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "#sq073-sched-time,#sq073-sched-msg,#sq073-sched-group,#sq073-queue-title,#sq073-queue-group," +
    "#sq073-pack,#sq073-pack-out,#sq073-pack-group,[data-pack-field]",
  ).forEach((i) => {
    const key = i.id || `field:${(i as HTMLInputElement).dataset.packField}`;
    if (draft073[key] !== undefined && draft073[key] !== "") i.value = draft073[key];
  });
  const card = el.querySelector(".sq070-card");
  if (card && draftScroll073) card.scrollTop = draftScroll073;
}

export function openPanel073(section = "") {
  captureDraft073();
  document.getElementById("sq073-panel")?.remove();
  const p = loadPrefs073();
  const snap = getSnapshot();
  const accounts = snap?.accounts ?? [];
  const groups = snap?.groupChats ?? [];
  const sched = loadSched073();
  const queue = loadQueue073();
  const groupOpts = groups.map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name || g.id)}</option>`).join("");
  const el = document.createElement("div");
  el.id = "sq073-panel";
  el.innerHTML = `
  <div class="sq070-card sq-cat-${section || "otomasi"}" role="dialog" aria-label="${escapeHtml(t(section === "bubble" ? "Bubble" : section === "tampilan" ? "Maskot, Wallpaper & Widget" : section === "keamanan" ? "Keamanan & Kuota" : "Otomasi Akun"))}">
    <header><div class="sq-head-main"><strong>${escapeHtml(t(section === "bubble" ? "Bubble" : section === "tampilan" ? "Maskot, Wallpaper & Widget" : section === "keamanan" ? "Keamanan & Kuota" : "Otomasi Akun"))}</strong>
      <span>${escapeHtml(t(section === "bubble" ? "Bubble aplikasi · bubble sistem" : section === "tampilan" ? "Maskot · wallpaper galeri · widget" : section === "keamanan" ? "Screenshot · sidik jari · peringatan kuota" : "Tidur · jadwal · antrian · prompt"))}</span></div>
      <button type="button" class="sq-close" data-act="close" aria-label="✕">✕</button></header>
    ${panelHelpHtml(section === "bubble" ? "bubble" : section === "tampilan" ? "appearance" : section === "keamanan" ? "security" : "otomasi")}

    <section id="sq073-bubble" data-cat="bubble"><h3>${escapeHtml(t("Bubble"))}</h3>
      <p class="sq-status" id="sq073-bubble-status">${escapeHtml(bubbleStatusText073())}</p>
      <p>${escapeHtml(t("Bubble sistem melayang di atas aplikasi lain dan menyusut ke pinggir layar saat diam — perlu izin tampil di atas aplikasi lain. Ukuran & transparansi diatur di Pengaturan."))}</p>
      <div class="sq070-row">
        <button type="button" data-act="bubble-reset">${escapeHtml(t("Tampilkan bubble + reset posisi"))}</button>
        <button type="button" data-act="bubble-system">${escapeHtml(t("Aktifkan bubble sistem"))}</button>
        <button type="button" data-act="bubble-system-off">${escapeHtml(t("Matikan bubble sistem"))}</button>
        <button type="button" data-act="bubble-hide">${escapeHtml(t("Sembunyikan bubble aplikasi"))}</button>
        <button type="button" data-act="bubble-refresh">${escapeHtml(t("Perbarui status"))}</button>
      </div>
      <p id="sq073-bubble-msg"></p>
    </section>

    <section data-cat="otomasi"><h3>${escapeHtml(t("Akun tidur / bangun"))}</h3>
      <p>${escapeHtml(t("Akun tidur tidak ikut broadcast dan antrian tugas. Slot hangat menjaga akun bangun tetap siap."))}</p>
      ${accounts.map((a) => {
        const key = `${a.providerId}:${a.uuid}`;
        const asleep = p.sleeping.includes(key);
        const rem = remaining073(a);
        return `<div class="sq070-note"><b>${escapeHtml(a.alias)}</b>
          <span>${asleep ? "💤 " + escapeHtml(t("Tidur")) : "🟢 " + escapeHtml(t("Bangun"))}${rem !== null ? ` · ${Math.round(rem)}%` : ""}</span>
          <button type="button" data-sleep="${escapeHtml(key)}">${asleep ? escapeHtml(t("Bangunkan")) : escapeHtml(t("Tidurkan"))}</button></div>`;
      }).join("") || `<p>${escapeHtml(t("Belum ada akun"))}</p>`}
      <label>${escapeHtml(t("Slot hangat: periksa akun bangun tiap (menit, 0 = mati)"))}
        <input id="sq073-warm" type="number" min="0" max="120" value="${p.warmMins}"></label>
    </section>

    <section data-cat="otomasi"><h3>${escapeHtml(t("Jadwal Broadcast"))}</h3>
      <input id="sq073-sched-time" type="time" value="08:00">
      <textarea id="sq073-sched-msg" rows="2" placeholder="${escapeHtml(t("Isi broadcast"))}"></textarea>
      <select id="sq073-sched-group">${groupOpts}</select>
      <div class="sq070-row"><button type="button" data-act="sched-add">${escapeHtml(t("Tambah jadwal"))}</button></div>
      ${sched.map((s) => `<div class="sq070-note"><b>${escapeHtml(s.time)}</b>
        <span>${escapeHtml(s.message.slice(0, 80))}</span>
        <button type="button" data-sched-del="${s.id}">✕</button></div>`).join("")}
      <p>${escapeHtml(t("Jadwal berjalan saat aplikasi terbuka."))}</p>
    </section>

    <section data-cat="otomasi"><h3>${escapeHtml(t("Antrian Tugas"))}</h3>
      <textarea id="sq073-queue-title" rows="2" placeholder="${escapeHtml(t("Tugas untuk agent"))}"></textarea>
      <select id="sq073-queue-group">${groupOpts}</select>
      <div class="sq070-row">
        <button type="button" data-act="queue-add">${escapeHtml(t("Masuk antrian"))}</button>
        <button type="button" data-act="queue-run">${escapeHtml(t("Jalankan antrian berurutan"))}</button>
      </div>
      ${queue.map((q) => `<div class="sq070-note"><b>${escapeHtml(q.status)}</b>
        <span>${escapeHtml(q.title.slice(0, 80))}</span>
        ${q.status === "failed" ? `<button type="button" data-queue-retry="${q.id}">${escapeHtml(t("Coba lagi"))}</button>` : ""}
        <button type="button" data-queue-del="${q.id}">✕</button></div>`).join("")}
    </section>

    <section data-cat="otomasi"><h3>Prompt Pack</h3>
      <select id="sq073-pack-group">${groupOpts}</select>
      <select id="sq073-pack">${PROMPT_PACKS073.map((x) => `<option value="${x.id}">${escapeHtml(x.label)}</option>`).join("")}</select>
      <div id="sq073-pack-fields"></div>
      <textarea id="sq073-pack-out" rows="3" placeholder="${escapeHtml(t("Hasil prompt"))}"></textarea>
      <div class="sq070-row">
        <button type="button" data-act="pack-build">${escapeHtml(t("Buat prompt"))}</button>
        <button type="button" data-act="pack-copy">${escapeHtml(t("Salin prompt"))}</button>
        <button type="button" data-act="pack-send">${escapeHtml(t("Kirim ke grup"))}</button>
      </div>
    </section>

    <section data-cat="keamanan"><h3>${escapeHtml(t("Keamanan"))}</h3>
      <label><input type="checkbox" id="sq073-shot" ${p.screenshotBlock ? "checked" : ""}>
        ${escapeHtml(t("Blokir screenshot (FLAG_SECURE)"))}</label>
      <label><input type="checkbox" id="sq073-bio" ${p.biometric ? "checked" : ""}>
        ${escapeHtml(t("Buka kunci sidik jari / wajah (selain PIN)"))}</label>
      <div class="sq070-row"><button type="button" data-act="bio-test">${escapeHtml(t("Tes sidik jari"))}</button>
      <span id="sq073-sec-msg"></span></div>
    </section>

    <section data-cat="keamanan"><h3>${escapeHtml(t("Peringatan kuota dua ambang"))}</h3>
      <label>${escapeHtml(t("Ambang peringatan sisa kuota (%)"))}
        <input id="sq073-warn1" type="number" min="1" max="90" value="${p.quotaWarn1}"></label>
      <label>${escapeHtml(t("Ambang kritis sisa kuota (%)"))}
        <input id="sq073-warn2" type="number" min="1" max="90" value="${p.quotaWarn2}"></label>
    </section>

    <section data-cat="tampilan"><h3>${escapeHtml(t("Maskot & wallpaper"))}</h3>
      <div class="sq070-row">${MASCOTS073.map((m) =>
        `<button type="button" data-mascot="${m}" class="${p.mascot === m ? "sq073-picked" : ""}">${m}</button>`).join("")}
        <button type="button" data-mascot="">✕</button></div>
      <div class="sq070-row">${Object.keys(WALLPAPERS073).map((w) =>
        `<button type="button" data-wall="${w}" class="${p.wallpaper === w ? "sq073-picked" : ""}">${escapeHtml(w)}</button>`).join("")}</div>
      <h4 class="sq-sub">${escapeHtml(t("Wallpaper sendiri dari galeri/file:"))}</h4>
      ${customWallpaper073() ? `<img id="sq074-wall-preview" src="${customWallpaper073()}" alt="" style="max-width:100%;border-radius:12px;max-height:180px;object-fit:cover">` : ""}
      <input type="file" id="sq074-wall-file" accept="image/*">
      <label>${escapeHtml(t("Gelapkan wallpaper"))} <span id="sq074-dim-val">${p.wallpaperDim}%</span>
        <input type="range" id="sq074-wall-dim" min="0" max="90" value="${p.wallpaperDim}"></label>
      <label>${escapeHtml(t("Blur wallpaper"))} <span id="sq074-blur-val">${p.wallpaperBlur}px</span>
        <input type="range" id="sq074-wall-blur" min="0" max="20" value="${p.wallpaperBlur}"></label>
      <div class="sq070-row">
        <button type="button" data-act="wall-apply">${escapeHtml(t("Terapkan wallpaper sendiri"))}</button>
        <button type="button" data-act="wall-remove">${escapeHtml(t("Hapus wallpaper sendiri"))}</button>
      </div>
      <p id="sq074-wall-msg"></p>
    </section>

    <section data-cat="tampilan"><h3>${escapeHtml(t("Widget layar utama"))}</h3>
      <p>${escapeHtml(t("Ringkasan kuota di layar utama Android, diperbarui tiap kuota berubah."))}</p>
      <div class="sq070-row"><button type="button" data-act="widget-sync">${escapeHtml(t("Perbarui widget sekarang"))}</button></div>
    </section>
  </div>`;
  document.body.appendChild(el);
  const refreshBubbleStatus = async () => {
    const statusEl = el.querySelector("#sq073-bubble-status");
    if (!statusEl) return;
    try {
      const st: any = await invoke("overlay_bubble_action", { action: "status", payload: null });
      const native = !st?.supported ? t("Bubble sistem hanya di Android")
        : st.running ? t("Bubble sistem: aktif") : t("Bubble sistem: mati");
      statusEl.textContent = `${bubbleStatusText073()} · ${native}`;
    } catch { statusEl.textContent = bubbleStatusText073(); }
  };
  void refreshBubbleStatus();
  if (section === "bubble") el.querySelector("#sq073-bubble")?.scrollIntoView();

  const rerender = () => openPanel073(section);
  const packFields = () => {
    const sel = el.querySelector<HTMLSelectElement>("#sq073-pack");
    const pack = PROMPT_PACKS073.find((x) => x.id === sel?.value) ?? PROMPT_PACKS073[0];
    const box = el.querySelector("#sq073-pack-fields");
    if (box) box.innerHTML = pack.fields.map((f) =>
      `<input data-pack-field="${f}" placeholder="${escapeHtml(f)}" value="${escapeHtml(draft073[`field:${f}`] || "")}">`).join("");
  };
  packFields();
  restoreDraft073(el);
  el.querySelector("#sq073-pack")?.addEventListener("change", packFields);

  el.addEventListener("click", async (ev) => {
    const btn = (ev.target as HTMLElement).closest<HTMLElement>("button");
    if (!btn) return;
    const prefs = loadPrefs073();
    if (btn.dataset.sleep) {
      const key = btn.dataset.sleep;
      prefs.sleeping = prefs.sleeping.includes(key)
        ? prefs.sleeping.filter((k) => k !== key) : [...prefs.sleeping, key];
      savePrefs073(prefs); rerender(); return;
    }
    if (btn.dataset.mascot !== undefined) { prefs.mascot = btn.dataset.mascot; savePrefs073(prefs); rerender(); return; }
    if (btn.dataset.wall) { prefs.wallpaper = btn.dataset.wall; savePrefs073(prefs); rerender(); return; }
    if (btn.dataset.schedDel) { saveList(SCHED_KEY, loadSched073().filter((s) => s.id !== btn.dataset.schedDel)); rerender(); return; }
    if (btn.dataset.queueDel) { saveList(QUEUE_KEY, loadQueue073().filter((q) => q.id !== btn.dataset.queueDel)); rerender(); return; }
    if (btn.dataset.queueRetry) {
      saveList(QUEUE_KEY, loadQueue073().map((q) => q.id === btn.dataset.queueRetry ? { ...q, status: "pending" as const } : q));
      await runQueue073(); rerender(); return;
    }
    switch (btn.dataset.act) {
      case "close": el.remove(); break;
      case "bubble-reset":
        resetBubble073();
        toastFn(t("Bubble ditampilkan lagi, posisi direset"));
        el.remove();
        window.dispatchEvent(new Event("sq073-rerender"));
        break;
      case "bubble-refresh": await refreshBubbleStatus(); break;
      case "bubble-hide": {
        const dock = loadDockPrefs(); dock.enabled = false; saveDockPrefs(dock);
        window.dispatchEvent(new Event("sq073-rerender"));
        toastFn(t("Bubble aplikasi disembunyikan"));
        rerender(); break;
      }
      case "bubble-system-off": {
        const dock = loadDockPrefs(); dock.overlayEnabled = false; saveDockPrefs(dock);
        try { await invoke("overlay_bubble_action", { action: "stop", payload: null }); } catch {}
        window.dispatchEvent(new Event("sq073-rerender"));
        toastFn(t("Bubble sistem dimatikan"));
        rerender(); break;
      }
      case "bubble-system": {
        const msg = el.querySelector("#sq073-bubble-msg");
        try {
          const st: any = await invoke("overlay_bubble_action", { action: "status", payload: null });
          if (!st?.supported) { if (msg) msg.textContent = t("Bubble sistem hanya di Android"); break; }
          if (!st.canDrawOverlays) {
            await invoke("overlay_bubble_action", { action: "request-permission", payload: null });
            if (msg) msg.textContent = t("Beri izin tampil di atas aplikasi lain, lalu kembali dan ketuk lagi");
            break;
          }
          const dock = loadDockPrefs(); dock.overlayEnabled = true; saveDockPrefs(dock);
          // Penyalaan eksplisit: main mengirim start dengan userEnable:true.
          window.dispatchEvent(new Event("sq073-overlay-enable"));
          window.dispatchEvent(new Event("sq073-rerender"));
          if (msg) msg.textContent = t("Bubble sistem diaktifkan");
          await refreshBubbleStatus();
        } catch (e) { if (msg) msg.textContent = String(e); }
        break;
      }
      case "sched-add": {
        const time = el.querySelector<HTMLInputElement>("#sq073-sched-time")?.value || "08:00";
        const message = el.querySelector<HTMLTextAreaElement>("#sq073-sched-msg")?.value.trim() || "";
        const groupId = el.querySelector<HTMLSelectElement>("#sq073-sched-group")?.value || "";
        if (!message) break;
        if (!groupId || !groups.some((g) => g.id === groupId)) { toastFn(t("Pilih grup tujuan dulu")); break; }
        if (message.length > MAX_MSG073) { toastFn(t("Pesan melebihi {0} karakter", MAX_MSG073)); break; }
        if (loadSched073().length >= MAX_LIST073) { toastFn(t("Maksimal {0} jadwal, hapus yang lama dulu", MAX_LIST073)); break; }
        saveList(SCHED_KEY, [...loadSched073(),
          { id: String(Date.now()), time, message, groupId, enabled: true, lastRun: "" }]);
        draft073["sq073-sched-msg"] = "";
        rerender(); break;
      }
      case "queue-add": {
        const title = el.querySelector<HTMLTextAreaElement>("#sq073-queue-title")?.value.trim() || "";
        const groupId = el.querySelector<HTMLSelectElement>("#sq073-queue-group")?.value || "";
        if (!title) break;
        if (!groupId || !groups.some((g) => g.id === groupId)) { toastFn(t("Pilih grup tujuan dulu")); break; }
        if (title.length > MAX_MSG073) { toastFn(t("Pesan melebihi {0} karakter", MAX_MSG073)); break; }
        if (loadQueue073().length >= MAX_LIST073) { toastFn(t("Maksimal {0} tugas antrian, hapus yang lama dulu", MAX_LIST073)); break; }
        saveList(QUEUE_KEY, [...loadQueue073(),
          { id: String(Date.now()), title, groupId, status: "pending" as const }]);
        draft073["sq073-queue-title"] = "";
        rerender(); break;
      }
      case "queue-run": await runQueue073(); rerender(); break;
      case "pack-build": {
        const sel = el.querySelector<HTMLSelectElement>("#sq073-pack");
        const pack = PROMPT_PACKS073.find((x) => x.id === sel?.value) ?? PROMPT_PACKS073[0];
        const fields: Record<string, string> = {};
        el.querySelectorAll<HTMLInputElement>("[data-pack-field]").forEach((i) => {
          fields[i.dataset.packField || ""] = i.value.trim();
        });
        const out = el.querySelector<HTMLTextAreaElement>("#sq073-pack-out");
        if (out) out.value = pack.build(fields);
        break;
      }
      case "pack-copy": {
        const out = el.querySelector<HTMLTextAreaElement>("#sq073-pack-out");
        if (out?.value) { try { await navigator.clipboard.writeText(out.value); toastFn(t("Prompt tersalin")); } catch {} }
        break;
      }
      case "pack-send": {
        const out = el.querySelector<HTMLTextAreaElement>("#sq073-pack-out");
        const groupId = el.querySelector<HTMLSelectElement>("#sq073-pack-group")?.value || "";
        const group = groups.find((g) => g.id === groupId);
        if (!out?.value) break;
        if (!group) { toastFn(t("Pilih grup tujuan dulu")); break; }
        if (!confirm(t("Kirim prompt ke grup {0}?", group.name || group.id))) break;
        const ok = await sendToGroup073(group.id, out.value);
        toastFn(ok ? t("Prompt terkirim ke grup") : t("Gagal mengirim prompt"));
        break;
      }
      case "bio-test": {
        const msg = el.querySelector("#sq073-sec-msg");
        const ok = await biometricUnlock073();
        if (msg) msg.textContent = ok ? t("Sidik jari terverifikasi") : t("Sidik jari gagal / tidak tersedia");
        break;
      }
      case "wall-apply": {
        if (!customWallpaper073()) {
          const m = el.querySelector("#sq074-wall-msg");
          if (m) m.textContent = t("Pilih gambar dulu dari galeri/file");
          break;
        }
        prefs.wallpaper = "custom"; savePrefs073(prefs); rerender(); break;
      }
      case "wall-remove": {
        try { localStorage.removeItem(WALL_IMG_KEY); } catch {}
        if (prefs.wallpaper === "custom") prefs.wallpaper = "none";
        savePrefs073(prefs); rerender(); break;
      }
      case "widget-sync": {
        const s = getSnapshot();
        if (s) await syncWidget073(s, true);
        toastFn(t("Widget diperbarui"));
        break;
      }
    }
  });
  el.addEventListener("input", (ev) => {
    const input = ev.target as HTMLInputElement;
    const prefs = loadPrefs073();
    if (input.id === "sq074-wall-dim") {
      prefs.wallpaperDim = Number(input.value) || 0;
      const v = el.querySelector("#sq074-dim-val"); if (v) v.textContent = `${prefs.wallpaperDim}%`;
      savePrefs073(prefs);
    } else if (input.id === "sq074-wall-blur") {
      prefs.wallpaperBlur = Number(input.value) || 0;
      const v = el.querySelector("#sq074-blur-val"); if (v) v.textContent = `${prefs.wallpaperBlur}px`;
      savePrefs073(prefs);
    }
  });
  el.addEventListener("change", async (ev) => {
    const input = ev.target as HTMLInputElement;
    const prefs = loadPrefs073();
    if (input.id === "sq074-wall-file") {
      const file = input.files?.[0];
      const msg = el.querySelector("#sq074-wall-msg");
      if (!file) return;
      if (!file.type.startsWith("image/")) { if (msg) msg.textContent = t("File harus gambar"); return; }
      if (file.size > MAX_WALL_FILE073) {
        if (msg) msg.textContent = t("Gambar terlalu besar (maks {0} MB), pilih gambar lain", Math.round(MAX_WALL_FILE073 / 1048576));
        return;
      }
      try {
        const dataUrl = await compressWallpaper074(file);
        try { localStorage.setItem(WALL_IMG_KEY, dataUrl); }
        catch { if (msg) msg.textContent = t("Penyimpanan lokal penuh, hapus wallpaper/data lama lalu coba lagi"); return; }
        prefs.wallpaper = "custom"; savePrefs073(prefs);
        toastFn(t("Wallpaper sendiri diterapkan"));
        rerender();
      } catch (e) {
        if (msg) msg.textContent = t("Gambar terlalu besar / gagal disimpan, coba gambar lain");
      }
      return;
    }
    if (input.id === "sq073-warm") prefs.warmMins = Math.max(0, Math.min(120, Number(input.value) || 0));
    else if (input.id === "sq073-shot") {
      prefs.screenshotBlock = input.checked;
      const ok = await applyScreenshotBlock073(input.checked);
      const msg = el.querySelector("#sq073-sec-msg");
      if (msg && !ok) msg.textContent = t("Blokir screenshot hanya di Android");
    } else if (input.id === "sq073-bio") prefs.biometric = input.checked;
    else if (input.id === "sq073-warn1") prefs.quotaWarn1 = Math.max(1, Math.min(90, Number(input.value) || 30));
    else if (input.id === "sq073-warn2") prefs.quotaWarn2 = Math.max(1, Math.min(90, Number(input.value) || 10));
    else return;
    savePrefs073(prefs);
  });
}
