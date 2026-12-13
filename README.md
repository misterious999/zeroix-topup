# Zeroix Gateway

Website Payment Gateway **QRIS Statis ke Dinamis + QRIS Notification Listener** berbasis HTML5, CSS3, dan JavaScript dengan tema Neo-Brutalist Isometric 3D, arsitektur multi-halaman, Vercel Serverless Endpoint, Firebase Realtime Database, serta Firebase Google Authentication.

## Struktur Halaman & File

- `index.html` & `app.js`: Halaman **Home** (Hero + kubus 3D interaktif, 6 fitur gateway isometrik, arsitektur alur QRIS Statis + Listener 4 lapis, kanal scan QRIS e-wallet/m-banking, serta ulasan & rating bintang Firebase RTDB).
- `login.html` & `login.js`: Halaman **Login** khusus akun Google (Gmail) yang menyimpan data profil login secara diam-diam dan mengarahkan ke Dashboard Gateway.
- `dashboard.html` & `dashboard.js`: Halaman **Dashboard Merchant** (khusus pengguna yang sudah login Google) berisi konverter EMVCo **QRIS Statis -> QRIS Dinamis** (Tag `01` menjadi `12`, nominal Tag `54`, hitung ulang CRC16 Tag `63`), kode unik 3 digit otomatis, generator QR visual, simulator & sinkronisasi **QRIS Listener**, pengaturan API Key / Callback Webhook, tarif khusus **Merchant Premium** (`Rp0` biaya layanan vs `Rp1.000` Reguler & kuota PENDING tanpa batas), serta daftar & modal detail invoice.
- `api/qris-webhook.js`: Endpoint **Vercel Serverless Function** (`POST /api/qris-webhook`) untuk menerima notifikasi nominal masuk dari aplikasi Android QRIS Listener dan mencocokkan invoice `PENDING` di Firebase Realtime Database (`/qris_invoices/{uid}`) menjadi `PAID`.
- `admin.html` & `admin.js`: Halaman **Administrator Utama** (khusus akun `sayasukaduid@gmail.com`) untuk menambah, melihat, mencari, memperpanjang timer hari, dan menghapus role akun **Merchant Premium** di Firebase Realtime Database (`/premium_users`).
- `auth-shared.js`: Modul autentikasi & manajemen role bersama di seluruh halaman.
- `styles.css`: Sistem gaya isometrik 3D dan tata letak responsif Mobile, Tablet, dan PC/Laptop.
- `firebase-config.js`: Konfigurasi Web App Firebase.
- `vercel.json`: Konfigurasi hosting Vercel (Clean URLs, redirect `/topup` -> `/dashboard`, security headers & COOP `same-origin-allow-popups`).

## Deploy & Konfigurasi Vercel + Listener

1. Hubungkan repository ini di [Vercel Dashboard](https://vercel.com/new) dengan **Framework Preset: Other** (Output Directory `.`).
2. Tambahkan Environment Variable di Vercel (**Project -> Settings -> Environment Variables**):
   - `QRIS_LISTENER_SECRET`: secret bebas yang sama dengan konfigurasi aplikasi/HTTP forwarder QRIS Listener Android Anda.
   - `FIREBASE_RTDB_SECRET` *(opsional)*: Database Secret / Legacy token jika `/qris_invoices` diproteksi rules ketat agar Serverless Webhook bisa membaca & memperbarui status `PAID`.
3. Pastikan domain `*.vercel.app` Anda terdaftar di **Firebase Console -> Authentication -> Settings -> Authorized domains**.
