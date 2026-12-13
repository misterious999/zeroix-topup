# Zeroix TopUp

Website TopUp **Game, Pulsa Reguler, dan Paket Data** berbasis HTML5, CSS3, dan JavaScript dengan tema Neo-Brutalist Isometric 3D, arsitektur multi-halaman, Firebase Realtime Database, serta Firebase Google Authentication.

## Struktur Halaman & File

- `index.html` & `app.js`: Halaman **Home** (Hero + kubus 3D interaktif, katalog kartu isometrik, alur transaksi 4 lapis, pintasan pembayaran/operator, serta ulasan & rating bintang Firebase RTDB).
- `login.html` & `login.js`: Halaman **Login** khusus akun Google (Gmail) yang menyimpan data profil login secara diam-diam dan mengarahkan kembali ke halaman TopUp.
- `topup.html` & `topup.js`: Halaman **TopUp** (khusus pengguna yang sudah login Google) berisi form pemesanan Game/Pulsa/Paket Data, deteksi operator otomatis, diskon otomatis 5% & paket eksklusif untuk **Role Premium**, kode promo simulasi (`ZEROIX5`), nota simulasi, serta riwayat transaksi per akun beserta tombol Pesan Lagi.
- `admin.html` & `admin.js`: Halaman **Administrator Utama** (khusus akun `sayasukaduid@gmail.com`) untuk menambah, melihat, mencari, dan menghapus role akun Google Premium di Firebase Realtime Database (`/premium_users`).
- `auth-shared.js`: Modul autentikasi & navigasi bersama di seluruh halaman.
- `styles.css`: Sistem gaya isometrik 3D dan tata letak responsif Mobile, Tablet, dan PC/Laptop.
- `firebase-config.js`: Konfigurasi Web App Firebase.
- `vercel.json`: Konfigurasi static hosting Vercel termasuk header `Cross-Origin-Opener-Policy: same-origin-allow-popups` untuk popup login Google.

## Deploy ke Vercel

1. Hubungkan repository ini di [Vercel Dashboard](https://vercel.com/new).
2. Pilih **Framework Preset: Other** (tanpa Build Command dan Output Directory tetap `.`).
3. Klik **Deploy**.
4. Pastikan domain `*.vercel.app` Anda sudah terdaftar di **Firebase Console -> Authentication -> Settings -> Authorized domains**.
