// Switch Quickly 0.7.3 — fitur adaptasi Muse Pro + perbaikan bubble.
// Semua data lokal perangkat; tidak menyalin aset/kode aplikasi lain.
import { invoke } from "@tauri-apps/api/core";
import { escapeHtml, t } from "./i18n";
import { loadDockPrefs, saveDockPrefs } from "./features062";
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
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function savePrefs073(p: Prefs073) {
  localStorage.setItem(PREF_KEY, JSON.stringify(p));
  applyLook073(p);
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
  const bg = custom ? `url("${custom}") center/cover no-repeat fixed` : (WALLPAPERS073[p.wallpaper] || "");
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
  const d: any = (acc as any).quotaDetail;
  if (d && typeof d.planUsedPercent === "number")
    return Math.max(0, Math.min(100, 100 - d.planUsedPercent));
  return typeof acc.quotaPercent === "number"
    ? Math.max(0, Math.min(100, acc.quotaPercent)) : null;
}
export function checkQuota073(snap: ManagerSnapshot, toast: (msg: string) => void) {
  const p = loadPrefs073();
  const hi = Math.max(p.quotaWarn1, p.quotaWarn2);
  const lo = Math.min(p.quotaWarn1, p.quotaWarn2);
  let state: Record<string, number> = {};
  try { state = JSON.parse(localStorage.getItem(QUOTA_STATE_KEY) || "{}"); } catch { state = {}; }
  let changed = false;
  for (const acc of snap.accounts) {
    const key = `${acc.providerId}:${acc.uuid}`;
    const rem = remaining073(acc);
    if (rem === null) continue;
    const level = rem <= lo ? 2 : rem <= hi ? 1 : 0;
    if (level > (state[key] || 0)) {
      toast(level === 2
        ? t("Peringatan kuota: {0} tersisa {1}% (ambang kritis)", acc.alias, Math.round(rem))
        : t("Kuota {0} tersisa {1}%", acc.alias, Math.round(rem)));
    }
    if ((state[key] || 0) !== level) { state[key] = level; changed = true; }
  }
  if (changed) { try { localStorage.setItem(QUOTA_STATE_KEY, JSON.stringify(state)); } catch {} }
  void syncWidget073(snap);
}
export async function syncWidget073(snap: ManagerSnapshot) {
  const quotas = snap.accounts.map(remaining073).filter((v): v is number => v !== null);
  const avg = quotas.length ? Math.round(quotas.reduce((a, b) => a + b, 0) / quotas.length) : null;
  const low = quotas.filter((v) => v <= loadPrefs073().quotaWarn2).length;
  const text = avg === null
    ? t("Belum ada data kuota")
    : t("Rata-rata sisa kuota {0}% · {1} akun kritis · {2} akun", avg, low, snap.accounts.length);
  try {
    await invoke("android_extras_action", { action: "update-widget", payload: { text } });
  } catch { /* desktop / belum didukung */ }
}

// ---------- keamanan perangkat ----------
export async function applyScreenshotBlock073(on: boolean): Promise<boolean> {
  try {
    const r: any = await invoke("android_extras_action", { action: "flag-secure", payload: { enabled: on } });
    return Boolean(r?.supported);
  } catch { return false; }
}
export async function biometricUnlock073(): Promise<boolean> {
  try {
    const r: any = await invoke("android_extras_action", {
      action: "biometric-auth",
      payload: { title: t("Buka kunci Switch Quickly"), subtitle: t("Gunakan sidik jari atau wajah") },
    });
    return Boolean(r?.authenticated);
  } catch { return false; }
}
export function biometricEnabled073(): boolean { return loadPrefs073().biometric; }

// ---------- jadwal broadcast + antrian tugas ----------
export interface Sched073 { id: string; time: string; message: string; groupId: string; enabled: boolean; lastRun: string }
export interface Queue073 { id: string; title: string; groupId: string; status: "pending" | "sent" | "done" | "failed" }
function loadList<T>(key: string): T[] {
  try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : []; }
  catch { return []; }
}
function saveList(key: string, v: unknown[]) { try { localStorage.setItem(key, JSON.stringify(v.slice(0, 100))); } catch {} }
export const loadSched073 = () => loadList<Sched073>(SCHED_KEY);
export const loadQueue073 = () => loadList<Queue073>(QUEUE_KEY);

let getSnapshot: () => ManagerSnapshot | null = () => null;
let toastFn: (msg: string) => void = () => {};
let timersStarted = false;
let queueRunning = false;

export function filterSleeping073(
  snap: ManagerSnapshot | null, groupId: string, content: string,
  targets: { providerId: string; uuid: string }[] | null,
): { content: string; targets: { providerId: string; uuid: string }[] | null; blocked: boolean } {
  const group = snap?.groupChats.find((g) => g.id === groupId);
  if (!group) return { content, targets, blocked: false };
  const sleeping = new Set(loadPrefs073().sleeping);
  if (!sleeping.size) return { content, targets, blocked: false };
  const key = (m: { providerId: string; uuid: string }) => `${m.providerId}:${m.uuid}`;
  const aliasOf = (m: { providerId: string; uuid: string }) =>
    snap?.accounts.find((a) => a.providerId === m.providerId && a.uuid === m.uuid)?.alias || "";
  // mention eksplisit @Nama boleh membangunkan akun tidur
  const explicit = group.members.filter((m) => {
    const alias = aliasOf(m);
    return alias && new RegExp(`[@＠]\\s*\\*{0,2}${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(content);
  });
  // @semua/@all menghormati tidur: hapus tokennya, target eksplisit di bawah yang menentukan
  const cleaned = content.replace(/[@＠]\s*(semua(?:\s+anggota)?|all|everyone|everybody)\b/gi, "@anggota-bangun");
  const base = targets && targets.length ? targets : group.members;
  const kept = base.filter((m) => !sleeping.has(key(m)) || explicit.some((e) => key(e) === key(m)));
  const merged = [...kept];
  for (const e of explicit) if (!merged.some((m) => key(m) === key(e))) merged.push(e);
  return { content: cleaned, targets: merged, blocked: merged.length === 0 };
}

async function sendToGroup073(groupId: string, content: string): Promise<boolean> {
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
      targetMembers: f.targets, autoChannels: null,
    });
    return true;
  } catch { return false; }
}

async function tick073() {
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const today = now.toISOString().slice(0, 10);
  const list = loadSched073();
  let changed = false;
  for (const s of list) {
    if (s.enabled && s.time === hhmm && s.lastRun !== today) {
      s.lastRun = today; changed = true;
      saveList(SCHED_KEY, list); // simpan dulu: cegah kirim dobel bila pengiriman lama
      const ok = await sendToGroup073(s.groupId, s.message);
      toastFn(ok ? t("Broadcast terjadwal terkirim") : t("Broadcast terjadwal gagal terkirim"));
    }
  }
  if (changed) saveList(SCHED_KEY, list);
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
      next.status = ok ? "sent" : "failed";
      saveList(QUEUE_KEY, list);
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
}) {
  getSnapshot = opts.getSnapshot;
  toastFn = opts.toast;
  bubbleResetOnce();
  applyLook073();
  const p = loadPrefs073();
  if (p.screenshotBlock) void applyScreenshotBlock073(true);
  if (!timersStarted) {
    timersStarted = true;
    window.setInterval(() => { void tick073(); }, 30_000);
    let lastWarm = 0;
    window.setInterval(() => {
      const prefs = loadPrefs073();
      if (prefs.warmMins <= 0) return;
      const accounts = getSnapshot()?.accounts ?? [];
      const awake = accounts.filter((a) => !prefs.sleeping.includes(`${a.providerId}:${a.uuid}`));
      if (!awake.length) return; // semua tidur: jangan sentuh kuota
      if (Date.now() - lastWarm < prefs.warmMins * 60_000) return;
      lastWarm = Date.now();
      void invoke("trigger_quota_sync").catch(() => {});
    }, 30_000);
  }
}

async function compressWallpaper074(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * scale));
  canvas.height = Math.max(1, Math.round(bmp.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  let url = canvas.toDataURL("image/jpeg", 0.82);
  if (url.length > 2_800_000) url = canvas.toDataURL("image/jpeg", 0.6);
  if (url.length > 3_800_000) throw new Error("too-large");
  return url;
}

export function openPanel073(section = "") {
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
  <div class="sq070-card ${section === "bubble" ? "sq-bubble-only" : "sq-otomasi"}" role="dialog" aria-label="${escapeHtml(t(section === "bubble" ? "Bubble" : "Otomasi Akun"))}">
    <header><div class="sq-head-main"><strong>${escapeHtml(t(section === "bubble" ? "Bubble" : "Otomasi Akun"))}</strong>
      <span>${escapeHtml(t(section === "bubble" ? "Bubble aplikasi · bubble sistem" : "Tidur · jadwal · antrian · prompt"))}</span></div>
      <button type="button" class="sq-close" data-act="close" aria-label="✕">✕</button></header>

    <section id="sq073-bubble"><h3>${escapeHtml(t("Bubble"))}</h3>
      <p class="sq-status">${escapeHtml(bubbleStatusText073())}</p>
      <p>${escapeHtml(t("Bubble sistem melayang di atas aplikasi lain dan menyusut ke pinggir layar saat diam — perlu izin tampil di atas aplikasi lain. Ukuran & transparansi diatur di Pengaturan."))}</p>
      <div class="sq070-row">
        <button type="button" data-act="bubble-reset">${escapeHtml(t("Tampilkan bubble + reset posisi"))}</button>
        <button type="button" data-act="bubble-system">${escapeHtml(t("Aktifkan bubble sistem"))}</button>
      </div>
      <p id="sq073-bubble-msg"></p>
    </section>

    <section><h3>${escapeHtml(t("Akun tidur / bangun"))}</h3>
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

    <section><h3>${escapeHtml(t("Jadwal Broadcast"))}</h3>
      <input id="sq073-sched-time" type="time" value="08:00">
      <textarea id="sq073-sched-msg" rows="2" placeholder="${escapeHtml(t("Isi broadcast"))}"></textarea>
      <select id="sq073-sched-group">${groupOpts}</select>
      <div class="sq070-row"><button type="button" data-act="sched-add">${escapeHtml(t("Tambah jadwal"))}</button></div>
      ${sched.map((s) => `<div class="sq070-note"><b>${escapeHtml(s.time)}</b>
        <span>${escapeHtml(s.message.slice(0, 80))}</span>
        <button type="button" data-sched-del="${s.id}">✕</button></div>`).join("")}
      <p>${escapeHtml(t("Jadwal berjalan saat aplikasi terbuka."))}</p>
    </section>

    <section><h3>${escapeHtml(t("Antrian Tugas"))}</h3>
      <textarea id="sq073-queue-title" rows="2" placeholder="${escapeHtml(t("Tugas untuk agent"))}"></textarea>
      <select id="sq073-queue-group">${groupOpts}</select>
      <div class="sq070-row">
        <button type="button" data-act="queue-add">${escapeHtml(t("Masuk antrian"))}</button>
        <button type="button" data-act="queue-run">${escapeHtml(t("Jalankan antrian berurutan"))}</button>
      </div>
      ${queue.map((q) => `<div class="sq070-note"><b>${escapeHtml(q.status)}</b>
        <span>${escapeHtml(q.title.slice(0, 80))}</span>
        <button type="button" data-queue-del="${q.id}">✕</button></div>`).join("")}
    </section>

    <section><h3>Prompt Pack</h3>
      <select id="sq073-pack">${PROMPT_PACKS073.map((x) => `<option value="${x.id}">${escapeHtml(x.label)}</option>`).join("")}</select>
      <div id="sq073-pack-fields"></div>
      <textarea id="sq073-pack-out" rows="3" placeholder="${escapeHtml(t("Hasil prompt"))}"></textarea>
      <div class="sq070-row">
        <button type="button" data-act="pack-build">${escapeHtml(t("Buat prompt"))}</button>
        <button type="button" data-act="pack-copy">${escapeHtml(t("Salin prompt"))}</button>
        <button type="button" data-act="pack-send">${escapeHtml(t("Kirim ke grup"))}</button>
      </div>
    </section>

    <section><h3>${escapeHtml(t("Keamanan"))}</h3>
      <label><input type="checkbox" id="sq073-shot" ${p.screenshotBlock ? "checked" : ""}>
        ${escapeHtml(t("Blokir screenshot (FLAG_SECURE)"))}</label>
      <label><input type="checkbox" id="sq073-bio" ${p.biometric ? "checked" : ""}>
        ${escapeHtml(t("Buka kunci sidik jari / wajah (selain PIN)"))}</label>
      <div class="sq070-row"><button type="button" data-act="bio-test">${escapeHtml(t("Tes sidik jari"))}</button>
      <span id="sq073-sec-msg"></span></div>
    </section>

    <section><h3>${escapeHtml(t("Peringatan kuota dua ambang"))}</h3>
      <label>${escapeHtml(t("Ambang peringatan sisa kuota (%)"))}
        <input id="sq073-warn1" type="number" min="1" max="90" value="${p.quotaWarn1}"></label>
      <label>${escapeHtml(t("Ambang kritis sisa kuota (%)"))}
        <input id="sq073-warn2" type="number" min="1" max="90" value="${p.quotaWarn2}"></label>
    </section>

    <section><h3>${escapeHtml(t("Maskot & wallpaper"))}</h3>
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

    <section><h3>${escapeHtml(t("Widget layar utama"))}</h3>
      <p>${escapeHtml(t("Ringkasan kuota di layar utama Android, diperbarui tiap kuota berubah."))}</p>
      <div class="sq070-row"><button type="button" data-act="widget-sync">${escapeHtml(t("Perbarui widget sekarang"))}</button></div>
    </section>
  </div>`;
  document.body.appendChild(el);
  if (section === "bubble") el.querySelector("#sq073-bubble")?.scrollIntoView();

  const rerender = () => openPanel073(section);
  const packFields = () => {
    const sel = el.querySelector<HTMLSelectElement>("#sq073-pack");
    const pack = PROMPT_PACKS073.find((x) => x.id === sel?.value) ?? PROMPT_PACKS073[0];
    const box = el.querySelector("#sq073-pack-fields");
    if (box) box.innerHTML = pack.fields.map((f) =>
      `<input data-pack-field="${f}" placeholder="${escapeHtml(f)}">`).join("");
  };
  packFields();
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
    switch (btn.dataset.act) {
      case "close": el.remove(); break;
      case "bubble-reset":
        resetBubble073();
        toastFn(t("Bubble ditampilkan lagi, posisi direset"));
        el.remove();
        window.dispatchEvent(new Event("sq073-rerender"));
        break;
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
          window.dispatchEvent(new Event("sq073-rerender"));
          if (msg) msg.textContent = t("Bubble sistem diaktifkan");
        } catch (e) { if (msg) msg.textContent = String(e); }
        break;
      }
      case "sched-add": {
        const time = el.querySelector<HTMLInputElement>("#sq073-sched-time")?.value || "08:00";
        const message = el.querySelector<HTMLTextAreaElement>("#sq073-sched-msg")?.value.trim() || "";
        const groupId = el.querySelector<HTMLSelectElement>("#sq073-sched-group")?.value || "";
        if (!message) break;
        saveList(SCHED_KEY, [...loadSched073(),
          { id: String(Date.now()), time, message, groupId, enabled: true, lastRun: "" }]);
        rerender(); break;
      }
      case "queue-add": {
        const title = el.querySelector<HTMLTextAreaElement>("#sq073-queue-title")?.value.trim() || "";
        const groupId = el.querySelector<HTMLSelectElement>("#sq073-queue-group")?.value || "";
        if (!title) break;
        saveList(QUEUE_KEY, [...loadQueue073(),
          { id: String(Date.now()), title, groupId, status: "pending" as const }]);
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
        if (out?.value) {
          const ok = await sendToGroup073(groups[0]?.id || "", out.value);
          toastFn(ok ? t("Prompt terkirim ke grup") : t("Gagal mengirim prompt"));
        }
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
        if (s) await syncWidget073(s);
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
      try {
        const dataUrl = await compressWallpaper074(file);
        localStorage.setItem(WALL_IMG_KEY, dataUrl);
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
