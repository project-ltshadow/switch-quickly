// 0.6.3: public IP check (device / WireGuard egress).
export interface IpCheckResult {
  ip: string; version: string; country: string; city: string; region: string;
  isp: string; org: string; asn: string; isVpnOrProxy: boolean | null;
  timezone?: string; utcOffset?: string; countryCode?: string;
  source: string; checkedAtMs: number;
}
const HIST_KEY = "maam_ip_check_history_v1";
export function loadIpHistory(): IpCheckResult[] {
  try { const v = JSON.parse(localStorage.getItem(HIST_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x: any) => x && typeof x.ip === "string" && typeof x.checkedAtMs === "number").slice(0, 10) : []; } catch { return []; }
}
function saveHist(r: IpCheckResult) {
  try { localStorage.setItem(HIST_KEY, JSON.stringify([r, ...loadIpHistory()].slice(0, 10))); } catch {}
}
async function fetchJson(url: string): Promise<any> {
  const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 8000);
  try { const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" }); if (!res.ok) throw new Error(String(res.status)); return await res.json(); }
  finally { clearTimeout(to); }
}
export async function checkPublicIp(): Promise<IpCheckResult> {
  let r: IpCheckResult;
  try {
    const d = await fetchJson("https://ipwho.is/");
    if (!d?.success || !d.ip) throw new Error("ipwho");
    r = { ip: d.ip, version: d.type || (d.ip.includes(":") ? "IPv6" : "IPv4"),
      country: d.country || "", city: d.city || "", region: d.region || "",
      isp: d.connection?.isp || "", org: d.connection?.org || "", asn: d.connection?.asn ? `AS${d.connection.asn}` : "",
      isVpnOrProxy: typeof d.security?.vpn === "boolean" || typeof d.security?.proxy === "boolean" ? Boolean(d.security.vpn || d.security.proxy) : null,
      source: "ipwho.is", checkedAtMs: Date.now(),
      timezone: d.timezone?.id || "", utcOffset: d.timezone?.utc || "", countryCode: d.country_code || "" };
  } catch {
    const d = await fetchJson("https://ipapi.co/json/");
    if (!d?.ip) throw new Error("ipapi");
    r = { ip: d.ip, version: d.version || (d.ip.includes(":") ? "IPv6" : "IPv4"),
      country: d.country_name || "", city: d.city || "", region: d.region || "",
      isp: d.org || "", org: d.org || "", asn: d.asn || "", isVpnOrProxy: null,
      source: "ipapi.co", checkedAtMs: Date.now(),
      timezone: d.timezone || "", utcOffset: d.utc_offset || "", countryCode: d.country_code || "" };
  }
  saveHist(r); return r;
}
