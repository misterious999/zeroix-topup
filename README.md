# ZeroixID Merchant

Platform automasi pembayaran & pencatatan **QRIS Dinamis Otomatis** milik **ZeroixID Merchant** (Owner: **Pstar7** · WhatsApp CS: `62895416479539`), dibangun menggunakan HTML5, CSS3, JavaScript, Cloudflare Worker backend, Firebase Realtime Database, dan Google Authentication.

## Struktur Halaman & File

- `index.html` & `app.js`: **Beranda** (animasi intro logo Zeroix, kubus 3D interaktif, ringkasan fitur payment gateway, alur kerja 4 langkah, kanal QRIS, serta ulasan & rating bintang).
- `login.html` & `login.js`: **Login Google** resmi dengan pengalihan otomatis ke Dasbor Merchant.
- `dashboard.html` & `dashboard.js`: **Dasbor Merchant** lengkap — Buat Tagihan QRIS, Link Bayar Publik, Batalkan Tagihan, Tarik Dana E-Wallet (GoPay/DANA/ShopeePay/OVO) + Rekening Favorit, Auto-Upgrade Premium via QRIS, Export CSV, Profil Toko & Kontak CS, Notifikasi Otomatis (Webhook), API Key Bot, Secret HMAC (`X-Zeroix-Signature`), Tes Koneksi Bot, dan Riwayat Log Callback.
- `pay.html` & `pay.js`: **Halaman Checkout Publik** tanpa login untuk pembeli — menampilkan identitas toko (`ZeroixID Merchant` atau nama toko kustom merchant), QRIS siap scan, 4 langkah bayar, countdown, auto-cek lunas tiap 5 detik, simpan PNG QRIS, cetak struk, dan tombol chat CS WhatsApp.
- `statistik.html` & `statistik.js`: **Laporan Pendapatan** (grafik harian, bulanan, tahunan berbasis WIB / UTC+7 + Unduh CSV).
- `docs.html` & `docs.js`: **Panduan Koneksi Bot** plug-and-play (`zeroix.js` ESM & CommonJS) untuk menghubungkan bot/aplikasi yang sudah ada ke ZeroixID Merchant, termasuk verifikasi `X-Zeroix-Signature`.
- `bantuan.html`: **Pusat Bantuan**, FAQ, Syarat & Ketentuan, Kebijakan Privasi, dan kontak CS WhatsApp resmi (`62895416479539`).
- `admin.html` & `admin.js`: **Panel Admin** (khusus `sayasukaduid@gmail.com`) — Ringkasan Platform & Daftar Member, **Lihat Akun beserta Saldo & Riwayat Transaksi**, Broadcast Notifikasi ke semua member, Manajemen Merchant Premium, Tarif Layanan & Harga Paket Premium, Antrean Penarikan E-Wallet, serta **Riwayat Aktivitas Admin (Audit Log)**.
- `cloudflare-worker/worker.js`: Backend API Cloudflare Worker (tagihan QRIS, webhook HMAC, saldo, statistik WIB, checkout publik, auto-upgrade Premium, broadcast, saved e-wallet, notifikasi Telegram admin opsional, callback HMAC `X-Zeroix-Signature`, audit log admin).
- `auth-shared.js`: Modul autentikasi, role, notifikasi lonceng & banner broadcast lintas halaman.
- `styles.css`: Sistem gaya Neo-Brutalist Isometric 3D & responsif Mobile/Tablet/Desktop.
- `firebase-config.js`: URL Cloudflare Worker.
- `vercel.json`: Hosting Vercel (Clean URLs, redirect `/topup` -> `/dashboard`, security headers).

## Deploy & Konfigurasi

1. Hubungkan repository ini ke [Vercel Dashboard](https://vercel.com/new) dengan **Framework Preset: Other** (Output Directory `.`).
2. Deploy `cloudflare-worker/worker.js` di Cloudflare Workers dan pasang Secrets sesuai panduan di [cloudflare-worker/README.md](cloudflare-worker/README.md) (termasuk secret opsional `ADMIN_TELEGRAM_BOT_TOKEN` & `ADMIN_TELEGRAM_CHAT_ID` untuk notif Telegram saat ada tarikan baru).
3. Pastikan domain `idmerchant.zeroixdarkmarket.web.id` (dan `zeroix-topup.vercel.app` bila masih dipakai) terdaftar di **Firebase Console -> Authentication -> Settings -> Authorized domains**.
