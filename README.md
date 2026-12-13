# Zeroix TopUp

Website TopUp **Game, Pulsa Reguler, dan Paket Data** berbasis HTML5, CSS3, dan JavaScript dengan tema Neo-Brutalist Isometric 3D, terintegrasi dengan Firebase Realtime Database (ulasan & rating bintang) serta Firebase Google Authentication.

## Struktur Proyek

- `index.html`: Struktur semantik halaman utama, kubus 3D, katalog produk, form TopUp simulasi, alur transaksi 4 lapis, ulasan Firebase, dan modal login Google.
- `styles.css`: Tema warna, shadow hard-offset, tata letak responsif Mobile/Tablet/PC, serta state aksesibilitas.
- `app.js`: Logika kubus 3D interaktif, pencarian & filter katalog, kalkulator/form TopUp dengan deteksi operator, integrasi Firebase RTDB (`/comments` dan `/users`), serta login Google.
- `firebase-config.js`: Konfigurasi Web App Firebase.
- `vercel.json`: Konfigurasi static hosting Vercel termasuk header `Cross-Origin-Opener-Policy: same-origin-allow-popups` untuk popup login Google.

## Deploy ke Vercel

1. Hubungkan repository ini di [Vercel Dashboard](https://vercel.com/new).
2. Pilih **Framework Preset: Other** (tanpa Build Command dan Output Directory tetap `.`).
3. Klik **Deploy**.
4. Setelah mendapat domain `https://<nama-proyek>.vercel.app`, tambahkan domain tersebut ke **Firebase Console -> Authentication -> Settings -> Authorized domains** agar login Google berjalan di produksi.
