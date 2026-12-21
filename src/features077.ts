// 0.7.7: impor link VMess/VLESS sekali tempel (gaya Gemuse), profil tersimpan,
// wajib lewat jalur itu via pool sing-box + global VPN override + kill-switch.
// Parser di sini untuk validasi + alasan penolakan yang jelas SEBELUM link
// dikirim ke backend (fetch_subscription_nodes -> parse_uri_line Rust).
// Batas jujur: sing-box 1.12 tidak punya transport XHTTP/splitHTTP (itu
// Xray), jadi link xhttp ditolak dengan alasan, bukan diam-diam gagal.

export interface VmessVlessProfile {
  id: string;
  name: string;
  protocol: "vmess" | "vless";
  server: string;
  port: number;
  transport: string; // tcp|ws|grpc|http|httpupgrade|quic
  security: string; // none|tls|reality
  link: string; // mengandung UUID = kredensial, hanya di perangkat
  poolId?: string;
  nodeId?: string;
  createdAtMs: number;
}
export type ParseLinkResult =
  | { ok: true; profile: Omit<VmessVlessProfile, "id" | "createdAtMs"> }
  | { ok: false; reason: string };

const SUPPORTED_TRANSPORTS = ["tcp", "ws", "grpc", "http", "h2", "httpupgrade", "quic"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function transportOrReason(raw: string): { transport: string } | { reason: string } {
  const t = (raw || "tcp").trim().toLowerCase();
  if (t === "xhttp" || t === "splithttp") {
    return { reason: `transport ${t} tidak didukung sing-box bawaan (XHTTP hanya ada di Xray); minta link ws/grpc/httpupgrade dari penyedia` };
  }
  if (t === "kcp" || t === "mkcp") return { reason: "transport kcp tidak didukung sing-box bawaan" };
  if (!SUPPORTED_TRANSPORTS.includes(t)) return { reason: `transport "${t}" tidak dikenal/tidak didukung` };
  return { transport: t === "h2" ? "http" : t };
}
function validHostPort(server: string, port: number): string | null {
  if (!server || /\s/.test(server)) return "alamat server kosong/tidak valid";
  if (!Number.isInteger(port) || port < 1 || port > 65535) return `port tidak valid: ${port}`;
  return null;
}
function b64DecodeFlexible(input: string): string | null {
  try {
    let b = input.trim().replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    const bin = atob(b);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch { return null; }
}

export function parseVmessVlessLink(raw: string): ParseLinkResult {
  const link = raw.trim();
  if (!link) return { ok: false, reason: "link kosong" };
  const lower = link.toLowerCase();
  if (lower.startsWith("vmess://")) {
    const decoded = b64DecodeFlexible(link.slice("vmess://".length).split("#")[0]);
    if (!decoded) return { ok: false, reason: "VMess: isi base64 tidak bisa dibaca" };
    let v: Record<string, unknown>;
    try { v = JSON.parse(decoded) as Record<string, unknown>; }
    catch { return { ok: false, reason: "VMess: isi link bukan JSON yang valid" }; }
    const server = String(v.add ?? "").trim();
    const port = Number(v.port);
    const uuid = String(v.id ?? "").trim();
    const bad = validHostPort(server, port);
    if (bad) return { ok: false, reason: `VMess: ${bad}` };
    if (!UUID_RE.test(uuid)) return { ok: false, reason: "VMess: UUID (id) tidak valid" };
    const net = String(v.net ?? "tcp");
    const headerType = String(v.type ?? "").toLowerCase();
    // tcp + header http = transport http di sing-box.
    const tr = transportOrReason(net.toLowerCase() === "tcp" && headerType === "http" ? "http" : net);
    if ("reason" in tr) return { ok: false, reason: `VMess: ${tr.reason}` };
    const tls = String(v.tls ?? "").toLowerCase();
    if (tls && tls !== "tls" && tls !== "none") return { ok: false, reason: `VMess: tls "${tls}" tidak didukung (hanya tls/none)` };
    const scy = String(v.scy ?? "auto").toLowerCase();
    if (!["auto", "aes-128-gcm", "chacha20-poly1305", "none", "zero"].includes(scy)) {
      return { ok: false, reason: `VMess: security/cipher "${scy}" tidak didukung sing-box` };
    }
    return { ok: true, profile: {
      name: String(v.ps ?? "").trim() || `${server}:${port}`,
      protocol: "vmess", server, port, transport: tr.transport,
      security: tls === "tls" ? "tls" : "none", link,
    } };
  }
  if (lower.startsWith("vless://")) {
    let url: URL;
    try { url = new URL(link); } catch { return { ok: false, reason: "VLESS: format URL tidak valid" }; }
    const uuid = decodeURIComponent(url.username || "");
    const server = url.hostname.replace(/^\[|\]$/g, "");
    const port = Number(url.port);
    const bad = validHostPort(server, port);
    if (bad) return { ok: false, reason: `VLESS: ${bad}` };
    if (!UUID_RE.test(uuid)) return { ok: false, reason: "VLESS: UUID tidak valid" };
    const q = url.searchParams;
    const type = (q.get("type") || "tcp").toLowerCase();
    const headerType = (q.get("headerType") || "").toLowerCase();
    const tr = transportOrReason(type === "tcp" && headerType === "http" ? "http" : type);
    if ("reason" in tr) return { ok: false, reason: `VLESS: ${tr.reason}` };
    const security = (q.get("security") || "none").toLowerCase();
    if (!["none", "tls", "reality"].includes(security)) {
      return { ok: false, reason: `VLESS: security "${security}" tidak didukung (hanya none/tls/reality)` };
    }
    if (security === "reality" && !q.get("pbk")) {
      return { ok: false, reason: "VLESS REALITY tanpa pbk (public key) — link tidak lengkap" };
    }
    const encryption = (q.get("encryption") || "none").toLowerCase();
    if (encryption !== "none") return { ok: false, reason: `VLESS: encryption "${encryption}" tidak didukung sing-box (hanya none)` };
    const flow = (q.get("flow") || "").trim();
    if (flow && flow !== "xtls-rprx-vision" && flow !== "xtls-rprx-vision-udp443") {
      return { ok: false, reason: `VLESS: flow "${flow}" tidak didukung sing-box (hanya xtls-rprx-vision)` };
    }
    if (flow && security === "none") {
      return { ok: false, reason: "VLESS: flow xtls-rprx-vision butuh TLS/REALITY, link ini security=none" };
    }
    let name = "";
    try { name = decodeURIComponent(url.hash.replace(/^#/, "")); } catch { name = url.hash.replace(/^#/, ""); }
    return { ok: true, profile: {
      name: name.trim() || `${server}:${port}`,
      protocol: "vless", server, port, transport: tr.transport, security, link,
    } };
  }
  const scheme = lower.split("://")[0];
  return { ok: false, reason: `skema "${scheme}://" bukan VMess/VLESS — tempel link vmess:// atau vless://` };
}

/** Tempel banyak link sekaligus (satu per baris). */
export function parseVmessVlessLinks(raw: string): { ok: ParseLinkResult[] } {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return { ok: (lines.length ? lines : [raw]).map(parseVmessVlessLink) };
}

const PROFILES_KEY = "sq077_vmess_profiles_v1";
export function loadVmessProfiles(): VmessVlessProfile[] {
  try {
    const v = JSON.parse(localStorage.getItem(PROFILES_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.link === "string" && typeof x.id === "string") : [];
  } catch { return []; }
}
export function saveVmessProfiles(list: VmessVlessProfile[]): void {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list.slice(0, 50))); } catch { /* penuh */ }
}
export function upsertVmessProfile(p: Omit<VmessVlessProfile, "id" | "createdAtMs">): VmessVlessProfile {
  const list = loadVmessProfiles();
  const existing = list.find((x) => x.link === p.link);
  if (existing) {
    Object.assign(existing, p);
    saveVmessProfiles(list);
    return existing;
  }
  const created: VmessVlessProfile = {
    ...p, id: `vv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAtMs: Date.now(),
  };
  saveVmessProfiles([created, ...list]);
  return created;
}
export function removeVmessProfile(id: string): void {
  saveVmessProfiles(loadVmessProfiles().filter((x) => x.id !== id));
}
export function patchVmessProfile(id: string, patch: Partial<VmessVlessProfile>): void {
  const list = loadVmessProfiles();
  const found = list.find((x) => x.id === id);
  if (found) { Object.assign(found, patch); saveVmessProfiles(list); }
}
