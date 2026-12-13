# Cloudflare Worker Zeroix Gateway (Opsi 1)

Worker ini menyimpan seluruh API Key dan Secret di sisi Cloudflare sehingga tidak ada satu pun API Key yang menempel di file frontend atau repository GitHub.

## 1. Deploy via Cloudflare Dashboard (Tanpa CLI)

1. Buka **Cloudflare Dashboard -> Workers & Pages -> Create -> Create Worker**.
2. Beri nama misalnya `zeroix-gateway-worker`, klik **Deploy**, lalu klik **Edit code**.
3. Hapus kode bawaan, salin seluruh isi [worker.js](./worker.js) dan klik **Deploy**.

## 2. Tambahkan Secret Gabungan (Cukup 1 Copy-Paste)

Masuk ke Worker Anda -> **Settings -> Variables and Secrets -> Add**:

### Cara Paling Ringkas: `ZEROIX_SECRETS_JSON` (`Type: Secret`)
Cukup buat **1 Secret** bernama `ZEROIX_SECRETS_JSON` berisi gabungan konfigurasi Firebase + JagoBayar + `allowedOrigin`:

```json
{
  "allowedOrigin": "https://zeroix-topup.vercel.app",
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

*(Opsional: jika Anda lebih suka memecah variable satuan `FIREBASE_CONFIG_JSON`, `JAGOBAYAR_KEY_TEST`, `JAGOBAYAR_KEY_LIVE`, `JAGOBAYAR_WEBHOOK_SECRET`, `QRIS_LISTENER_SECRET`, Worker juga tetap mendukung semuanya.)*

## 3. Sambungkan URL Worker ke Website

Salin URL Worker Anda (contoh: `https://zeroix-gateway-worker.subdomain.workers.dev`), lalu tempel pada `window.ZEROIX_WORKER_URL` di [../firebase-config.js](../firebase-config.js).

## 4. Pasang Webhook URL di Dashboard JagoBayar.id

Di pengaturan Project JagoBayar.id Anda, isi **Webhook URL** dengan:

`https://URL-WORKER-ANDA.workers.dev/jagobayar/webhook`

Worker memverifikasi header `X-Signature` (HMAC-SHA256 atas raw body sesuai dokumentasi JagoBayar) sebelum memperbarui invoice menjadi `PAID`.
