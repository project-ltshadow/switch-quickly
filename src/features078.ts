// 0.7.7 tambahan Muse Deck: hub akun (cari/pin/tidur massal), radar status,
// decision inbox izin terpusat, leak test timezone/IP/bahasa, trim RAM.
// Semua lokal; pin & tidur tidak mengubah sesi/login akun.
import { invoke } from "@tauri-apps/api/core";
import type { IpCheckResult } from "./features063";
import { loadPrefs073, remaining073, setSleeping073 } from "./features073";
import type { AccountRecord, ManagerSnapshot } from "./types";

// Pin disatukan dengan sistem desktop existing (acc:provider:uuid) agar
// pin di hub = pin di daftar chat desktop, bukan dua store terpisah.
const PIN_KEY = "maam.desktop.pinnedIds";
export const accKey078 = (a: { providerId: string; uuid: string }) => `${a.providerId}:${a.uuid}`;
export function loadPinned078(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(PIN_KEY) || "[]");
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string" && x.startsWith("acc:")).map((x) => x.slice(4))
      : [];
  } catch { return []; }
}
export function togglePinned078(key: string): string[] {
  let all: string[] = [];
  try {
    const v = JSON.parse(localStorage.getItem(PIN_KEY) || "[]");
    if (Array.isArray(v)) all = v.filter((x): x is string => typeof x === "string");
  } catch { /* abaikan */ }
  const id = `acc:${key}`;
  all = all.includes(id) ? all.filter((k) => k !== id) : [id, ...all];
  try { localStorage.setItem(PIN_KEY, JSON.stringify(all.slice(0, 200))); } catch { /* penuh */ }
  return loadPinned078();
}
export function searchAccounts078(accounts: AccountRecord[], query: string): AccountRecord[] {
  const q = query.trim().toLowerCase();
  const pinned = new Set(loadPinned078());
  const sorted = [...accounts].sort((a, b) =>
    Number(pinned.has(accKey078(b))) - Number(pinned.has(accKey078(a))) ||
    a.alias.localeCompare(b.alias));
  if (!q) return sorted;
  return sorted.filter((a) =>
    [a.alias, a.providerId, a.timezone ?? "", a.authState].join(" ").toLowerCase().includes(q));
}
/** Tidurkan massal akun idle: bukan aktif, bukan pin, bukan 3 terakhir dipakai. */
export function sleepIdleAccounts078(snap: ManagerSnapshot, recentKeys: string[]): number {
  const pinned = new Set(loadPinned078());
  const recent = new Set(recentKeys.slice(0, 3));
  const active = snap.activeAccount ? accKey078(snap.activeAccount) : "";
  const idle = snap.accounts.map(accKey078)
    .filter((k) => k !== active && !pinned.has(k) && !recent.has(k));
  if (idle.length) setSleeping073(idle, true);
  return idle.length;
}
export function wakeAllAccounts078(): void {
  setSleeping073(loadPrefs073().sleeping, false);
}
export interface Radar078 {
  total: number; alive: number; loggedOut: number; unknown: number;
  sleeping: number; lowQuota: number; errors: number; warm: number;
  approvals: number; vpn: "connected" | "connecting" | "blocked" | "failed" | "off";
}
export function radar078(snap: ManagerSnapshot, vpnExtra: { tpActive?: boolean; wgConnected?: boolean } = {}): Radar078 {
  const sleeping = new Set(loadPrefs073().sleeping);
  return {
    total: snap.accounts.length,
    alive: snap.accounts.filter((a) => a.authState === "authenticated").length,
    loggedOut: snap.accounts.filter((a) => a.authState === "logged_out").length,
    unknown: snap.accounts.filter((a) => a.authState === "unknown").length,
    sleeping: snap.accounts.filter((a) => sleeping.has(accKey078(a))).length,
    lowQuota: snap.accounts.filter((a) => { const r = remaining073(a); return r !== null && r <= 20; }).length,
    errors: (snap.accountErrors ?? []).length,
    warm: snap.warmAccounts.length,
    approvals: collectApprovals078(snap).length,
    // Sumber sama dengan chip Saya/hero: VPN eksternal & WireGuard ikut dihitung,
    // bukan hanya rute global internal.
    vpn: (vpnExtra.tpActive || vpnExtra.wgConnected || snap.vpnStatus?.state === "connected")
      ? "connected"
      : (["connecting", "blocked", "failed"].includes(snap.vpnStatus?.state ?? "")
        ? snap.vpnStatus!.state as Radar078["vpn"] : "off"),
  };
}
export interface Approval078 {
  providerId: string; uuid: string; msgId: string; summary: string;
  accountName: string; options: { label: string; decision: string; destructive: boolean }[];
}
/** Semua izin menunggu dari chat langsung + grup, satu inbox. */
export function collectApprovals078(snap: ManagerSnapshot): Approval078[] {
  const out: Approval078[] = [];
  const nameOf = (pid: string, uuid: string) =>
    snap.accounts.find((a) => a.providerId === pid && a.uuid === uuid)?.alias ?? uuid.slice(0, 8);
  for (const chat of snap.cueDirectChats ?? []) {
    for (const m of chat.messages) {
      if (m.status === "waiting_approval" && m.pendingApproval) {
        out.push({
          providerId: chat.providerId ?? m.pendingApproval.provider, uuid: chat.accountUuid,
          msgId: m.id, summary: m.pendingApproval.summary,
          accountName: nameOf(chat.providerId ?? "", chat.accountUuid),
          options: m.pendingApproval.options,
        });
      }
    }
  }
  for (const g of snap.groupChats) {
    for (const m of g.messages) {
      if (m.status === "waiting_approval" && m.pendingApproval && m.sender) {
        out.push({
          providerId: m.sender.providerId, uuid: m.sender.uuid, msgId: m.id,
          summary: m.pendingApproval.summary,
          accountName: `${g.name} · ${nameOf(m.sender.providerId, m.sender.uuid)}`,
          options: m.pendingApproval.options,
        });
      }
    }
  }
  return out;
}
export interface Leak078 { label: string; value: string; ok: boolean | null; note: string }
/** Konsistensi IP keluar vs timezone perangkat vs bahasa. Bukan jaminan anti-deteksi. */
export function leakTest078(ip: IpCheckResult | null, accountTz?: string | null): Leak078[] {
  const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const lang = navigator.language || "";
  const rows: Leak078[] = [
    { label: "IP keluar", value: ip ? `${ip.ip} · ${ip.country || "?"} ${ip.city}` : "belum dicek",
      ok: ip ? Boolean(ip.country) : null, note: ip?.source ?? "jalankan cek IP dulu" },
    { label: "Timezone IP", value: ip?.timezone || "-", ok: ip?.timezone ? ip.timezone === deviceTz : null,
      note: ip?.timezone && ip.timezone !== deviceTz ? "beda dari perangkat" : "sama dengan perangkat" },
    { label: "Timezone perangkat", value: deviceTz || "-", ok: null, note: "" },
    { label: "Timezone akun", value: accountTz || "-", ok: accountTz && ip?.timezone ? accountTz === ip.timezone : null,
      note: accountTz && ip?.timezone && accountTz !== ip.timezone ? "akun beda zona dari IP keluar" : "" },
    { label: "Bahasa perangkat", value: lang || "-", ok: null,
      note: "bahasa WebView mengikuti sistem" },
  ];
  return rows;
}
/** Trim cache WebView native; cookie/sesi TIDAK dihapus. */
export async function trimMemory078(): Promise<string> {
  try {
    const r: any = await invoke("android_extras_action", { action: "trim-ram", payload: {} });
    if (r?.supported) return `RAM dibersihkan: ${r.parkedPagesCleared ?? 0} halaman terparkir ditutup, cache WebView dikosongkan. Sesi/cookie aman.`;
    return "Trim RAM hanya tersedia di Android";
  } catch (e) {
    return `Trim RAM gagal: ${e instanceof Error ? e.message : String(e)}`;
  }
}
