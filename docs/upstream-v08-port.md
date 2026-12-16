# Port upstream v0.5.1–v0.8.0 → Switch Quickly 0.7.0

Upstream: ldjx7/multi-agent-account-manager, Apache-2.0, v0.8.0 commit 86049d6.
Diff v0.5.0→v0.8.0: 200 file, +102.762/−30.255 baris. Merge literal tidak
dilakukan karena akan menimpa fitur Switch Quickly 0.6.x (VPN, bridge,
floating dock, bahasa Indonesia) dan skema storage lokal. Port adaptif:

## Diimplementasikan
- `browser-extension/` (companion, locale id, rebrand), `sync-server/`,
  `sync-server-cf/`, `src-tauri/mobile-sing-box/` (Go, simbol rebrand).
- `proxy_bridge.rs` v0.8 utuh: HTTPS proxy (rustls), IPv6, rotasi dinamis
  pool (`dynamicRotating`), template `{rand}`, media bridge publik.
- sing-box mobile Android: `singbox_mobile.rs` tersambung ke
  `sync_singbox_runtime`; degradasi anggun bila `libswitchquickly_sing_box.so`
  belum dibangun CI (build.sh ada di mobile-sing-box).
- Panel Fitur 0.7 (`src/features070.ts`): notebook global + ekspor Markdown,
  Liquid Glass, mode performa streaming grup, refresh kartu kuota, hapus akun
  invalid/kedaluwarsa, validasi impor cookie, browser bawaan (buka URL),
  channel eksternal webhook, rotasi IP berkala, sync self-hosted opsional
  default mati + tes server, MCP bridge tes JSON-RPC, token pairing companion.
- `extensions.rs` hook plugin lokal + `src/extensions/index.ts`,
  `src/liquid_glass.ts`, `src/vite-env.d.ts`.
- Custom sorting akun: sudah ada sejak 0.6.0 (verifikasi, tidak diduplikasi).
- Download dalam chat: sudah diperbaiki 0.6.4, setara AndroidDownloads upstream.

## Diadaptasi / sebagian
- Cloud sync zero-trust & encrypted media: server + UI konfigurasi/tes;
  klien websocket penuh (`self_hosted_sync.rs` upstream) belum disambung ke
  storage lokal agar tidak melanggar keputusan backup-only; default mati.
- Browser companion: ekstensi + token pairing; server bridge desktop upstream
  (`browser_bridge.rs`, 2.763 baris) belum diport.
- MCP bridge: tes endpoint; registry server penuh belum.
- IM channel: webhook eksternal + bridge Telegram/Supabase 0.6.x; WeChat
  iLink upstream tidak diport (tidak relevan, risiko akun).
- Group orchestrator/brain: relay + mention + preset 0.6.x dipertahankan;
  orchestrator upstream bergantung skema baru.

## Tidak feasible di batch ini
- SQLite storage (`storage/database.rs`): migrasi skema berisiko kehilangan
  data akun; perlu migrasi teruji terpisah.
- Built-in brain / computer use lokal & remote (`desktop_tools.rs`):
  desktop-only, di luar Android-first, permukaan keamanan besar.
- Session manager terpisah upstream (12 file) & protocol_muse baru:
  divergensi besar dari fitur 0.6.x; port butuh merge manual per fungsi.
- Community QR/sponsor/website upstream: sengaja tidak diambil.

## Verifikasi
- `npm run build` lolos. Locale en/id paritas.
- `cargo check --target aarch64-linux-android --offline` lolos.
- Belum diuji di perangkat; .so sing-box mobile belum dibangun.

## Batch 6–7 (sisa port, selesai feasible)
- Klien sync zero-trust (`src/features071.ts`): register/login/perangkat/
  cabut/logout, snapshot + events, WebSocket `/v1/ws` reconnect backoff,
  payload E2E PBKDF2-SHA256 210k + AES-256-GCM di perangkat, passphrase
  tidak disimpan, default mati. Kompatibel sync-server & sync-server-cf.
- Media terenkripsi: file dienkripsi lokal (format SQMEDIA1), unggah blob
  `/v1/blobs/<sha256>`, event metadata terenkripsi, unduh + dekripsi lokal.
- Registry MCP: CRUD server, initialize + tools/list, tools/call.
- Browser bridge server (`browser_bridge.rs`): 127.0.0.1 `/health` + WS
  `/ws`, auth token pairing, log terbatas, broadcast; command start/stop/
  status/send. Catatan: snapshot akun ke ekstensi masih kosong (accounts_list
  []), eksekusi aksi browser dari aplikasi belum disambung.
- sing-box .so: workflow Android (termasuk android_only) setup-go + build
  arm64 saja (build.sh terima filter arsitektur), salin ke jniLibs;
  continue-on-error agar rilis tidak terblokir, degradasi anggun tetap ada.
- protocol_muse per-fungsi: `fetch_all_pending_approvals` +
  `poll_and_decide_pending_approvals` diport dari upstream v0.8.
- SQLite: migrasi penuh TIDAK dilakukan — bukti: tidak ada rusqlite di
  cache offline (cargo check offline akan putus), skema upstream bergantung
  session_manager terpisah 40rb baris, risiko data akun. Alternatif aman
  terimplementasi: mirror aditif (`storage_mirror.rs`) backup berstempel
  waktu + dump SQL skema SQLite + verifikasi hitung akun; data asli tidak
  diubah, rollback dari file backup.
- Sisa yang benar-benar tidak feasible tanpa merge besar: session_manager
  terpisah upstream (12 file, 40.338 baris vs 27.236 kita) termasuk
  commander/brain, IM WeChat, computer-use desktop-only. Fitur 0.6.x
  (relay grup, mention, VPN, bridge Telegram) dipertahankan sebagai padanan.
