// Switch Quickly 0.7.0 — fitur port/adaptasi upstream v0.5.1–v0.8.0.
// Panel mandiri agar tidak mengganggu main.ts; data lokal perangkat.
import { invoke } from "@tauri-apps/api/core";
import { escapeHtml, t } from "./i18n";
import type { AccountRecord, ManagerSnapshot } from "./types";

export interface Note070 { id: string; title: string; body: string; tags: string; updatedAt: number }
const NOTES_KEY = "sq070_notes_v1";
const PREF_KEY = "sq070_prefs_v1";
export interface Prefs070 {
  liquidGlass: boolean; perfMode: boolean;
  webhookUrl: string; syncUrl: string; syncEnabled: boolean; deviceName: string;
  rotateMins: number;
}
export function loadPrefs070(): Prefs070 {
  try { return { liquidGlass: false, perfMode: false, webhookUrl: "", syncUrl: "", syncEnabled: false, deviceName: "", rotateMins: 0, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") }; }
  catch { return { liquidGlass: false, perfMode: false, webhookUrl: "", syncUrl: "", syncEnabled: false, deviceName: "", rotateMins: 0 }; }
}
function savePrefs070(p: Prefs070) { localStorage.setItem(PREF_KEY, JSON.stringify(p)); applyPrefs070(p); }
export function applyPrefs070(p = loadPrefs070()) {
  document.documentElement.classList.toggle("sq-liquid-glass", p.liquidGlass);
  document.documentElement.classList.toggle("sq-perf-mode", p.perfMode);
  document.documentElement.dataset.perfMode = p.perfMode ? "true" : "false";
}
export function loadNotes070(): Note070[] {
  try { const v = JSON.parse(localStorage.getItem(NOTES_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
function saveNotes070(n: Note070[]) { localStorage.setItem(NOTES_KEY, JSON.stringify(n.slice(0, 500))); }
export function notesToMarkdown(n: Note070[]): string {
  return n.map((x) => `# ${x.title || t("Tanpa judul")}\n\n${x.body}\n\n${x.tags ? `Tag: ${x.tags}\n` : ""}`).join("\n---\n\n");
}
/** Akun invalid/expired: auth bermasalah atau cookie lewat. */
export function invalidAccounts070(accounts: AccountRecord[], now = Date.now()): AccountRecord[] {
  return accounts.filter((a) =>
    a.authState === "logged_out" ||
    (a.cookieExpiresAtMs !== null && a.cookieExpiresAtMs < now));
}
/** Validasi impor cookie sebelum dipakai (hardening). */
export function validateCookieImport070(raw: string): { ok: boolean; message: string; count: number } {
  const text = raw.trim();
  if (!text) return { ok: false, message: t("Kosong"), count: 0 };
  if (text.length > 512_000) return { ok: false, message: t("Terlalu besar (maks 512 KB)"), count: 0 };
  try {
    const v = JSON.parse(text);
    const arr = Array.isArray(v) ? v : Array.isArray(v?.cookies) ? v.cookies : null;
    if (arr) {
      const bad = arr.filter((c: any) => !c || typeof c.name !== "string" || typeof c.value !== "string");
      const expired = arr.filter((c: any) => c?.expirationDate && c.expirationDate * 1000 < Date.now());
      return { ok: bad.length === 0, count: arr.length,
        message: bad.length ? t("{0} cookie tidak valid", bad.length)
          : expired.length ? t("{0} cookie sudah kedaluwarsa", expired.length) : t("Format cookie valid") };
    }
  } catch { /* bukan JSON, cek header */ }
  const pairs = text.split(";").map((s) => s.trim()).filter((s) => /^[^=\s]+=.+/.test(s));
  return pairs.length
    ? { ok: true, count: pairs.length, message: t("Format header cookie valid") }
    : { ok: false, count: 0, message: t("Format tidak dikenali") };
}

let getSnapshot: () => ManagerSnapshot | null = () => null;
let rotateTimer: number | null = null;

export function initFeatures070(opts: { getSnapshot: () => ManagerSnapshot | null }) {
  getSnapshot = opts.getSnapshot;
  applyPrefs070();
  scheduleRotation();
  document.getElementById("sq070-fab")?.remove(); // FAB dihapus 0.7.2: entri lewat menu Saya
}
function scheduleRotation() {
  if (rotateTimer) window.clearInterval(rotateTimer);
  const mins = loadPrefs070().rotateMins;
  if (!mins || mins < 5) return;
  rotateTimer = window.setInterval(() => {
    // Rotasi sesi proxy: paksa sinkron kuota agar node pool dievaluasi ulang.
    void invoke("trigger_quota_sync").catch(() => {});
  }, mins * 60_000);
}

export function openPanel070() {
  document.getElementById("sq070-panel")?.remove();
  const p = loadPrefs070();
  const notes = loadNotes070();
  const snap = getSnapshot();
  const invalid = snap ? invalidAccounts070(snap.accounts) : [];
  const el = document.createElement("div");
  el.id = "sq070-panel";
  el.innerHTML = `
  <div class="sq070-card" role="dialog" aria-label="${escapeHtml(t("Notebook & Tampilan"))}">
    <header><div class="sq-head-main"><strong>${escapeHtml(t("Notebook & Tampilan"))}</strong>
      <span>${escapeHtml(t("Catatan · tampilan · browser · webhook"))}</span></div>
      <button type="button" class="sq-close" data-act="close" aria-label="✕">✕</button></header>
    <section><h3>${escapeHtml(t("Notebook"))}</h3>
      <input id="sq070-note-title" placeholder="${escapeHtml(t("Judul catatan"))}">
      <textarea id="sq070-note-body" rows="2" placeholder="${escapeHtml(t("Isi catatan"))}"></textarea>
      <input id="sq070-note-tags" placeholder="tag1, tag2">
      <div class="sq070-row"><button type="button" data-act="note-add">${escapeHtml(t("Simpan catatan"))}</button>
      <button type="button" data-act="note-export">${escapeHtml(t("Ekspor Markdown"))}</button></div>
      <div id="sq070-notes">${notes.map((n) => `<div class="sq070-note"><b>${escapeHtml(n.title || t("Tanpa judul"))}</b>
        <span>${escapeHtml(n.body.slice(0, 120))}</span>
        <button type="button" data-del-note="${n.id}">✕</button></div>`).join("") || `<p>${escapeHtml(t("Belum ada catatan"))}</p>`}</div>
    </section>
    <section><h3>${escapeHtml(t("Tampilan & performa"))}</h3>
      <label><input type="checkbox" id="sq070-liquid" ${p.liquidGlass ? "checked" : ""}> Liquid Glass</label>
      <label><input type="checkbox" id="sq070-perf" ${p.perfMode ? "checked" : ""}> ${escapeHtml(t("Mode performa (streaming grup lebih responsif)"))}</label>
      <div class="sq070-row"><button type="button" data-act="quota-refresh">${escapeHtml(t("Perbarui kartu kuota"))}</button></div>
    </section>
    <section><h3>${escapeHtml(t("Akun"))}</h3>
      <h4 class="sq-sub">${escapeHtml(t("Akun invalid / kedaluwarsa"))} (${invalid.length})</h4>
      ${invalid.map((a) => `<div class="sq070-note"><b>${escapeHtml(a.alias)}</b><span>${escapeHtml(String(a.authState))}</span>
        <button type="button" data-del-account="${escapeHtml(a.providerId)}|${escapeHtml(a.uuid)}">${escapeHtml(t("Hapus"))}</button></div>`).join("") || `<p>${escapeHtml(t("Tidak ada"))}</p>`}
      <h4 class="sq-sub">${escapeHtml(t("Validasi impor akun"))}</h4>
      <textarea id="sq070-cookie" rows="2" placeholder="cookie JSON / header"></textarea>
      <div class="sq070-row"><button type="button" data-act="cookie-check">${escapeHtml(t("Periksa format"))}</button>
      <span id="sq070-cookie-result"></span></div>
    </section>
    <section><h3>${escapeHtml(t("Browser & Webhook"))}</h3>
      <h4 class="sq-sub">${escapeHtml(t("Browser bawaan"))}</h4>
      <input id="sq070-url" placeholder="https://">
      <div class="sq070-row"><button type="button" data-act="open-url">${escapeHtml(t("Buka di browser"))}</button></div>
      <h4 class="sq-sub">${escapeHtml(t("Channel pesan eksternal"))}</h4>
      <input id="sq070-webhook" placeholder="https://webhook…" value="${escapeHtml(p.webhookUrl)}">
      <div class="sq070-row"><button type="button" data-act="webhook-test">${escapeHtml(t("Tes kirim"))}</button>
      <span id="sq070-webhook-result"></span></div>
    </section>
    <section><h3>${escapeHtml(t("Sync & Bridge"))}</h3>
      <h4 class="sq-sub">${escapeHtml(t("Rotasi IP proxy dinamis"))}</h4>
      <label>${escapeHtml(t("Evaluasi ulang node tiap (menit, 0 = mati)"))}
      <input id="sq070-rotate" type="number" min="0" step="5" value="${p.rotateMins}"></label>
      <h4 class="sq-sub">${escapeHtml(t("Sinkronisasi self-hosted (opsional)"))}</h4>
      <p>${escapeHtml(t("Default mati — hanya lewat server milikmu (sync-server / sync-server-cf)."))}</p>
      <label><input type="checkbox" id="sq070-sync-on" ${p.syncEnabled ? "checked" : ""}> ${escapeHtml(t("Aktifkan"))}</label>
      <input id="sq070-sync-url" placeholder="https://sync.contoh.id" value="${escapeHtml(p.syncUrl)}">
      <input id="sq070-device" placeholder="${escapeHtml(t("Nama perangkat"))}" value="${escapeHtml(p.deviceName)}">
      <div class="sq070-row"><button type="button" data-act="sync-test">${escapeHtml(t("Tes server"))}</button>
      <span id="sq070-sync-result"></span></div>
      <h4 class="sq-sub">${escapeHtml(t("MCP bridge"))}</h4>
      <input id="sq070-mcp" placeholder="http://127.0.0.1:8765/mcp">
      <div class="sq070-row"><button type="button" data-act="mcp-test">${escapeHtml(t("Tes MCP"))}</button>
      <span id="sq070-mcp-result"></span></div>
      <h4 class="sq-sub">${escapeHtml(t("Browser companion"))}</h4>
      <p>${escapeHtml(t("Buat token pairing, lalu tempel di ekstensi (folder browser-extension)."))}</p>
      <div class="sq070-row"><button type="button" data-act="pair-token">${escapeHtml(t("Buat token pairing"))}</button>
      <span id="sq070-pair-result"></span></div>
    </section>
    <div class="sq070-row sq-savebar"><button type="button" data-act="save">${escapeHtml(t("Simpan pengaturan"))}</button></div>
  </div>`;
  document.body.appendChild(el);
  el.addEventListener("click", async (ev) => {
    const btn = (ev.target as HTMLElement).closest<HTMLElement>("[data-act],[data-del-note],[data-del-account]");
    if (!btn) { if (ev.target === el) el.remove(); return; }
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    if (btn.dataset.delNote) { saveNotes070(loadNotes070().filter((n) => n.id !== btn.dataset.delNote)); openPanel070(); return; }
    if (btn.dataset.delAccount) {
      const [providerId, uuid] = btn.dataset.delAccount.split("|");
      if (!confirm(t("Hapus akun ini?"))) return;
      await invoke("remove_account", { providerId, uuid }).catch((e) => alert(String(e)));
      openPanel070(); return;
    }
    switch (btn.dataset.act) {
      case "close": el.remove(); break;
      case "note-add": {
        const title = q<HTMLInputElement>("#sq070-note-title").value.trim();
        const body = q<HTMLTextAreaElement>("#sq070-note-body").value.trim();
        if (!title && !body) return;
        saveNotes070([{ id: crypto.randomUUID(), title, body,
          tags: q<HTMLInputElement>("#sq070-note-tags").value.trim(), updatedAt: Date.now() }, ...loadNotes070()]);
        openPanel070(); break; }
      case "note-export": {
        const blob = new Blob([notesToMarkdown(loadNotes070())], { type: "text/markdown" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "switch-quickly-notebook.md"; a.click(); URL.revokeObjectURL(a.href); break; }
      case "quota-refresh": await invoke("trigger_quota_sync").catch(() => {}); break;
      case "cookie-check": {
        const r = validateCookieImport070(q<HTMLTextAreaElement>("#sq070-cookie").value);
        q("#sq070-cookie-result").textContent = `${r.message} (${r.count})`; break; }
      case "open-url": {
        const url = q<HTMLInputElement>("#sq070-url").value.trim();
        if (/^https?:\/\//.test(url)) await invoke("open_external_url", { url }).catch(() => window.open(url, "_blank"));
        break; }
      case "webhook-test": {
        const url = q<HTMLInputElement>("#sq070-webhook").value.trim();
        const out = q("#sq070-webhook-result");
        try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ source: "Switch Quickly", text: t("Tes channel eksternal"), at: new Date().toISOString() }) });
          out.textContent = `HTTP ${r.status}`; } catch (e) { out.textContent = String(e); }
        break; }
      case "sync-test": {
        const url = q<HTMLInputElement>("#sq070-sync-url").value.trim().replace(/\/$/, "");
        const out = q("#sq070-sync-result");
        try { const r = await fetch(`${url}/health`); out.textContent = `HTTP ${r.status}`; }
        catch (e) { out.textContent = String(e); }
        break; }
      case "mcp-test": {
        const url = q<HTMLInputElement>("#sq070-mcp").value.trim();
        const out = q("#sq070-mcp-result");
        try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }) });
          out.textContent = `HTTP ${r.status}`; } catch (e) { out.textContent = String(e); }
        break; }
      case "pair-token": {
        const token = crypto.randomUUID().replace(/-/g, "");
        localStorage.setItem("sq070_pair_token", token);
        q("#sq070-pair-result").textContent = token; break; }
      case "save": {
        savePrefs070({ liquidGlass: q<HTMLInputElement>("#sq070-liquid").checked,
          perfMode: q<HTMLInputElement>("#sq070-perf").checked,
          webhookUrl: q<HTMLInputElement>("#sq070-webhook").value.trim(),
          syncUrl: q<HTMLInputElement>("#sq070-sync-url").value.trim(),
          syncEnabled: q<HTMLInputElement>("#sq070-sync-on").checked,
          deviceName: q<HTMLInputElement>("#sq070-device").value.trim(),
          rotateMins: Number(q<HTMLInputElement>("#sq070-rotate").value) || 0 });
        scheduleRotation(); el.remove(); break; }
    }
  });
}
