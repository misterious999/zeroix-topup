(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  const workerBase = (authApi && typeof authApi.getWorkerUrl === 'function' ? authApi.getWorkerUrl() : '') ||
    'https://websitetopup.benak211.workers.dev';
  const siteBase = (window.location.origin && window.location.origin !== 'null')
    ? window.location.origin
    : 'https://zeroix-topup.vercel.app';

  const envBlock = document.getElementById('docs-env-block');
  const copyEnvBtn = document.getElementById('docs-copy-env-btn');
  const modLabel = document.getElementById('docs-mod-label');
  const modBlock = document.getElementById('docs-mod-block');
  const copyModBtn = document.getElementById('docs-copy-mod-btn');
  const modTabs = document.querySelectorAll('[data-mod-tab]');

  const baseUrlInput = document.getElementById('docs-base-url-input');
  const copyBaseBtn = document.getElementById('docs-copy-base-btn');
  const resCreateBlock = document.getElementById('docs-res-create');

  const codeCreate = document.getElementById('docs-code-create');
  const codeWait = document.getElementById('docs-code-wait');
  const codeCancel = document.getElementById('docs-code-cancel');
  const codeWithdraw = document.getElementById('docs-code-withdraw');
  const codeWebhook = document.getElementById('docs-code-webhook');
  const codeWebhookPhp = document.getElementById('docs-code-webhook-php');
  const codeWebhookPayloads = document.getElementById('docs-code-webhook-payloads');

  const whTabs = document.querySelectorAll('[data-wh-tab]');
  const whPanels = {
    node: document.getElementById('docs-wh-panel-node'),
    php: document.getElementById('docs-wh-panel-php')
  };

  const featTabs = document.querySelectorAll('[data-docs-tab]');
  const featPanels = {
    create: document.getElementById('docs-panel-create'),
    wait: document.getElementById('docs-panel-wait'),
    cancel: document.getElementById('docs-panel-cancel'),
    withdraw: document.getElementById('docs-panel-withdraw')
  };

  async function copyText(text, btn) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = 'Tersalin!';
        window.setTimeout(() => { btn.textContent = prev; }, 1200);
      }
    } catch {
      // Abaikan jika izin clipboard dibatasi browser
    }
  }

  function renderEnvExample(apiKeyPlaceholder) {
    if (!envBlock) return;
    const safeKey = apiKeyPlaceholder && apiKeyPlaceholder.startsWith('zix_bot_')
      ? apiKeyPlaceholder
      : 'zix_bot_tempel_api_key_dari_dasbor';
    envBlock.textContent = [
      `ZEROIX_GATEWAY_URL=${workerBase}`,
      `ZEROIX_API_KEY=${safeKey}`,
      'ZEROIX_MODE=live'
    ].join('\n');
  }

  function buildConnectorSource(kind) {
    const core = `const BASE_URL = (process.env.ZEROIX_GATEWAY_URL || '${workerBase}').replace(/\\/+$/, '');
const API_KEY = process.env.ZEROIX_API_KEY || '';
const MODE = process.env.ZEROIX_MODE || 'live';
const CHECKOUT_BASE = '${siteBase}/pay.html';

async function request(path, options = {}) {
  const res = await fetch(\`\${BASE_URL}\${path}\`, {
    method: options.method || 'GET',
    headers: {
      'X-API-Key': API_KEY,
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || \`Zeroix HTTP \${res.status}\`);
  }
  return data;
}

// 1. Buat tagihan QRIS baru + link pembayaran siap kirim
async function buatTagihan({ amount, referenceId, description, customerName, mode = MODE }) {
  const data = await request('/gateway/orders', {
    method: 'POST',
    body: {
      amount: Number(amount),
      reference_id: referenceId || \`ORD-\${Date.now()}\`,
      description: description || 'Pembayaran Pesanan',
      customer_name: customerName || 'Pembeli',
      mode
    }
  });
  const invoice = data.invoice;
  const targetId = invoice.gatewayOrderId || invoice.id;
  return {
    invoice,
    payUrl: \`\${CHECKOUT_BASE}?id=\${encodeURIComponent(targetId)}\`
  };
}

// 2. Cek status satu tagihan (PENDING / PAID / EXPIRED / CANCELLED)
async function cekStatus(gatewayOrderId, mode = MODE) {
  const data = await request(\`/gateway/orders/\${encodeURIComponent(gatewayOrderId)}?mode=\${mode}\`);
  return { status: data.invoice.status, invoice: data.invoice };
}

// 3. Tunggu otomatis sampai Lunas (cocok untuk bot tanpa domain/webhook)
async function tungguLunas(gatewayOrderId, { intervalMs = 4000, maxChecks = 90, onStatus } = {}) {
  for (let i = 0; i < maxChecks; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    const hasil = await cekStatus(gatewayOrderId);
    if (onStatus) onStatus(hasil.status, hasil.invoice);
    if (hasil.status === 'PAID' || hasil.status === 'EXPIRED' || hasil.status === 'CANCELLED') {
      return hasil;
    }
  }
  return { status: 'TIMEOUT', invoice: null };
}

// 4. Batalkan tagihan yang masih Menunggu Bayar
async function batalkanTagihan(gatewayOrderId, mode = MODE) {
  const data = await request(\`/gateway/orders/\${encodeURIComponent(gatewayOrderId)}/cancel\`, {
    method: 'POST',
    body: { mode }
  });
  return data.invoice;
}

// 5. Cek saldo tersedia & riwayat tarik dana
async function cekSaldo() {
  return await request('/gateway/withdrawals');
}

// 6. Ajukan tarik dana ke GoPay / DANA / ShopeePay / OVO
async function ajukanPenarikan({ ewallet, accountNumber, accountName, amount, idempotencyKey }) {
  return await request('/gateway/withdrawals', {
    method: 'POST',
    body: { ewallet, accountNumber, accountName, amount: Number(amount), idempotencyKey }
  });
}`;

    if (kind === 'cjs') {
      return `${core}\n\nmodule.exports = { buatTagihan, cekStatus, tungguLunas, batalkanTagihan, cekSaldo, ajukanPenarikan };`;
    }
    return `${core}\n\nexport { buatTagihan, cekStatus, tungguLunas, batalkanTagihan, cekSaldo, ajukanPenarikan };`;
  }

  function switchModTab(kind) {
    const valid = kind === 'cjs' ? 'cjs' : 'esm';
    modTabs.forEach((btn) => {
      const active = btn.dataset.modTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (modBlock) modBlock.textContent = buildConnectorSource(valid);
    if (modLabel) {
      modLabel.innerHTML = valid === 'cjs'
        ? 'Simpan sebagai <code>zeroix.js</code> (format CommonJS / <code>require</code>)'
        : 'Simpan sebagai <code>zeroix.js</code> (format ESM / <code>import</code>)';
    }
  }

  function switchWhTab(kind) {
    const valid = kind === 'php' ? 'php' : 'node';
    whTabs.forEach((btn) => {
      const active = btn.dataset.whTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    Object.entries(whPanels).forEach(([panelKey, el]) => {
      if (el) el.hidden = panelKey !== valid;
    });
  }

  function switchFeatTab(key) {
    const valid = ['create', 'wait', 'cancel', 'withdraw'].includes(key) ? key : 'create';
    featTabs.forEach((btn) => {
      const active = btn.dataset.docsTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    Object.entries(featPanels).forEach(([panelKey, el]) => {
      if (el) el.hidden = panelKey !== valid;
    });
  }

  if (baseUrlInput) baseUrlInput.value = workerBase;

  if (resCreateBlock) {
    resCreateBlock.textContent = JSON.stringify({
      ok: true,
      mode: 'live',
      invoice: {
        id: 'ORD-101',
        gatewayOrderId: 'ord_abc123',
        baseAmount: 15000,
        fee: 1000,
        uniqueCode: 37,
        totalAmount: 16037,
        dynamicQris: '000201010212...',
        status: 'PENDING',
        expiresAt: 1765645500000
      }
    }, null, 2);
  }

  if (codeCreate) {
    codeCreate.textContent = `import { buatTagihan } from './zeroix.js';
// (jika pakai CommonJS: const { buatTagihan } = require('./zeroix');)

const { invoice, payUrl } = await buatTagihan({
  amount: 25000,
  referenceId: 'ORDER-TOKO-01',
  description: 'Topup 100 Diamond',
  customerName: 'Budi'
});

// Kirim Link Bayar langsung ke pembeli (tanpa perlu paket gambar QR):
console.log('Total Bayar:', invoice.totalAmount);
console.log('Link Pembayaran:', payUrl);

// Atau ubah invoice.dynamicQris ke PNG memakai paket "qrcode":
// const qrBuffer = await QRCode.toBuffer(invoice.dynamicQris, { width: 420 });`;
  }

  if (codeWait) {
    codeWait.textContent = `import { tungguLunas } from './zeroix.js';

// Panggil tepat setelah bot mengirim Link Bayar / gambar QRIS ke pembeli:
const hasil = await tungguLunas(invoice.gatewayOrderId, {
  intervalMs: 4000, // cek tiap 4 detik
  maxChecks: 90     // berhenti setelah ~6 menit
});

if (hasil.status === 'PAID') {
  // Jalankan fungsi kirim produk / update database toko Anda di sini:
  await kirimProdukKePembeli(invoice.id);
} else {
  // EXPIRED, CANCELLED, atau TIMEOUT
  console.log('Tagihan berakhir dengan status:', hasil.status);
}`;
  }

  if (codeCancel) {
    codeCancel.textContent = `import { batalkanTagihan } from './zeroix.js';

// Saat pembeli mengetik perintah batal / menutup transaksi:
const inv = await batalkanTagihan(gatewayOrderId);
console.log('Status terbaru:', inv.status); // CANCELLED`;
  }

  if (codeWithdraw) {
    codeWithdraw.textContent = `import { cekSaldo, ajukanPenarikan } from './zeroix.js';

// 1. Cek saldo tersedia milik akun Zeroix Anda:
const { summary } = await cekSaldo();
console.log('Saldo Tersedia:', summary.availableBalance);

// 2. Ajukan penarikan dana (minimal Rp10.000, diproses tiap 20.00 WIB):
const res = await ajukanPenarikan({
  ewallet: 'DANA', // GOPAY | DANA | SHOPEEPAY | OVO
  accountNumber: '081234567890',
  accountName: 'Nama Pemilik E-Wallet',
  amount: 50000,
  idempotencyKey: 'wd-admin-' + Date.now()
});
console.log('Pengajuan terkirim:', res.withdrawal.id);`;
  }

  if (codeWebhook) {
    codeWebhook.textContent = `import crypto from 'node:crypto';
import express from 'express';

// Pasang route POST sebelum middleware express.json() global agar raw body tetap utuh:
app.post('/zeroix-callback', express.raw({ type: 'application/json' }), async (req, res) => {
  const secret = process.env.ZEROIX_CALLBACK_SECRET || '';
  const sig = req.get('X-Zeroix-Signature') || '';

  if (secret) {
    const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ ok: false, error: 'Signature tidak valid' });
    }
  }

  const data = JSON.parse(req.body.toString('utf8'));
  if (data.event === 'callback.test') {
    return res.status(200).json({ ok: true, message: 'Pong dari server bot!' });
  }
  if (data.event === 'invoice.paid') {
    // Pastikan invoiceId belum pernah diproses sebelumnya (idempoten)
    await kirimProdukKePembeli(data.invoiceId, data.totalAmount);
  }
  if (data.event === 'withdrawal.completed') {
    console.log('Tarik dana selesai ditransfer:', data.withdrawalId);
  }
  if (data.event === 'withdrawal.rejected') {
    console.log('Tarik dana ditolak:', data.withdrawalId, data.adminNote);
  }
  return res.status(200).json({ ok: true });
});`;
  }

  if (codeWebhookPhp) {
    codeWebhookPhp.textContent = `<?php
$rawBody = file_get_contents('php://input');
$secret  = getenv('ZEROIX_CALLBACK_SECRET') ?: '';
$sig     = $_SERVER['HTTP_X_ZEROIX_SIGNATURE'] ?? '';

if ($secret !== '') {
    $expected = hash_hmac('sha256', $rawBody, $secret);
    if (!hash_equals($expected, strtolower(trim($sig)))) {
        http_response_code(401);
        header('Content-Type: application/json');
        echo json_encode(['ok' => false, 'error' => 'Invalid signature']);
        exit;
    }
}

$data = json_decode($rawBody, true) ?: [];
$event = $data['event'] ?? '';

if ($event === 'invoice.paid') {
    // Tandai pesanan lunas & kirim produk otomatis
    // $data['invoiceId'], $data['totalAmount'], $data['paidAt']
} elseif ($event === 'withdrawal.completed') {
    // Penarikan selesai dikirim admin
}

http_response_code(200);
header('Content-Type: application/json');
echo json_encode(['ok' => true]);`;
  }

  if (codeWebhookPayloads) {
    codeWebhookPayloads.textContent = `// 1) Event saat pembeli LUNAS membayar QRIS:
{
  "event": "invoice.paid",
  "invoiceId": "ORDER-TOKO-01-1234",
  "gatewayOrderId": "ord_abc123",
  "totalAmount": 26037,
  "status": "PAID",
  "paidAt": 1765645200000
}

// 2) Event saat penarikan dana diproses Admin (completed / rejected):
{
  "event": "withdrawal.completed",
  "withdrawalId": "WD-123456-AB12CD",
  "ewallet": "DANA",
  "accountNumber": "081234567890",
  "amount": 50000,
  "status": "COMPLETED",
  "transferRef": "TRF-DANA-9910"
}`;
  }

  modTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchModTab(btn.dataset.modTab));
  });
  whTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchWhTab(btn.dataset.whTab));
  });
  featTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchFeatTab(btn.dataset.docsTab));
  });

  if (copyEnvBtn && envBlock) {
    copyEnvBtn.addEventListener('click', () => copyText(envBlock.textContent, copyEnvBtn));
  }
  if (copyModBtn && modBlock) {
    copyModBtn.addEventListener('click', () => copyText(modBlock.textContent, copyModBtn));
  }
  if (copyBaseBtn && baseUrlInput) {
    copyBaseBtn.addEventListener('click', () => copyText(baseUrlInput.value, copyBaseBtn));
  }
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (target) copyText(target.textContent, btn);
    });
  });

  switchModTab('esm');
  switchWhTab('node');
  switchFeatTab('create');
  renderEnvExample('');

  if (authApi && typeof authApi.subscribe === 'function') {
    authApi.subscribe((user) => {
      if (!user) {
        renderEnvExample('');
        return;
      }
      try {
        const raw = window.localStorage.getItem(`zeroix_gw_settings_${user.uid}`);
        const parsed = raw ? JSON.parse(raw) : {};
        renderEnvExample(parsed.botApiKey || '');
      } catch {
        renderEnvExample('');
      }
    });
  }
})();
