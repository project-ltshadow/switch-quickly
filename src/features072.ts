// 0.7.1: kunci zona VPN (konsistensi/privasi) + helper timezone.
// Zona = negara + timezone egress VPN terakhir yang dikunci pengguna sendiri.
// Ini bukan alat bypass: hanya memastikan aplikasi tidak terbuka saat egress
// VPN pengguna berubah dari zona yang ia kunci sendiri.
import type { IpCheckResult } from "./features063";

export interface VpnZone {
  ip: string;
  country: string;
  countryCode: string;
  city: string;
  timezone: string;
  utcOffset: string;
  isp: string;
  recordedAtMs: number;
}

const LAST_EGRESS_KEY = "maam_vpn_last_egress_v1";
const LOCKED_ZONE_KEY = "maam_vpn_zone_lock_v1";
const ZONE_LOCK_ENABLED_KEY = "maam_vpn_zone_lock_enabled_v1";

function loadZone(key: string): VpnZone | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<VpnZone>;
    if (typeof v.ip !== "string" || typeof v.recordedAtMs !== "number") return null;
    return {
      ip: v.ip,
      country: typeof v.country === "string" ? v.country : "",
      countryCode: typeof v.countryCode === "string" ? v.countryCode : "",
      city: typeof v.city === "string" ? v.city : "",
      timezone: typeof v.timezone === "string" ? v.timezone : "",
      utcOffset: typeof v.utcOffset === "string" ? v.utcOffset : "",
      isp: typeof v.isp === "string" ? v.isp : "", recordedAtMs: v.recordedAtMs,
    };
  } catch { return null; }
}

export function zoneFromIpCheck(r: IpCheckResult): VpnZone {
  return {
    ip: r.ip, country: r.country, countryCode: r.countryCode ?? "",
    city: r.city, timezone: r.timezone ?? "", utcOffset: r.utcOffset ?? "",
    isp: r.isp, recordedAtMs: r.checkedAtMs,
  };
}

/** Catat egress terakhir saat VPN aktif (dipanggil setelah cek IP sukses). */
export function recordVpnEgress(r: IpCheckResult): VpnZone {
  const zone = zoneFromIpCheck(r);
  try { localStorage.setItem(LAST_EGRESS_KEY, JSON.stringify(zone)); } catch { /* abaikan */ }
  return zone;
}
export function loadLastVpnEgress(): VpnZone | null { return loadZone(LAST_EGRESS_KEY); }
export function loadLockedZone(): VpnZone | null { return loadZone(LOCKED_ZONE_KEY); }
export function saveLockedZone(zone: VpnZone | null): void {
  try {
    if (zone) localStorage.setItem(LOCKED_ZONE_KEY, JSON.stringify(zone));
    else localStorage.removeItem(LOCKED_ZONE_KEY);
  } catch { /* abaikan */ }
}
export function zoneLockEnabled(): boolean {
  try { return localStorage.getItem(ZONE_LOCK_ENABLED_KEY) === "1"; } catch { return false; }
}
export function setZoneLockEnabled(on: boolean): void {
  try { localStorage.setItem(ZONE_LOCK_ENABLED_KEY, on ? "1" : "0"); } catch { /* abaikan */ }
}

export type ZoneMatch = "match" | "mismatch" | "unknown";

/** Cocok bila negara sama dan (bila keduanya punya timezone) timezone sama. */
export function compareZone(locked: VpnZone, current: IpCheckResult | null): ZoneMatch {
  if (!current) return "unknown";
  const countryOk = locked.countryCode && current.countryCode
    ? locked.countryCode.toUpperCase() === current.countryCode.toUpperCase()
    : locked.country.trim().toLowerCase() === current.country.trim().toLowerCase() && locked.country !== "";
  if (!countryOk) return "mismatch";
  if (locked.timezone && current.timezone && locked.timezone !== current.timezone) return "mismatch";
  return "match";
}

export function deviceTimezone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
}

/** Label offset GMT untuk timezone IANA, mis. "GMT+7" / "GMT-5". */
export function gmtOffsetLabel(timezone: string): string {
  if (!timezone) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, timeZoneName: "longOffset",
    }).formatToParts(new Date());
    const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    return name.replace("GMT", "GMT").replace(":00", "");
  } catch { return ""; }
}
