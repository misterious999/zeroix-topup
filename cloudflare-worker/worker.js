// Cloudflare Worker Backend untuk ZeroixID Merchant
// Menyimpan seluruh API key & secret di Environment Cloudflare Workers (env),
// tidak pernah menempel di repository atau file browser publik.

const JAGOBAYAR_BASE_URL = 'https://jagobayar.id';
const ADMIN_EMAIL = 'sayasukaduid@gmail.com';
const SUPPORTED_EWALLETS = ['GOPAY', 'DANA', 'SHOPEEPAY', 'OVO'];
const MIN_WITHDRAWAL_AMOUNT = 10000;
const MAX_UNIQUE_CODE = 99;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const WIB_MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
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
  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }
  const normalizedOrigin = parsedOrigin.origin;
  return allowedList.some((pattern) => {
    if (pattern === '*') return true;
    if (pattern === normalizedOrigin) return true;
    if (pattern.startsWith('https://*.')) {
      const suffix = pattern.slice('https://*'.length); // ".vercel.app"
      return (
        parsedOrigin.protocol === 'https:' &&
        parsedOrigin.hostname.endsWith(suffix) &&
        parsedOrigin.hostname.length > suffix.length
      );
    }
    return false;
  });
}

function isBrowserOriginRejected(request, env, pathname) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return false;
  if (pathname === '/gateway/webhook' || pathname === '/jagobayar/webhook') return false;
  const allowed = parseAllowedOrigins(env);
  if (allowed.length === 0 || allowed.includes('*')) return false;
  return !isOriginAllowed(origin, allowed);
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
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, Idempotency-Key',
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
  setIfMissing('FIREBASE_CONFIG_JSON', bundle.firebase || bundle.firebaseConfig || bundle.FIREBASE_CONFIG_JSON);
  setIfMissing('FIREBASE_SERVICE_ACCOUNT_JSON', bundle.firebaseServiceAccount || bundle.serviceAccount || bundle.FIREBASE_SERVICE_ACCOUNT_JSON);
  setIfMissing('ADMIN_TELEGRAM_BOT_TOKEN', bundle.adminTelegramBotToken || bundle.telegramBotToken || bundle.ADMIN_TELEGRAM_BOT_TOKEN);
  setIfMissing('ADMIN_TELEGRAM_CHAT_ID', bundle.adminTelegramChatId || bundle.telegramChatId || bundle.ADMIN_TELEGRAM_CHAT_ID);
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
    throw { status: 502, error: 'Gagal memverifikasi API Key Bot ke database ZeroixID Merchant.' };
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
  if (user.disabled === true) {
    throw { status: 403, error: 'Akun Google ini telah dinonaktifkan.' };
  }
  const email = String(user.email || '').trim().toLowerCase();
  if (!email) {
    throw { status: 403, error: 'Email akun Google tidak tersedia.' };
  }
  if (user.emailVerified !== true) {
    throw { status: 403, error: 'Email Google belum terverifikasi. Gunakan akun Google terverifikasi.' };
  }
  const providers = Array.isArray(user.providerUserInfo) ? user.providerUserInfo : [];
  const hasGoogleProvider = providers.some((p) => String(p?.providerId || '') === 'google.com');
  if (!hasGoogleProvider) {
    throw { status: 403, error: 'Autentikasi hanya diizinkan melalui Google Sign-In.' };
  }
  return {
    uid: String(user.localId),
    email,
    displayName: String(user.displayName || '').trim(),
    photoUrl: String(user.photoUrl || '').trim(),
    emailVerified: true,
    idToken
  };
}

async function verifyAdminCaller(request, env) {
  const googleCaller = await verifyFirebaseCaller(request, env);
  if (googleCaller.email !== ADMIN_EMAIL) {
    throw { status: 403, error: 'Akses ditolak. Khusus Administrator Utama.' };
  }
  return googleCaller;
}

async function getRtdbAuthQuery(env, fallbackIdToken = '', forceUserToken = false) {
  if (!forceUserToken) {
    const oauthToken = await getFirebaseServiceAccessToken(env);
    if (oauthToken) {
      return { query: `?access_token=${encodeURIComponent(oauthToken)}`, usedAdminAuth: true, usedOauth: true };
    }
    const legacySecret = String(env.FIREBASE_RTDB_SECRET || '').trim();
    if (legacySecret) {
      return { query: `?auth=${encodeURIComponent(legacySecret)}`, usedAdminAuth: true, usedOauth: false };
    }
  }
  const userToken = String(fallbackIdToken || '').trim();
  return {
    query: userToken ? `?auth=${encodeURIComponent(userToken)}` : '',
    usedAdminAuth: false,
    usedOauth: false
  };
}

async function executeRtdbFetch(url, options, useEtag) {
  const headers = {
    Accept: 'application/json',
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(useEtag ? { 'X-Firebase-ETag': 'true' } : {}),
    ...(options.ifMatch ? { 'If-Match': String(options.ifMatch) } : {})
  };
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return {
    ok: res.ok,
    status: res.status,
    data,
    etag: res.headers.get('ETag') || ''
  };
}

async function rtdbRequest(env, path, options = {}, fallbackIdToken = '') {
  const fb = getFirebasePublicConfig(env);
  if (!fb.databaseURL) return { ok: false, status: 503, data: null, etag: '' };
  const cleanPath = String(path || '').replace(/^\/+/, '');
  const requireAdminAuth = Boolean(options.requireAdminAuth);
  let useEtag = Boolean(options.etag);
  let auth = await getRtdbAuthQuery(env, requireAdminAuth ? '' : fallbackIdToken, false);
  if (requireAdminAuth && !auth.usedAdminAuth) {
    return {
      ok: false,
      status: 503,
      data: { error: 'FIREBASE_SERVICE_ACCOUNT_JSON atau FIREBASE_RTDB_SECRET wajib disetel untuk operasi database ini.' },
      etag: ''
    };
  }
  let result = await executeRtdbFetch(`${fb.databaseURL}/${cleanPath}.json${auth.query}`, options, useEtag);

  if (useEtag && result.status === 400) {
    useEtag = false;
    result = await executeRtdbFetch(`${fb.databaseURL}/${cleanPath}.json${auth.query}`, options, false);
  }

  if ((result.status === 401 || result.status === 403) && auth.usedAdminAuth) {
    if (auth.usedOauth) {
      cachedServiceToken = { email: '', accessToken: '', expiresAt: 0 };
    }
    if (!requireAdminAuth && fallbackIdToken) {
      auth = await getRtdbAuthQuery(env, fallbackIdToken, true);
      result = await executeRtdbFetch(`${fb.databaseURL}/${cleanPath}.json${auth.query}`, options, useEtag);
    }
  }

  return result;
}

function sanitizeRtdbKey(raw, fallback = 'item') {
  const clean = String(raw ?? '').trim().replace(/[.#$/[\]]/g, '_');
  return clean || fallback;
}

function parseStrictPositiveInt(val) {
  if (typeof val === 'number') {
    return Number.isSafeInteger(val) && val > 0 ? val : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!/^[0-9]+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num > 0 ? num : null;
  }
  return null;
}

function validateEwalletPhone(raw) {
  const digits = String(raw ?? '').replace(/[^0-9]/g, '');
  if (digits.startsWith('08') && digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  if (digits.startsWith('628') && digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return '';
}

function normalizeIdempotencyKey(raw) {
  const clean = String(raw ?? '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  return clean.length >= 4 ? clean : '';
}

async function readJsonObject(request) {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function safeDecodeUriSegment(raw) {
  try {
    return decodeURIComponent(String(raw ?? ''));
  } catch {
    return null;
  }
}

function isValidWithdrawalId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{3,64}$/.test(id);
}

function isValidRtdbSegment(seg) {
  return typeof seg === 'string' && seg.length > 0 && seg.length <= 128 && seg !== '.' && seg !== '..' && !/[.#$/[\]]/.test(seg);
}

function isPrivateOrLocalHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:') || host.startsWith('::ffff:')) {
    return true;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((o) => o > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function isRawOrEncodedIpHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host.includes(':')) return true; // IPv6 literal
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true; // IPv4 literal
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) return true; // Single integer/hex/octal IP
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)(\.(0x[0-9a-f]+|0[0-7]+|\d+)){1,3}$/i.test(host)) return true;
  return false;
}

function validateSafeCallbackUrl(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { ok: true, url: '' };
  if (trimmed.length > 260) {
    return { ok: false, error: 'URL callback maksimal 260 karakter.' };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Format URL callback tidak valid.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'URL callback wajib menggunakan HTTPS (https://) demi keamanan.' };
  }
  if (parsed.port && parsed.port !== '443') {
    return { ok: false, error: 'URL callback hanya mengizinkan port HTTPS standar (443).' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URL callback tidak boleh mengandung kredensial.' };
  }
  if (isPrivateOrLocalHost(parsed.hostname) || isRawOrEncodedIpHost(parsed.hostname)) {
    return { ok: false, error: 'URL callback harus berupa domain publik HTTPS (bukan localhost atau IP langsung).' };
  }
  return { ok: true, url: parsed.toString() };
}

function resolveInvoiceNetAmount(inv) {
  if (!inv || typeof inv !== 'object') return 0;
  const explicitBase = Number(inv.baseAmount);
  if (Number.isFinite(explicitBase) && explicitBase > 0) {
    return explicitBase;
  }
  return Math.max(
    0,
    (Number(inv.totalAmount || 0) - Number(inv.fee || 0) - Number(inv.uniqueCode || 0)) || 0
  );
}

async function recordLiveEarningIfPaid(env, uid, invoice, fallbackIdToken = '') {
  const isPaid = String(invoice?.status || '').trim().toUpperCase() === 'PAID';
  const isSandbox = String(invoice?.mode || '').trim().toLowerCase() === 'test';
  if (!uid || !invoice || !isPaid || isSandbox) {
    return;
  }
  const invoiceId = String(invoice.id || '').trim();
  if (!invoiceId) return;
  const safeKey = sanitizeRtdbKey(invoiceId);
  const netAmt = resolveInvoiceNetAmount(invoice);
  await rtdbRequest(
    env,
    `merchant_live_earnings/${encodeURIComponent(uid)}/${encodeURIComponent(safeKey)}`,
    {
      method: 'PUT',
      body: {
        id: invoiceId,
        baseAmount: netAmt,
        paidAt: invoice.paidAt || Date.now(),
        mode: 'live'
      }
    },
    fallbackIdToken
  ).catch(() => null);
}

async function findExistingInvoice(env, uid, rawKey, gatewayOrderId, fallbackIdToken = '') {
  const cleanRaw = String(rawKey || '').trim();
  const safeKey = sanitizeRtdbKey(cleanRaw || gatewayOrderId);
  const primaryRes = await rtdbRequest(
    env,
    `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(safeKey)}`,
    {},
    fallbackIdToken
  );
  if (primaryRes.ok && primaryRes.data && typeof primaryRes.data === 'object') {
    return { invoiceKey: safeKey, existing: primaryRes.data };
  }

  if (cleanRaw && cleanRaw !== safeKey && !cleanRaw.includes('/') && cleanRaw !== '.' && cleanRaw !== '..') {
    const rawRes = await rtdbRequest(
      env,
      `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(cleanRaw)}`,
      {},
      fallbackIdToken
    );
    if (rawRes.ok && rawRes.data && typeof rawRes.data === 'object') {
      return { invoiceKey: cleanRaw, existing: rawRes.data };
    }
  }

  if (gatewayOrderId) {
    const safeOrderId = sanitizeRtdbKey(gatewayOrderId);
    const idxRes = await rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(safeOrderId)}`, {}, fallbackIdToken);
    const idxKey = idxRes.ok && idxRes.data?.invoiceKey ? sanitizeRtdbKey(idxRes.data.invoiceKey) : '';
    if (idxKey && idxKey !== safeKey) {
      const idxInvRes = await rtdbRequest(
        env,
        `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(idxKey)}`,
        {},
        fallbackIdToken
      );
      if (idxInvRes.ok && idxInvRes.data && typeof idxInvRes.data === 'object') {
        return { invoiceKey: idxKey, existing: idxInvRes.data };
      }
    }
  }

  return { invoiceKey: safeKey, existing: {} };
}

const DEFAULT_PREMIUM_PLAN_PRICES = Object.freeze({
  7: 15000,
  30: 50000,
  90: 120000
});
const DEFAULT_STORE_NAME = 'ZeroixID Merchant';
const DEFAULT_STORE_OWNER = 'Pstar7';
const DEFAULT_STORE_WHATSAPP = '62895416479539';

function generateCallbackSecret() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `zix_whsec_${hex}`;
}

function maskCallbackSecret(secret) {
  const s = String(secret || '').trim();
  if (!s) return '';
  if (s.length <= 16) return s;
  return `${s.slice(0, 12)}...${s.slice(-4)}`;
}

async function computeHmacSha256Hex(rawText, secret) {
  if (!secret) return '';
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(String(rawText)));
  return Array.from(new Uint8Array(sigBuf), (b) => b.toString(16).padStart(2, '0')).join('');
}

const DEFAULT_GATEWAY_SETTINGS = Object.freeze({
  regularFeeType: 'fixed',
  regularFeeValue: 1000,
  premiumFeeType: 'fixed',
  premiumFeeValue: 0,
  regularWithdrawFee: 1500,
  premiumWithdrawFee: 0,
  regularMaxPending: 5,
  invoiceExpiryMinutes: 15,
  minNominal: 1000,
  premiumPrice7d: 15000,
  premiumPrice30d: 50000,
  premiumPrice90d: 120000
});

function clampSettingsNum(val, min, max, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeGatewaySettings(raw = {}) {
  const rType = raw?.regularFeeType === 'percent' ? 'percent' : 'fixed';
  const pType = raw?.premiumFeeType === 'percent' ? 'percent' : 'fixed';
  const rValRaw = clampSettingsNum(raw?.regularFeeValue, 0, rType === 'percent' ? 50 : 1000000, DEFAULT_GATEWAY_SETTINGS.regularFeeValue);
  const pValRaw = clampSettingsNum(raw?.premiumFeeValue, 0, pType === 'percent' ? 50 : 1000000, DEFAULT_GATEWAY_SETTINGS.premiumFeeValue);
  return {
    regularFeeType: rType,
    regularFeeValue: rType === 'percent' ? Math.round(rValRaw * 100) / 100 : Math.round(rValRaw),
    premiumFeeType: pType,
    premiumFeeValue: pType === 'percent' ? Math.round(pValRaw * 100) / 100 : Math.round(pValRaw),
    regularWithdrawFee: Math.round(clampSettingsNum(raw?.regularWithdrawFee, 0, 1000000, DEFAULT_GATEWAY_SETTINGS.regularWithdrawFee)),
    premiumWithdrawFee: Math.round(clampSettingsNum(raw?.premiumWithdrawFee, 0, 1000000, DEFAULT_GATEWAY_SETTINGS.premiumWithdrawFee)),
    regularMaxPending: Math.round(clampSettingsNum(raw?.regularMaxPending, 0, 1000, DEFAULT_GATEWAY_SETTINGS.regularMaxPending)),
    invoiceExpiryMinutes: Math.round(clampSettingsNum(raw?.invoiceExpiryMinutes, 1, 1440, DEFAULT_GATEWAY_SETTINGS.invoiceExpiryMinutes)),
    minNominal: Math.round(clampSettingsNum(raw?.minNominal, 100, 1000000, DEFAULT_GATEWAY_SETTINGS.minNominal)),
    premiumPrice7d: Math.round(clampSettingsNum(raw?.premiumPrice7d, 1000, 9000000, DEFAULT_GATEWAY_SETTINGS.premiumPrice7d)),
    premiumPrice30d: Math.round(clampSettingsNum(raw?.premiumPrice30d, 1000, 9000000, DEFAULT_GATEWAY_SETTINGS.premiumPrice30d)),
    premiumPrice90d: Math.round(clampSettingsNum(raw?.premiumPrice90d, 1000, 9000000, DEFAULT_GATEWAY_SETTINGS.premiumPrice90d)),
    updatedAt: raw?.updatedAt ? Number(raw.updatedAt) : null,
    updatedBy: raw?.updatedBy ? String(raw.updatedBy) : ''
  };
}

function computeWithdrawalFee(role, gatewaySettings = DEFAULT_GATEWAY_SETTINGS) {
  const s = normalizeGatewaySettings(gatewaySettings || {});
  const isPrem = role === 'admin' || role === 'premium';
  return Math.max(0, Math.round(Number(isPrem ? s.premiumWithdrawFee : s.regularWithdrawFee) || 0));
}

function getRoleLimits(role, gatewaySettings = DEFAULT_GATEWAY_SETTINGS) {
  const s = normalizeGatewaySettings(gatewaySettings || {});
  if (role === 'admin') {
    return {
      role: 'admin',
      canSandbox: true,
      maxPendingInvoices: null,
      maxDailyInvoices: null,
      minNominal: 100,
      maxInvoiceAmount: 9999901,
      maxSavedEwallets: null,
      maxPendingWithdrawals: null,
      maxWithdrawalAmount: 100000000
    };
  }
  if (role === 'premium') {
    return {
      role: 'premium',
      canSandbox: true,
      maxPendingInvoices: 50,
      maxDailyInvoices: 300,
      minNominal: s.minNominal,
      maxInvoiceAmount: 9999901,
      maxSavedEwallets: 10,
      maxPendingWithdrawals: 10,
      maxWithdrawalAmount: 50000000
    };
  }
  if (role === 'member') {
    return {
      role: 'member',
      canSandbox: false,
      maxPendingInvoices: s.regularMaxPending > 0 ? s.regularMaxPending : 5,
      maxDailyInvoices: 20,
      minNominal: s.minNominal,
      maxInvoiceAmount: 2000000,
      maxSavedEwallets: 3,
      maxPendingWithdrawals: 2,
      maxWithdrawalAmount: 2000000
    };
  }
  return {
    role: 'guest',
    canSandbox: false,
    maxPendingInvoices: 0,
    maxDailyInvoices: 0,
    minNominal: s.minNominal,
    maxInvoiceAmount: 0,
    maxSavedEwallets: 0,
    maxPendingWithdrawals: 0,
    maxWithdrawalAmount: 0
  };
}

async function resolveCallerRoleServer(caller, env) {
  if (!caller || !caller.email) {
    return { role: 'guest', premiumExpiresAt: null, premiumExpired: false };
  }
  if (caller.email === ADMIN_EMAIL) {
    return { role: 'admin', premiumExpiresAt: null, premiumExpired: false };
  }
  const key = emailToKey(caller.email);
  const res = await rtdbRequest(env, `premium_users/${encodeURIComponent(key)}`, { requireAdminAuth: true });
  if (res.ok && res.data && String(res.data.email || '').trim().toLowerCase() === caller.email) {
    const exp = res.data.expiresAt ? Number(res.data.expiresAt) : null;
    if (exp && Date.now() > exp) {
      return { role: 'member', premiumExpiresAt: exp, premiumExpired: true };
    }
    return { role: 'premium', premiumExpiresAt: exp, premiumExpired: false };
  }
  return { role: 'member', premiumExpiresAt: null, premiumExpired: false };
}

async function handleAuthSession(request, env, corsHeaders) {
  const caller = await verifyFirebaseCaller(request, env);
  const [roleInfo, settingsRes, existingUserRes] = await Promise.all([
    resolveCallerRoleServer(caller, env),
    rtdbRequest(env, 'gateway_settings', { requireAdminAuth: true }),
    rtdbRequest(env, `users/${encodeURIComponent(caller.uid)}`, { requireAdminAuth: true })
  ]);

  const now = Date.now();
  const prevUser = (existingUserRes.ok && existingUserRes.data && typeof existingUserRes.data === 'object')
    ? existingUserRes.data
    : {};
  const userRecord = {
    uid: caller.uid,
    name: caller.displayName || prevUser.name || 'Pengguna Google',
    email: caller.email,
    photoUrl: caller.photoUrl || prevUser.photoUrl || '',
    role: roleInfo.role,
    provider: 'google.com',
    emailVerified: true,
    createdAt: prevUser.createdAt || now,
    lastLoginAt: now
  };

  if (request.method === 'POST' || !existingUserRes.data) {
    await rtdbRequest(
      env,
      `users/${encodeURIComponent(caller.uid)}`,
      { method: 'PUT', body: userRecord, requireAdminAuth: true }
    ).catch(() => null);
  }

  const gatewaySettings = (settingsRes.ok && settingsRes.data && typeof settingsRes.data === 'object')
    ? normalizeGatewaySettings(settingsRes.data)
    : normalizeGatewaySettings({});
  const limits = getRoleLimits(roleInfo.role, gatewaySettings);

  return jsonResponse({
    ok: true,
    user: {
      uid: caller.uid,
      email: caller.email,
      name: userRecord.name,
      photoUrl: userRecord.photoUrl,
      emailVerified: true
    },
    role: roleInfo.role,
    premiumExpiresAt: roleInfo.premiumExpiresAt,
    premiumExpired: roleInfo.premiumExpired,
    gatewaySettings,
    limits
  }, 200, corsHeaders);
}

async function handleMerchantInvoices(request, caller, env, corsHeaders) {
  const invBasePath = `qris_invoices/${encodeURIComponent(caller.uid)}`;
  if (request.method === 'GET') {
    const res = await rtdbRequest(env, invBasePath, {}, caller.idToken);
    if (!res.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal membaca daftar invoice dari database${formatRtdbErrorDetail(res)}.`
      }, 502, corsHeaders);
    }
    const now = Date.now();
    const rawMap = (res.data && typeof res.data === 'object') ? res.data : {};
    const invoices = Object.values(rawMap)
      .filter((inv) => inv && typeof inv === 'object' && inv.id)
      .map((inv) => (
        inv.status === 'PENDING' && inv.expiresAt && now > Number(inv.expiresAt)
          ? { ...inv, status: 'EXPIRED' }
          : inv
      ))
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    return jsonResponse({ ok: true, invoices }, 200, corsHeaders);
  }

  if (request.method === 'DELETE') {
    const res = await rtdbRequest(env, invBasePath, {}, caller.idToken);
    if (!res.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal membaca daftar invoice untuk dibersihkan${formatRtdbErrorDetail(res)}.`
      }, 502, corsHeaders);
    }
    const rawMap = (res.data && typeof res.data === 'object') ? res.data : {};
    const kept = {};
    let deletedCount = 0;
    Object.entries(rawMap).forEach(([key, inv]) => {
      if (!inv || typeof inv !== 'object') return;
      const isLivePaid = String(inv.status || '').trim().toUpperCase() === 'PAID' &&
        String(inv.mode || '').trim().toLowerCase() !== 'test';
      if (isLivePaid) {
        kept[key] = inv;
      } else {
        deletedCount += 1;
      }
    });
    const saveRes = await rtdbRequest(env, invBasePath, {
      method: 'PUT',
      body: Object.keys(kept).length > 0 ? kept : null
    }, caller.idToken);
    if (!saveRes.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal membersihkan riwayat invoice${formatRtdbErrorDetail(saveRes)}.`
      }, 502, corsHeaders);
    }
    return jsonResponse({
      ok: true,
      deletedCount,
      keptCount: Object.keys(kept).length
    }, 200, corsHeaders);
  }

  return null;
}

async function handleAdminPremium(request, subPath, env, corsHeaders) {
  const googleCaller = await verifyAdminCaller(request, env);

  if (request.method === 'GET' && subPath === '/admin/premium') {
    const res = await rtdbRequest(env, 'premium_users', { requireAdminAuth: true });
    if (!res.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal membaca data Premium${formatRtdbErrorDetail(res)}.`
      }, 502, corsHeaders);
    }
    const rawMap = (res.data && typeof res.data === 'object') ? res.data : {};
    const records = Object.entries(rawMap)
      .map(([key, val]) => ({ key, ...(val || {}) }))
      .filter((item) => item.email)
      .sort((a, b) => (Number(b.addedAt) || 0) - (Number(a.addedAt) || 0));
    return jsonResponse({ ok: true, records }, 200, corsHeaders);
  }

  if (request.method === 'POST' && subPath === '/admin/premium') {
    const body = await readJsonObject(request);
    const rawEmail = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return jsonResponse({ ok: false, error: 'Masukkan alamat email Google yang valid.' }, 400, corsHeaders);
    }
    if (rawEmail === ADMIN_EMAIL) {
      return jsonResponse({
        ok: false,
        error: 'Akun administrator utama sudah memiliki hak akses penuh dan Premium secara otomatis.'
      }, 400, corsHeaders);
    }
    const durationDays = parseStrictPositiveInt(body.durationDays);
    if (!durationDays || durationDays > 3650) {
      return jsonResponse({ ok: false, error: 'Durasi aktif Premium harus 1 sampai 3650 hari.' }, 400, corsHeaders);
    }
    const note = String(body.note || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 140);
    const key = emailToKey(rawEmail);
    const now = Date.now();
    const expiresAt = now + durationDays * 86400000;
    const record = {
      key,
      email: rawEmail,
      note,
      durationDays,
      addedBy: googleCaller.email,
      addedAt: now,
      updatedAt: now,
      expiresAt
    };
    const saveRes = await rtdbRequest(env, `premium_users/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: record,
      requireAdminAuth: true
    });
    if (!saveRes.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal menyimpan akun Premium${formatRtdbErrorDetail(saveRes)}.`
      }, 502, corsHeaders);
    }
    await recordAdminAuditLog(
      env,
      googleCaller.email,
      'premium.grant',
      rawEmail,
      `${durationDays} hari${note ? ` · ${note}` : ''}`
    );
    return jsonResponse({ ok: true, record }, 201, corsHeaders);
  }

  const premItemMatch = subPath.match(/^\/admin\/premium\/([^/]+)$/);
  if (premItemMatch) {
    const key = safeDecodeUriSegment(premItemMatch[1]);
    if (!isValidRtdbSegment(key)) {
      return jsonResponse({ ok: false, error: 'Key akun Premium tidak valid.' }, 400, corsHeaders);
    }
    const itemPath = `premium_users/${encodeURIComponent(key)}`;

    if (request.method === 'PATCH') {
      const body = await readJsonObject(request);
      const addDays = parseStrictPositiveInt(body.addDays);
      if (!addDays || addDays > 3650) {
        return jsonResponse({ ok: false, error: 'Tambahan durasi harus 1 sampai 3650 hari.' }, 400, corsHeaders);
      }
      const curRes = await rtdbRequest(env, itemPath, { requireAdminAuth: true });
      if (!curRes.ok && curRes.status >= 500) {
        return jsonResponse({ ok: false, error: 'Gagal membaca data akun Premium.' }, 502, corsHeaders);
      }
      if (!curRes.ok || !curRes.data) {
        return jsonResponse({ ok: false, error: 'Akun Premium tidak ditemukan.' }, 404, corsHeaders);
      }
      const cur = curRes.data;
      const now = Date.now();
      const baseTime = cur.expiresAt && Number(cur.expiresAt) > now ? Number(cur.expiresAt) : now;
      const updated = {
        ...cur,
        expiresAt: baseTime + addDays * 86400000,
        durationDays: (Number(cur.durationDays) || 0) + addDays,
        updatedAt: now
      };
      const saveRes = await rtdbRequest(env, itemPath, {
        method: 'PUT',
        body: updated,
        requireAdminAuth: true
      });
      if (!saveRes.ok) {
        return jsonResponse({ ok: false, error: `Gagal memperpanjang akun Premium${formatRtdbErrorDetail(saveRes)}.` }, 502, corsHeaders);
      }
      await recordAdminAuditLog(env, googleCaller.email, 'premium.extend', cur.email || key, `+${addDays} hari`);
      return jsonResponse({ ok: true, record: { key, ...updated } }, 200, corsHeaders);
    }

    if (request.method === 'DELETE') {
      const curRes = await rtdbRequest(env, itemPath, { requireAdminAuth: true });
      if (!curRes.ok && curRes.status >= 500) {
        return jsonResponse({ ok: false, error: 'Gagal membaca data akun Premium.' }, 502, corsHeaders);
      }
      if (!curRes.ok || !curRes.data) {
        return jsonResponse({ ok: false, error: 'Akun Premium tidak ditemukan.' }, 404, corsHeaders);
      }
      const delRes = await rtdbRequest(env, itemPath, { method: 'DELETE', requireAdminAuth: true });
      if (!delRes.ok) {
        return jsonResponse({ ok: false, error: `Gagal menghapus akun Premium${formatRtdbErrorDetail(delRes)}.` }, 502, corsHeaders);
      }
      await recordAdminAuditLog(env, googleCaller.email, 'premium.revoke', curRes.data.email || key, 'Role Premium dicabut');
      return jsonResponse({ ok: true, deletedKey: key }, 200, corsHeaders);
    }
  }

  return jsonResponse({ ok: false, error: 'Endpoint admin premium tidak ditemukan.' }, 404, corsHeaders);
}

async function handleAdminSettings(request, env, corsHeaders) {
  const googleCaller = await verifyAdminCaller(request, env);
  if (request.method === 'GET') {
    const res = await rtdbRequest(env, 'gateway_settings', { requireAdminAuth: true });
    if (!res.ok) {
      return jsonResponse({ ok: false, error: `Gagal membaca pengaturan tagihan${formatRtdbErrorDetail(res)}.` }, 502, corsHeaders);
    }
    return jsonResponse({ ok: true, settings: normalizeGatewaySettings(res.data || {}) }, 200, corsHeaders);
  }
  if (request.method === 'PUT' || request.method === 'POST') {
    const body = await readJsonObject(request);
    const normalized = {
      ...normalizeGatewaySettings(body),
      updatedAt: Date.now(),
      updatedBy: googleCaller.email
    };
    const saveRes = await rtdbRequest(env, 'gateway_settings', {
      method: 'PUT',
      body: normalized,
      requireAdminAuth: true
    });
    if (!saveRes.ok) {
      return jsonResponse({ ok: false, error: `Gagal menyimpan pengaturan tagihan${formatRtdbErrorDetail(saveRes)}.` }, 502, corsHeaders);
    }
    await recordAdminAuditLog(
      env,
      googleCaller.email,
      'settings.update',
      'gateway_settings',
      `Inv Reguler ${normalized.regularFeeType}:${normalized.regularFeeValue} · Inv Premium ${normalized.premiumFeeType}:${normalized.premiumFeeValue} · WD Reguler Rp${normalized.regularWithdrawFee} · WD Premium Rp${normalized.premiumWithdrawFee}`
    );
    return jsonResponse({ ok: true, settings: normalized }, 200, corsHeaders);
  }
  return jsonResponse({ ok: false, error: 'Metode tidak diizinkan.' }, 405, corsHeaders);
}

async function getMaintenanceState(env) {
  const res = await rtdbRequest(env, 'system_status/maintenance', { requireAdminAuth: true }).catch(() => null);
  const raw = (res && res.ok && res.data && typeof res.data === 'object') ? res.data : {};
  return {
    enabled: Boolean(raw.enabled),
    message: String(raw.message || '').trim().slice(0, 200),
    updatedAt: Number(raw.updatedAt || 0) || null
  };
}

async function handleAdminMaintenance(request, env, corsHeaders) {
  const googleCaller = await verifyAdminCaller(request, env);
  if (request.method === 'GET') {
    const maintenance = await getMaintenanceState(env);
    return jsonResponse({ ok: true, maintenance }, 200, corsHeaders);
  }
  if (request.method === 'PUT' || request.method === 'POST') {
    const body = await readJsonObject(request);
    if (typeof body.enabled !== 'boolean') {
      return jsonResponse({ ok: false, error: 'Parameter enabled harus bernilai boolean (true/false).' }, 400, corsHeaders);
    }
    const enabled = body.enabled;
    const message = String(body.message || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    const now = Date.now();
    const record = {
      enabled,
      message,
      updatedAt: now,
      updatedBy: googleCaller.email
    };
    const saveRes = await rtdbRequest(env, 'system_status/maintenance', {
      method: 'PUT',
      body: record,
      requireAdminAuth: true
    });
    if (!saveRes.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal menyimpan status maintenance${formatRtdbErrorDetail(saveRes)}.`
      }, 502, corsHeaders);
    }
    await recordAdminAuditLog(
      env,
      googleCaller.email,
      enabled ? 'maintenance.enable' : 'maintenance.disable',
      'system_status/maintenance',
      message || (enabled ? 'Mode maintenance diaktifkan' : 'Mode maintenance dinonaktifkan')
    );
    return jsonResponse({
      ok: true,
      maintenance: {
        enabled: record.enabled,
        message: record.message,
        updatedAt: record.updatedAt
      }
    }, 200, corsHeaders);
  }
  return jsonResponse({ ok: false, error: 'Metode tidak diizinkan.' }, 405, corsHeaders);
}

async function handlePublicComments(request, env, corsHeaders) {
  if (request.method === 'GET') {
    const res = await rtdbRequest(env, 'comments', { requireAdminAuth: true });
    if (!res.ok) {
      return jsonResponse({ ok: false, error: `Gagal memuat ulasan${formatRtdbErrorDetail(res)}.` }, 502, corsHeaders);
    }
    const rawMap = (res.data && typeof res.data === 'object') ? res.data : {};
    const comments = Object.entries(rawMap)
      .map(([id, item]) => (item && typeof item === 'object' ? {
        id,
        name: String(item.name || '').trim().slice(0, 50),
        rating: Math.max(1, Math.min(5, parseInt(item.rating, 10) || 5)),
        comment: String(item.comment || '').trim().slice(0, 500),
        createdAt: Number(item.createdAt || 0) || 0
      } : null))
      .filter((item) => item && item.name && item.comment)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 100);
    return jsonResponse({ ok: true, comments }, 200, corsHeaders);
  }

  if (request.method === 'POST') {
    const body = await readJsonObject(request);
    const name = String(body.name || '').replace(/\s+/g, ' ').trim();
    const comment = String(body.comment || '').replace(/\r\n/g, '\n').trim();
    const ratingNum = Number(body.rating);
    if (name.length < 2 || name.length > 50) {
      return jsonResponse({ ok: false, error: 'Nama pengunjung harus 2 sampai 50 karakter.' }, 400, corsHeaders);
    }
    if (comment.length < 3 || comment.length > 500) {
      return jsonResponse({ ok: false, error: 'Isi komentar harus 3 sampai 500 karakter.' }, 400, corsHeaders);
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return jsonResponse({ ok: false, error: 'Rating bintang harus 1 sampai 5.' }, 400, corsHeaders);
    }
    const now = Date.now();
    const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
    const id = `CMT-${now}-${rand}`;
    const entry = {
      name,
      rating: ratingNum,
      comment,
      createdAt: now
    };
    const saveRes = await rtdbRequest(env, `comments/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: entry,
      requireAdminAuth: true
    });
    if (!saveRes.ok) {
      return jsonResponse({ ok: false, error: `Gagal menyimpan komentar${formatRtdbErrorDetail(saveRes)}.` }, 502, corsHeaders);
    }
    // Auto-prune komentar terlama di atas 100 entri untuk mencegah pembengkakan RTDB/DoS
    const allRes = await rtdbRequest(env, 'comments', { requireAdminAuth: true }).catch(() => null);
    if (allRes?.ok && allRes.data && typeof allRes.data === 'object') {
      const sortedIds = Object.entries(allRes.data)
        .map(([k, v]) => ({ id: k, at: Number(v?.createdAt || 0) || 0 }))
        .sort((a, b) => b.at - a.at);
      const stale = sortedIds.slice(100);
      if (stale.length > 0) {
        await Promise.allSettled(
          stale.map((item) => rtdbRequest(env, `comments/${encodeURIComponent(item.id)}`, {
            method: 'DELETE',
            requireAdminAuth: true
          }))
        );
      }
    }
    return jsonResponse({ ok: true, comment: { id, ...entry } }, 201, corsHeaders);
  }

  return jsonResponse({ ok: false, error: 'Metode tidak diizinkan.' }, 405, corsHeaders);
}

async function handleAdminDeleteComment(request, commentIdRaw, env, corsHeaders) {
  const googleCaller = await verifyAdminCaller(request, env);
  const commentId = safeDecodeUriSegment(commentIdRaw);
  if (!isValidRtdbSegment(commentId)) {
    return jsonResponse({ ok: false, error: 'ID komentar tidak valid.' }, 400, corsHeaders);
  }
  const path = `comments/${encodeURIComponent(commentId)}`;
  const curRes = await rtdbRequest(env, path, { requireAdminAuth: true });
  if (!curRes.ok && curRes.status >= 500) {
    return jsonResponse({ ok: false, error: 'Gagal membaca data komentar.' }, 502, corsHeaders);
  }
  if (!curRes.ok || !curRes.data) {
    return jsonResponse({ ok: false, error: 'Komentar tidak ditemukan.' }, 404, corsHeaders);
  }
  const delRes = await rtdbRequest(env, path, { method: 'DELETE', requireAdminAuth: true });
  if (!delRes.ok) {
    return jsonResponse({ ok: false, error: `Gagal menghapus komentar${formatRtdbErrorDetail(delRes)}.` }, 502, corsHeaders);
  }
  await recordAdminAuditLog(
    env,
    googleCaller.email,
    'comment.delete',
    commentId,
    String(curRes.data.name || 'Komentar dihapus')
  );
  return jsonResponse({ ok: true, deletedId: commentId }, 200, corsHeaders);
}

async function recordAdminAuditLog(env, actorEmail, action, target, detail = '') {
  const now = Date.now();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const id = `AUD-${now}-${rand}`;
  await rtdbRequest(
    env,
    `admin_audit_logs/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      requireAdminAuth: true,
      body: {
        id,
        actor: String(actorEmail || ADMIN_EMAIL).trim().toLowerCase(),
        action: String(action || '').trim().slice(0, 60),
        target: String(target || '').trim().slice(0, 120),
        detail: String(detail || '').trim().slice(0, 220),
        at: now
      }
    }
  ).catch(() => null);
}

async function handleAdminAuditLogs(request, env, corsHeaders) {
  await verifyAdminCaller(request, env);
  const res = await rtdbRequest(env, 'admin_audit_logs', { requireAdminAuth: true });
  if (!res.ok) {
    return jsonResponse({ ok: false, error: `Gagal memuat log aktivitas admin (HTTP ${res.status}).` }, 502, corsHeaders);
  }
  const rootMap = (res.data && typeof res.data === 'object') ? res.data : {};
  const logs = Object.values(rootMap)
    .filter((item) => item && item.id)
    .sort((a, b) => Number(b.at || 0) - Number(a.at || 0))
    .slice(0, 40);
  return jsonResponse({ ok: true, logs }, 200, corsHeaders);
}

async function recordCallbackLog(env, uid, entry) {
  if (!uid || !entry) return;
  const logId = `CB-${entry.at || Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  await rtdbRequest(
    env,
    `callback_logs/${encodeURIComponent(uid)}/${encodeURIComponent(logId)}`,
    {
      method: 'PUT',
      body: {
        id: logId,
        event: String(entry.event || 'unknown'),
        url: String(entry.url || ''),
        ok: Boolean(entry.ok),
        status: Number(entry.status || 0),
        error: String(entry.error || '').slice(0, 160),
        latencyMs: Math.max(0, Math.round(Number(entry.latencyMs || 0))),
        at: Number(entry.at || Date.now())
      }
    }
  ).catch(() => null);
}

async function deliverCallbackWithLog(env, uid, url, eventName, payload, callbackSecret = '') {
  const startedAt = Date.now();
  let ok = false;
  let status = 0;
  let error = '';
  try {
    const rawBody = JSON.stringify({ event: eventName, ...payload });
    const reqHeaders = {
      'Content-Type': 'application/json',
      'X-Zeroix-Event': eventName,
      'X-Zeroix-Timestamp': String(startedAt)
    };
    if (callbackSecret) {
      const signature = await computeHmacSha256Hex(rawBody, callbackSecret);
      if (signature) reqHeaders['X-Zeroix-Signature'] = signature;
    }
    const fetchInit = {
      method: 'POST',
      redirect: 'manual',
      headers: reqHeaders,
      body: rawBody
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      fetchInit.signal = AbortSignal.timeout(5000);
    }
    const res = await fetch(url, fetchInit);
    status = Number(res.status || 0);
    ok = res.ok;
    if (!ok) {
      error = `HTTP ${status}`;
    }
  } catch (err) {
    error = String(err?.message || 'Gagal menghubungi URL callback').slice(0, 140);
  }
  const latencyMs = Math.max(0, Date.now() - startedAt);
  const logEntry = { event: eventName, url, ok, status, error, latencyMs, at: startedAt };
  await recordCallbackLog(env, uid, logEntry);
  return logEntry;
}

async function forwardMerchantCallback(env, uid, eventName, payload, ctx) {
  if (!uid) return;
  const profileRes = await rtdbRequest(env, `merchant_bot_profiles/${encodeURIComponent(uid)}`);
  const rawUrl = String(profileRes?.data?.callbackUrl || '').trim();
  if (!rawUrl) return;
  const check = validateSafeCallbackUrl(rawUrl);
  if (!check.ok || !check.url) return;
  const cbSecret = String(profileRes?.data?.callbackSecret || '').trim();
  const forwardPromise = deliverCallbackWithLog(env, uid, check.url, eventName, payload, cbSecret);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(forwardPromise);
  }
}

async function sendAdminTelegramAlert(env, messageText, ctx) {
  const token = stripOuterQuotes(env.ADMIN_TELEGRAM_BOT_TOKEN || '');
  const chatId = stripOuterQuotes(env.ADMIN_TELEGRAM_CHAT_ID || '');
  if (!token || !chatId || !messageText) return false;
  const task = fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: String(messageText).slice(0, 3800)
    })
  }).catch(() => null);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(task);
  }
  return true;
}

async function getPremiumPlanCatalog(env, fallbackIdToken = '') {
  const res = await rtdbRequest(env, 'gateway_settings', {}, fallbackIdToken);
  const s = (res.ok && res.data && typeof res.data === 'object') ? res.data : {};
  const clampPrice = (val, def) => {
    const n = Math.round(Number(val));
    return Number.isFinite(n) && n >= 1000 && n <= 9000000 ? n : def;
  };
  return [
    { days: 7, label: 'Paket 7 Hari', price: clampPrice(s.premiumPrice7d, DEFAULT_PREMIUM_PLAN_PRICES[7]) },
    { days: 30, label: 'Paket 30 Hari', price: clampPrice(s.premiumPrice30d, DEFAULT_PREMIUM_PLAN_PRICES[30]) },
    { days: 90, label: 'Paket 90 Hari', price: clampPrice(s.premiumPrice90d, DEFAULT_PREMIUM_PLAN_PRICES[90]) }
  ];
}

async function activatePremiumOrderIfPaid(env, gatewayOrderId, orderData, fallbackToken = '') {
  const safeOrderId = sanitizeRtdbKey(gatewayOrderId || orderData?.id || '');
  if (!safeOrderId) return null;
  const premRes = await rtdbRequest(env, `premium_orders/${encodeURIComponent(safeOrderId)}`, {}, fallbackToken);
  if (!premRes.ok || !premRes.data || typeof premRes.data !== 'object') return null;

  const rec = premRes.data;
  const status = mapJagoStatusToZeroix(orderData?.status || rec.status);
  if (status !== 'PAID') {
    if (status !== rec.status) {
      await rtdbRequest(env, `premium_orders/${encodeURIComponent(safeOrderId)}`, {
        method: 'PUT',
        body: { ...rec, status, updatedAt: Date.now() }
      }, fallbackToken).catch(() => null);
    }
    return { ...rec, status };
  }

  if (rec.activatedAt) {
    return rec;
  }

  const email = String(rec.email || orderData?.metadata?.merchantEmail || '').trim().toLowerCase();
  const planDays = Math.max(1, Math.min(365, parseInt(rec.planDays || orderData?.metadata?.planDays || 30, 10) || 30));
  if (!email) return rec;

  const emailKey = emailToKey(email);
  const existingPremRes = await rtdbRequest(env, `premium_users/${encodeURIComponent(emailKey)}`, {}, fallbackToken);
  const existingPrem = (existingPremRes.ok && existingPremRes.data) ? existingPremRes.data : {};
  const now = Date.now();
  const baseStart = existingPrem.expiresAt && Number(existingPrem.expiresAt) > now
    ? Number(existingPrem.expiresAt)
    : now;
  const newExpiresAt = baseStart + (planDays * 86400000);

  const premSave = await rtdbRequest(env, `premium_users/${encodeURIComponent(emailKey)}`, {
    method: 'PUT',
    body: {
      key: emailKey,
      email,
      uid: rec.uid || '',
      role: 'premium',
      days: planDays,
      note: `Auto-upgrade QRIS (${planDays} Hari · ${safeOrderId})`,
      addedAt: existingPrem.addedAt || now,
      updatedAt: now,
      expiresAt: newExpiresAt,
      addedBy: 'qris-auto-upgrade'
    }
  }, fallbackToken);

  if (!premSave.ok) {
    return { ...rec, status: 'PAID', activationError: `HTTP ${premSave.status}` };
  }

  const finalized = {
    ...rec,
    status: 'PAID',
    paidAt: orderData?.paid_at ? (Date.parse(orderData.paid_at) || now) : now,
    activatedAt: now,
    grantedExpiresAt: newExpiresAt,
    updatedAt: now
  };
  await rtdbRequest(env, `premium_orders/${encodeURIComponent(safeOrderId)}`, {
    method: 'PUT',
    body: finalized
  }, fallbackToken).catch(() => null);
  return finalized;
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

async function computeGatewayBillingAndLimits(caller, baseAmount, env) {
  const [roleInfo, res] = await Promise.all([
    resolveCallerRoleServer(caller, env),
    rtdbRequest(env, 'gateway_settings', {}, caller?.idToken || '')
  ]);
  const rawSettings = (res.ok && res.data && typeof res.data === 'object') ? res.data : null;
  const limits = getRoleLimits(roleInfo.role, rawSettings || DEFAULT_GATEWAY_SETTINGS);
  if (!rawSettings) {
    return { fee: 0, expiryMinutes: null, role: roleInfo.role, limits };
  }
  const s = rawSettings;
  const isPrem = roleInfo.role === 'admin' || roleInfo.role === 'premium';
  const feeType = isPrem ? s.premiumFeeType : s.regularFeeType;
  const feeVal = Math.max(0, Number(isPrem ? s.premiumFeeValue : s.regularFeeValue) || 0);
  const fee = feeType === 'percent'
    ? Math.round((baseAmount * feeVal) / 100)
    : Math.round(feeVal);
  const expiryMinutes = s.invoiceExpiryMinutes
    ? Math.min(1440, Math.max(1, parseInt(s.invoiceExpiryMinutes, 10) || 15))
    : null;
  return { fee, expiryMinutes, role: roleInfo.role, limits };
}

async function verifyOrderOwnership(env, caller, orderId, fallbackToken = '') {
  const safeOrderId = sanitizeRtdbKey(orderId);
  const idxRes = await rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(safeOrderId)}`, {}, fallbackToken);
  if (idxRes.ok && idxRes.data && idxRes.data.uid) {
    if (String(idxRes.data.uid) !== caller.uid) {
      throw { status: 403, error: 'Akses ditolak. Tagihan ini bukan milik akun Anda.' };
    }
    return true;
  }

  const invRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}`, {}, fallbackToken);
  if (invRes.ok && invRes.data && typeof invRes.data === 'object') {
    const found = Object.entries(invRes.data).some(([key, inv]) => (
      key === safeOrderId ||
      (inv && typeof inv === 'object' && (inv.id === orderId || inv.gatewayOrderId === orderId))
    ));
    if (found) return true;
  }

  throw { status: 404, error: 'Tagihan tidak ditemukan pada akun Anda.' };
}

function getWibDateParts(ts = Date.now()) {
  const num = Number(ts);
  const safeMs = Number.isFinite(num) && num > 0 ? num : Date.now();
  const d = new Date(safeMs + WIB_OFFSET_MS);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    year,
    month,
    day,
    dayKey: `${year}-${mm}-${dd}`,
    monthKey: `${year}-${mm}`,
    yearKey: String(year),
    dayLabel: `${day} ${WIB_MONTH_SHORT[month - 1]}`,
    monthLabel: `${WIB_MONTH_SHORT[month - 1]} ${year}`
  };
}

function buildWibAnalytics(liveEntries, nowMs = Date.now(), balanceSummary = {}) {
  const nowParts = getWibDateParts(nowMs);
  const dailyTotals = new Map();
  const monthlyTotals = new Map();
  const yearlyTotals = new Map();
  let todayAmount = 0;
  let todayCount = 0;
  let monthAmount = 0;
  let monthCount = 0;
  let yearAmount = 0;
  let yearCount = 0;
  let totalAmount = 0;
  let totalCount = 0;
  let minYear = nowParts.year;

  const addBucket = (map, key, amt) => {
    const cur = map.get(key) || { amount: 0, count: 0 };
    cur.amount += amt;
    cur.count += 1;
    map.set(key, cur);
  };

  (Array.isArray(liveEntries) ? liveEntries : []).forEach((entry) => {
    const amt = Math.max(0, Number(entry?.amount || 0));
    const ts = Number(entry?.paidAt || 0);
    totalAmount += amt;
    totalCount += 1;
    if (!Number.isFinite(ts) || ts <= 0) return;
    const p = getWibDateParts(ts);
    if (p.year < minYear) minYear = p.year;
    addBucket(dailyTotals, p.dayKey, amt);
    addBucket(monthlyTotals, p.monthKey, amt);
    addBucket(yearlyTotals, p.yearKey, amt);
    if (p.dayKey === nowParts.dayKey) {
      todayAmount += amt;
      todayCount += 1;
    }
    if (p.monthKey === nowParts.monthKey) {
      monthAmount += amt;
      monthCount += 1;
    }
    if (p.yearKey === nowParts.yearKey) {
      yearAmount += amt;
      yearCount += 1;
    }
  });

  const daily = [];
  for (let i = 29; i >= 0; i -= 1) {
    const p = getWibDateParts(nowMs - i * 86400000);
    const hit = dailyTotals.get(p.dayKey) || { amount: 0, count: 0 };
    daily.push({ key: p.dayKey, label: p.dayLabel, amount: hit.amount, count: hit.count });
  }

  const monthly = [];
  for (let i = 11; i >= 0; i -= 1) {
    const totalMonths = nowParts.year * 12 + (nowParts.month - 1) - i;
    const yr = Math.floor(totalMonths / 12);
    const mo = (totalMonths % 12) + 1;
    const mKey = `${yr}-${String(mo).padStart(2, '0')}`;
    const hit = monthlyTotals.get(mKey) || { amount: 0, count: 0 };
    monthly.push({
      key: mKey,
      label: `${WIB_MONTH_SHORT[mo - 1]} ${String(yr).slice(-2)}`,
      fullLabel: `${WIB_MONTH_SHORT[mo - 1]} ${yr}`,
      amount: hit.amount,
      count: hit.count
    });
  }

  const startYear = Math.min(minYear, nowParts.year - 4);
  const yearly = [];
  for (let yr = startYear; yr <= nowParts.year; yr += 1) {
    const yKey = String(yr);
    const hit = yearlyTotals.get(yKey) || { amount: 0, count: 0 };
    yearly.push({ key: yKey, label: yKey, amount: hit.amount, count: hit.count });
  }

  return {
    summary: {
      todayLivePaidNet: todayAmount,
      todayTransactionCount: todayCount,
      monthLivePaidNet: monthAmount,
      monthTransactionCount: monthCount,
      yearLivePaidNet: yearAmount,
      yearTransactionCount: yearCount,
      totalLivePaidNet: totalAmount,
      totalTransactionCount: totalCount,
      averageTransaction: totalCount > 0 ? Math.round(totalAmount / totalCount) : 0,
      availableBalance: Number(balanceSummary?.availableBalance || 0),
      todayWibDate: nowParts.dayKey,
      todayWibLabel: `${nowParts.day} ${WIB_MONTH_SHORT[nowParts.month - 1]} ${nowParts.year}`,
      timezone: 'WIB (UTC+7)'
    },
    daily,
    monthly,
    yearly
  };
}

async function computeMerchantBalanceAndWithdrawals(uid, env, fallbackIdToken = '', opts = {}) {
  const strictWithdrawals = Boolean(opts.strictWithdrawals);
  const [invRes, wdRes, earnRes] = await Promise.all([
    rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}`, {}, fallbackIdToken),
    rtdbRequest(env, `withdrawals/${encodeURIComponent(uid)}`, { etag: true }, fallbackIdToken),
    rtdbRequest(env, `merchant_live_earnings/${encodeURIComponent(uid)}`, {}, fallbackIdToken)
  ]);

  if (!invRes.ok) {
    throw { status: 502, error: `Gagal membaca data saldo invoice dari database${formatRtdbErrorDetail(invRes)}.` };
  }
  let wdReadLimited = false;
  if (!wdRes.ok) {
    const isPermErr = wdRes.status === 401 || wdRes.status === 403;
    if (strictWithdrawals || !isPermErr) {
      throw { status: 502, error: `Gagal membaca data penarikan dari database${formatRtdbErrorDetail(wdRes)}.` };
    }
    wdReadLimited = true;
  }
  if (!earnRes.ok && earnRes.status !== 401 && earnRes.status !== 403) {
    throw { status: 502, error: `Gagal membaca data pemasukan live dari database${formatRtdbErrorDetail(earnRes)}.` };
  }

  const invoicesMap = (invRes.data && typeof invRes.data === 'object') ? invRes.data : {};
  const livePaidMap = new Map();
  let totalSandboxPaid = 0;

  Object.entries(invoicesMap).forEach(([key, inv]) => {
    if (!inv || String(inv.status || '').trim().toUpperCase() !== 'PAID') return;
    const netAmt = resolveInvoiceNetAmount(inv);
    if (String(inv.mode || '').trim().toLowerCase() === 'test') {
      totalSandboxPaid += netAmt;
    } else {
      const dedupeKey = String(inv.id || key);
      const paidTs = Number(inv.paidAt || inv.updatedAt || inv.createdAt || 0) || 0;
      livePaidMap.set(dedupeKey, { amount: netAmt, paidAt: paidTs });
    }
  });

  if (earnRes.ok && earnRes.data && typeof earnRes.data === 'object') {
    Object.entries(earnRes.data).forEach(([key, earn]) => {
      if (!earn || typeof earn !== 'object' || String(earn.mode || '').trim().toLowerCase() === 'test') return;
      const dedupeKey = String(earn.id || key);
      if (!livePaidMap.has(dedupeKey)) {
        const paidTs = Number(earn.paidAt || earn.updatedAt || earn.createdAt || 0) || 0;
        livePaidMap.set(dedupeKey, {
          amount: Math.max(0, Number(earn.baseAmount || 0) || 0),
          paidAt: paidTs
        });
      }
    });
  }

  const nowMs = Number(opts.nowMs) > 0 ? Number(opts.nowMs) : Date.now();
  const todayWib = getWibDateParts(nowMs);
  let totalLivePaidNet = 0;
  let todayLivePaidNet = 0;
  const liveEntries = [];
  livePaidMap.forEach((entry) => {
    totalLivePaidNet += entry.amount;
    liveEntries.push(entry);
    if (entry.paidAt > 0 && getWibDateParts(entry.paidAt).dayKey === todayWib.dayKey) {
      todayLivePaidNet += entry.amount;
    }
  });

  const wdMap = (!wdReadLimited && wdRes.data && typeof wdRes.data === 'object') ? { ...wdRes.data } : {};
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
      todayLivePaidNet,
      todayWibDate: todayWib.dayKey,
      totalSandboxPaid,
      pendingWithdrawTotal,
      completedWithdrawTotal,
      availableBalance,
      minWithdrawal: MIN_WITHDRAWAL_AMOUNT
    },
    withdrawals,
    liveEntries,
    wdMap,
    wdEtag: wdRes.etag || '',
    wdReadLimited,
    warning: wdReadLimited
      ? `Riwayat penarikan tidak dapat dibaca dari Firebase RTDB${formatRtdbErrorDetail(wdRes)}; pastikan rules RTDB mengizinkan baca node withdrawals/$uid atau pasang FIREBASE_SERVICE_ACCOUNT_JSON.`
      : ''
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
  const s = String(status || 'pending').trim().toLowerCase();
  if (s === 'paid' || s === 'settled' || s === 'success' || s === 'completed') return 'PAID';
  if (s === 'expired') return 'EXPIRED';
  if (s === 'cancelled' || s === 'canceled') return 'CANCELLED';
  return 'PENDING';
}

function randomIntInclusive(min, max) {
  const span = max - min + 1;
  if (span <= 1) return min;
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return min + (buf[0] % span);
}

function pickBoundedUniqueCode(baseTotal, usedTotalsSet = new Set(), attemptedCodes = new Set()) {
  const maxAllowed = Math.min(MAX_UNIQUE_CODE, Math.max(0, 10000000 - Number(baseTotal || 0)));
  if (maxAllowed < 1) return 0;

  for (let i = 0; i < 32; i += 1) {
    const cand = randomIntInclusive(1, maxAllowed);
    if (!attemptedCodes.has(cand) && !usedTotalsSet.has(baseTotal + cand)) {
      return cand;
    }
  }
  for (let cand = 1; cand <= maxAllowed; cand += 1) {
    if (!attemptedCodes.has(cand) && !usedTotalsSet.has(baseTotal + cand)) {
      return cand;
    }
  }
  for (let cand = 1; cand <= maxAllowed; cand += 1) {
    if (!attemptedCodes.has(cand)) return cand;
  }
  return 0;
}

async function createJagoOrderWithBoundedUniqueCode(apiKey, baseTotal, wantUniqueCode, buildPayloadFn, usedTotalsSet = new Set()) {
  const sendOrder = async (payloadObj) => {
    const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payloadObj)
    });
    const jJson = await jRes.json().catch(() => ({}));
    return { jRes, jJson };
  };

  if (!wantUniqueCode) {
    const payload = buildPayloadFn(baseTotal, false);
    const { jRes, jJson } = await sendOrder(payload);
    return { jRes, jJson, pickedUniqueCode: 0 };
  }

  const attemptedCodes = new Set();
  const maxAttempts = 8;
  let lastRes = null;
  let lastJson = {};
  let lastCode = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const code = pickBoundedUniqueCode(baseTotal, usedTotalsSet, attemptedCodes);
    if (code <= 0 && attempt > 0) break;
    attemptedCodes.add(code);
    lastCode = code;

    const payload = buildPayloadFn(baseTotal + code, false);
    const { jRes, jJson } = await sendOrder(payload);
    lastRes = jRes;
    lastJson = jJson;

    if (jRes.ok && jJson?.data) {
      const gwUnique = Number(jJson.data.unique_code || 0);
      const gwTotal = Number(jJson.data.total ?? (baseTotal + code));
      const resolvedUnique = gwUnique > 0 ? gwUnique : Math.max(0, gwTotal - baseTotal);
      return { jRes, jJson, pickedUniqueCode: resolvedUnique };
    }

    const errCode = String(jJson?.code || '').toLowerCase();
    const errMsg = String(jJson?.error || '').toLowerCase();
    const isAmountConflict = jRes.status === 409 && (
      !errCode ||
      errCode === 'amount_in_use' ||
      errMsg.includes('amount') ||
      errMsg.includes('nominal')
    );
    if (!isAmountConflict || code <= 0) {
      break;
    }
  }

  return { jRes: lastRes, jJson: lastJson, pickedUniqueCode: lastCode };
}

function normalizeJagoOrderToInvoice(order, existing = {}) {
  const createdMs = order.created_at ? Date.parse(order.created_at) : (existing.createdAt || Date.now());
  const expiresMs = order.expires_at ? Date.parse(order.expires_at) : (existing.expiresAt || createdMs + 15 * 60 * 1000);
  const paidMs = order.paid_at ? Date.parse(order.paid_at) : (existing.paidAt || null);
  const zeroixStatus = mapJagoStatusToZeroix(order.status);
  const existingFee = Number(existing.fee ?? 0);
  const resolvedBaseAmount = (existing.baseAmount !== undefined && existing.baseAmount !== null)
    ? Number(existing.baseAmount)
    : Math.max(0, Number(order.amount || 0) - existingFee);
  const gwUnique = Number(order.unique_code || 0);
  const existingUnique = Number(existing.uniqueCode || 0);
  const gwTotal = Number(order.total ?? existing.totalAmount ?? 0);
  const derivedUnique = Math.max(0, gwTotal - resolvedBaseAmount - existingFee);
  const resolvedUniqueCode = gwUnique > 0
    ? gwUnique
    : (existingUnique > 0 ? existingUnique : derivedUnique);

  return {
    id: order.reference_id || existing.id || order.id,
    gatewayOrderId: order.id || existing.gatewayOrderId || '',
    provider: 'zeroix',
    mode: order.test ? 'test' : 'live',
    orderRef: order.description || order.reference_id || existing.orderRef || 'Tagihan Zeroix',
    channel: order.pay_method ? `Zeroix QRIS (${String(order.pay_method).toUpperCase()})` : (existing.channel || 'Zeroix QRIS'),
    baseAmount: resolvedBaseAmount,
    fee: existingFee,
    uniqueCode: resolvedUniqueCode,
    totalAmount: gwTotal,
    dynamicQris: order.qris_string || '',
    transactionId: order.transaction_id || existing.transactionId || '',
    issuer: order.issuer || existing.issuer || '',
    paidBy: order.paid_by || existing.paidBy || '',
    paidByListener: zeroixStatus === 'PAID'
      ? `ZeroixID Merchant (${order.paid_by || 'otomatis'}${order.issuer ? ` · ${order.issuer}` : ''})`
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

  const eventKey = sanitizeRtdbKey(`${data.id}_${event}`);
  const seenRes = await rtdbRequest(env, `qris_webhook_events/${encodeURIComponent(eventKey)}`);
  if (seenRes.ok && seenRes.data) {
    return jsonResponse({ ok: true, duplicate: true }, 200, corsHeaders);
  }

  let uid = String(data.metadata?.merchantUid || '').trim();
  let rawInvoiceKey = String(data.metadata?.invoiceKey || data.reference_id || data.id).trim();
  const safeOrderId = sanitizeRtdbKey(data.id);

  if (!uid) {
    const idxRes = await rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(safeOrderId)}`);
    if (!idxRes.ok && idxRes.status >= 500) {
      return jsonResponse({ ok: false, error: 'Gagal membaca indeks invoice dari database.' }, 502, corsHeaders);
    }
    if (!idxRes.ok && (idxRes.status === 401 || idxRes.status === 403)) {
      return jsonResponse({ ok: false, error: 'Akses admin database belum dikonfigurasi untuk webhook.' }, 502, corsHeaders);
    }
    if (idxRes.ok && idxRes.data) {
      uid = idxRes.data.uid || '';
      rawInvoiceKey = idxRes.data.invoiceKey || rawInvoiceKey;
    }
  }

  if (uid && data.metadata?.type === 'premium_upgrade') {
    const normalizedInput = event === 'order.paid' && !data.status ? { ...data, status: 'paid' } : data;
    await activatePremiumOrderIfPaid(env, data.id, normalizedInput);
    await rtdbRequest(env, `qris_webhook_events/${encodeURIComponent(eventKey)}`, {
      method: 'PUT',
      body: { event, orderId: data.id, type: 'premium_upgrade', at: Date.now() }
    });
    return jsonResponse({ ok: true, event, orderId: data.id, type: 'premium_upgrade' }, 200, corsHeaders);
  }

  if (uid && rawInvoiceKey) {
    const { invoiceKey, existing } = await findExistingInvoice(env, uid, rawInvoiceKey, data.id);
    const normalizedInput = event === 'order.paid' && !data.status ? { ...data, status: 'paid' } : data;
    const mapped = normalizeJagoOrderToInvoice(normalizedInput, existing);
    const invSaveRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(invoiceKey)}`, {
      method: 'PUT',
      body: mapped
    });
    if (!invSaveRes.ok) {
      return jsonResponse(
        { ok: false, error: `Gagal memperbarui status invoice webhook ke database${formatRtdbErrorDetail(invSaveRes)}.` },
        502,
        corsHeaders
      );
    }

    if (mapped.status === 'PAID') {
      await recordLiveEarningIfPaid(env, uid, mapped);
      await forwardMerchantCallback(env, uid, 'invoice.paid', {
        invoiceId: mapped.id,
        gatewayOrderId: mapped.gatewayOrderId,
        totalAmount: mapped.totalAmount,
        status: 'PAID',
        paidAt: mapped.paidAt
      }, ctx);
    }
  }

  await rtdbRequest(env, `qris_webhook_events/${encodeURIComponent(eventKey)}`, {
    method: 'PUT',
    body: { event, orderId: data.id, at: Date.now() }
  });

  return jsonResponse({ ok: true, event, orderId: data.id }, 200, corsHeaders);
}

async function handleAdminWithdrawals(request, subPath, env, corsHeaders, ctx) {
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
    const targetUid = safeDecodeUriSegment(adminWdMatch[1]);
    const wdId = safeDecodeUriSegment(adminWdMatch[2]);
    if (!isValidRtdbSegment(targetUid) || !isValidWithdrawalId(wdId)) {
      return jsonResponse({ ok: false, error: 'Parameter penarikan tidak valid.' }, 400, corsHeaders);
    }
    const body = await readJsonObject(request);
    const action = String(body.action || '').trim().toLowerCase();
    if (action !== 'complete' && action !== 'reject') {
      return jsonResponse({ ok: false, error: 'Aksi admin harus "complete" atau "reject".' }, 400, corsHeaders);
    }

    const wdPath = `withdrawals/${encodeURIComponent(targetUid)}/${encodeURIComponent(wdId)}`;
    const curRes = await rtdbRequest(env, wdPath, { etag: true }, googleCaller.idToken);
    if (!curRes.ok && curRes.status >= 500) {
      return jsonResponse({ ok: false, error: 'Gagal membaca data penarikan dari database.' }, 502, corsHeaders);
    }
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
    const saveRes = await rtdbRequest(
      env,
      wdPath,
      { method: 'PUT', body: updated, ifMatch: curRes.etag || undefined },
      googleCaller.idToken
    );
    if (saveRes.status === 412) {
      return jsonResponse({ ok: false, error: 'Status penarikan berubah secara bersamaan, silakan muat ulang.' }, 409, corsHeaders);
    }
    if (!saveRes.ok) {
      return jsonResponse({ ok: false, error: 'Gagal menyimpan pembaruan status penarikan.' }, 502, corsHeaders);
    }

    const eventName = action === 'complete' ? 'withdrawal.completed' : 'withdrawal.rejected';
    const feeVal = Math.max(0, Number(updated.fee || 0));
    const netVal = Math.max(0, Number(updated.netAmount ?? (Number(updated.amount || 0) - feeVal)));
    await recordAdminAuditLog(
      env,
      googleCaller.email,
      eventName,
      `${updated.id} (${updated.ewallet})`,
      `Tarik Rp${Number(updated.amount || 0).toLocaleString('id-ID')} · Diterima Rp${netVal.toLocaleString('id-ID')} (Fee Rp${feeVal.toLocaleString('id-ID')}) · ${updated.adminNote || ''}`,
      googleCaller.idToken
    );
    await forwardMerchantCallback(env, targetUid, eventName, {
      withdrawalId: updated.id,
      uid: targetUid,
      ewallet: updated.ewallet,
      accountNumber: updated.accountNumber,
      accountName: updated.accountName,
      amount: updated.amount,
      fee: feeVal,
      netAmount: netVal,
      status: updated.status,
      transferRef: updated.transferRef,
      adminNote: updated.adminNote,
      processedAt: updated.processedAt
    }, ctx);

    return jsonResponse({ ok: true, withdrawal: updated }, 200, corsHeaders);
  }

  return jsonResponse({ ok: false, error: 'Endpoint tidak ditemukan.' }, 404, corsHeaders);
}

function isValidBroadcastId(raw) {
  return typeof raw === 'string' && /^BC-[A-Za-z0-9_-]{4,64}$/.test(raw);
}

function normalizeBroadcastLevel(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'promo' || clean === 'warning') return clean;
  return 'info';
}

function normalizeBroadcastRecord(raw, fallbackId = '') {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || fallbackId || '').trim();
  const title = String(raw.title || '').trim();
  const message = String(raw.message || '').trim();
  if (!id || !title || !message) return null;
  const createdAt = Number(raw.createdAt || 0) || 0;
  const rawExp = raw.expiresAt === null || raw.expiresAt === undefined || raw.expiresAt === ''
    ? null
    : Number(raw.expiresAt);
  const expiresAt = rawExp && Number.isFinite(rawExp) && rawExp > 0 ? rawExp : null;
  return {
    id,
    title,
    message,
    level: normalizeBroadcastLevel(raw.level),
    createdAt,
    expiresAt,
    createdBy: String(raw.createdBy || ADMIN_EMAIL).trim().toLowerCase()
  };
}

function isBroadcastActive(rec, now = Date.now()) {
  if (!rec) return false;
  if (!rec.expiresAt) return true;
  return Number(rec.expiresAt) > now;
}

async function handleAdminBroadcasts(request, subPath, env, corsHeaders) {
  const googleCaller = await verifyFirebaseCaller(request, env);
  if (googleCaller.email !== ADMIN_EMAIL) {
    return jsonResponse({ ok: false, error: 'Akses ditolak. Fitur Broadcast khusus akun sayasukaduid@gmail.com.' }, 403, corsHeaders);
  }

  if (request.method === 'GET' && subPath === '/admin/broadcasts') {
    const res = await rtdbRequest(env, 'broadcasts', {}, googleCaller.idToken);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: `Gagal membaca daftar broadcast (HTTP ${res.status}).` }, 502, corsHeaders);
    }
    const rootMap = (res.data && typeof res.data === 'object') ? res.data : {};
    const broadcasts = Object.entries(rootMap)
      .map(([key, val]) => normalizeBroadcastRecord(val, key))
      .filter(Boolean)
      .sort((a, b) => b.createdAt - a.createdAt);
    return jsonResponse({ ok: true, broadcasts }, 200, corsHeaders);
  }

  if (request.method === 'POST' && subPath === '/admin/broadcasts') {
    const body = await readJsonObject(request);
    const title = String(body.title || '').replace(/\s+/g, ' ').trim();
    const message = String(body.message || '').replace(/\r\n/g, '\n').trim();
    if (title.length < 3 || title.length > 80) {
      return jsonResponse({ ok: false, error: 'Judul broadcast harus 3 sampai 80 karakter.' }, 400, corsHeaders);
    }
    if (message.length < 3 || message.length > 500) {
      return jsonResponse({ ok: false, error: 'Isi pesan broadcast harus 3 sampai 500 karakter.' }, 400, corsHeaders);
    }

    let durationDays = 7;
    if (body.durationDays !== undefined && body.durationDays !== '') {
      const parsedDays = Number(body.durationDays);
      if (!Number.isInteger(parsedDays) || parsedDays < 0 || parsedDays > 365) {
        return jsonResponse({ ok: false, error: 'Masa aktif broadcast harus 0 (permanen) atau 1-365 hari.' }, 400, corsHeaders);
      }
      durationDays = parsedDays;
    }

    const now = Date.now();
    const randSuffix = typeof crypto?.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
      : Math.random().toString(36).slice(2, 8).toUpperCase();
    const id = `BC-${now}-${randSuffix}`;
    const record = {
      id,
      title,
      message,
      level: normalizeBroadcastLevel(body.level),
      createdAt: now,
      expiresAt: durationDays > 0 ? now + (durationDays * 86400000) : null,
      createdBy: googleCaller.email
    };

    const saveRes = await rtdbRequest(
      env,
      `broadcasts/${encodeURIComponent(id)}`,
      { method: 'PUT', body: record },
      googleCaller.idToken
    );
    if (!saveRes.ok) {
      return jsonResponse({
        ok: false,
        error: `Gagal menyimpan broadcast ke database${formatRtdbErrorDetail(saveRes)}.`
      }, 502, corsHeaders);
    }
    await recordAdminAuditLog(
      env,
      googleCaller.email,
      'broadcast.create',
      id,
      `[${record.level.toUpperCase()}] ${record.title}`,
      googleCaller.idToken
    );
    return jsonResponse({ ok: true, broadcast: record }, 201, corsHeaders);
  }

  const delMatch = subPath.match(/^\/admin\/broadcasts\/([^/]+)$/);
  if (request.method === 'DELETE' && delMatch) {
    const id = safeDecodeUriSegment(delMatch[1]);
    if (!isValidBroadcastId(id)) {
      return jsonResponse({ ok: false, error: 'ID broadcast tidak valid.' }, 400, corsHeaders);
    }
    const bcPath = `broadcasts/${encodeURIComponent(id)}`;
    const curRes = await rtdbRequest(env, bcPath, {}, googleCaller.idToken);
    if (!curRes.ok && curRes.status >= 500) {
      return jsonResponse({ ok: false, error: 'Gagal membaca data broadcast dari database.' }, 502, corsHeaders);
    }
    if (!curRes.ok || !curRes.data) {
      return jsonResponse({ ok: false, error: 'Broadcast tidak ditemukan.' }, 404, corsHeaders);
    }
    const delRes = await rtdbRequest(env, bcPath, { method: 'DELETE' }, googleCaller.idToken);
    if (!delRes.ok) {
      return jsonResponse({ ok: false, error: 'Gagal menghapus broadcast dari database.' }, 502, corsHeaders);
    }
    await recordAdminAuditLog(
      env,
      googleCaller.email,
      'broadcast.delete',
      id,
      String(curRes.data.title || 'Broadcast dihapus'),
      googleCaller.idToken
    );
    return jsonResponse({ ok: true, deletedId: id }, 200, corsHeaders);
  }

  return jsonResponse({ ok: false, error: 'Endpoint broadcast admin tidak ditemukan.' }, 404, corsHeaders);
}

async function handleMemberBroadcasts(caller, env, corsHeaders) {
  const res = await rtdbRequest(env, 'broadcasts', {}, caller.idToken);
  if (!res.ok) {
    return jsonResponse({ ok: false, error: `Gagal memuat notifikasi member (HTTP ${res.status}).` }, 502, corsHeaders);
  }
  const now = Date.now();
  const rootMap = (res.data && typeof res.data === 'object') ? res.data : {};
  const broadcasts = Object.entries(rootMap)
    .map(([key, val]) => normalizeBroadcastRecord(val, key))
    .filter((rec) => isBroadcastActive(rec, now))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 25);
  return jsonResponse({ ok: true, broadcasts }, 200, corsHeaders);
}

function formatRtdbErrorDetail(res) {
  const status = Number(res?.status || 0);
  const rawErr = res?.data && typeof res.data === 'object' ? res.data.error : '';
  const cleanErr = String(rawErr || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!status && !cleanErr) return '';
  return cleanErr ? ` (HTTP ${status}: ${cleanErr})` : ` (HTTP ${status})`;
}

async function rollbackChildWithdrawal(env, uid, wdId, record, idToken) {
  const wdPath = `withdrawals/${encodeURIComponent(uid)}/${encodeURIComponent(wdId)}`;
  const delRes = await rtdbRequest(env, wdPath, { method: 'DELETE' }, idToken);
  if (delRes.ok) return true;
  const cancelRes = await rtdbRequest(
    env,
    wdPath,
    {
      method: 'PUT',
      body: {
        ...record,
        status: 'CANCELLED',
        adminNote: 'Dibatalkan otomatis (saldo tidak mencukupi)',
        updatedAt: Date.now()
      }
    },
    idToken
  );
  return cancelRes.ok;
}

async function saveWithdrawalViaChildNode(env, caller, record, idempotencyKey, corsHeaders) {
  const writeTs = Math.max(Number(record.createdAt || 0), Date.now());
  const childRecord = { ...record, createdAt: writeTs, updatedAt: writeTs };
  const childPath = `withdrawals/${encodeURIComponent(caller.uid)}/${encodeURIComponent(childRecord.id)}`;
  const childSaveRes = await rtdbRequest(
    env,
    childPath,
    { method: 'PUT', body: childRecord },
    caller.idToken
  );
  if (!childSaveRes.ok) {
    return jsonResponse(
      { ok: false, error: `Gagal menyimpan pengajuan penarikan ke database${formatRtdbErrorDetail(childSaveRes)}.` },
      502,
      corsHeaders
    );
  }

  const afterLedger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken);

  if (idempotencyKey) {
    const matching = Object.values(afterLedger.wdMap)
      .filter((w) => w && w.idempotencyKey === idempotencyKey)
      .sort((a, b) => (Number(a.createdAt || 0) - Number(b.createdAt || 0)) || String(a.id).localeCompare(String(b.id)));
    if (matching.length > 1 && matching[0].id !== childRecord.id) {
      await rollbackChildWithdrawal(env, caller.uid, childRecord.id, childRecord, caller.idToken);
      return jsonResponse({
        ok: true,
        idempotent: true,
        withdrawal: matching[0],
        summary: afterLedger.summary
      }, 200, corsHeaders);
    }
  }

  const budget = Math.max(0, afterLedger.summary.totalLivePaidNet - afterLedger.summary.completedWithdrawTotal);
  const pendingAsc = Object.values(afterLedger.wdMap)
    .filter((w) => w && w.status === 'PENDING' && w.id)
    .sort((a, b) => (Number(a.createdAt || 0) - Number(b.createdAt || 0)) || String(a.id).localeCompare(String(b.id)));

  let acceptedPendingTotal = 0;
  let ourAccepted = false;
  for (const w of pendingAsc) {
    const amt = Math.max(0, Number(w.amount || 0));
    if (acceptedPendingTotal + amt <= budget) {
      acceptedPendingTotal += amt;
      if (w.id === childRecord.id) {
        ourAccepted = true;
      }
    }
  }

  if (!ourAccepted) {
    await rollbackChildWithdrawal(env, caller.uid, childRecord.id, childRecord, caller.idToken);
    const remaining = Math.max(0, budget - acceptedPendingTotal);
    return jsonResponse({
      ok: false,
      error: `Saldo Live tersedia (Rp${remaining.toLocaleString('id-ID')}) tidak mencukupi untuk penarikan Rp${childRecord.amount.toLocaleString('id-ID')}.`
    }, 400, corsHeaders);
  }

  const correctedSummary = {
    ...afterLedger.summary,
    pendingWithdrawTotal: acceptedPendingTotal,
    availableBalance: Math.max(0, budget - acceptedPendingTotal)
  };
  await notifyAdminNewWithdrawal(env, childRecord);
  return jsonResponse({ ok: true, withdrawal: childRecord, summary: correctedSummary }, 201, corsHeaders);
}

async function notifyAdminNewWithdrawal(env, record, ctx) {
  if (!record) return;
  const wibTime = new Date(record.createdAt || Date.now()).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const feeAmt = Math.max(0, Number(record.fee || 0));
  const netAmt = Math.max(0, Number(record.netAmount ?? (Number(record.amount || 0) - feeAmt)));
  const msg = [
    '💸 Pengajuan Penarikan Baru (ZeroixID Merchant)',
    `ID: ${record.id}`,
    `Member: ${record.email || record.uid}`,
    `E-Wallet: ${record.ewallet} · ${record.accountNumber} (${record.accountName})`,
    `Nominal Tarik: Rp${Number(record.amount || 0).toLocaleString('id-ID')}`,
    `Biaya Admin: ${feeAmt > 0 ? `Rp${feeAmt.toLocaleString('id-ID')}` : 'Rp0 (Gratis)'}`,
    `Diterima (Transfer): Rp${netAmt.toLocaleString('id-ID')}`,
    `Waktu: ${wibTime} WIB`,
    'Konfirmasi jadwal jam 20.00 WIB di Panel Admin.'
  ].join('\n');
  await sendAdminTelegramAlert(env, msg, ctx);
}

function parseWithdrawalPayload(body, request) {
  const ewallet = normalizeEwalletCode(body.ewallet);
  if (!ewallet || !SUPPORTED_EWALLETS.includes(ewallet)) {
    return { error: 'Pilih E-Wallet tujuan: GoPay, DANA, ShopeePay, atau OVO.' };
  }
  const rawPhone = validateEwalletPhone(body.accountNumber || body.phone);
  if (!rawPhone) {
    return { error: 'Nomor HP E-Wallet tidak valid (contoh: 081234567890).' };
  }
  const accountName = String(body.accountName || '').trim();
  if (accountName.length < 2 || accountName.length > 60) {
    return { error: 'Nama pemilik akun E-Wallet harus 2 sampai 60 karakter.' };
  }
  const amount = parseStrictPositiveInt(body.amount);
  if (!amount || amount < MIN_WITHDRAWAL_AMOUNT || amount > 100000000) {
    return {
      error: `Nominal penarikan harus bilangan bulat antara Rp${MIN_WITHDRAWAL_AMOUNT.toLocaleString('id-ID')} sampai Rp100.000.000.`
    };
  }
  const idempotencyKey = normalizeIdempotencyKey(
    body.idempotencyKey || body.idempotency_key || request.headers.get('Idempotency-Key')
  );
  return { ewallet, rawPhone, accountName, amount, idempotencyKey };
}

async function handleCreateMerchantWithdrawal(request, caller, env, corsHeaders, ctx) {
  const parsed = parseWithdrawalPayload(await readJsonObject(request), request);
  if (parsed.error) {
    return jsonResponse({ ok: false, error: parsed.error }, 400, corsHeaders);
  }

  const { ewallet, rawPhone, accountName, amount, idempotencyKey } = parsed;
  const [roleInfo, settingsRes] = await Promise.all([
    resolveCallerRoleServer(caller, env),
    rtdbRequest(env, 'gateway_settings', {}, caller.idToken)
  ]);
  const gatewaySettings = (settingsRes.ok && settingsRes.data && typeof settingsRes.data === 'object')
    ? normalizeGatewaySettings(settingsRes.data)
    : normalizeGatewaySettings({});
  const limits = getRoleLimits(roleInfo.role, gatewaySettings);
  if (amount > limits.maxWithdrawalAmount) {
    return jsonResponse({
      ok: false,
      error: `Batas maksimal penarikan untuk role ${roleInfo.role} adalah Rp${limits.maxWithdrawalAmount.toLocaleString('id-ID')} per pengajuan.`
    }, 400, corsHeaders);
  }
  const withdrawFee = computeWithdrawalFee(roleInfo.role, gatewaySettings);
  if (amount <= withdrawFee) {
    return jsonResponse({
      ok: false,
      error: `Nominal penarikan harus lebih besar dari biaya admin (Rp${withdrawFee.toLocaleString('id-ID')}).`
    }, 400, corsHeaders);
  }
  const netAmount = amount - withdrawFee;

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
    fee: withdrawFee,
    netAmount,
    status: 'PENDING',
    transferRef: '',
    adminNote: 'Menunggu konfirmasi Admin Utama tiap jam 8 malam / 20.00 WIB (di atas jam 8 malam diproses keesokan harinya)',
    ...(idempotencyKey ? { idempotencyKey } : {}),
    createdAt: now,
    updatedAt: now,
    processedAt: null
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const ledger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken, { strictWithdrawals: true });
    if (idempotencyKey) {
      const existing = Object.values(ledger.wdMap).find((w) => w && w.idempotencyKey === idempotencyKey);
      if (existing) {
        return jsonResponse({ ok: true, idempotent: true, withdrawal: existing, summary: ledger.summary }, 200, corsHeaders);
      }
    }

    const pendingWdCount = Object.values(ledger.wdMap).filter((w) => w && w.status === 'PENDING').length;
    if (limits.maxPendingWithdrawals !== null && pendingWdCount >= limits.maxPendingWithdrawals) {
      return jsonResponse({
        ok: false,
        error: `Role ${roleInfo.role} maksimal memiliki ${limits.maxPendingWithdrawals} antrean penarikan PENDING secara bersamaan.`
      }, 429, corsHeaders);
    }

    if (amount > ledger.summary.availableBalance) {
      return jsonResponse({
        ok: false,
        error: `Saldo Live tersedia (Rp${ledger.summary.availableBalance.toLocaleString('id-ID')}) tidak mencukupi untuk penarikan Rp${amount.toLocaleString('id-ID')}.`
      }, 400, corsHeaders);
    }

    const nextWdMap = { ...ledger.wdMap, [wdId]: record };
    const saveRes = await rtdbRequest(
      env,
      `withdrawals/${encodeURIComponent(caller.uid)}`,
      { method: 'PUT', body: nextWdMap, ifMatch: ledger.wdEtag || undefined },
      caller.idToken
    );

    if (saveRes.status === 412) {
      continue;
    }
    if (saveRes.status === 400 || saveRes.status === 401 || saveRes.status === 403) {
      return await saveWithdrawalViaChildNode(env, caller, record, idempotencyKey, corsHeaders);
    }
    if (!saveRes.ok) {
      return jsonResponse(
        { ok: false, error: `Gagal menyimpan pengajuan penarikan ke database${formatRtdbErrorDetail(saveRes)}.` },
        502,
        corsHeaders
      );
    }

    const nextSummary = {
      ...ledger.summary,
      pendingWithdrawTotal: ledger.summary.pendingWithdrawTotal + amount,
      availableBalance: Math.max(0, ledger.summary.availableBalance - amount)
    };
    await notifyAdminNewWithdrawal(env, record, ctx);
    return jsonResponse({ ok: true, withdrawal: record, summary: nextSummary }, 201, corsHeaders);
  }

  return jsonResponse({
    ok: false,
    error: 'Permintaan penarikan bersamaan terdeteksi, silakan coba lagi.'
  }, 409, corsHeaders);
}

async function handleMerchantEwalletDestinations(request, subPath, caller, env, corsHeaders) {
  const basePath = `merchant_ewallets/${encodeURIComponent(caller.uid)}`;

  if (request.method === 'GET' && subPath === '/withdrawals/destinations') {
    const res = await rtdbRequest(env, basePath, {}, caller.idToken);
    if (!res.ok) {
      return jsonResponse({ ok: false, error: `Gagal memuat daftar E-Wallet tersimpan (HTTP ${res.status}).` }, 502, corsHeaders);
    }
    const rawMap = (res.data && typeof res.data === 'object') ? res.data : {};
    const destinations = Object.entries(rawMap)
      .map(([key, item]) => (item && typeof item === 'object' ? { ...item, id: item.id || key } : null))
      .filter((item) => item && item.ewallet && item.accountNumber)
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    return jsonResponse({ ok: true, destinations }, 200, corsHeaders);
  }

  if (request.method === 'POST' && subPath === '/withdrawals/destinations') {
    const body = await readJsonObject(request);
    const ewallet = normalizeEwalletCode(body.ewallet);
    if (!ewallet || !SUPPORTED_EWALLETS.includes(ewallet)) {
      return jsonResponse({ ok: false, error: 'Pilih E-Wallet valid: GoPay, DANA, ShopeePay, atau OVO.' }, 400, corsHeaders);
    }
    const accountNumber = validateEwalletPhone(body.accountNumber || body.phone);
    if (!accountNumber) {
      return jsonResponse({ ok: false, error: 'Nomor HP E-Wallet tidak valid (contoh: 081234567890).' }, 400, corsHeaders);
    }
    const accountName = String(body.accountName || '').trim();
    if (accountName.length < 2 || accountName.length > 60) {
      return jsonResponse({ ok: false, error: 'Nama pemilik akun E-Wallet harus 2 sampai 60 karakter.' }, 400, corsHeaders);
    }

    const [existingRes, roleInfo] = await Promise.all([
      rtdbRequest(env, basePath, {}, caller.idToken),
      resolveCallerRoleServer(caller, env)
    ]);
    const limits = getRoleLimits(roleInfo.role);
    const rawMap = (existingRes.ok && existingRes.data && typeof existingRes.data === 'object') ? existingRes.data : {};
    const destId = sanitizeRtdbKey(`EW_${ewallet}_${accountNumber}`);
    const existingList = Object.keys(rawMap);
    if (!rawMap[destId] && limits.maxSavedEwallets !== null && existingList.length >= limits.maxSavedEwallets) {
      return jsonResponse({
        ok: false,
        error: `Role ${roleInfo.role} maksimal menyimpan ${limits.maxSavedEwallets} rekening E-Wallet favorit.`
      }, 400, corsHeaders);
    }

    const record = {
      id: destId,
      ewallet,
      accountNumber,
      accountName,
      createdAt: rawMap[destId]?.createdAt || Date.now(),
      updatedAt: Date.now()
    };
    const saveRes = await rtdbRequest(
      env,
      `${basePath}/${encodeURIComponent(destId)}`,
      { method: 'PUT', body: record },
      caller.idToken
    );
    if (!saveRes.ok) {
      return jsonResponse({ ok: false, error: 'Gagal menyimpan rekening E-Wallet favorit.' }, 502, corsHeaders);
    }
    return jsonResponse({ ok: true, destination: record }, 201, corsHeaders);
  }

  const delMatch = subPath.match(/^\/withdrawals\/destinations\/([^/]+)$/);
  if (request.method === 'DELETE' && delMatch) {
    const destId = safeDecodeUriSegment(delMatch[1]);
    if (!isValidRtdbSegment(destId)) {
      return jsonResponse({ ok: false, error: 'ID rekening E-Wallet tidak valid.' }, 400, corsHeaders);
    }
    const delRes = await rtdbRequest(
      env,
      `${basePath}/${encodeURIComponent(destId)}`,
      { method: 'DELETE' },
      caller.idToken
    );
    if (!delRes.ok) {
      return jsonResponse({ ok: false, error: 'Gagal menghapus rekening E-Wallet tersimpan.' }, 502, corsHeaders);
    }
    return jsonResponse({ ok: true, deletedId: destId }, 200, corsHeaders);
  }

  return null;
}

async function handleMerchantWithdrawals(request, subPath, caller, env, corsHeaders, ctx) {
  if (subPath === '/withdrawals/destinations' || subPath.startsWith('/withdrawals/destinations/')) {
    const destRes = await handleMerchantEwalletDestinations(request, subPath, caller, env, corsHeaders);
    if (destRes) return destRes;
  }

  if (request.method === 'GET' && subPath === '/withdrawals') {
    const { summary, withdrawals, warning } = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken);
    return jsonResponse({ ok: true, summary, withdrawals, ...(warning ? { warning } : {}) }, 200, corsHeaders);
  }

  if (request.method === 'POST' && subPath === '/withdrawals') {
    return await handleCreateMerchantWithdrawal(request, caller, env, corsHeaders, ctx);
  }

  const wdCancelMatch = subPath.match(/^\/withdrawals\/([^/]+)\/cancel$/);
  if (request.method === 'POST' && wdCancelMatch) {
    const wdId = safeDecodeUriSegment(wdCancelMatch[1]);
    if (!isValidWithdrawalId(wdId)) {
      return jsonResponse({ ok: false, error: 'ID penarikan tidak valid.' }, 400, corsHeaders);
    }
    const wdPath = `withdrawals/${encodeURIComponent(caller.uid)}/${encodeURIComponent(wdId)}`;
    const curRes = await rtdbRequest(env, wdPath, { etag: true }, caller.idToken);
    if (!curRes.ok && curRes.status >= 500) {
      return jsonResponse({ ok: false, error: 'Gagal membaca data penarikan dari database.' }, 502, corsHeaders);
    }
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
    const saveRes = await rtdbRequest(
      env,
      wdPath,
      { method: 'PUT', body: updated, ifMatch: curRes.etag || undefined },
      caller.idToken
    );
    if (saveRes.status === 412) {
      return jsonResponse({ ok: false, error: 'Status penarikan berubah secara bersamaan, silakan muat ulang.' }, 409, corsHeaders);
    }
    if (!saveRes.ok) {
      return jsonResponse({ ok: false, error: 'Gagal menyimpan pembatalan penarikan.' }, 502, corsHeaders);
    }
    const nextLedger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken, { strictWithdrawals: true });
    return jsonResponse({ ok: true, withdrawal: updated, summary: nextLedger.summary }, 200, corsHeaders);
  }

  const wdGetMatch = subPath.match(/^\/withdrawals\/([^/]+)$/);
  if (request.method === 'GET' && wdGetMatch) {
    const wdId = safeDecodeUriSegment(wdGetMatch[1]);
    if (!isValidWithdrawalId(wdId)) {
      return jsonResponse({ ok: false, error: 'ID penarikan tidak valid.' }, 400, corsHeaders);
    }
    const wdPath = `withdrawals/${encodeURIComponent(caller.uid)}/${encodeURIComponent(wdId)}`;
    const curRes = await rtdbRequest(env, wdPath, {}, caller.idToken);
    if (!curRes.ok && curRes.status >= 500) {
      return jsonResponse({ ok: false, error: 'Gagal membaca data penarikan dari database.' }, 502, corsHeaders);
    }
    if (!curRes.ok || !curRes.data) {
      return jsonResponse({ ok: false, error: 'Data penarikan tidak ditemukan.' }, 404, corsHeaders);
    }
    const ledger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken, { strictWithdrawals: true });
    return jsonResponse({ ok: true, withdrawal: curRes.data, summary: ledger.summary }, 200, corsHeaders);
  }

  return null;
}

async function handlePublicOrderLookup(orderIdRaw, env, corsHeaders, ctx) {
  const safeId = sanitizeRtdbKey(safeDecodeUriSegment(orderIdRaw));
  if (!safeId) {
    return jsonResponse({ ok: false, error: 'ID pembayaran tidak valid.' }, 400, corsHeaders);
  }
  const idxRes = await rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(safeId)}`);
  if (!idxRes.ok && idxRes.status >= 500) {
    return jsonResponse({ ok: false, error: 'Gagal mengakses indeks pembayaran.' }, 502, corsHeaders);
  }
  const uid = String(idxRes?.data?.uid || '').trim();
  const invoiceKey = String(idxRes?.data?.invoiceKey || '').trim();
  if (!uid || !invoiceKey) {
    return jsonResponse({ ok: false, error: 'Link pembayaran tidak ditemukan atau sudah kedaluwarsa.' }, 404, corsHeaders);
  }

  const invRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(invoiceKey)}`);
  if (!invRes.ok || !invRes.data || typeof invRes.data !== 'object') {
    return jsonResponse({ ok: false, error: 'Data invoice tidak ditemukan.' }, 404, corsHeaders);
  }

  let inv = invRes.data;
  const remoteId = inv.gatewayOrderId || '';
  if (inv.status === 'PENDING' && remoteId) {
    const apiKey = String(inv.mode === 'test' ? env.JAGOBAYAR_KEY_TEST : env.JAGOBAYAR_KEY_LIVE || '').trim();
    if (apiKey) {
      try {
        const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders/${encodeURIComponent(remoteId)}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
        });
        const jJson = await jRes.json().catch(() => null);
        if (jRes.ok && jJson?.data) {
          const prevStatus = inv.status;
          inv = normalizeJagoOrderToInvoice(jJson.data, inv);
          await rtdbRequest(env, `qris_invoices/${encodeURIComponent(uid)}/${encodeURIComponent(invoiceKey)}`, {
            method: 'PUT',
            body: inv
          }).catch(() => null);
          if (inv.status === 'PAID') {
            await recordLiveEarningIfPaid(env, uid, inv);
            if (prevStatus !== 'PAID') {
              await forwardMerchantCallback(env, uid, 'invoice.paid', {
                invoiceId: inv.id,
                gatewayOrderId: inv.gatewayOrderId,
                totalAmount: inv.totalAmount,
                status: 'PAID',
                paidAt: inv.paidAt
              }, ctx);
            }
          }
        }
      } catch {
        // Return cached snapshot if upstream refresh momentarily fails
      }
    }
  }

  const now = Date.now();
  const effectiveStatus = (inv.status === 'PENDING' && inv.expiresAt && Number(inv.expiresAt) <= now)
    ? 'EXPIRED'
    : inv.status;

  const profRes = await rtdbRequest(env, `merchant_bot_profiles/${encodeURIComponent(uid)}`).catch(() => null);
  const prof = (profRes && profRes.ok && profRes.data && typeof profRes.data === 'object') ? profRes.data : {};
  const merchantName = String(prof.storeName || DEFAULT_STORE_NAME).trim() || DEFAULT_STORE_NAME;
  const merchantWa = String(prof.storeWhatsapp || DEFAULT_STORE_WHATSAPP).replace(/[^0-9]/g, '') || DEFAULT_STORE_WHATSAPP;

  return jsonResponse({
    ok: true,
    payment: {
      id: inv.id,
      gatewayOrderId: inv.gatewayOrderId || '',
      orderRef: inv.orderRef || 'Pembayaran Zeroix QRIS',
      channel: inv.channel || 'Zeroix QRIS',
      baseAmount: Number(inv.baseAmount || 0),
      fee: Number(inv.fee || 0),
      uniqueCode: Number(inv.uniqueCode || 0),
      totalAmount: Number(inv.totalAmount || 0),
      dynamicQris: effectiveStatus === 'PENDING' ? String(inv.dynamicQris || '') : '',
      status: effectiveStatus,
      mode: inv.mode === 'test' ? 'test' : 'live',
      createdAt: inv.createdAt || null,
      expiresAt: inv.expiresAt || null,
      paidAt: inv.paidAt || null,
      merchant: {
        name: merchantName,
        owner: DEFAULT_STORE_OWNER,
        whatsapp: merchantWa
      }
    }
  }, 200, corsHeaders);
}

async function handleAdminOverview(request, env, corsHeaders) {
  const googleCaller = await verifyFirebaseCaller(request, env);
  if (googleCaller.email !== ADMIN_EMAIL) {
    return jsonResponse({ ok: false, error: 'Akses ditolak. Khusus Administrator Utama.' }, 403, corsHeaders);
  }

  const [usersRes, premRes, wdRes, earnRes, invRes] = await Promise.all([
    rtdbRequest(env, 'users', {}, googleCaller.idToken),
    rtdbRequest(env, 'premium_users', {}, googleCaller.idToken),
    rtdbRequest(env, 'withdrawals', {}, googleCaller.idToken),
    rtdbRequest(env, 'merchant_live_earnings', {}, googleCaller.idToken),
    rtdbRequest(env, 'qris_invoices', {}, googleCaller.idToken)
  ]);

  if (!usersRes.ok && usersRes.status >= 500) {
    return jsonResponse({ ok: false, error: 'Gagal membaca data member dari database.' }, 502, corsHeaders);
  }

  const now = Date.now();
  const todayKey = getWibDateParts(now).dayKey;
  const premByEmail = new Map();
  const premRoot = (premRes.ok && premRes.data && typeof premRes.data === 'object') ? premRes.data : {};
  Object.values(premRoot).forEach((rec) => {
    if (!rec || !rec.email) return;
    const em = String(rec.email).trim().toLowerCase();
    premByEmail.set(em, rec);
  });

  const usersRoot = (usersRes.ok && usersRes.data && typeof usersRes.data === 'object') ? usersRes.data : {};
  const wdRoot = (wdRes.ok && wdRes.data && typeof wdRes.data === 'object') ? wdRes.data : {};
  const invRoot = (invRes.ok && invRes.data && typeof invRes.data === 'object') ? invRes.data : {};
  const earnRoot = (earnRes.ok && earnRes.data && typeof earnRes.data === 'object') ? earnRes.data : {};

  let pendingWithdrawalsCount = 0;
  let pendingWithdrawalsAmount = 0;
  const perUserStats = new Map();
  const ensureUserStat = (uidKey) => {
    const cleanUid = String(uidKey || '').trim();
    if (!perUserStats.has(cleanUid)) {
      perUserStats.set(cleanUid, {
        emailHint: '',
        totalLivePaidNet: 0,
        todayLivePaidNet: 0,
        pendingWithdrawTotal: 0,
        completedWithdrawTotal: 0,
        invoiceCount: 0,
        paidInvoiceCount: 0,
        withdrawalCount: 0
      });
    }
    return perUserStats.get(cleanUid);
  };

  Object.entries(wdRoot).forEach(([uidKey, userMap]) => {
    if (!userMap || typeof userMap !== 'object') return;
    const st = ensureUserStat(uidKey);
    Object.values(userMap).forEach((w) => {
      if (!w || typeof w !== 'object') return;
      if (w.email && !st.emailHint) st.emailHint = String(w.email).trim().toLowerCase();
      st.withdrawalCount += 1;
      const amt = Math.max(0, Number(w.amount || 0));
      if (w.status === 'PENDING') {
        pendingWithdrawalsCount += 1;
        pendingWithdrawalsAmount += amt;
        st.pendingWithdrawTotal += amt;
      } else if (w.status === 'COMPLETED') {
        st.completedWithdrawTotal += amt;
      }
    });
  });

  const dedupeLive = new Map();
  let totalPlatformFees = 0;
  Object.entries(invRoot).forEach(([uidKey, invMap]) => {
    if (!invMap || typeof invMap !== 'object') return;
    const st = ensureUserStat(uidKey);
    Object.entries(invMap).forEach(([invKey, inv]) => {
      if (!inv || typeof inv !== 'object') return;
      st.invoiceCount += 1;
      if (String(inv.status || '').trim().toUpperCase() !== 'PAID') return;
      if (String(inv.mode || '').trim().toLowerCase() === 'test') return;
      const amt = resolveInvoiceNetAmount(inv);
      const fee = Math.max(0, Number(inv.fee || 0));
      const paidAt = Number(inv.paidAt || inv.updatedAt || inv.createdAt || 0) || 0;
      dedupeLive.set(`${uidKey}:${inv.id || invKey}`, { uidKey, amt, fee, paidAt });
    });
  });

  Object.entries(earnRoot).forEach(([uidKey, eMap]) => {
    if (!eMap || typeof eMap !== 'object') return;
    ensureUserStat(uidKey);
    Object.entries(eMap).forEach(([eKey, entry]) => {
      if (!entry || String(entry.mode || 'live').toLowerCase() === 'test') return;
      const composite = `${uidKey}:${entry.id || eKey}`;
      if (!dedupeLive.has(composite)) {
        dedupeLive.set(composite, {
          uidKey,
          amt: Math.max(0, Number(entry.baseAmount || 0)),
          fee: 0,
          paidAt: Number(entry.paidAt || 0) || 0
        });
      }
    });
  });

  let totalLiveVolume = 0;
  let todayWibVolume = 0;
  let totalLiveTransactions = 0;
  dedupeLive.forEach((entry) => {
    totalLiveVolume += entry.amt;
    totalPlatformFees += entry.fee;
    totalLiveTransactions += 1;
    const st = ensureUserStat(entry.uidKey);
    st.totalLivePaidNet += entry.amt;
    st.paidInvoiceCount += 1;
    if (entry.paidAt && getWibDateParts(entry.paidAt).dayKey === todayKey) {
      todayWibVolume += entry.amt;
      st.todayLivePaidNet += entry.amt;
    }
  });

  const allMemberUids = new Set([
    ...Object.keys(usersRoot),
    ...Array.from(perUserStats.keys())
  ]);
  const members = Array.from(allMemberUids)
    .map((uidKey) => {
      const u = (usersRoot[uidKey] && typeof usersRoot[uidKey] === 'object') ? usersRoot[uidKey] : null;
      const st = perUserStats.get(uidKey) || ensureUserStat(uidKey);
      if (!u && st.invoiceCount === 0 && st.withdrawalCount === 0 && st.totalLivePaidNet === 0) {
        return null;
      }
      const email = String(u?.email || st.emailHint || '').trim().toLowerCase();
      const premRec = email ? premByEmail.get(email) : null;
      const premExp = premRec?.expiresAt ? Number(premRec.expiresAt) : null;
      const isActivePrem = Boolean(premRec && (!premExp || premExp > now));
      const effectiveRole = email === ADMIN_EMAIL
        ? 'admin'
        : isActivePrem
          ? 'premium'
          : 'member';
      const availableBalance = Math.max(0, st.totalLivePaidNet - st.pendingWithdrawTotal - st.completedWithdrawTotal);
      return {
        uid: String(u?.uid || uidKey),
        name: String(u?.name || email || `Akun ${String(uidKey).slice(0, 8)}`),
        email,
        effectiveRole,
        premiumExpiresAt: isActivePrem ? premExp : null,
        lastLoginAt: Number(u?.lastLoginAt || 0) || null,
        totalLivePaidNet: st.totalLivePaidNet,
        todayLivePaidNet: st.todayLivePaidNet,
        availableBalance,
        pendingWithdrawTotal: st.pendingWithdrawTotal,
        completedWithdrawTotal: st.completedWithdrawTotal,
        invoiceCount: st.invoiceCount,
        paidInvoiceCount: st.paidInvoiceCount,
        withdrawalCount: st.withdrawalCount
      };
    })
    .filter(Boolean)
    .sort((a, b) => (Number(b.lastLoginAt || 0) - Number(a.lastLoginAt || 0)) || (b.availableBalance - a.availableBalance));

  let activePremiumCount = 0;
  premByEmail.forEach((rec) => {
    const exp = rec.expiresAt ? Number(rec.expiresAt) : null;
    if (!exp || exp > now) activePremiumCount += 1;
  });

  return jsonResponse({
    ok: true,
    summary: {
      totalMembers: members.length,
      activePremiumCount,
      todayWibVolume,
      totalLiveVolume,
      totalPlatformFees,
      totalLiveTransactions,
      pendingWithdrawalsCount,
      pendingWithdrawalsAmount,
      todayWibDate: todayKey,
      adminTelegramAlert: Boolean(stripOuterQuotes(env.ADMIN_TELEGRAM_BOT_TOKEN) && stripOuterQuotes(env.ADMIN_TELEGRAM_CHAT_ID))
    },
    members
  }, 200, corsHeaders);
}

async function handleAdminUserDetail(request, targetUidRaw, env, corsHeaders) {
  const googleCaller = await verifyFirebaseCaller(request, env);
  if (googleCaller.email !== ADMIN_EMAIL) {
    return jsonResponse({ ok: false, error: 'Akses ditolak. Khusus Administrator Utama.' }, 403, corsHeaders);
  }
  const targetUid = safeDecodeUriSegment(targetUidRaw);
  if (!isValidRtdbSegment(targetUid)) {
    return jsonResponse({ ok: false, error: 'UID akun member tidak valid.' }, 400, corsHeaders);
  }

  const encodedUid = encodeURIComponent(targetUid);
  const [userRes, invRes, botRes, ledger] = await Promise.all([
    rtdbRequest(env, `users/${encodedUid}`, {}, googleCaller.idToken),
    rtdbRequest(env, `qris_invoices/${encodedUid}`, {}, googleCaller.idToken),
    rtdbRequest(env, `merchant_bot_profiles/${encodedUid}`, {}, googleCaller.idToken),
    computeMerchantBalanceAndWithdrawals(targetUid, env, googleCaller.idToken)
  ]);

  if (!userRes.ok && userRes.status >= 500) {
    return jsonResponse({ ok: false, error: 'Gagal membaca profil akun dari database.' }, 502, corsHeaders);
  }

  const userDoc = (userRes.ok && userRes.data && typeof userRes.data === 'object') ? userRes.data : null;
  const botDoc = (botRes.ok && botRes.data && typeof botRes.data === 'object') ? botRes.data : null;
  const invMap = (invRes.ok && invRes.data && typeof invRes.data === 'object') ? invRes.data : {};

  const invoices = Object.entries(invMap)
    .map(([key, inv]) => {
      if (!inv || typeof inv !== 'object') return null;
      return {
        id: String(inv.id || key),
        gatewayOrderId: String(inv.gatewayOrderId || ''),
        orderRef: String(inv.orderRef || 'Tagihan Zeroix'),
        channel: String(inv.channel || 'Zeroix QRIS'),
        mode: String(inv.mode || 'live').toLowerCase() === 'test' ? 'test' : 'live',
        status: String(inv.status || 'PENDING').toUpperCase(),
        baseAmount: resolveInvoiceNetAmount(inv),
        fee: Math.max(0, Number(inv.fee || 0)),
        uniqueCode: Math.max(0, Number(inv.uniqueCode || 0)),
        totalAmount: Math.max(0, Number(inv.totalAmount || 0)),
        paidBy: String(inv.paidBy || ''),
        issuer: String(inv.issuer || ''),
        createdAt: Number(inv.createdAt || 0) || null,
        expiresAt: Number(inv.expiresAt || 0) || null,
        paidAt: Number(inv.paidAt || 0) || null
      };
    })
    .filter(Boolean)
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .slice(0, 100);

  const withdrawals = (Array.isArray(ledger.withdrawals) ? ledger.withdrawals : []).map((w) => {
    if (!w || typeof w !== 'object') return w;
    const { idempotencyKey: _omit, ...cleanWd } = w;
    return cleanWd;
  });
  if (!userDoc && !botDoc && invoices.length === 0 && withdrawals.length === 0 && ledger.summary.totalLivePaidNet === 0) {
    return jsonResponse({ ok: false, error: 'Akun member tidak ditemukan.' }, 404, corsHeaders);
  }

  const email = String(
    userDoc?.email || botDoc?.email || withdrawals[0]?.email || ''
  ).trim().toLowerCase();

  let effectiveRole = email === ADMIN_EMAIL ? 'admin' : 'member';
  let premiumExpiresAt = null;
  if (email && effectiveRole !== 'admin') {
    const premRes = await rtdbRequest(env, `premium_users/${encodeURIComponent(emailToKey(email))}`, {}, googleCaller.idToken);
    const prem = (premRes.ok && premRes.data && typeof premRes.data === 'object') ? premRes.data : null;
    if (prem && String(prem.email || '').trim().toLowerCase() === email) {
      const exp = prem.expiresAt ? Number(prem.expiresAt) : null;
      if (!exp || exp > Date.now()) {
        effectiveRole = 'premium';
        premiumExpiresAt = exp;
      }
    }
  }

  return jsonResponse({
    ok: true,
    account: {
      uid: String(userDoc?.uid || targetUid),
      name: String(userDoc?.name || email || `Akun ${targetUid.slice(0, 8)}`),
      email,
      photoUrl: String(userDoc?.photoUrl || ''),
      effectiveRole,
      premiumExpiresAt,
      lastLoginAt: Number(userDoc?.lastLoginAt || 0) || null,
      hasBotKey: Boolean(botDoc && botDoc.active !== false && botDoc.maskedKey),
      botLabel: String(botDoc?.label || ''),
      callbackUrl: String(botDoc?.callbackUrl || '')
    },
    summary: ledger.summary,
    invoices,
    withdrawals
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

    if (isBrowserOriginRejected(request, env, pathname)) {
      return jsonResponse({ ok: false, error: 'Origin tidak diizinkan oleh kebijakan CORS ZeroixID Merchant.' }, 403, corsHeaders);
    }

    try {
      // 1. Health Check
      if (request.method === 'GET' && (pathname === '/' || pathname === '/health')) {
        const fb = getFirebasePublicConfig(env);
        const maintenance = await getMaintenanceState(env);
        return jsonResponse({
          ok: true,
          service: 'ZeroixID Merchant Cloudflare Worker',
          securityVersion: '2026-12-26-r3',
          jagobayarMode: String(env.JAGOBAYAR_MODE || 'live').toLowerCase() === 'test' ? 'test' : 'live',
          maintenance,
          configured: {
            firebaseConfig: hasCompleteFirebaseConfig(fb),
            rtdbAdminAuth: Boolean(getServiceAccountCredentials(env) || env.FIREBASE_RTDB_SECRET),
            botApiKeyReady: Boolean(getServiceAccountCredentials(env) || env.FIREBASE_RTDB_SECRET),
            jagobayarTest: Boolean(env.JAGOBAYAR_KEY_TEST),
            jagobayarLive: Boolean(env.JAGOBAYAR_KEY_LIVE),
            jagobayarWebhook: Boolean(env.JAGOBAYAR_WEBHOOK_SECRET),
            adminTelegramAlert: Boolean(stripOuterQuotes(env.ADMIN_TELEGRAM_BOT_TOKEN) && stripOuterQuotes(env.ADMIN_TELEGRAM_CHAT_ID))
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
        const maintenance = await getMaintenanceState(env);
        return jsonResponse({
          ok: true,
          firebase: fb,
          maintenance,
          gateway: {
            gatewayMode: String(env.JAGOBAYAR_MODE || 'live').toLowerCase() === 'test' ? 'test' : 'live',
            sandboxAvailable: Boolean(env.JAGOBAYAR_KEY_TEST),
            liveAvailable: Boolean(env.JAGOBAYAR_KEY_LIVE),
            webhookConfigured: Boolean(env.JAGOBAYAR_WEBHOOK_SECRET)
          }
        }, 200, corsHeaders);
      }

      // 3. ZeroixID Merchant Webhook Receiver (HMAC-SHA256 Raw Body)
      if (request.method === 'POST' && (pathname === '/gateway/webhook' || pathname === '/jagobayar/webhook')) {
        return await handleJagoBayarWebhook(request, env, corsHeaders, ctx);
      }

      // 3b. Public Checkout / Payment Link Lookup (tanpa login merchant, hanya field aman)
      const publicOrderMatch = pathname.match(/^\/(?:gateway|jagobayar)\/public\/orders\/([^/]+)$/);
      if (request.method === 'GET' && publicOrderMatch) {
        return await handlePublicOrderLookup(publicOrderMatch[1], env, corsHeaders, ctx);
      }

      // 3c. Public Comments / Ulasan (tanpa akses langsung ke Firebase RTDB)
      if (pathname === '/gateway/public/comments' || pathname === '/jagobayar/public/comments') {
        return await handlePublicComments(request, env, corsHeaders);
      }

      // 4. Authenticated Merchant & Node.js Bot Routes (Google Firebase Token ATAU X-API-Key Bot)
      if (pathname.startsWith('/gateway/') || pathname.startsWith('/jagobayar/')) {
        const subPath = pathname.replace(/^\/(gateway|jagobayar)/, '');

        // Verifikasi Sesi Login Google & Sinkronisasi Role/Profil dari Server
        if ((request.method === 'GET' || request.method === 'POST') && subPath === '/auth/session') {
          return await handleAuthSession(request, env, corsHeaders);
        }

        // Paket & Auto-Upgrade Premium via QRIS (wajib Login Google)
        if (subPath === '/premium/plans' || subPath === '/premium/upgrade' || /^\/premium\/upgrade\/[^/]+$/.test(subPath)) {
          const googleCaller = await verifyFirebaseCaller(request, env);

          if (request.method === 'GET' && subPath === '/premium/plans') {
            const plans = await getPremiumPlanCatalog(env, googleCaller.idToken);
            return jsonResponse({ ok: true, plans }, 200, corsHeaders);
          }

          if (request.method === 'POST' && subPath === '/premium/upgrade') {
            const body = await readJsonObject(request);
            const days = parseInt(body.days, 10);
            const plans = await getPremiumPlanCatalog(env, googleCaller.idToken);
            const selectedPlan = plans.find((p) => p.days === days);
            if (!selectedPlan) {
              return jsonResponse({ ok: false, error: 'Pilih paket Premium valid: 7, 30, atau 90 hari.' }, 400, corsHeaders);
            }
            const apiKey = String(env.JAGOBAYAR_KEY_LIVE || '').trim();
            if (!apiKey) {
              return jsonResponse({ ok: false, error: 'Gateway Key Live belum dipasang untuk pembayaran Premium.' }, 503, corsHeaders);
            }

            const now = Date.now();
            const refId = `ZIXPREM-${days}D-${String(now).slice(-8)}`;
            const { jRes, jJson, pickedUniqueCode } = await createJagoOrderWithBoundedUniqueCode(
              apiKey,
              selectedPlan.price,
              true,
              (finalAmount, useJagoUnique) => ({
                amount: finalAmount,
                reference_id: refId,
                description: `Upgrade Merchant Premium ${days} Hari (${googleCaller.email})`,
                customer_name: googleCaller.email.slice(0, 80),
                unique_code: useJagoUnique,
                expires_in: 30,
                metadata: {
                  type: 'premium_upgrade',
                  merchantUid: googleCaller.uid,
                  merchantEmail: googleCaller.email,
                  planDays: days
                }
              })
            );
            if (!jRes?.ok || !jJson?.data) {
              return jsonResponse({ ok: false, error: jJson?.error || `Gagal membuat QRIS Premium (HTTP ${jRes?.status || 502}).` }, jRes?.status || 502, corsHeaders);
            }

            const gwOrder = jJson.data;
            const safeOrderId = sanitizeRtdbKey(gwOrder.id || refId);
            const orderRecord = {
              orderId: safeOrderId,
              gatewayOrderId: String(gwOrder.id || safeOrderId),
              referenceId: refId,
              uid: googleCaller.uid,
              email: googleCaller.email,
              planDays: days,
              price: selectedPlan.price,
              totalAmount: Number(gwOrder.total ?? (selectedPlan.price + pickedUniqueCode)),
              uniqueCode: pickedUniqueCode,
              dynamicQris: String(gwOrder.qris_string || ''),
              status: mapJagoStatusToZeroix(gwOrder.status),
              createdAt: now,
              expiresAt: gwOrder.expires_at ? Date.parse(gwOrder.expires_at) : (now + 30 * 60 * 1000),
              activatedAt: null,
              grantedExpiresAt: null
            };
            const savePremOrder = await rtdbRequest(env, `premium_orders/${encodeURIComponent(safeOrderId)}`, {
              method: 'PUT',
              body: orderRecord
            }, googleCaller.idToken);
            if (!savePremOrder.ok) {
              return jsonResponse({ ok: false, error: 'Gagal menyimpan order upgrade Premium ke database.' }, 502, corsHeaders);
            }
            if (orderRecord.status === 'PAID') {
              await activatePremiumOrderIfPaid(env, safeOrderId, gwOrder, googleCaller.idToken);
            }
            return jsonResponse({ ok: true, order: orderRecord }, 201, corsHeaders);
          }

          const premCheckMatch = subPath.match(/^\/premium\/upgrade\/([^/]+)$/);
          if (request.method === 'GET' && premCheckMatch) {
            const safeOrderId = sanitizeRtdbKey(safeDecodeUriSegment(premCheckMatch[1]));
            if (!safeOrderId) {
              return jsonResponse({ ok: false, error: 'ID order Premium tidak valid.' }, 400, corsHeaders);
            }
            const curRes = await rtdbRequest(env, `premium_orders/${encodeURIComponent(safeOrderId)}`, {}, googleCaller.idToken);
            if (!curRes.ok || !curRes.data) {
              return jsonResponse({ ok: false, error: 'Order upgrade Premium tidak ditemukan.' }, 404, corsHeaders);
            }
            let rec = curRes.data;
            if (rec.uid && rec.uid !== googleCaller.uid && googleCaller.email !== ADMIN_EMAIL) {
              return jsonResponse({ ok: false, error: 'Akses ditolak.' }, 403, corsHeaders);
            }
            const apiKey = String(env.JAGOBAYAR_KEY_LIVE || '').trim();
            if (rec.status !== 'PAID' && apiKey && rec.gatewayOrderId) {
              try {
                const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders/${encodeURIComponent(rec.gatewayOrderId)}`, {
                  method: 'GET',
                  headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
                });
                const jJson = await jRes.json().catch(() => null);
                if (jRes.ok && jJson?.data) {
                  const updated = await activatePremiumOrderIfPaid(env, safeOrderId, jJson.data, googleCaller.idToken);
                  if (updated) rec = updated;
                }
              } catch {
                // Keep cached status on transient fetch error
              }
            }
            return jsonResponse({ ok: true, order: rec, activated: Boolean(rec.activatedAt) }, 200, corsHeaders);
          }
        }

        // Manajemen API Key Bot Node.js (wajib Login Google agar bot tidak bisa reset key sendiri)
        if (
          subPath === '/bot-key' ||
          subPath === '/bot-key/store' ||
          subPath === '/bot-key/callback' ||
          subPath === '/bot-key/callback/secret' ||
          subPath === '/bot-key/callback/test' ||
          subPath === '/bot-key/callback/logs'
        ) {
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
                hasCallbackSecret: Boolean(prof.callbackSecret),
                callbackSecretMasked: maskCallbackSecret(prof.callbackSecret || ''),
                storeName: prof.storeName || DEFAULT_STORE_NAME,
                storeWhatsapp: prof.storeWhatsapp || DEFAULT_STORE_WHATSAPP,
                updatedAt: prof.updatedAt || null
              }
            }, 200, corsHeaders);
          }

          if (request.method === 'POST' && subPath === '/bot-key/store') {
            const body = await readJsonObject(request);
            const storeName = String(body.storeName || DEFAULT_STORE_NAME).replace(/\s+/g, ' ').trim().slice(0, 60) || DEFAULT_STORE_NAME;
            let rawWa = String(body.storeWhatsapp || '').replace(/[^0-9]/g, '');
            if (rawWa.startsWith('08')) rawWa = `62${rawWa.slice(1)}`;
            if (!rawWa) rawWa = DEFAULT_STORE_WHATSAPP;
            if (!/^628\d{7,13}$/.test(rawWa)) {
              return jsonResponse({ ok: false, error: 'Nomor WhatsApp CS harus diawali 08 atau 628 (10-15 digit).' }, 400, corsHeaders);
            }
            const prevRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const prev = prevRes.ok && prevRes.data ? prevRes.data : {};
            await rtdbRequest(env, profilePath, {
              method: 'PUT',
              body: {
                ...prev,
                uid: googleCaller.uid,
                email: googleCaller.email,
                storeName,
                storeWhatsapp: rawWa,
                updatedAt: Date.now()
              }
            }, googleCaller.idToken);
            return jsonResponse({ ok: true, storeName, storeWhatsapp: rawWa }, 200, corsHeaders);
          }

          if (request.method === 'POST' && subPath === '/bot-key/callback/secret') {
            const prevRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const prev = prevRes.ok && prevRes.data ? prevRes.data : {};
            const callbackSecret = generateCallbackSecret();
            await rtdbRequest(env, profilePath, {
              method: 'PUT',
              body: {
                ...prev,
                uid: googleCaller.uid,
                email: googleCaller.email,
                callbackSecret,
                updatedAt: Date.now()
              }
            }, googleCaller.idToken);
            return jsonResponse({
              ok: true,
              callbackSecret,
              callbackSecretMasked: maskCallbackSecret(callbackSecret)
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
                ...prev,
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
            const body = await readJsonObject(request);
            const rawCbUrl = String(body.callbackUrl || '').trim();
            const cbCheck = validateSafeCallbackUrl(rawCbUrl);
            if (!cbCheck.ok) {
              return jsonResponse({ ok: false, error: cbCheck.error }, 400, corsHeaders);
            }
            const callbackUrl = cbCheck.url;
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

          if (request.method === 'POST' && subPath === '/bot-key/callback/test') {
            const body = await readJsonObject(request);
            const profRes = await rtdbRequest(env, profilePath, {}, googleCaller.idToken);
            const profData = profRes.ok && profRes.data ? profRes.data : {};
            let targetUrl = String(body.callbackUrl || profData.callbackUrl || '').trim();
            if (!targetUrl) {
              return jsonResponse({ ok: false, error: 'Isi dan simpan URL Callback Bot terlebih dahulu.' }, 400, corsHeaders);
            }
            const cbCheck = validateSafeCallbackUrl(targetUrl);
            if (!cbCheck.ok || !cbCheck.url) {
              return jsonResponse({ ok: false, error: cbCheck.error || 'URL callback tidak valid.' }, 400, corsHeaders);
            }
            const delivery = await deliverCallbackWithLog(env, googleCaller.uid, cbCheck.url, 'callback.test', {
              test: true,
              uid: googleCaller.uid,
              message: 'Ping tes callback dari Dashboard ZeroixID Merchant',
              sentAt: Date.now()
            }, String(profData.callbackSecret || '').trim());
            return jsonResponse({ ok: true, delivery }, 200, corsHeaders);
          }

          if (request.method === 'GET' && subPath === '/bot-key/callback/logs') {
            const logsRes = await rtdbRequest(env, `callback_logs/${encodeURIComponent(googleCaller.uid)}`, {}, googleCaller.idToken);
            if (!logsRes.ok) {
              return jsonResponse({ ok: false, error: 'Gagal memuat riwayat callback bot.' }, 502, corsHeaders);
            }
            const rawMap = (logsRes.data && typeof logsRes.data === 'object') ? logsRes.data : {};
            const logs = Object.values(rawMap)
              .filter((x) => x && x.id)
              .sort((a, b) => Number(b.at || 0) - Number(a.at || 0))
              .slice(0, 15);
            return jsonResponse({ ok: true, logs }, 200, corsHeaders);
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
                ...prev,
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

        // Administrator Utama: kontrol mode maintenance website
        if (subPath === '/admin/maintenance') {
          return await handleAdminMaintenance(request, env, corsHeaders);
        }

        // Administrator Utama: manajemen akun Premium
        if (subPath === '/admin/premium' || /^\/admin\/premium\/[^/]+$/.test(subPath)) {
          return await handleAdminPremium(request, subPath, env, corsHeaders);
        }

        // Administrator Utama: pengaturan tarif & batas tagihan
        if (subPath === '/admin/settings') {
          return await handleAdminSettings(request, env, corsHeaders);
        }

        // Administrator Utama: hapus ulasan/komentar
        const adminCommentMatch = subPath.match(/^\/admin\/comments\/([^/]+)$/);
        if (request.method === 'DELETE' && adminCommentMatch) {
          return await handleAdminDeleteComment(request, adminCommentMatch[1], env, corsHeaders);
        }

        // Administrator Utama: log aktivitas admin
        if (request.method === 'GET' && subPath === '/admin/audit-logs') {
          return await handleAdminAuditLogs(request, env, corsHeaders);
        }

        // Administrator Utama: ringkasan platform & daftar member
        if (request.method === 'GET' && subPath === '/admin/overview') {
          return await handleAdminOverview(request, env, corsHeaders);
        }

        // Administrator Utama: detail akun, saldo & riwayat transaksi member
        const adminUserMatch = subPath.match(/^\/admin\/users\/([^/]+)$/);
        if (request.method === 'GET' && adminUserMatch) {
          return await handleAdminUserDetail(request, adminUserMatch[1], env, corsHeaders);
        }

        // Administrator Utama: daftar & proses penarikan saldo merchant
        if (subPath === '/admin/withdrawals' || /^\/admin\/withdrawals\/[^/]+\/[^/]+$/.test(subPath)) {
          return await handleAdminWithdrawals(request, subPath, env, corsHeaders, ctx);
        }

        // Administrator Utama: broadcast notifikasi ke semua member
        if (subPath === '/admin/broadcasts' || /^\/admin\/broadcasts\/[^/]+$/.test(subPath)) {
          return await handleAdminBroadcasts(request, subPath, env, corsHeaders);
        }

        const caller = await verifyMerchantCaller(request, env);

        // GET/DELETE /gateway/invoices - Daftar & pembersihan invoice non-live-PAID scoped ke caller.uid
        if (subPath === '/invoices') {
          const invRes = await handleMerchantInvoices(request, caller, env, corsHeaders);
          if (invRes) return invRes;
        }

        // GET /gateway/broadcasts - Notifikasi aktif dari Admin untuk semua member
        if (request.method === 'GET' && subPath === '/broadcasts') {
          return await handleMemberBroadcasts(caller, env, corsHeaders);
        }

        // Penarikan Saldo E-Wallet (GoPay / DANA / ShopeePay / OVO) - Merchant & Bot
        if (subPath === '/withdrawals' || subPath.startsWith('/withdrawals/')) {
          const wdResponse = await handleMerchantWithdrawals(request, subPath, caller, env, corsHeaders, ctx);
          if (wdResponse) return wdResponse;
        }

        // GET /gateway/analytics - Statistik Pendapatan Harian/Bulanan/Tahunan (WIB)
        if (request.method === 'GET' && subPath === '/analytics') {
          const ledger = await computeMerchantBalanceAndWithdrawals(caller.uid, env, caller.idToken);
          const analytics = buildWibAnalytics(ledger.liveEntries, Date.now(), ledger.summary);
          return jsonResponse({
            ok: true,
            ...analytics,
            ...(ledger.warning ? { warning: ledger.warning } : {})
          }, 200, corsHeaders);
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
              merchant_name: jData.merchant_name || 'ZeroixID Merchant',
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
          const serverBilling = await computeGatewayBillingAndLimits(caller, baseAmount, env);
          const limits = serverBilling.limits;

          if (baseAmount < limits.minNominal) {
            return jsonResponse({
              ok: false,
              error: `Nominal minimal tagihan adalah Rp${limits.minNominal.toLocaleString('id-ID')}.`
            }, 400, corsHeaders);
          }
          if (baseAmount > limits.maxInvoiceAmount) {
            return jsonResponse({
              ok: false,
              error: `Batas maksimal nominal tagihan untuk role ${limits.role} adalah Rp${limits.maxInvoiceAmount.toLocaleString('id-ID')}.`
            }, 400, corsHeaders);
          }

          const fee = serverBilling.fee;
          const chargeAmount = baseAmount + fee;
          if (chargeAmount < 100 || chargeAmount > 9999901) {
            return jsonResponse({ ok: false, error: 'Total pokok + biaya melebihi batas transaksi (Rp9.999.901).' }, 400, corsHeaders);
          }

          const hasExplicitRef = Boolean(String(body.reference_id || '').trim());
          const safeRef = hasExplicitRef
            ? String(body.reference_id).replace(/[^a-zA-Z0-9._:#/-]/g, '-').slice(0, 64)
            : `INV-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          const candidateKey = sanitizeRtdbKey(safeRef);

          const [callerInvsRes, existingIdxRes] = await Promise.all([
            rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}`, {}, caller.idToken),
            rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(candidateKey)}`, {}, caller.idToken)
          ]);

          if (existingIdxRes.ok && existingIdxRes.data && existingIdxRes.data.uid && String(existingIdxRes.data.uid) !== caller.uid) {
            return jsonResponse({
              ok: false,
              error: 'Referensi order sudah digunakan oleh merchant lain. Gunakan reference_id yang unik.'
            }, 409, corsHeaders);
          }

          const callerInvs = (callerInvsRes.ok && callerInvsRes.data && typeof callerInvsRes.data === 'object')
            ? callerInvsRes.data
            : {};
          if (hasExplicitRef && callerInvs[candidateKey]) {
            return jsonResponse({
              ok: false,
              error: `Referensi ${safeRef} sudah pernah dipakai pada akun Anda. Gunakan reference_id baru.`
            }, 409, corsHeaders);
          }

          const now = Date.now();
          const todayWibKey = getWibDateParts(now).dayKey;
          let activePendingCount = 0;
          let todayInvoiceCount = 0;
          const usedPendingTotals = new Set();
          Object.values(callerInvs).forEach((inv) => {
            if (!inv || typeof inv !== 'object') return;
            if (String(inv.status || '').toUpperCase() === 'PENDING' && (!inv.expiresAt || Number(inv.expiresAt) > now)) {
              activePendingCount += 1;
              if (Number(inv.totalAmount) > 0) usedPendingTotals.add(Number(inv.totalAmount));
            }
            if (inv.createdAt && getWibDateParts(inv.createdAt).dayKey === todayWibKey) {
              todayInvoiceCount += 1;
            }
          });

          if (limits.maxPendingInvoices !== null && activePendingCount >= limits.maxPendingInvoices) {
            return jsonResponse({
              ok: false,
              error: `Role ${limits.role} dibatasi maksimal ${limits.maxPendingInvoices} invoice PENDING aktif. Lunasi atau batalkan tagihan lama terlebih dahulu.`
            }, 429, corsHeaders);
          }
          if (limits.maxDailyInvoices !== null && todayInvoiceCount >= limits.maxDailyInvoices) {
            return jsonResponse({
              ok: false,
              error: `Batas harian (${limits.maxDailyInvoices} invoice/hari WIB) untuk role ${limits.role} telah tercapai.`
            }, 429, corsHeaders);
          }

          const reqExpiry = serverBilling.expiryMinutes || (body.expires_in ? Math.min(1440, Math.max(1, parseInt(body.expires_in, 10) || 15)) : null);
          const wantUniqueCode = body.unique_code !== false;
          const { jRes, jJson, pickedUniqueCode } = await createJagoOrderWithBoundedUniqueCode(
            apiKey,
            chargeAmount,
            wantUniqueCode,
            (finalAmount, useJagoUnique) => {
              const p = {
                amount: finalAmount,
                reference_id: safeRef,
                description: String(body.description || safeRef).slice(0, 200),
                customer_name: String(body.customer_name || caller.email || 'Pembeli').slice(0, 80),
                unique_code: useJagoUnique,
                metadata: {
                  merchantUid: caller.uid,
                  merchantEmail: caller.email,
                  invoiceKey: candidateKey
                }
              };
              if (reqExpiry) p.expires_in = reqExpiry;
              return p;
            },
            usedPendingTotals
          );
          if (!jRes?.ok || !jJson?.data) {
            return jsonResponse({
              ok: false,
              error: jJson?.error || `Gagal membuat tagihan Zeroix (HTTP ${jRes?.status || 502}).`,
              code: jJson?.code || 'gateway_error'
            }, jRes?.status || 502, corsHeaders);
          }

          const invoice = normalizeJagoOrderToInvoice(jJson.data, {
            baseAmount,
            fee,
            uniqueCode: pickedUniqueCode
          });
          const invoiceKey = sanitizeRtdbKey(invoice.id);
          const safeOrderId = sanitizeRtdbKey(jJson.data.id || invoice.id);

          const [invSaveRes] = await Promise.all([
            rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invoiceKey)}`, {
              method: 'PUT',
              body: invoice
            }, caller.idToken),
            rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(safeOrderId)}`, {
              method: 'PUT',
              body: { uid: caller.uid, invoiceKey }
            }, caller.idToken),
            invoiceKey !== safeOrderId
              ? rtdbRequest(env, `qris_invoice_index/${encodeURIComponent(invoiceKey)}`, {
                  method: 'PUT',
                  body: { uid: caller.uid, invoiceKey }
                }, caller.idToken)
              : Promise.resolve(null),
            recordLiveEarningIfPaid(env, caller.uid, invoice, caller.idToken)
          ]);

          return jsonResponse({
            ok: true,
            mode,
            invoice,
            dbSynced: Boolean(invSaveRes?.ok),
            ...(invSaveRes?.ok ? {} : { dbError: formatRtdbErrorDetail(invSaveRes).trim() })
          }, jRes.status, corsHeaders);
        }

        // POST /gateway/orders/:id/simulate (khusus key test / sandbox)
        const simMatch = subPath.match(/^\/orders\/([^/]+)\/simulate$/);
        if (request.method === 'POST' && simMatch) {
          const orderId = safeDecodeUriSegment(simMatch[1]);
          if (!orderId) {
            return jsonResponse({ ok: false, error: 'ID order tidak valid.' }, 400, corsHeaders);
          }
          await verifyOrderOwnership(env, caller, orderId, caller.idToken);
          const { apiKey } = await resolveJagoBayarKey('test', caller, env);
          const jRes = await fetch(`${JAGOBAYAR_BASE_URL}/api/v1/orders/${encodeURIComponent(orderId)}/simulate`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
          });
          const jJson = await jRes.json().catch(() => ({}));
          if (!jRes.ok || !jJson?.data) {
            return jsonResponse({ ok: false, error: jJson?.error || `Gagal simulasi order (HTTP ${jRes.status}).`, code: jJson?.code }, jRes.status || 502, corsHeaders);
          }
          if (jJson.data.metadata?.type === 'premium_upgrade' || (jJson.data.metadata?.merchantUid && String(jJson.data.metadata.merchantUid) !== caller.uid)) {
            return jsonResponse({ ok: false, error: 'Akses ditolak. Tagihan ini bukan milik akun Anda.' }, 403, corsHeaders);
          }

          const rawInvKey = jJson.data.reference_id || orderId;
          const { invoiceKey, existing } = await findExistingInvoice(
            env,
            caller.uid,
            rawInvKey,
            jJson.data.id || orderId,
            caller.idToken
          );
          const mapped = normalizeJagoOrderToInvoice(jJson.data, existing);
          await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invoiceKey)}`, {
            method: 'PUT',
            body: mapped
          }, caller.idToken);

          return jsonResponse({ ok: true, invoice: mapped }, 200, corsHeaders);
        }

        // POST /gateway/orders/:id/cancel
        const cancelMatch = subPath.match(/^\/orders\/([^/]+)\/cancel$/);
        if (request.method === 'POST' && cancelMatch) {
          const orderId = safeDecodeUriSegment(cancelMatch[1]);
          if (!orderId) {
            return jsonResponse({ ok: false, error: 'ID order tidak valid.' }, 400, corsHeaders);
          }
          await verifyOrderOwnership(env, caller, orderId, caller.idToken);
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
          if (jJson.data.metadata?.type === 'premium_upgrade' || (jJson.data.metadata?.merchantUid && String(jJson.data.metadata.merchantUid) !== caller.uid)) {
            return jsonResponse({ ok: false, error: 'Akses ditolak. Tagihan ini bukan milik akun Anda.' }, 403, corsHeaders);
          }
          const rawInvKey = jJson.data.reference_id || orderId;
          const { invoiceKey, existing } = await findExistingInvoice(
            env,
            caller.uid,
            rawInvKey,
            jJson.data.id || orderId,
            caller.idToken
          );
          const mapped = normalizeJagoOrderToInvoice(jJson.data, existing);
          await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invoiceKey)}`, {
            method: 'PUT',
            body: mapped
          }, caller.idToken);
          return jsonResponse({ ok: true, invoice: mapped }, 200, corsHeaders);
        }

        // GET /gateway/orders/:id?mode=test|live
        const orderMatch = subPath.match(/^\/orders\/([^/]+)$/);
        if (request.method === 'GET' && orderMatch) {
          const orderId = safeDecodeUriSegment(orderMatch[1]);
          if (!orderId) {
            return jsonResponse({ ok: false, error: 'ID order tidak valid.' }, 400, corsHeaders);
          }
          await verifyOrderOwnership(env, caller, orderId, caller.idToken);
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
          if (jJson.data.metadata?.type === 'premium_upgrade' || (jJson.data.metadata?.merchantUid && String(jJson.data.metadata.merchantUid) !== caller.uid)) {
            return jsonResponse({ ok: false, error: 'Akses ditolak. Tagihan ini bukan milik akun Anda.' }, 403, corsHeaders);
          }

          const rawInvKey = jJson.data.reference_id || orderId;
          const { invoiceKey, existing } = await findExistingInvoice(
            env,
            caller.uid,
            rawInvKey,
            jJson.data.id || orderId,
            caller.idToken
          );
          const mapped = normalizeJagoOrderToInvoice(jJson.data, existing);
          const invSaveRes = await rtdbRequest(env, `qris_invoices/${encodeURIComponent(caller.uid)}/${encodeURIComponent(invoiceKey)}`, {
            method: 'PUT',
            body: mapped
          }, caller.idToken);
          await recordLiveEarningIfPaid(env, caller.uid, mapped, caller.idToken);

          return jsonResponse({
            ok: true,
            invoice: mapped,
            dbSynced: Boolean(invSaveRes?.ok),
            ...(invSaveRes?.ok ? {} : { dbError: formatRtdbErrorDetail(invSaveRes).trim() })
          }, 200, corsHeaders);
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

export {
  sanitizeRtdbKey,
  parseStrictPositiveInt,
  validateEwalletPhone,
  normalizeEwalletCode,
  computeMerchantBalanceAndWithdrawals,
  rtdbRequest,
  normalizeJagoOrderToInvoice,
  validateSafeCallbackUrl,
  getWibDateParts,
  buildWibAnalytics,
  getRoleLimits,
  computeWithdrawalFee
};
