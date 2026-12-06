# Switch Quickly

<img src="public/logos/app-logo.png" alt="Logo Switch Quickly" width="128">

**by Fery Ananda**

Switch Quickly adalah aplikasi lintas platform (macOS / Windows / Android / iOS, berbasis Tauri 2) untuk mengisolasi dan berpindah dengan cepat antar banyak akun asisten AI. Setiap akun berjalan di sesi login terpisah, sehingga beberapa akun bisa dipakai bergantian tanpa logout-login berulang.

## Fitur utama

- Isolasi sesi per akun: WKWebsiteDataStore terpisah (macOS/iOS), WebView2 UserDataFolder
  terpisah (Windows), WebView `MULTI_PROFILE` (Android).
- Layanan yang didukung upstream: Muse · Meta, Hark, Cue, serta anggota eksternal
  API kompatibel OpenAI / CLI lokal.
- Chat grup multi-akun (mode paralel, review, dan relay), kuota per akun, dan pintasan
  keyboard untuk berpindah akun di desktop.
- Sinkronisasi terenkripsi antarperangkat lewat jaringan lokal (LAN), WebDAV, atau file
  backup terenkripsi.
- Proxy per akun dan proxy pool (HTTP CONNECT / SOCKS5), impor cookie opsional, mode gelap.

Gunakan hanya akun milikmu sendiri dan patuhi ketentuan layanan masing-masing platform AI.

## Perubahan pada Switch Quickly

- Nama aplikasi: **Switch Quickly**, dengan watermark **by Fery Ananda** di UI
  (footer rail desktop dan kartu profil mobile) dan di README ini.
- Identifier aplikasi: `com.fery.switchquickly` (sebelumnya `com.ldjx.accountmanager`),
  termasuk package Kotlin plugin Android.
- Nama package/repo: `switch-quickly`; artefak rilis: `switch-quickly-*`.
- Versi diatur ulang ke **0.1.0** sebagai rilis pertama Switch Quickly
  (upstream yang dipakai adalah v0.5.0).
- Tautan komunitas upstream (QR QQ/WeChat, Telegram, GitHub Discussions, `community.json`)
  dihapus; tombol komunitas di UI dihilangkan.
- Relay sinkronisasi bawaan upstream dimatikan. Sinkronisasi LAN tetap bekerja tanpa relay;
  relay Cloudflare bersifat opsional dan harus di-host sendiri (lihat `relay-worker/`).
- Endpoint auto-update diarahkan ke placeholder
  `https://github.com/FERY_GITHUB_OWNER/switch-quickly/...` — ganti `FERY_GITHUB_OWNER`
  dengan username GitHub pemilik repo sebelum merilis (di `src-tauri/src/updater.rs` dan
  `src/main.ts`). Selama placeholder belum diganti, cek update akan gagal dengan aman dan
  tidak akan mengunduh apa pun dari repo upstream.

## Placeholder yang harus diisi sebelum rilis

1. `FERY_GITHUB_OWNER` → username GitHub pemilik repo Switch Quickly (untuk auto-update).
2. Kunci penandatanganan Android (keystore) milik sendiri untuk APK rilis; jangan pernah
   commit keystore atau kata sandinya ke repo.
3. (Opsional) Domain/route sendiri untuk `relay-worker/` bila ingin relay sinkronisasi
   Cloudflare; secara bawaan tidak ada relay aktif.
4. (Opsional) Sertifikat penandatanganan macOS/Windows; build upstream tidak ditandatangani
   dengan sertifikat berbayar, sehingga Gatekeeper/SmartScreen akan memberi peringatan.

## Membangun dari source

Prasyarat: Node.js 22+, Rust 1.85+, serta Android SDK + NDK 26+ untuk target Android.

```bash
npm ci
npm run build            # build frontend (TypeScript + Vite)
npm run tauri -- dev     # jalankan mode pengembangan
npm run tauri -- build   # build aplikasi desktop
```

Untuk Android/iOS gunakan perintah Tauri mobile yang sesuai, misalnya
`npm run tauri -- android build`. Workflow rilis di `.github/workflows/release.yml`
membangun artefak `switch-quickly-*` untuk macOS, Windows, Android, dan iOS.

## Lisensi

Apache-2.0 — lihat [LICENSE](LICENSE) dan [NOTICE](NOTICE).
