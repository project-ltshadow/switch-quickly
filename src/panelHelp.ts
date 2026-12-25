// Penjelasan kecil di bagian atas setiap panel yang dibuka dari menu Saya.
// Satu-dua kalimat bahasa sederhana: fitur ini buat apa dan kapan dipakai.
// Kunci = teks Indonesia; terjemahan Inggris ada di locales/en.ts,
// entri identitas di locales/id.ts (paritas locale tetap terjaga).
import { escapeHtml, t } from "./i18n";

export const PANEL_HELP: Record<string, string> = {
  hub: "Pusat kendali semua akun: cari akun, pin yang penting, tidurkan akun idle, dan jawab izin yang menunggu. Pakai saat akun mulai banyak dan mau beres-beres cepat.",
  dashboard: "Ringkasan sisa kuota dan masa berlaku login semua akun dalam satu layar. Pakai untuk cek akun mana yang hampir habis sebelum mulai kerja.",
  health: "Cek kesehatan tiap akun: login masih hidup atau tidak, kuota, dan cookie. Pakai saat ada akun yang terasa error atau tiba-tiba keluar sendiri.",
  quota: "Bar sisa kuota tiap akun plus hitungan kesehatan. Pakai untuk memilih akun yang kuotanya paling lega.",
  "account-tools": "Daftar akun yang loginnya kedaluwarsa dan alat periksa format cookie sebelum impor. Pakai saat mau membersihkan akun mati atau memindahkan sesi.",
  "custom-provider": "Tambah situs AI lain (ChatGPT, Claude, Gemini, atau situs apa pun) sebagai akun terisolasi. Tiap situs punya sesi sendiri, tidak tercampur akun lain.",
  "external-agents": "Kelola anggota API/CLI (mis. model lewat API key) supaya bisa ikut grup chat bareng akun web. Pakai kalau mau agent non-web ikut diskusi.",
  group: "Buat grup chat multi-akun: beberapa akun menjawab paralel, saling meninjau, atau relay bergantian. Pilih anggota lalu beri nama grupnya.",
  vpn: "Atur jalur internet aplikasi: ganti IP sekali klik, cek IP keluar, dan leak test. Pakai saat mau pindah negara/IP atau memastikan VPN benar-benar jalan.",
  "proxy-pool": "Kumpulan proxy yang bisa ditetapkan ke akun atau permintaan. Pakai kalau tiap akun perlu IP/proxy berbeda; akun tanpa pool tetap lewat jalur biasa.",
  otomasi: "Tidurkan akun, jadwalkan broadcast, antrikan tugas, dan pakai Prompt Pack. Jadwal dan antrian berjalan selama aplikasi terbuka.",
  skill: "Katalog preset skill/prompt siap pakai per kategori, bisa juga buat sendiri. Pakai saat mau agent berperilaku khusus tanpa menulis prompt dari nol.",
  prompt: "Template prompt yang dipanggil cepat dengan mengetik / di kolom chat. Simpan prompt yang sering kamu pakai di sini.",
  stock: "Stok potongan teks/caption dengan tag dan pencarian, siap disisipkan ke chat. Pakai untuk teks yang sering diulang.",
  notebook: "Catatan lokal plus pengaturan tampilan Liquid Glass dan mode performa. Catatan tersimpan di perangkat ini saja.",
  appearance: "Maskot, wallpaper dari galeri, dan widget kuota di layar utama. Atur di sini kalau tampilan aplikasi mau diganti.",
  bubble: "Bubble melayang untuk ganti akun cepat tanpa keluar dari aplikasi yang sedang dibuka. Di sini bisa ditampilkan, disembunyikan, atau direset posisinya.",
  sync: "Pindahkan akun antarperangkat lewat LAN/WebDAV, atau buat file backup terenkripsi. Backup berkala penting supaya sesi akun tidak hilang kalau HP bermasalah.",
  bridge: "Hubungkan grup chat ke Supabase/Telegram supaya agent bisa ngobrol lewat sana. Mode hemat token aktif secara bawaan.",
  "sync-bridge": "Sync zero-trust ke server milikmu sendiri, media terenkripsi, registry MCP, dan browser bridge. Semua opsional dan mati secara bawaan.",
  "sync-tools": "Sync self-hosted, MCP bridge, browser companion, dan rotasi node proxy. Pakai hanya kalau kamu punya server/ekstensi sendiri.",
  download: "Tentukan hasil download masuk ke mana: Galeri, folder Unduhan, atau folder pilihanmu. Foto/video dan file lain bisa beda tujuan.",
  tools: "Browser bawaan untuk membuka URL dan webhook untuk notifikasi keluar. Webhook dikirim saat catatan disimpan atau broadcast terjadwal terkirim.",
  dev: "Alat kecil buat developer: JSON, Base64, URL encode, UUID, dan SHA-256. Semua diproses lokal di perangkat.",
  security: "Blokir screenshot, kunci sidik jari, dan peringatan kuota rendah. Aktifkan yang perlu supaya sesi akun lebih aman.",
  settings: "Pengaturan utama aplikasi: bahasa, notifikasi, PIN, dock/bubble, dan VPN bawaan. Ubah di sini kalau perilaku aplikasi mau disesuaikan.",
  update: "Cek versi terbaru Switch Quickly dan pasang update-nya dari sini. Data akun tetap aman saat update menimpa versi lama.",
  about: "Info aplikasi: versi yang terpasang dan jumlah akun/grup. Dari sini juga bisa cek update.",
};

export function panelHelpHtml(key: string): string {
  const text = PANEL_HELP[key];
  if (!text) return "";
  return `<div class="panel-help" role="note">${escapeHtml(t(text))}</div>`;
}
