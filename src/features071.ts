// Switch Quickly 0.7.1 WIP — sisa port upstream v0.8:
// klien sync zero-trust (WebSocket + snapshot/events, E2E AES-GCM),
// media terenkripsi (blob), registry MCP, panel browser bridge.
// Semua opsional, default mati, server milik pengguna sendiri.
import { invoke } from "@tauri-apps/api/core";
import { escapeHtml, t } from "./i18n";
import { panelHelpHtml } from "./panelHelp";
/** Fetch dengan timeout: koneksi menggantung tidak boleh mengunci polling selamanya. */
async function fetchT(url: string, init: RequestInit = {}, ms = 15000): Promise<Response> {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctrl.signal }); }
  finally { clearTimeout(to); }
}


const CFG_KEY = "sq071_sync_cfg_v1";
const MCP_KEY = "sq071_mcp_registry_v1";
const SYNC_KEYS = ["sq070_notes_v1", "sq070_prefs_v1", "maam_content_stock_v1", "maam_skill_center_v1"];

export interface SyncCfg {
  enabled: boolean; serverUrl: string; username: string;
  accessToken: string; deviceId: string; lastSeq: number; revision: number;
}
const DEFAULT_CFG071: SyncCfg = { enabled: false, serverUrl: "", username: "", accessToken: "", deviceId: "", lastSeq: 0, revision: 0 };
export function loadSyncCfg(): SyncCfg {
  try {
    const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "{}") as Partial<SyncCfg>;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...DEFAULT_CFG071 };
    const str = (v: unknown) => typeof v === "string" ? v : "";
    const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0;
    return { enabled: raw.enabled === true, serverUrl: str(raw.serverUrl), username: str(raw.username),
      accessToken: str(raw.accessToken), deviceId: str(raw.deviceId),
      lastSeq: num(raw.lastSeq), revision: num(raw.revision) };
  } catch { return { ...DEFAULT_CFG071 }; }
}
function saveSyncCfg(c: SyncCfg) {
  try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch { /* penuh */ }
}

// ---- kripto E2E: PBKDF2-SHA256 210k + AES-256-GCM (passphrase tidak disimpan) ----
const enc = new TextEncoder(); const dec = new TextDecoder();
function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
function unb64(s: string): Uint8Array {
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 210_000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function encryptText071(plain: string, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, enc.encode(plain));
  return JSON.stringify({ v: 1, alg: "PBKDF2-SHA256-210k+AES-256-GCM", salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}
export async function decryptText071(payload: string, passphrase: string): Promise<string> {
  const o = JSON.parse(payload);
  if (o?.v !== 1 || !o.salt || !o.iv || !o.ct) throw new Error(t("Format ciphertext tidak dikenal"));
  const key = await deriveKey(passphrase, unb64(o.salt));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) as BufferSource }, key, unb64(o.ct) as BufferSource);
  return dec.decode(pt);
}
export async function encryptBytes071(data: Uint8Array, passphrase: string): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, data as BufferSource));
  const head = enc.encode("SQMEDIA1");
  const out = new Uint8Array(head.length + 16 + 12 + ct.length);
  out.set(head, 0); out.set(salt, head.length); out.set(iv, head.length + 16); out.set(ct, head.length + 28);
  return out;
}
export async function decryptBytes071(data: Uint8Array, passphrase: string): Promise<Uint8Array> {
  if (dec.decode(data.subarray(0, 8)) !== "SQMEDIA1") throw new Error(t("Bukan file media terenkripsi Switch Quickly"));
  const key = await deriveKey(passphrase, data.subarray(8, 24));
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.subarray(24, 36) as BufferSource }, key, data.subarray(36) as BufferSource);
  return new Uint8Array(pt);
}
async function sha256Hex(data: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource));
  return [...h].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// ---- klien sync zero-trust (kompatibel sync-server / sync-server-cf) ----
function base(cfg: SyncCfg) { return cfg.serverUrl.trim().replace(/\/$/, ""); }
async function api(cfg: SyncCfg, path: string, init: RequestInit = {}): Promise<any> {
  const r = await fetchT(`${base(cfg)}${path}`, { ...init, cache: "no-store", headers: {
    "content-type": "application/json",
    ...(cfg.accessToken ? { authorization: `Bearer ${cfg.accessToken}` } : {}),
    ...(init.headers || {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body?.message || body?.error || `HTTP ${r.status}`);
  return body;
}
export async function syncAuth071(mode: "register" | "login", serverUrl: string, username: string,
  password: string, deviceName: string, inviteCode = ""): Promise<SyncCfg> {
  const cfg = { ...loadSyncCfg(), serverUrl, username };
  const body = await api(cfg, `/v1/auth/${mode}`, { method: "POST", body: JSON.stringify({
    username, password, inviteCode: inviteCode || undefined,
    deviceName: deviceName || "Switch Quickly", platform: "android",
    deviceId: cfg.deviceId || undefined }) });
  const next = { ...cfg, accessToken: String(body.accessToken || ""), deviceId: String(body.deviceId || "") };
  saveSyncCfg(next); return next;
}
function collectLocalData(): string {
  const data: Record<string, string | null> = {};
  for (const k of SYNC_KEYS) data[k] = localStorage.getItem(k);
  return JSON.stringify({ app: "switch-quickly", kind: "sq-sync-snapshot", v: 1, at: Date.now(), data });
}
function applyLocalData(plain: string): number {
  const o = JSON.parse(plain);
  if (o?.kind !== "sq-sync-snapshot" || !o.data) throw new Error(t("Snapshot bukan milik Switch Quickly"));
  let n = 0;
  for (const k of SYNC_KEYS) if (typeof o.data[k] === "string") { localStorage.setItem(k, o.data[k]); n++; }
  return n;
}
export async function syncPush071(passphrase: string): Promise<string> {
  const cfg = loadSyncCfg();
  if (!cfg.enabled) throw new Error(t("Sync belum diaktifkan"));
  const payload = await encryptText071(collectLocalData(), passphrase);
  const body = await api(cfg, "/v1/snapshot", { method: "PUT",
    body: JSON.stringify({ payload, expectedRevision: cfg.revision || undefined }) });
  saveSyncCfg({ ...cfg, revision: Number(body.revision || cfg.revision + 1) });
  return t("Snapshot terenkripsi terkirim, revisi {0}", body.revision ?? "?");
}
export async function syncPull071(passphrase: string): Promise<string> {
  const cfg = loadSyncCfg();
  const body = await api(cfg, "/v1/snapshot");
  if (!body.exists) return t("Belum ada snapshot di server");
  const applied = applyLocalData(await decryptText071(String(body.payload), passphrase));
  saveSyncCfg({ ...cfg, revision: Number(body.revision || 0) });
  return t("Snapshot revisi {0} diterapkan ({1} bagian). Muat ulang aplikasi.", body.revision, applied);
}
export async function syncEvent071(kind: string, entityId: string, plain: string, passphrase: string): Promise<void> {
  const cfg = loadSyncCfg();
  const ciphertext = await encryptText071(plain, passphrase);
  await api(cfg, "/v1/events", { method: "POST", body: JSON.stringify({
    events: [{ eventId: crypto.randomUUID(), kind, entityId, ciphertext }] }) });
}
let ws: WebSocket | null = null; let wsRetry = 0;
export function syncWsConnect071(onEvent: (msg: any) => void, onStatus: (s: string) => void): void {
  const cfg = loadSyncCfg();
  if (!cfg.enabled || !cfg.accessToken) { onStatus(t("Sync mati / belum login")); return; }
  const url = `${base(cfg).replace(/^http/, "ws")}/v1/ws?token=${encodeURIComponent(cfg.accessToken)}`;
  ws?.close(); ws = new WebSocket(url);
  ws.onopen = () => { wsRetry = 0; onStatus(t("WebSocket terhubung")); };
  ws.onmessage = (ev) => { try { onEvent(JSON.parse(String(ev.data))); } catch { /* abaikan */ } };
  ws.onclose = () => {
    onStatus(t("WebSocket putus"));
    if (loadSyncCfg().enabled && wsRetry < 6) {
      wsRetry++;
      setTimeout(() => syncWsConnect071(onEvent, onStatus), Math.min(30_000, 2000 * 2 ** wsRetry));
    }
  };
  ws.onerror = () => onStatus(t("WebSocket error"));
}
export function syncWsDisconnect071() { wsRetry = 99; ws?.close(); ws = null; }
/** Media terenkripsi: enkripsi lokal lalu unggah blob (server hanya lihat ciphertext). */
export async function mediaUpload071(file: File, passphrase: string): Promise<string> {
  const cfg = loadSyncCfg();
  const cipher = await encryptBytes071(new Uint8Array(await file.arrayBuffer()), passphrase);
  const sha = await sha256Hex(cipher);
  const r = await fetchT(`${base(cfg)}/v1/blobs/${sha}`, { method: "PUT", cache: "no-store",
    headers: { authorization: `Bearer ${cfg.accessToken}`, "content-type": "application/octet-stream" },
    body: cipher as BodyInit });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  await syncEvent071("media", sha, JSON.stringify({ name: file.name, type: file.type, sha256: sha }), passphrase);
  return sha;
}
export async function mediaDownload071(sha: string, passphrase: string, name = "media"): Promise<void> {
  const cfg = loadSyncCfg();
  const r = await fetchT(`${base(cfg)}/v1/blobs/${sha.trim().toLowerCase()}`,
    { cache: "no-store", headers: { authorization: `Bearer ${cfg.accessToken}` } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const plain = await decryptBytes071(new Uint8Array(await r.arrayBuffer()), passphrase);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([plain as BlobPart]));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

// ---- registry MCP ----
export interface McpServer { id: string; name: string; url: string; token: string }
export function loadMcpRegistry(): McpServer[] {
  try {
    const v = JSON.parse(localStorage.getItem(MCP_KEY) || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((x: any) => x && typeof x.id === "string" && typeof x.url === "string")
      .map((x: any) => ({ id: x.id, name: String(x.name ?? ""), url: x.url, token: String(x.token ?? "") }));
  } catch { return []; }
}
function saveMcpRegistry(list: McpServer[]) {
  try { localStorage.setItem(MCP_KEY, JSON.stringify(list.slice(0, 50))); } catch { /* penuh */ }
}
async function mcpCall(server: McpServer, method: string, params: unknown): Promise<any> {
  const r = await fetchT(server.url, { method: "POST", cache: "no-store", headers: {
    "content-type": "application/json", accept: "application/json, text/event-stream",
    ...(server.token ? { authorization: `Bearer ${server.token}` } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }) });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}${text ? `: ${text.slice(0, 160)}` : ""}`);
  const line = text.split("\n").find((l) => l.startsWith("data:"))?.slice(5) || text;
  let body: any;
  try { body = JSON.parse(line); } catch { throw new Error(t("Respons MCP bukan JSON: {0}", text.slice(0, 160))); }
  if (body.error) throw new Error(body.error.message || JSON.stringify(body.error));
  return body.result;
}
export async function mcpTools071(server: McpServer): Promise<string[]> {
  await mcpCall(server, "initialize", { protocolVersion: "2024-11-05", capabilities: {},
    clientInfo: { name: "Switch Quickly", version: "0.7.15" } });
  const result = await mcpCall(server, "tools/list", {});
  return (result?.tools || []).map((x: any) => String(x.name));
}
export async function mcpInvoke071(server: McpServer, tool: string, argsJson: string): Promise<string> {
  const result = await mcpCall(server, "tools/call",
    { name: tool, arguments: argsJson.trim() ? JSON.parse(argsJson) : {} });
  return JSON.stringify(result, null, 2).slice(0, 8000);
}

// ---- panel ----
export function initFeatures071() {
  document.getElementById("sq071-fab")?.remove(); // FAB dihapus 0.7.2: entri lewat menu Saya
}
const draft071: Record<string, string> = {};
let draftScroll071 = 0;
const DRAFT_IDS071 = ["sq071-url","sq071-user","sq071-sha","sq071-media-name",
  "sq071-mcp-name","sq071-mcp-url","sq071-mcp-tool","sq071-mcp-args","sq071-bridge-port"];
function captureDraft071() {
  const el = document.getElementById("sq071-panel");
  if (!el) return;
  for (const id of DRAFT_IDS071) {
    const i = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`);
    if (i) draft071[id] = i.value;
  }
  draftScroll071 = el.querySelector(".sq070-card")?.scrollTop ?? 0;
}
export function openPanel071() {
  captureDraft071();
  document.getElementById("sq071-panel")?.remove();
  const cfg = loadSyncCfg(); const mcp = loadMcpRegistry();
  const el = document.createElement("div");
  el.id = "sq071-panel";
  el.innerHTML = `<div class="sq070-card" role="dialog">
    <header><div class="sq-head-main"><strong>${escapeHtml(t("Sync & Bridge"))}</strong>
      <span>${escapeHtml(t("Sync zero-trust, media terenkripsi, MCP, browser bridge"))}</span></div>
      <button type="button" data-act="close">✕</button></header>
    ${panelHelpHtml("sync-bridge")}
    <section><h3>${escapeHtml(t("Sync zero-trust (opsional, default mati)"))}</h3>
      <p>${escapeHtml(t("Data dienkripsi AES-256-GCM di perangkat sebelum dikirim; server self-hosted hanya menyimpan ciphertext. Passphrase tidak disimpan."))}</p>
      <label><input type="checkbox" id="sq071-on" ${cfg.enabled ? "checked" : ""}> ${escapeHtml(t("Aktifkan sync"))}</label>
      <input id="sq071-url" placeholder="https://sync.contoh.id" value="${escapeHtml(cfg.serverUrl)}">
      <input id="sq071-user" placeholder="${escapeHtml(t("Nama pengguna"))}" value="${escapeHtml(cfg.username)}">
      <input id="sq071-pass" type="password" placeholder="${escapeHtml(t("Kata sandi akun sync"))}">
      <input id="sq071-phrase" type="password" placeholder="${escapeHtml(t("Passphrase enkripsi (jangan sampai lupa)"))}">
      <div class="sq070-row">
        <button type="button" data-act="register">${escapeHtml(t("Daftar"))}</button>
        <button type="button" data-act="login">${escapeHtml(t("Masuk"))}</button>
        <button type="button" data-act="push">${escapeHtml(t("Kirim snapshot"))}</button>
        <button type="button" data-act="pull">${escapeHtml(t("Ambil snapshot"))}</button>
        <button type="button" data-act="ws">${escapeHtml(t("Hubungkan WebSocket"))}</button>
        <button type="button" data-act="devices">${escapeHtml(t("Perangkat"))}</button>
        <button type="button" data-act="logout">${escapeHtml(t("Keluar sync"))}</button>
      </div><span id="sq071-sync-out"></span><div id="sq071-devices"></div>
    </section>
    <section><h3>${escapeHtml(t("Media terenkripsi"))}</h3>
      <input id="sq071-file" type="file">
      <div class="sq070-row"><button type="button" data-act="media-up">${escapeHtml(t("Enkripsi & unggah"))}</button></div>
      <input id="sq071-sha" placeholder="SHA-256 blob">
      <input id="sq071-media-name" placeholder="${escapeHtml(t("Nama file hasil"))}">
      <div class="sq070-row"><button type="button" data-act="media-down">${escapeHtml(t("Unduh & dekripsi"))}</button></div>
      <span id="sq071-media-out"></span>
    </section>
    <section><h3>${escapeHtml(t("Registry MCP"))}</h3>
      <input id="sq071-mcp-name" placeholder="${escapeHtml(t("Nama server MCP"))}">
      <input id="sq071-mcp-url" placeholder="http://127.0.0.1:8765/mcp">
      <input id="sq071-mcp-token" type="password" placeholder="token (opsional)">
      <div class="sq070-row"><button type="button" data-act="mcp-add">${escapeHtml(t("Tambah server"))}</button></div>
      <div id="sq071-mcp-list">${mcp.map((s) => `<div class="sq070-note"><b>${escapeHtml(s.name)}</b>
        <span>${escapeHtml(s.url)}</span>
        <button type="button" data-mcp-tools="${s.id}">${escapeHtml(t("Daftar tool"))}</button>
        <button type="button" data-mcp-del="${s.id}">✕</button></div>`).join("")}</div>
      <input id="sq071-mcp-tool" placeholder="${escapeHtml(t("Nama tool"))}">
      <textarea id="sq071-mcp-args" rows="2" placeholder='{"arg":"nilai"}'></textarea>
      <div class="sq070-row"><button type="button" data-act="mcp-call">${escapeHtml(t("Panggil tool (server pertama)"))}</button></div>
      <pre id="sq071-mcp-out" style="max-width:100%;overflow:auto;white-space:pre-wrap;word-break:break-word"></pre>
    </section>
    <section><h3>${escapeHtml(t("Browser bridge (ekstensi companion)"))}</h3>
      <p>${escapeHtml(t("Server lokal 127.0.0.1 untuk ekstensi browser-extension. Token pairing sama dengan panel 0.7."))}</p>
      <input id="sq071-bridge-port" type="number" value="18765">
      <div class="sq070-row">
        <button type="button" data-act="bridge-start">${escapeHtml(t("Mulai bridge"))}</button>
        <button type="button" data-act="bridge-stop">${escapeHtml(t("Hentikan bridge"))}</button>
        <button type="button" data-act="bridge-status">${escapeHtml(t("Status bridge"))}</button>
      </div><pre id="sq071-bridge-out" style="max-width:100%;overflow:auto;white-space:pre-wrap;word-break:break-word"></pre>
    </section>
    <section><h3>${escapeHtml(t("Mirror storage & backup"))}</h3>
      <p>${escapeHtml(t("Mirror SQL aditif dari data lokal + backup berstempel waktu. Data asli tidak diubah; rollback dari file backup."))}</p>
      <div class="sq070-row">
        <button type="button" data-act="mirror">${escapeHtml(t("Buat backup + mirror SQL"))}</button>
        <button type="button" data-act="mirror-list">${escapeHtml(t("Daftar backup"))}</button>
      </div><pre id="sq071-mirror-out" style="max-width:100%;overflow:auto;white-space:pre-wrap;word-break:break-word"></pre>
    </section>
  </div>`;
  document.body.appendChild(el);
  for (const id of DRAFT_IDS071) {
    const i = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`);
    if (i && draft071[id]) i.value = draft071[id];
  }
  const card071 = el.querySelector(".sq070-card");
  if (card071 && draftScroll071) card071.scrollTop = draftScroll071;
  const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const out = (s: string, msg: string) => { q(s).textContent = msg; };
  const phrase = () => q<HTMLInputElement>("#sq071-phrase").value;
  const persist = () => saveSyncCfg({ ...loadSyncCfg(),
    enabled: q<HTMLInputElement>("#sq071-on").checked,
    serverUrl: q<HTMLInputElement>("#sq071-url").value.trim(),
    username: q<HTMLInputElement>("#sq071-user").value.trim() });
  el.addEventListener("click", async (ev) => {
    const btn = (ev.target as HTMLElement).closest<HTMLElement>("[data-act],[data-mcp-tools],[data-mcp-del]");
    if (!btn) { if (ev.target === el) el.remove(); return; }
    try {
      if (btn.dataset.mcpDel) { saveMcpRegistry(loadMcpRegistry().filter((s) => s.id !== btn.dataset.mcpDel)); openPanel071(); return; }
      if (btn.dataset.mcpTools) {
        const s = loadMcpRegistry().find((x) => x.id === btn.dataset.mcpTools)!;
        out("#sq071-mcp-out", (await mcpTools071(s)).join("\n") || t("Tidak ada tool")); return;
      }
      switch (btn.dataset.act) {
        case "close": el.remove(); break;
        case "register": case "login": {
          persist();
          await syncAuth071(btn.dataset.act, q<HTMLInputElement>("#sq071-url").value.trim(),
            q<HTMLInputElement>("#sq071-user").value.trim(), q<HTMLInputElement>("#sq071-pass").value, "");
          out("#sq071-sync-out", t("Berhasil masuk sync")); break; }
        case "push": persist(); out("#sq071-sync-out", await syncPush071(phrase())); break;
        case "pull": persist(); out("#sq071-sync-out", await syncPull071(phrase())); break;
        case "ws": persist();
          syncWsConnect071((m) => out("#sq071-sync-out", `${m.type || "event"} seq=${m.latestSeq ?? ""}`),
            (s) => out("#sq071-sync-out", s)); break;
        case "devices": {
          const body = await api(loadSyncCfg(), "/v1/auth/devices");
          q("#sq071-devices").innerHTML = (body.devices || []).map((d: any) =>
            `<div class="sq070-note"><b>${escapeHtml(d.deviceName)}</b><span>${escapeHtml(d.platform)}${d.current ? " • " + escapeHtml(t("ini")) : ""}</span>
             ${d.current ? "" : `<button type="button" data-revoke="${escapeHtml(d.deviceId)}">${escapeHtml(t("Cabut"))}</button>`}</div>`).join("");
          break; }
        case "logout":
          await api(loadSyncCfg(), "/v1/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
          syncWsDisconnect071(); saveSyncCfg({ ...loadSyncCfg(), accessToken: "", enabled: false });
          out("#sq071-sync-out", t("Sudah keluar sync")); break;
        case "media-up": {
          const f = q<HTMLInputElement>("#sq071-file").files?.[0];
          if (!f) return;
          out("#sq071-media-out", `SHA-256: ${await mediaUpload071(f, phrase())}`); break; }
        case "media-down":
          await mediaDownload071(q<HTMLInputElement>("#sq071-sha").value, phrase(),
            q<HTMLInputElement>("#sq071-media-name").value.trim() || "media");
          out("#sq071-media-out", t("Media terdekripsi diunduh")); break;
        case "mcp-add": {
          const name = q<HTMLInputElement>("#sq071-mcp-name").value.trim();
          const url = q<HTMLInputElement>("#sq071-mcp-url").value.trim();
          if (!name || !url) return;
          saveMcpRegistry([...loadMcpRegistry(), { id: crypto.randomUUID(), name, url,
            token: q<HTMLInputElement>("#sq071-mcp-token").value.trim() }]);
          openPanel071(); break; }
        case "mcp-call": {
          const s = loadMcpRegistry()[0];
          if (!s) return;
          out("#sq071-mcp-out", await mcpInvoke071(s, q<HTMLInputElement>("#sq071-mcp-tool").value.trim(),
            q<HTMLTextAreaElement>("#sq071-mcp-args").value)); break; }
        case "bridge-start": {
          const token = localStorage.getItem("sq070_pair_token") || "";
          if (!token) { out("#sq071-bridge-out", t("Buat token pairing dulu di panel 0.7")); break; }
          out("#sq071-bridge-out", JSON.stringify(await invoke("browser_bridge_start",
            { port: Number(q<HTMLInputElement>("#sq071-bridge-port").value) || 18765, token }), null, 2)); break; }
        case "bridge-stop":
          out("#sq071-bridge-out", JSON.stringify(await invoke("browser_bridge_stop"), null, 2)); break;
        case "bridge-status":
          out("#sq071-bridge-out", JSON.stringify(await invoke("browser_bridge_status"), null, 2)); break;
        case "mirror":
          out("#sq071-mirror-out", JSON.stringify(await invoke("storage_mirror_create"), null, 2)); break;
        case "mirror-list":
          out("#sq071-mirror-out", JSON.stringify(await invoke("storage_mirror_list"), null, 2)); break;
      }
      const revoke = (ev.target as HTMLElement).closest<HTMLElement>("[data-revoke]");
      if (revoke) await api(loadSyncCfg(), `/v1/auth/devices/${revoke.dataset.revoke}`, { method: "DELETE" });
    } catch (e) { out("#sq071-sync-out", String(e)); }
  });
}
