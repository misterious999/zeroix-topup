// Cloudflare Worker Backend untuk Zeroix Gateway
// Menyimpan seluruh API key & secret di Environment Cloudflare Workers (env),
// tidak pernah menempel di repository atau file browser publik.

const JAGOBAYAR_BASE_URL = 'https://jagobayar.id';
const ADMIN_EMAIL = 'sayasukaduid@gmail.com';
const SUPPORTED_EWALLETS = ['GOPAY', 'DANA', 'SHOPEEPAY', 'OVO'];
const MIN_WITHDRAWAL_AMOUNT = 10000;
const encoder = new TextEncoder();
let cachedServiceToken = { email: '', accessToken: '', expiresAt: 0 };

function base64UrlEncodeBytes(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlEncodeJson(obj) {
  return base64UrlEncodeBytes(encoder.encode(JSON.stringify(obj)));
}

function stripOuterQuotes(val) {
  const s = String(val ?? '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function pemPkcs8ToBytes(pem) {
  const normalized = stripOuterQuotes(pem)
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getServiceAccountCredentials(env) {
  const rawB64 = stripOuterQuotes(env.FIREBASE_SERVICE_ACCOUNT_B64 || '');
  const rawJson = stripOuterQuotes(env.FIREBASE_SERVICE_ACCOUNT_JSON || '');
  const candidates = [];
  if (rawJson) candidates.push(rawJson);
  if (rawB64) {
    try {
      candidates.push(atob(rawB64.replace(/\s+/g, '')));
    } catch {
      // Abaikan jika bukan base64 valid
    }
  }
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key)
        };
      }
    } catch {
      // Coba kandidat berikutnya
    }
  }
  if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    return {
      clientEmail: stripOuterQuotes(env.FIREBASE_CLIENT_EMAIL),
      privateKey: stripOuterQuotes(env.FIREBASE_PRIVATE_KEY)
    };
  }
  return null;
}

async function getFirebaseServiceAccessToken(env) {
  const creds = getServiceAccountCredentials(env);
  if (!creds) return '';

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    cachedServiceToken.accessToken &&
    cachedServiceToken.email === creds.clientEmail &&
    nowSec < cachedServiceToken.expiresAt - 60
  ) {
    return cachedServiceToken.accessToken;
  }

  try {
    const keyBytes = pemPkcs8ToBytes(creds.privateKey);
    const cryptoKey = await crypto.subtle.importKey(
      'pkcs8',
      keyBytes,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const header = base64UrlEncodeJson({ alg: 'RS256', typ: 'JWT' });
    const payload = base64UrlEncodeJson({
      iss: creds.clientEmail,
      scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600
    });
    const unsignedJwt = `${header}.${payload}`;
    const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, encoder.encode(unsignedJwt));
    const assertion = `${unsignedJwt}.${base64UrlEncodeBytes(new Uint8Array(sigBuf))}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`
    });
    if (!tokenRes.ok) return '';
    const tokenJson = await tokenRes.json().catch(() => null);
    if (!tokenJson?.access_token) return '';

    cachedServiceToken = {
      email: creds.clientEmail,
      accessToken: tokenJson.access_token,
      expiresAt: nowSec + Number(tokenJson.expires_in || 3600)
    };
    return cachedServiceToken.accessToken;
  } catch {
    return '';
  }
}

function parseAllowedOrigins(env) {
  return stripOuterQuotes(env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function isOriginAllowed(origin, allowedList) {
  if (!origin) return false;
  return allowedList.some((pattern) => {
    if (pattern === origin) return true;
    if (pattern.startsWith('https://*.')) {
      const suffix = pattern.slice('https://*'.length); // ".vercel.app"
      return origin.startsWith('https://') && origin.endsWith(suffix);
    }
    return false;
  });
}

function resolveCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = parseAllowedOrigins(env);
  let allowOrigin = '*';

  if (allowed.length > 0 && !allowed.includes('*')) {
    allowOrigin = isOriginAllowed(origin, allowed) ? origin : allowed[0];
  } else if (origin) {
    allowOrigin = origin;
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, X-Listener-Secret',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function timingSafeEqualBytes(aBytes, bBytes) {
  if (!(aBytes instanceof Uint8Array) || !(bBytes instanceof Uint8Array)) return false;
  if (aBytes.length !== bBytes.length || aBytes.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

function hexToBytes(hexStr) {
  const clean = String(hexStr || '').trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(clean) || clean.length % 2 !== 0) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyHmacSha256Hex(rawBytes, secret, givenHex) {
  if (!secret || !givenHex) return false;
  const givenBytes = hexToBytes(givenHex);
  if (!givenBytes) return false;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', cryptoKey, rawBytes);
  return timingSafeEqualBytes(new Uint8Array(sigBuf), givenBytes);
}

function parseJsonSafe(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(stripOuterQuotes(raw));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function mergeSecretsBundle(rawEnv) {
  const bundle = parseJsonSafe(rawEnv.ZEROIX_SECRETS_JSON);
  if (!bundle) return rawEnv;

  const out = { ...rawEnv };
  const setIfMissing = (envKey, val) => {
    if (out[envKey]) return;
    if (val === undefined || val === null || val === '') return;
    out[envKey] = typeof val === 'object' ? JSON.stringify(val) : String(val);
  };

  setIfMissing('ALLOWED_ORIGIN', bundle.allowedOrigin || bundle.ALLOWED_ORIGIN);
  setIfMissing('JAGOBAYAR_MODE', bundle.jagobayarMode || bundle.JAGOBAYAR_MODE);
  setIfMissing('JAGOBAYAR_OPEN_SANDBOX', bundle.jagobayarOpenSandbox ?? bundle.JAGOBAYAR_OPEN_SANDBOX);
  setIfMissing('JAGOBAYAR_KEY_TEST', bundle.jagobayarKeyTest || bundle.keyTest || bundle.JAGOBAYAR_KEY_TEST);
  setIfMissing('JAGOBAYAR_KEY_LIVE', bundle.jagobayarKeyLive || bundle.keyLive || bundle.JAGOBAYAR_KEY_LIVE);
  setIfMissing('JAGOBAYAR_WEBHOOK_SECRET', bundle.jagobayarWebhookSecret || bundle.webhookSecret || bundle.JAGOBAYAR_WEBHOOK_SECRET);
  setIfMissing('QRIS_LISTENER_SECRET', bundle.qrisListenerSecret || bundle.QRIS_LISTENER_SECRET);
  setIfMissing('FIREBASE_CONFIG_JSON', bundle.firebase || bundle.firebaseConfig || bundle.FIREBASE_CONFIG_JSON);
  setIfMissing('FIREBASE_SERVICE_ACCOUNT_JSON', bundle.firebaseServiceAccount || bundle.serviceAccount || bundle.FIREBASE_SERVICE_ACCOUNT_JSON);
  return out;
}

function parseFirebaseConfigInput(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return {};
  const parsed = parseJsonSafe(raw);
  if (parsed) return parsed;

  const fields = [
    'apiKey', 'authDomain', 'databaseURL', 'projectId',
    'storageBucket', 'messagingSenderId', 'appId', 'measurementId'
  ];
  const out = {};
  fields.forEach((key) => {
    const re = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
    const match = raw.match(re);
    if (match) out[key] = match[1].trim();
  });
  return out;
}

function getFirebasePublicConfig(env) {
  const fromSingle = parseFirebaseConfigInput(env.FIREBASE_CONFIG_JSON);
  return {
    apiKey: stripOuterQuotes(fromSingle.apiKey || env.FIREBASE_API_KEY || ''),
    authDomain: stripOuterQuotes(fromSingle.authDomain || env.FIREBASE_AUTH_DOMAIN || ''),
    databaseURL: stripOuterQuotes(fromSingle.databaseURL || env.FIREBASE_DATABASE_URL || '').replace(/\/+$/, ''),
    projectId: stripOuterQuotes(fromSingle.projectId || env.FIREBASE_PROJECT_ID || ''),
    storageBucket: stripOuterQuotes(fromSingle.storageBucket || env.FIREBASE_STORAGE_BUCKET || ''),
    messagingSenderId: stripOuterQuotes(fromSingle.messagingSenderId || env.FIREBASE_MESSAGING_SENDER_ID || ''),
    appId: stripOuterQuotes(fromSingle.appId || env.FIREBASE_APP_ID || ''),
    measurementId: stripOuterQuotes(fromSingle.measurementId || env.FIREBASE_MEASUREMENT_ID || '')
  };
}

function hasCompleteFirebaseConfig(fb) {
  return Boolean(fb.apiKey && fb.authDomain && fb.databaseURL && fb.projectId && fb.appId);
}

function emailToKey(email) {
  const clean = String(email || '').trim().toLowerCase();
  const bytes = encoder.encode(clean);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(String(text || '')));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateBotApiKeyString() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `zix_bot_${hex}`;
}

function maskBotApiKey(rawKey) {
  const s = String(rawKey || '').trim();
  if (s.length <= 16) return s;
  return `${s.slice(0, 12)}...${s.slice(-6)}`;
}

async function verifyBotApiKey(rawKey, env) {
  const key = String(rawKey || '').trim();
  if (!/^zix_bot_[0-9a-f]{24,64}$/i.test(key)) {
    throw { status: 401, error: 'Format API Key Bot tidak valid. Gunakan key berawalan zix_bot_ dari Dashboard.' };
  }
  const hasAdminAuth = Boolean(getServiceAccountCredentials(env) || env.FIREBASE_RTDB_SECRET);
  if (!hasAdminAuth) {
    throw {
      status: 503,
      error: 'Autentikasi API Key Bot membutuhkan FIREBASE_SERVICE_ACCOUNT_JSON atau FIREBASE_RTDB_SECRET di Cloudflare Worker Secrets.'
    };
  }
  const keyHash = await sha256Hex(key);
  const res = await rtdbRequest(env, `bot_api_keys/${encodeURIComponent(keyHash)}`);
  if (!res.ok) {
    throw { status: 502, error: 'Gagal memverifikasi API Key Bot ke database Zeroix Gateway.' };
  }
  const rec = res.data;
  if (!rec || rec.active === false || !rec.uid) {
    throw { status: 401, error: 'API Key Bot tidak ditemukan atau sudah dicabut. Buat ulang key di Dashboard.' };
  }
  return {
    uid: String(rec.uid),
    email: String(rec.email || '').trim().toLowerCase(),
    idToken: '',
    authType: 'bot-api-key',
    keyPrefix: String(rec.prefix || key.slice(0, 14))
  };
}

async function verifyMerchantCaller(request, env) {
  const apiKeyHeader = String(request.headers.get('X-API-Key') || '').trim();
  if (apiKeyHeader) {
    return await verifyBotApiKey(apiKeyHeader, env);
  }
  const authHeader = String(request.headers.get('Authorization') || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : '';
  if (token.startsWith('zix_bot_')) {
    return await verifyBotApiKey(token, env);
  }
  return await verifyFirebaseCaller(request, env);
}

async function verifyFirebaseCaller(request, env) {
  const fb = getFirebasePublicConfig(env);
  if (!fb.apiKey) {
    throw { status: 503, error: 'FIREBASE_API_KEY belum dikonfigurasi di Cloudflare Worker.' };
  }
  const authHeader = request.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match ? match[1].trim() : '';
  if (!idToken) {
    throw { status: 401, error: 'Token login Google diperlukan.' };
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );
  if (!res.ok) {
    throw { status: 401, error: 'Sesi Google tidak valid atau kedaluwarsa.' };
  }
  const data = await res.json();
  const user = data?.users?.[0];
  if (!user || !user.localId) {
    throw { status: 401, error: 'Akun Google tidak ditemukan.' };
  }
  return {
    uid: user.localId,
    email: String(user.email || '').trim().toLowerCase(),
    idToken
  };
}

async function getRtdbAuthQuery(env, fallbackIdToken = '') {
  const oauthToken = await getFirebaseServiceAccessToken(env);
  if (oauthToken) {
    return `?access_token=${encodeURIComponent(oauthToken)}`;
  }
  const legacyOrUserToken = String(env.FIREBASE_RTDB_SECRET || fallbackIdToken || '').trim();
  return legacyOrUserToken ? `?auth=${encodeURIComponent(legacyOrUserToken)}` : '';
}

async function rtdbRequest(env, path, options = {}, fallbackIdToken = '') {
  const fb = getFirebasePublicConfig(env);
  if (!fb.databaseURL) return { ok: false, status: 503, data: null };
  const cleanPath = String(path || '').replace(/^\/+/, '');
  const authQ = await getRtdbAuthQuery(env, fallbackIdToken);
  const url = `${fb.databaseURL}/${cleanPath}.json${authQ}`;
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

async function isCallerPremiumOrAdmin(caller, env) {
  if (!caller || !caller.email) return false;
  if (caller.email === ADMIN_EMAIL) return true;
  const key = emailToKey(caller.email);
  const res = await rtdbRequest(env, `premium_users/${encodeURIComponent(key)}`, {}, caller.idToken);
  if (!res.ok || !res.data) return false;
  if (String(res.data.email || '').trim().toLowerCase() !== caller.email) return false;
  const exp = res.data.expiresAt ? Number(res.data.expiresAt) : null;
  return !exp || Date.now() <= exp;
}

async function computeGatewayFeeFromSettings(caller, baseAmount, env) {
  const res = await rtdbRequest(env, 'gateway_settings', {}, caller?.idToken || '');
  if (!res.ok || !res.data || typeof res.data !== 'object') {
    return { fee: 0, expiryMinutes: null };
  }
  const s = res.data;
  const isPrem = await isCallerPremiumOrAdmin(caller, env);
  const feeType = isPrem ? s.premiumFeeType : s.regularFeeType;
  const feeVal = Math.max(0, Number(isPrem ? s.premiumFeeValue : s.regularFeeValue) || 0);
  const fee = feeType === 'percent'
    ? Math.round((baseAmount * feeVal) / 100)
    : Math.round(feeVal);
  const expiryMinutes = s.invoiceExpiryMinutes
    ? Math.min(1440, Math.max(1, parseInt(s.invoiceExpiryMinutes, 10) || 15))
    : null;
  return { fee, expiryMinutes };
}

async function computeMerchantBalanceAndWithdrawals(uid, env, fallbackIdToken = '') {
  const [invRes, wdRes] = await Promise.all([
    rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}`, {}, fallbackIdToken),
    rtdbRequest(env, `withdrawals/${encodeURIComponent(uid)}`, {}, fallbackIdToken)
  ]);

  const invoicesMap = (invRes.ok && invRes.data && typeof invRes.data === 'object') ? invRes.data : {};
  let totalLivePaidNet = 0;
  let totalSandboxPaid = 0;

  Object.values(invoicesMap).forEach((inv) => {
    if (!inv || inv.status !== 'PAID') return;
    const netAmt = Math.max(
      0,
      Number(
        inv.baseAmount !== undefined && inv.baseAmount !== null
          ? inv.baseAmount
          : (Number(inv.totalAmount || 0) - Number(inv.fee || 0) - Number(inv.uniqueCode || 0))
      ) || 0
    );
    if (inv.mode === 'test') {
      totalSandboxPaid += netAmt;
    } else {
      totalLivePaidNet += netAmt;
    }
  });

  const wdMap = (wdRes.ok && wdRes.data && typeof wdRes.data === 'object') ? wdRes.data : {};
  const withdrawals = Object.values(wdMap)
    .filter((w) => w && typeof w === 'object' && w.id)
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

  let pendingWithdrawTotal = 0;
  let completedWithdrawTotal = 0;
  withdrawals.forEach((w) => {
    const amt = Math.max(0, Number(w.amount || 0));
    if (w.status === 'PENDING') pendingWithdrawTotal += amt;
    if (w.status === 'COMPLETED') completedWithdrawTotal += amt;
  });

  const availableBalance = Math.max(0, totalLivePaidNet - pendingWithdrawTotal - completedWithdrawTotal);
  return {
    summary: {
      totalLivePaidNet,
      totalSandboxPaid,
      pendingWithdrawTotal,
      completedWithdrawTotal,
      availableBalance,
      minWithdrawal: MIN_WITHDRAWAL_AMOUNT
    },
    withdrawals
  };
}

function normalizeEwalletCode(raw) {
  const clean = String(raw || '').trim().toUpperCase().replace(/[\s_-]+/g, '');
  if (clean === 'GOPAY') return 'GOPAY';
  if (clean === 'DANA') return 'DANA';
  if (clean === 'SHOPEEPAY' || clean === 'SHOPEE') return 'SHOPEEPAY';
  if (clean === 'OVO') return 'OVO';
  return '';
}

async function resolveJagoBayarKey(requestedMode, caller, env) {
  const callerCanSandbox = caller
    ? (String(env.JAGOBAYAR_OPEN_SANDBOX || '').toLowerCase() === 'true' || await isCallerPremiumOrAdmin(caller, env))
    : false;
  const envDefault = String(env.JAGOBAYAR_MODE || 'live').toLowerCase() === 'test' ? 'test' : 'live';
  let mode = requestedMode === 'live'
    ? 'live'
    : requestedMode === 'test'
      ? 'test'
      : (callerCanSandbox ? envDefault : 'live');

  if (mode === 'test') {
    if (caller && !callerCanSandbox) {
      throw {
        status: 403,
        error: 'Mode Sandbox (Test) hanya tersedia untuk akun Merchant Premium aktif atau Admin Utama. Akun biasa gunakan mode Live.'
      };
    }
    if (!env.JAGOBAYAR_KEY_TEST) {
      throw { status: 503, error: 'Gateway Key Test belum dipasang di Cloudflare Worker Secrets.' };
    }
    return { mode: 'test', apiKey: String(env.JAGOBAYAR_KEY_TEST).trim() };
  }

  if (!env.JAGOBAYAR_KEY_LIVE) {
    throw { status: 503, error: 'Gateway Key Live belum dipasang di Cloudflare Worker Secrets.' };
  }
  return { mode: 'live', apiKey: String(env.JAGOBAYAR_KEY_LIVE).trim() };
}

function mapJagoStatusToZeroix(status) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'paid') return 'PAID';
  if (s === 'expired') return 'EXPIRED';
  if (s === 'cancelled') return 'CANCELLED';
  return 'PENDING';
}

function normalizeJagoOrderToInvoice(order, existing = {}) {
  const createdMs = order.created_at ? Date.parse(order.created_at) : (existing.createdAt || Date.now());
  const expiresMs = order.expires_at ? Date.parse(order.expires_at) : (existing.expiresAt || createdMs + 15 * 60 * 1000);
  const paidMs = order.paid_at ? Date.parse(order.paid_at) : (existing.paidAt || null);
  const zeroixStatus = mapJagoStatusToZeroix(order.status);

  return {
    id: order.reference_id || existing.id || order.id,
    gatewayOrderId: order.id || existing.gatewayOrderId || '',
    provider: 'zeroix',
    mode: order.test ? 'test' : 'live',
    orderRef: order.description || order.reference_id || existing.orderRef || 'Tagihan Zeroix',
    channel: order.pay_method ? `Zeroix QRIS (${String(order.pay_method).toUpperCase()})` : (existing.channel || 'Zeroix QRIS'),
    baseAmount: Number(existing.baseAmount ?? order.amount ?? 0),
    fee: Number(existing.fee ?? 0),
    uniqueCode: Number(order.unique_code ?? existing.uniqueCode ?? 0),
    totalAmount: Number(order.total ?? existing.totalAmount ?? 0),
    dynamicQris: order.qris_string || '',
    transactionId: order.transaction_id || existing.transactionId || '',
    issuer: order.issuer || existing.issuer || '',
    paidBy: order.paid_by || existing.paidBy || '',
    paidByListener: zeroixStatus === 'PAID'
      ? `Zeroix Gateway (${order.paid_by || 'otomatis'}${order.issuer ? ` · ${order.issuer}` : ''})`
      : (existing.paidByListener || ''),
    status: zeroixStatus,
    createdAt: Number.isNaN(createdMs) ? Date.now() : createdMs,
    expiresAt: Number.isNaN(expiresMs) ? Date.now() + 900000 : expiresMs,
    paidAt: paidMs && !Number.isNaN(paidMs) ? paidMs : null
  };
}

async function handleJagoBayarWebhook(request, env, corsHeaders, ctx) {
  const secret = String(env.JAGOBAYAR_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    return jsonResponse({ ok: false, error: 'Webhook secret belum dikonfigurasi di Worker.' }, 503, corsHeaders);
  }

  const rawBytes = new Uint8Array(await request.arrayBuffer());
  const givenSig = request.headers.get('X-Signature') || request.headers.get('x-signature') || '';
  const validSig = await verifyHmacSha256Hex(rawBytes, secret, givenSig);
  if (!validSig) {
    return jsonResponse({ ok: false, error: 'Invalid signature' }, 401, corsHeaders);
  }

  let payload = null;
  try {
    payload = JSON.parse(new TextDecoder().decode(rawBytes));
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400, corsHeaders);
  }

  const event = String(payload?.event || '');
  const data = payload?.data;

  // Event 'test' atau tanpa objek order -> balas 200 & abaikan (Dokumentasi Sec. 12)
  if (event === 'test' || !data || !data.id) {
    return jsonResponse({ ok: true, ignored: true, event }, 200, corsHeaders);
  }

  const eventKey = `${data.id}_${event}`.replace(/[.#$/[\]]/g, '_');
  const seenRes = await rtdbRequest(env, `qris_webhook_events/${encodeURIComponent(eventKey)}`);
  if (seenRes.ok && seenRes.data) {
    return jsonResponse({ ok: true, duplicate: true }, 200, corsHeaders);
  }

  let uid = String(data.metadata?.merchantUid || '').trim();
  let invoiceKey = String(data.metadata?.invoiceKey || data.reference_id || data.id).trim();

  if (!uid) {
    const idxRes = await rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(data.id)}`);
    if (idxRes.ok && idxRes.data) {
      uid = idxRes.data.uid || '';
      invoiceKey = idxRes.data.invoiceKey || invoiceKey;
    }
  }

  if (uid && invoiceKey) {
    const curRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(invoiceKey)}`);
    const existing = (curRes.ok && curRes.data) ? curRes.data : {};
    const mapped = normalizeJagoOrderToInvoice(data, existing);
    await rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(invoiceKey)}`, {
      method: 'PUT',
      body: mapped
    });

    if (mapped.status === 'PAID') {
      const profileRes = await rtdbRequest(env, `merchant_bot_profiles/${encodeURIComponent(uid)}`);
      const cbUrl = String(profileRes?.data?.callbackUrl || '').trim();
      if (/^https?:\/\/.+/i.test(cbUrl)) {
        const forwardPromise = fetch(cbUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Zeroix-Event': 'invoice.paid' },
          body: JSON.stringify({
            event: 'invoice.paid',
            invoiceId: mapped.id,
            gatewayOrderId: mapped.gatewayOrderId,
            totalAmount: mapped.totalAmount,
            status: 'PAID',
            paidAt: mapped.paidAt
          })
        }).catch(() => {});
        if (ctx && typeof ctx.waitUntil === 'function') {
          ctx.waitUntil(forwardPromise);
        }
      }
    }
  }

  await rtdbRequest(env, `qris_webhook_events/${encodeURIComponent(eventKey)}`, {
    method: 'PUT',
    body: { event, orderId: data.id, at: Date.now() }
  });

  return jsonResponse({ ok: true, event, orderId: data.id }, 200, corsHeaders);
}

async function handleCustomQrisListener(request, env, corsHeaders) {
  const expectedSecret = String(env.QRIS_LISTENER_SECRET || '').trim();
  if (!expectedSecret) {
    return jsonResponse({ ok: false, error: 'QRIS_LISTENER_SECRET belum disetel di Cloudflare Worker.' }, 503, corsHeaders);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Payload JSON tidak valid.' }, 400, corsHeaders);
  }

  const providedSecret = String(request.headers.get('X-Listener-Secret') || body.secret || '');
  const valid = timingSafeEqualBytes(encoder.encode(providedSecret), encoder.encode(expectedSecret));
  if (!valid) {
    return jsonResponse({ ok: false, error: 'Secret listener tidak valid.' }, 401, corsHeaders);
  }

  const amount = Number(body.amount);
  const merchantUid = String(body.merchantUid || '').trim();
  const sender = String(body.sender || 'QRIS Listener').slice(0, 60);
  if (!merchantUid || Number.isNaN(amount) || amount <= 0) {
    return jsonResponse({ ok: false, error: 'Field merchantUid dan amount (> 0) wajib dikirim.' }, 400, corsHeaders);
  }

  const invRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(merchantUid)}`);
  if (!invRes.ok) {
    return jsonResponse({ ok: false, error: `Gagal membaca invoice dari Firebase (HTTP ${invRes.status}).` }, 502, corsHeaders);
  }

  const invoicesMap = invRes.data || {};
  const now = Date.now();
  const matchedEntry = Object.entries(invoicesMap).find(([, inv]) => (
    inv &&
    inv.status === 'PENDING' &&
    Number(inv.totalAmount) === amount &&
    (!inv.expiresAt || Number(inv.expiresAt) >= now)
  ));

  if (!matchedEntry) {
    return jsonResponse({
      ok: true,
      matched: false,
      amount,
      message: 'Tidak ada invoice PENDING yang cocok dengan nominal tersebut.'
    }, 200, corsHeaders);
  }

  const [invoiceKey, matchedInv] = matchedEntry;
  const paidAt = Date.now();
  const patchRes = await rtdbRequest(
    env,
    `qris_invoices/${encodeURIComponent(merchantUid)}/${encodeURIComponent(invoiceKey)}`,
    {
      method: 'PATCH',
      body: { status: 'PAID', paidAt, paidByListener: sender }
    }
  );

  if (!patchRes.ok) {
    return jsonResponse({ ok: false, error: `Gagal memperbarui status invoice (HTTP ${patchRes.status}).` }, 502, corsHeaders);
  }

  return jsonResponse({
    ok: true,
    matched: true,
    invoiceId: matchedInv.id || invoiceKey,
    amount,
    status: 'PAID',
    paidAt
  }, 200, corsHeaders);
}

export default {
  async fetch(request, rawEnv, ctx) {
    const env = mergeSecretsBundle(rawEnv);
    const corsHeaders = resolveCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
      // 1. Health Check
      if (request.method === 'GET' && (pathname === '/' || pathname === '/health')) {
        const fb = getFirebasePublicConfig(env);
        return jsonResponse({
          ok: true,
          service: 'Zeroix Gateway Cloudflare Worker',
          jagobayarMode: String(env.JAGOBAYAR_MODE || 'live').toLowerCase() === 'test' ? 'test' : 'live',
          configured: {
            firebaseConfig: hasCompleteFirebaseConfig(fb),
            rtdbAdminAuth: Boolean(getServiceAccountCredentials(env) || env.FIREBASE_RTDB_SECRET),
            botApiKeyReady: Boolean(getServiceAccountCredentials(env) || env.FIREBASE_RTDB_SECRET),
            jagobayarTest: Boolean(env.JAGOBAYAR_KEY_TEST),
            jagobayarLive: Boolean(env.JAGOBAYAR_KEY_LIVE),
            jagobayarWebhook: Boolean(env.JAGOBAYAR_WEBHOOK_SECRET),
            qrisListener: Boolean(env.QRIS_LISTENER_SECRET)
          }
        }, 200, corsHeaders);
      }

      // 2. Public Firebase Web App Config + Gateway Capabilities (tanpa expose secret)
      if (request.method === 'GET' && pathname === '/config') {
        const fb = getFirebasePublicConfig(env);
        if (!hasCompleteFirebaseConfig(fb)) {
          return jsonResponse({
            ok: false,
            error: 'Konfigurasi Firebase belum disetel di Environment Variables Cloudflare Worker.'
          }, 503, corsHeaders);
        }
        return jsonResponse({
          ok: true,
          firebase: fb,
          gateway: {
            gatewayMode: String(env.JAGOBAYAR_MODE || 'live').toLowerCase() === 'test' ? 'test' : 'live',
            sandboxAvailable: Boolean(env.JAGOBAYAR_KEY_TEST),
            liveAvailable: Boolean(env.JAGOBAYAR_KEY_LIVE),
            webhookConfigured: Boolean(env.JAGOBAYAR_WEBHOOK_SECRET),
            listenerConfigured: Boolean(env.QRIS_LISTENER_SECRET)
          }
        }, 200, corsHeaders);
      }

      // 3. Zeroix Gateway Webhook Receiver (HMAC-SHA256 Raw Body)
      if (request.method === 'POST' && (pathname === '/gateway/webhook' || pathname === '/jagobayar/webhook')) {
        return await handleJagoBayarWebhook(request, env, corsHeaders, ctx);
      }

      // 4. Custom QRIS Listener Webhook Receiver
      if (request.method === 'POST' && pathname === '/qris-webhook') {
        return await handleCustomQrisListener(request, env, corsHeaders);
      }

      // 5. Authenticated Merchant & Node.js Bot Routes (Google Firebase Token ATAU X-API-Key Bot)
      if (pathname.startsWith('/gateway/') || pathname.startsWith('/jagobayar/')) {
        const subPath = pathname.replace(/^\/(gateway|jagobayar)/, '');

        // Manajemen API Key Bot Node.js (wajib Login Google agar bot tidak bisa reset key sendiri)
        if (subPath === '/bot-key' || subPath === '/bot-key/callback') {
          const googleCaller = await verifyFirebaseCaller(request, env);
          const profilePath = `merchant_bot_profiles/${encodeURIComponent(googleCaller.uid)}`;

          if (request.method === 'GET' && subPath === '/bot-key') {
            const profRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const prof = profRes.ok && profRes.data ? profRes.data : {};
            return jsonResponse({
              ok: true,
              hasKey: Boolean(prof.active !== false && prof.maskedKey),
              profile: {
                maskedKey: prof.maskedKey || '',
                prefix: prof.prefix || '',
                label: prof.label || 'Bot Node.js Utama',
                callbackUrl: prof.callbackUrl || '',
                updatedAt: prof.updatedAt || null
              }
            }, 200, corsHeaders);
          }

          if (request.method === 'POST' && subPath === '/bot-key') {
            const body = await request.json().catch(() => ({}));
            const label = String(body.label || 'Bot Node.js Utama').trim().slice(0, 48) || 'Bot Node.js Utama';
            const prevRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const prev = prevRes.ok && prevRes.data ? prevRes.data : {};

            if (prev.keyHash) {
              await rtdbRequest(env, `bot_api_keys/${encodeURIComponent(prev.keyHash)}`, {
                method: 'DELETE'
              }, googleCaller.idToken);
            }

            const apiKey = generateBotApiKeyString();
            const keyHash = await sha256Hex(apiKey);
            const now = Date.now();
            const maskedKey = maskBotApiKey(apiKey);
            const prefix = apiKey.slice(0, 14);

            const keyRecordRes = await rtdbRequest(env, `bot_api_keys/${encodeURIComponent(keyHash)}`, {
              method: 'PUT',
              body: {
                uid: googleCaller.uid,
                email: googleCaller.email,
                prefix,
                label,
                active: true,
                createdAt: now
              }
            }, googleCaller.idToken);

            if (!keyRecordRes.ok) {
              return jsonResponse({
                ok: false,
                error: 'Gagal menyimpan API Key Bot ke Firebase. Pastikan Service Account & Rules RTDB sudah aktif.'
              }, 502, corsHeaders);
            }

            await rtdbRequest(env, profilePath, {
              method: 'PUT',
              body: {
                uid: googleCaller.uid,
                email: googleCaller.email,
                keyHash,
                prefix,
                maskedKey,
                label,
                active: true,
                callbackUrl: prev.callbackUrl || '',
                updatedAt: now
              }
            }, googleCaller.idToken);

            return jsonResponse({
              ok: true,
              apiKey,
              profile: { prefix, maskedKey, label, callbackUrl: prev.callbackUrl || '', updatedAt: now }
            }, 201, corsHeaders);
          }

          if (request.method === 'POST' && subPath === '/bot-key/callback') {
            const body = await request.json().catch(() => ({}));
            const callbackUrl = String(body.callbackUrl || '').trim().slice(0, 260);
            if (callbackUrl && !/^https?:\/\/.+/i.test(callbackUrl)) {
              return jsonResponse({ ok: false, error: 'URL callback harus diawali http:// atau https://.' }, 400, corsHeaders);
            }
            const prevRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const prev = prevRes.ok && prevRes.data ? prevRes.data : {};
            await rtdbRequest(env, profilePath, {
              method: 'PUT',
              body: {
                ...prev,
                uid: googleCaller.uid,
                email: googleCaller.email,
                callbackUrl,
                updatedAt: Date.now()
              }
            }, googleCaller.idToken);
            return jsonResponse({ ok: true, callbackUrl }, 200, corsHeaders);
          }

          if (request.method === 'DELETE' && subPath === '/bot-key') {
            const prevRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const prev = prevRes.ok && prevRes.data ? prevRes.data : {};
            if (prev.keyHash) {
              await rtdbRequest(env, `bot_api_keys/${encodeURIComponent(prev.keyHash)}`, {
                method: 'DELETE'
              }, googleCaller.idToken);
            }
            await rtdbRequest(env, profilePath, {
              method: 'PUT',
              body: {
                uid: googleCaller.uid,
                email: googleCaller.email,
                keyHash: '',
                prefix: '',
                maskedKey: '',
                label: prev.label || 'Bot Node.js Utama',
                active: false,
                callbackUrl: prev.callbackUrl || '',
                updatedAt: Date.now()
              }
            }, googleCaller.idToken);
            return jsonResponse({ ok: true, revoked: true }, 200, corsHeaders);
          }
        }

        // Administrator Utama: daftar & proses penarikan saldo merchant
        if (subPath === '/admin/withdrawals' || /^\/admin\/withdrawals\/[^/]+\/[^/]+$/.test(subPath)) {
          const googleCaller = await verifyFirebaseCaller(request, env);
          if (googleCaller.email !== ADMIN_EMAIL) {
            return jsonResponse({ ok: false, error: 'Akses ditolak. Khusus Administrator Utama.' }, 403, corsHeaders);
          }

          if (request.method === 'GET' && subPath === '/admin/withdrawals') {
            const allRes = await rtdbRequest(env, 'withdrawals', {}, googleCaller.idToken);
            if (!allRes.ok) {
              return jsonResponse({ ok: false, error: `Gagal membaca data penarikan (HTTP ${allRes.status}).` }, 502, corsHeaders);
            }
            const flattened = [];
            const rootMap = (allRes.data && typeof allRes.data === 'object') ? allRes.data : {};
            Object.entries(rootMap).forEach(([uidKey, userMap]) => {
              if (!userMap || typeof userMap !== 'object') return;
              Object.values(userMap).forEach((w) => {
                if (w && w.id) {
                  flattened.push({ ...w, uid: w.uid || uidKey });
                }
              });
            });
            flattened.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            return jsonResponse({ ok: true, withdrawals: flattened }, 200, corsHeaders);
          }

          const adminWdMatch = subPath.match(/^\/admin\/withdrawals\/([^/]+)\/([^/]+)$/);
          if (request.method === 'POST' && adminWdMatch) {
            const targetUid = decodeURIComponent(adminWdMatch[1]);
            const wdId = decodeURIComponent(adminWdMatch[2]);
            const body = await request.json().catch(() => ({}));
            const action = String(body.action || '').trim().toLowerCase();
            if (action !== 'complete' && action !== 'reject') {
              return jsonResponse({ ok: false, error: 'Aksi admin harus "complete" atau "reject".' }, 400, corsHeaders);
            }

            const wdPath = `withdrawals/${encodeURIComponent(targetUid)}/${encodeURIComponent(wdId)}`;
            const curRes = await rtdbRequest(env, wdPath, {}, googleCaller.idToken);
            if (!curRes.ok || !curRes.data) {
              return jsonResponse({ ok: false, error: 'Pengajuan penarikan tidak ditemukan.' }, 404, corsHeaders);
            }
            if (curRes.data.status !== 'PENDING') {
              return jsonResponse({ ok: false, error: `Penarikan sudah berstatus ${curRes.data.status}.` }, 409, corsHeaders);
            }

            const now = Date.now();
            const updated = {
              ...curRes.data,
              status: action === 'complete' ? 'COMPLETED' : 'REJECTED',
              transferRef: action === 'complete' ? String(body.transferRef || '').trim().slice(0, 80) : '',
              adminNote: String(body.adminNote || (action === 'complete' ? 'Transfer E-Wallet selesai diproses' : 'Pengajuan ditolak admin')).trim().slice(0, 160),
              processedAt: now,
              processedBy: googleCaller.email,
              updatedAt: now
            };
            const saveRes = await rtdbRequest(env, wdPath, { method: 'PUT', body: updated }, googleCaller.idToken);
            if (!saveRes.ok) {
              return jsonResponse({ ok: false, error: 'Gagal menyimpan pembaruan status penarikan.' }, 502, corsHeaders);
            }
            return jsonResponse({ ok: true, withdrawal: updated }, 200, corsHeaders);
          }
        }

        const caller = await verifyMerchantCaller(request, env);

        // Penarikan Saldo E-Wallet (GoPay / DANA / ShopeePay / OVO) - Merchant & Bot
        if (request.method === 'GET' && subPath === '/withdrawals') {
          const data = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken);
          return jsonResponse({ ok: true, ...data }, 200, corsHeaders);
        }

        if (request.method === 'POST' && subPath === '/withdrawals') {
          const body = await request.json().catch(() => ({}));
          const ewallet = normalizeEwalletCode(body.ewallet);
          if (!ewallet || !SUPPORTED_EWALLETS.includes(ewallet)) {
            return jsonResponse({ ok: false, error: 'Pilih E-Wallet tujuan: GoPay, DANA, ShopeePay, atau OVO.' }, 400, corsHeaders);
          }
          const rawPhone = String(body.accountNumber || body.phone || '').replace(/[^0-9]/g, '');
          if (rawPhone.length < 9 || rawPhone.length > 15 || !(rawPhone.startsWith('08') || rawPhone.startsWith('628'))) {
            return jsonResponse({ ok: false, error: 'Nomor HP E-Wallet tidak valid (contoh: 081234567890).' }, 400, corsHeaders);
          }
          const accountName = String(body.accountName || '').trim().slice(0, 60);
          if (accountName.length < 2) {
            return jsonResponse({ ok: false, error: 'Nama pemilik akun E-Wallet minimal 2 karakter.' }, 400, corsHeaders);
          }
          const amount = parseInt(body.amount, 10);
          if (Number.isNaN(amount) || amount < MIN_WITHDRAWAL_AMOUNT) {
            return jsonResponse({ ok: false, error: `Nominal penarikan minimal Rp${MIN_WITHDRAWAL_AMOUNT.toLocaleString('id-ID')}.` }, 400, corsHeaders);
          }

          const ledger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken);
          if (amount > ledger.summary.availableBalance) {
            return jsonResponse({
              ok: false,
              error: `Saldo Live tersedia (Rp${ledger.summary.availableBalance.toLocaleString('id-ID')}) tidak mencukupi untuk penarikan Rp${amount.toLocaleString('id-ID')}.`
            }, 400, corsHeaders);
          }

          const now = Date.now();
          const randSuffix = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
          const wdId = `WD-${String(now).slice(-6)}-${randSuffix}`;
          const record = {
            id: wdId,
            uid: caller.uid,
            email: caller.email,
            ewallet,
            accountNumber: rawPhone,
            accountName,
            amount,
            fee: 0,
            netAmount: amount,
            status: 'PENDING',
            transferRef: '',
            adminNote: 'Menunggu proses transfer E-Wallet dari Administrator Utama',
            createdAt: now,
            updatedAt: now,
            processedAt: null
          };

          const saveRes = await rtdbRequest(
            env,
            `withdrawals/${encodeURIComponent(caller.uid)}/${encodeURIComponent(wdId)}`,
            { method: 'PUT', body: record },
            caller.idToken
          );
          if (!saveRes.ok) {
            return jsonResponse({ ok: false, error: 'Gagal menyimpan pengajuan penarikan ke database.' }, 502, corsHeaders);
          }
          const nextSummary = {
            ...ledger.summary,
            pendingWithdrawTotal: ledger.summary.pendingWithdrawTotal + amount,
            availableBalance: Math.max(0, ledger.summary.availableBalance - amount)
          };
          return jsonResponse({ ok: true, withdrawal: record, summary: nextSummary }, 201, corsHeaders);
        }

        const wdCancelMatch = subPath.match(/^\/withdrawals\/([^/]+)\/cancel$/);
        if (request.method === 'POST' && wdCancelMatch) {
          const wdId = decodeURIComponent(wdCancelMatch[1]);
          const wdPath = `withdrawals/${encodeURIComponent(caller.uid)}/${encodeURIComponent(wdId)}`;
          const curRes = await rtdbRequest(env, wdPath, {}, caller.idToken);
          if (!curRes.ok || !curRes.data) {
            return jsonResponse({ ok: false, error: 'Data penarikan tidak ditemukan.' }, 404, corsHeaders);
          }
          if (curRes.data.status !== 'PENDING') {
            return jsonResponse({ ok: false, error: `Penarikan berstatus ${curRes.data.status} tidak bisa dibatalkan.` }, 409, corsHeaders);
          }
          const updated = {
            ...curRes.data,
            status: 'CANCELLED',
            adminNote: 'Dibatalkan oleh merchant',
            updatedAt: Date.now()
          };
          await rtdbRequest(env, wdPath, { method: 'PUT', body: updated }, caller.idToken);
          const nextLedger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken);
          return jsonResponse({ ok: true, withdrawal: updated, summary: nextLedger.summary }, 200, corsHeaders);
        }

        // GET /gateway/me?mode=test|live
        if (request.method === 'GET' && subPath === '/me') {
          const reqMode = url.searchParams.get('mode') || '';
          const { mode, apiKey } = await resolveJagoBayarKey(reqMode, caller, env);
          const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/me`, {
            method: 'GET',
            headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
          });
          const jData = await jRes.json().catch(() => ({}));
          if (!jRes.ok) {
            return jsonResponse({ ok: false, error: jData?.error || `Gateway HTTP ${jRes.status}`, code: jData?.code }, jRes.status, corsHeaders);
          }
          return jsonResponse({
            ok: true,
            mode,
            data: {
              merchant_name: jData.merchant_name || 'Zeroix Merchant',
              pay_method: jData.pay_method || 'qris',
              qris_ready: Boolean(jData.qris_ready),
              plan_active: Boolean(jData.plan_active)
            }
          }, 200, corsHeaders);
        }

        // POST /gateway/orders
        if (request.method === 'POST' && subPath === '/orders') {
          const body = await request.json().catch(() => ({}));
          const baseAmount = parseInt(body.amount, 10);
          if (Number.isNaN(baseAmount) || baseAmount < 100 || baseAmount > 9999901) {
            return jsonResponse({ ok: false, error: 'Nominal tagihan harus antara Rp100 sampai Rp9.999.901.' }, 400, corsHeaders);
          }

          const { mode, apiKey } = await resolveJagoBayarKey(body.mode, caller, env);
          const serverBilling = await computeGatewayFeeFromSettings(caller, baseAmount, env);
          const fee = serverBilling.fee;
          const chargeAmount = baseAmount + fee;
          if (chargeAmount < 100 || chargeAmount > 9999901) {
            return jsonResponse({ ok: false, error: 'Total pokok + biaya melebihi batas transaksi (Rp9.999.901).' }, 400, corsHeaders);
          }

          const safeRef = String(body.reference_id || `INV-${Date.now()}`)
            .replace(/[^a-zA-Z0-9._:#/-]/g, '-')
            .slice(0, 64);

          const payload = {
            amount: chargeAmount,
            reference_id: safeRef,
            description: String(body.description || safeRef).slice(0, 200),
            customer_name: String(body.customer_name || caller.email || 'Pembeli').slice(0, 80),
            unique_code: body.unique_code !== false,
            metadata: {
              merchantUid: caller.uid,
              merchantEmail: caller.email,
              invoiceKey: safeRef
            }
          };
          const reqExpiry = serverBilling.expiryMinutes || (body.expires_in ? Math.min(1440, Math.max(1, parseInt(body.expires_in, 10) || 15)) : null);
          if (reqExpiry) {
            payload.expires_in = reqExpiry;
          }

          const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify(payload)
          });
          const jJson = await jRes.json().catch(() => ({}));
          if (!jRes.ok || !jJson?.data) {
            return jsonResponse({
              ok: false,
              error: jJson?.error || `Gagal membuat tagihan Zeroix (HTTP ${jRes.status}).`,
              code: jJson?.code || 'gateway_error'
            }, jRes.status || 502, corsHeaders);
          }

          const invoice = normalizeJagoOrderToInvoice(jJson.data, {
            baseAmount,
            fee
          });
          const invoiceKey = invoice.id;

          await Promise.all([
            rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invoiceKey)}`, {
              method: 'PUT',
              body: invoice
            }, caller.idToken),
            rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(jJson.data.id)}`, {
              method: 'PUT',
              body: { uid: caller.uid, invoiceKey }
            }, caller.idToken)
          ]);

          return jsonResponse({ ok: true, mode, invoice }, jRes.status, corsHeaders);
        }

        // POST /gateway/orders/:id/simulate (khusus key test / sandbox)
        const simMatch = subPath.match(/^\/orders\/([^/]+)\/simulate$/);
        if (request.method === 'POST' && simMatch) {
          const orderId = decodeURIComponent(simMatch[1]);
          const { apiKey } = await resolveJagoBayarKey('test', caller, env);
          const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}/simulate`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
          });
          const jJson = await jRes.json().catch(() => ({}));
          if (!jRes.ok || !jJson?.data) {
            return jsonResponse({ ok: false, error: jJson?.error || `Gagal simulasi order (HTTP ${jRes.status}).`, code: jJson?.code }, jRes.status || 502, corsHeaders);
          }

          const invKey = jJson.data.reference_id || orderId;
          const curRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invKey)}`, {}, caller.idToken);
          const mapped = normalizeJagoOrderToInvoice(jJson.data, curRes.data || {});
          await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invKey)}`, {
            method: 'PUT',
            body: mapped
          }, caller.idToken);

          return jsonResponse({ ok: true, invoice: mapped }, 200, corsHeaders);
        }

        // POST /gateway/orders/:id/cancel
        const cancelMatch = subPath.match(/^\/orders\/([^/]+)\/cancel$/);
        if (request.method === 'POST' && cancelMatch) {
          const orderId = decodeURIComponent(cancelMatch[1]);
          const body = await request.json().catch(() => ({}));
          const { apiKey } = await resolveJagoBayarKey(body.mode, caller, env);
          const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}/cancel`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
          });
          const jJson = await jRes.json().catch(() => ({}));
          if (!jRes.ok || !jJson?.data) {
            return jsonResponse({ ok: false, error: jJson?.error || `Gagal membatalkan order (HTTP ${jRes.status}).`, code: jJson?.code }, jRes.status || 502, corsHeaders);
          }
          const invKey = jJson.data.reference_id || orderId;
          const curRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invKey)}`, {}, caller.idToken);
          const mapped = normalizeJagoOrderToInvoice(jJson.data, curRes.data || {});
          await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invKey)}`, {
            method: 'PUT',
            body: mapped
          }, caller.idToken);
          return jsonResponse({ ok: true, invoice: mapped }, 200, corsHeaders);
        }

        // GET /gateway/orders/:id?mode=test|live
        const orderMatch = subPath.match(/^\/orders\/([^/]+)$/);
        if (request.method === 'GET' && orderMatch) {
          const orderId = decodeURIComponent(orderMatch[1]);
          const reqMode = url.searchParams.get('mode') || '';
          const { apiKey } = await resolveJagoBayarKey(reqMode, caller, env);
          const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}`, {
            method: 'GET',
            headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
          });
          const jJson = await jRes.json().catch(() => ({}));
          if (!jRes.ok || !jJson?.data) {
            return jsonResponse({ ok: false, error: jJson?.error || `Gagal memeriksa order (HTTP ${jRes.status}).`, code: jJson?.code }, jRes.status || 502, corsHeaders);
          }

          const invKey = jJson.data.reference_id || orderId;
          const curRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invKey)}`, {}, caller.idToken);
          const mapped = normalizeJagoOrderToInvoice(jJson.data, curRes.data || {});
          await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invKey)}`, {
            method: 'PUT',
            body: mapped
          }, caller.idToken);

          return jsonResponse({ ok: true, invoice: mapped }, 200, corsHeaders);
        }
      }

      return jsonResponse({ ok: false, error: 'Endpoint tidak ditemukan.' }, 404, corsHeaders);
    } catch (err) {
      if (err && typeof err.status === 'number') {
        return jsonResponse({ ok: false, error: err.error || 'Permintaan ditolak.' }, err.status, corsHeaders);
      }
      return jsonResponse({ ok: false, error: 'Kesalahan internal Cloudflare Worker.' }, 500, corsHeaders);
    }
  }
};
