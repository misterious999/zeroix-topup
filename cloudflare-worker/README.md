# Cloudflare Worker ZeroixID Merchant (Opsi 1)

Worker ini menyimpan seluruh API Key dan Secret di sisi Cloudflare sehingga tidak ada satu pun API Key yang menempel di file frontend atau repository GitHub.

## 1. Deploy via Cloudflare Dashboard (Tanpa CLI)

1. Buka **Cloudflare Dashboard -> Workers & Pages -> Create -> Create Worker**.
2. Beri nama misalnya `zeroix-gateway-worker`, klik **Deploy**, lalu klik **Edit code**.
3. Hapus kode bawaan, salin seluruh isi [worker.js](./worker.js) dan klik **Deploy**.

## 2. Tambahkan Secret Gabungan (Cukup 1 Copy-Paste)

Masuk ke Worker Anda -> **Settings -> Variables and Secrets -> Add**:

### Cara "Tempelkan beberapa sekaligus" (Format `KEY=nilai` per baris di App/HP)
Jika memakai mode **Tempelkan beberapa sekaligus (`KEY=nilai` per baris)**, pastikan tiap entri hanya **1 baris** (tanpa enter di dalam nilai) dengan pola:
- `FIREBASE_CONFIG_JSON={"apiKey":...}` *(1 baris)*
- `ALLOWED_ORIGIN=https://idmerchant.zeroixdarkmarket.web.id`
- `JAGOBAYAR_MODE=test`
- `JAGOBAYAR_OPEN_LIVE=false`
- Untuk Service Account RTDB (pilih salah satu agar 1 baris):
  - `FIREBASE_CLIENT_EMAIL=...` dan `FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n`
  - atau `FIREBASE_SERVICE_ACCOUNT_JSON={...}` *(harus 1 baris tanpa enter)*
  - atau `FIREBASE_SERVICE_ACCOUNT_B64=...` *(hasil Base64 file `.json`)*

### Cara Lain: 1 Secret Gabungan `ZEROIX_SECRETS_JSON` (`Type: Secret`)
Cukup buat **1 Secret** bernama `ZEROIX_SECRETS_JSON` berisi gabungan konfigurasi Firebase + JagoBayar + `allowedOrigin`:

```json
{
  "allowedOrigin": "https://idmerchant.zeroixdarkmarket.web.id",
  "jagobayarMode": "test",
  "jagobayarOpenLive": false,
  "keyTest": "byr_test_...",
  "keyLive": "byr_live_...",
  "webhookSecret": "whsec_...",
  "firebase": {
    "apiKey": "...",
    "authDomain": "...",
    "databaseURL": "https://...firebasedatabase.app",
    "projectId": "...",
    "storageBucket": "...",
    "messagingSenderId": "...",
    "appId": "...",
    "measurementId": "..."
  }
}
```

### Secret Admin RTDB (`FIREBASE_SERVICE_ACCOUNT_JSON`, `Type: Secret`)
- Buka **Firebase Console -> Project Settings (ikon gerigi) -> Service accounts -> Generate new private key**.
- Salin isi file `.json` yang terunduh ke Secret bernama `FIREBASE_SERVICE_ACCOUNT_JSON` (atau masukkan di field `"firebaseServiceAccount"` di dalam `ZEROIX_SECRETS_JSON`, selama total panjang Secret di bawah batas `5 KB` Cloudflare Worker).

*(Opsional: jika Anda lebih suka memecah variable satuan `FIREBASE_CONFIG_JSON`, `JAGOBAYAR_KEY_TEST`, `JAGOBAYAR_KEY_LIVE`, `JAGOBAYAR_WEBHOOK_SECRET`, Worker juga tetap mendukung semuanya. Untuk notifikasi Telegram Admin saat ada tarikan baru, tambahkan `ADMIN_TELEGRAM_BOT_TOKEN` & `ADMIN_TELEGRAM_CHAT_ID`.)*

### 2b. Kunci Firebase Realtime Database Rules (`database.rules.json`)

Semua baca/tulis database sensitif (`users`, `premium_users`, `qris_invoices`, `merchant_live_earnings`, `withdrawals`, `bot_api_keys`, `gateway_settings`, `admin_audit_logs`, `comments`) kini diproses eksklusif melalui **Cloudflare Worker** menggunakan `FIREBASE_SERVICE_ACCOUNT_JSON`.

1. Buka **Firebase Console -> Realtime Database -> Rules**.
2. Salin seluruh isi [../database.rules.json](../database.rules.json) (`".read": false, ".write": false`) lalu klik **Publish**.
3. Pastikan **`ALLOWED_ORIGIN`** di Cloudflare Worker disetel ke domain produksi persis (misal `https://idmerchant.zeroixdarkmarket.web.id`, atau pisahkan koma bila masih melayani `https://zeroix-topup.vercel.app`) — **hindari** wildcard `https://*.vercel.app` di produksi.

## 3. Sambungkan URL Worker ke Website

Salin URL Worker Anda (contoh: `https://zeroix-gateway-worker.subdomain.workers.dev`), lalu tempel pada `window.ZEROIX_WORKER_URL` di [../firebase-config.js](../firebase-config.js).

## 4. Pasang Webhook URL di Dashboard JagoBayar.id

Di pengaturan Project JagoBayar.id Anda, isi **Webhook URL** dengan:

`https://URL-WORKER-ANDA.workers.dev/jagobayar/webhook`

Worker memverifikasi header `X-Signature` (HMAC-SHA256 atas raw body sesuai dokumentasi JagoBayar) sebelum memperbarui invoice menjadi `PAID`.
