# Zeroix Gateway

Website Payment Gateway **QRIS Dinamis Otomatis** berbasis HTML5, CSS3, dan JavaScript dengan tema Neo-Brutalist Isometric 3D, arsitektur multi-halaman, Cloudflare Worker backend, Firebase Realtime Database, serta Firebase Google Authentication.

## Struktur Halaman & File

- `index.html` & `app.js`: Halaman **Home** (Hero + kubus 3D interaktif, modul gateway isometrik, alur QRIS 4 lapis, kanal scan QRIS e-wallet/m-banking, serta ulasan & rating bintang Firebase RTDB).
- `login.html` & `login.js`: Halaman **Login** khusus akun Google (Gmail) yang menyimpan data profil login secara diam-diam dan mengarahkan ke Dashboard Gateway.
- `dashboard.html` & `dashboard.js`: Halaman **Dashboard Merchant** (khusus pengguna yang sudah login Google) berisi pembuat tagihan QRIS dinamis, kode unik otomatis, generator QR visual, penarikan saldo E-Wallet (GoPay/DANA/ShopeePay/OVO), pengaturan API Key Bot & Callback Webhook, tarif khusus **Merchant Premium**, serta daftar & modal detail invoice.
- `statistik.html` & `statistik.js`: Halaman **Statistik Pendapatan** dengan grafik pendapatan harian, bulanan, hingga tahunan berbasis Waktu Indonesia Barat (WIB / UTC+7).
- `docs.html` & `docs.js`: Dokumentasi integrasi **Bot Node.js di Panel Pterodactyl** (WhatsApp, Telegram, Discord).
- `admin.html` & `admin.js`: Halaman **Administrator Utama** (khusus akun `sayasukaduid@gmail.com`) untuk mengelola role **Merchant Premium**, aturan biaya gateway, dan antrean penarikan merchant.
- `cloudflare-worker/worker.js`: Backend API Cloudflare Worker (auth, pesanan QRIS, webhook HMAC, saldo, statistik WIB, dan penarikan).
- `auth-shared.js`: Modul autentikasi & manajemen role bersama di seluruh halaman.
- `styles.css`: Sistem gaya isometrik 3D dan tata letak responsif Mobile, Tablet, dan PC/Laptop.
- `firebase-config.js`: Konfigurasi URL Cloudflare Worker.
- `vercel.json`: Konfigurasi hosting Vercel (Clean URLs, redirect `/topup` -> `/dashboard`, security headers & COOP `same-origin-allow-popups`).

## Deploy & Konfigurasi

1. Hubungkan repository ini ke [Vercel Dashboard](https://vercel.com/new) dengan **Framework Preset: Other** (Output Directory `.`).
2. Deploy `cloudflare-worker/worker.js` di Cloudflare Workers dan pasang Secrets sesuai panduan di `cloudflare-worker/README.md`.
3. Pastikan domain `*.vercel.app` Anda terdaftar di **Firebase Console -> Authentication -> Settings -> Authorized domains**.
