# Cloudflare Worker Zeroix Gateway (Opsi 1)

Worker ini menyimpan seluruh API Key dan Secret di sisi Cloudflare sehingga tidak ada satu pun API Key yang menempel di file frontend atau repository GitHub.

## 1. Deploy via Cloudflare Dashboard (Tanpa CLI)

1. Buka **Cloudflare Dashboard -> Workers & Pages -> Create -> Create Worker**.
2. Beri nama misalnya `zeroix-gateway-worker`, klik **Deploy**, lalu klik **Edit code**.
3. Hapus kode bawaan, salin seluruh isi [worker.js](./worker.js) dan klik **Deploy**.

## 2. Tambahkan Environment Variables & Secrets

Masuk ke Worker Anda -> **Settings -> Variables and Secrets -> Add**:

### A. Konfigurasi Firebase Web App (Type: Text / Variable)
- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_DATABASE_URL`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_STORAGE_BUCKET`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_APP_ID`
- `FIREBASE_MEASUREMENT_ID`

### B. Pengaturan CORS & Mode (Type: Text / Variable)
- `ALLOWED_ORIGIN`: domain website Anda, misal `https://zeroix-topup.vercel.app` (pisahkan koma jika ada beberapa).
- `JAGOBAYAR_MODE`: isi `test` untuk Sandbox atau `live` untuk Produksi.
- `JAGOBAYAR_OPEN_LIVE`: isi `false` (hanya Admin Utama & Merchant Premium aktif yang bisa memicu order Live).

### C. Kunci Rahasia (Type: Secret)
- `JAGOBAYAR_KEY_TEST`: API Key Sandbox (`byr_test_...`).
- `JAGOBAYAR_KEY_LIVE`: API Key Live (`byr_live_...`).
- `JAGOBAYAR_WEBHOOK_SECRET`: Secret Key Webhook dari dashboard project JagoBayar (`whsec_...`).
- `FIREBASE_SERVICE_ACCOUNT_JSON`: Buka **Firebase Console -> Project Settings (ikon gerigi) -> Service accounts -> Generate new private key**, lalu salin seluruh isi file `.json` yang terunduh (pengganti resmi fitur *Database secrets* lama yang sudah dihapus oleh Google).
- `QRIS_LISTENER_SECRET`: *(Opsional)* Secret bebas jika Anda juga memakai aplikasi QRIS Listener Android pribadi ke `/qris-webhook`.

## 3. Sambungkan URL Worker ke Website

Salin URL Worker Anda (contoh: `https://zeroix-gateway-worker.subdomain.workers.dev`), lalu tempel pada `window.ZEROIX_WORKER_URL` di [../firebase-config.js](../firebase-config.js).

## 4. Pasang Webhook URL di Dashboard JagoBayar.id

Di pengaturan Project JagoBayar.id Anda, isi **Webhook URL** dengan:

`https://URL-WORKER-ANDA.workers.dev/jagobayar/webhook`

Worker memverifikasi header `X-Signature` (HMAC-SHA256 atas raw body sesuai dokumentasi JagoBayar) sebelum memperbarui invoice menjadi `PAID`.
