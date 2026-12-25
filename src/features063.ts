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
  const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 6000);
  try { const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`); return await res.json(); }
  finally { clearTimeout(to); }
}
const s063 = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
// Multi-endpoint HTTPS fallback, diuji live dari VM 22 Des 2026 (curl +
// header CORS): freeipapi/geojs/ipinfo 200+CORS*, ipwho.is 429 rate-limit,
// api.ip.sb 403 tanpa UA browser (WebView punya UA), ipapi.co 429+challenge
// -> dibuang. ipify cadangan terakhir (IP saja, tanpa negara). Urutan di
// bawah = yang terbukti hidup+lengkap dulu.
const IP_ENDPOINTS063: { source: string; url: string; map: (d: any) => IpCheckResult | null }[] = [
  { source: "freeipapi.com", url: "https://free.freeipapi.com/api/json", map: (d) => d?.ipAddress ? {
      ip: d.ipAddress, version: String(d.ipAddress).includes(":") ? "IPv6" : "IPv4",
      country: s063(d.countryName), city: s063(d.cityName), region: s063(d.regionName),
      isp: s063(d.asnOrganization), org: s063(d.asnOrganization), asn: d.asn ? `AS${String(d.asn).replace(/^AS/i, "")}` : "",
      isVpnOrProxy: typeof d.isProxy === "boolean" ? d.isProxy : null,
      // timeZones = daftar SEMUA zona negara itu; hanya percaya bila tepat
      // satu zona (mis. Singapura). Negara multi-zona (AS/Australia) ->
      // kosongkan agar checkPublicIp lanjut ke endpoint zona tunggal.
      timezone: Array.isArray(d.timeZones)
        ? (d.timeZones.length === 1 ? s063(d.timeZones[0]) : "")
        : s063(d.timeZone), utcOffset: "",
      countryCode: s063(d.countryCode), source: "freeipapi.com", checkedAtMs: Date.now() } : null },
  { source: "geojs.io", url: "https://get.geojs.io/v1/ip/geo.json", map: (d) => d?.ip ? {
      ip: d.ip, version: String(d.ip).includes(":") ? "IPv6" : "IPv4",
      country: s063(d.country), city: s063(d.city), region: s063(d.region),
      isp: s063(d.organization_name), org: s063(d.organization_name),
      asn: d.asn ? `AS${d.asn}` : "", isVpnOrProxy: null,
      timezone: s063(d.timezone), utcOffset: "", countryCode: s063(d.country_code),
      source: "geojs.io", checkedAtMs: Date.now() } : null },
  { source: "ipinfo.io", url: "https://ipinfo.io/json", map: (d) => d?.ip ? {
      ip: d.ip, version: String(d.ip).includes(":") ? "IPv6" : "IPv4",
      country: s063(d.country), city: s063(d.city), region: s063(d.region),
      isp: s063(d.org), org: s063(d.org), asn: (String(d.org||"").match(/^AS\d+/)||[""])[0], isVpnOrProxy: null,
      timezone: s063(d.timezone), utcOffset: "", countryCode: s063(d.country),
      source: "ipinfo.io", checkedAtMs: Date.now() } : null },
  { source: "ipwho.is", url: "https://ipwho.is/", map: (d) => d?.success && d.ip ? {
      ip: d.ip, version: d.type || (String(d.ip).includes(":") ? "IPv6" : "IPv4"),
      country: s063(d.country), city: s063(d.city), region: s063(d.region),
      isp: s063(d.connection?.isp), org: s063(d.connection?.org),
      asn: d.connection?.asn ? `AS${d.connection.asn}` : "",
      isVpnOrProxy: typeof d.security?.vpn === "boolean" || typeof d.security?.proxy === "boolean" ? Boolean(d.security.vpn || d.security.proxy) : null,
      timezone: s063(d.timezone?.id), utcOffset: s063(d.timezone?.utc), countryCode: s063(d.country_code),
      source: "ipwho.is", checkedAtMs: Date.now() } : null },
  { source: "api.ip.sb", url: "https://api.ip.sb/geoip", map: (d) => d?.ip ? {
      ip: d.ip, version: String(d.ip).includes(":") ? "IPv6" : "IPv4",
      country: s063(d.country), city: s063(d.city), region: s063(d.region),
      isp: s063(d.isp), org: s063(d.organization), asn: d.asn ? `AS${d.asn}` : "",
      isVpnOrProxy: null, timezone: s063(d.timezone), utcOffset: "",
      countryCode: s063(d.country_code), source: "api.ip.sb", checkedAtMs: Date.now() } : null },
  { source: "api.ipify.org", url: "https://api.ipify.org?format=json", map: (d) => d?.ip ? {
      ip: d.ip, version: String(d.ip).includes(":") ? "IPv6" : "IPv4",
      country: "", city: "", region: "", isp: "", org: "", asn: "",
      isVpnOrProxy: null, timezone: "", utcOffset: "", countryCode: "",
      source: "api.ipify.org", checkedAtMs: Date.now() } : null },
];
export async function checkPublicIp(): Promise<IpCheckResult> {
  const errors: string[] = [];
  // Hasil pertama tanpa timezone (negara multi-zona di freeipapi, atau
  // ipify yang IP-saja) disimpan sebagai cadangan, lalu endpoint zona
  // tunggal berikutnya dicoba; timezone yang benar lebih penting daripada
  // berhenti di endpoint pertama.
  let fallback: IpCheckResult | null = null;
  for (const ep of IP_ENDPOINTS063) {
    try {
      const r = ep.map(await fetchJson(ep.url));
      if (r) {
        if (r.timezone) { saveHist(r); return r; }
        if (!fallback) fallback = r;
        errors.push(`${ep.source}: tanpa timezone`);
        continue;
      }
      errors.push(`${ep.source}: respons kosong`);
    } catch (e) {
      errors.push(`${ep.source}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (fallback) { saveHist(fallback); return fallback; }
  throw new Error(`Semua layanan cek IP gagal (${errors.join(" · ")})`);
}
