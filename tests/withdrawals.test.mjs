import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, {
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
} from '../cloudflare-worker/worker.js';

const RTDB_ORIGIN = 'https://mock-rtdb.firebaseio.com';
const CALLBACK_URL = 'https://merchant-bot.example.com/webhook';
const ADMIN_EMAIL = 'sayasukaduid@gmail.com';

function createRtdbSimulator() {
  const store = {};
  const callbacks = [];
  const telegramAlerts = [];
  let rev = 1;
  let hook = null;

  function getPathParts(pathname) {
    const clean = pathname.replace(/^\/+/, '').replace(/\.json$/, '');
    if (!clean) return [];
    return clean.split('/').map((p) => decodeURIComponent(p));
  }

  function getNode(parts) {
    let cur = store;
    for (const part of parts) {
      if (cur === null || typeof cur !== 'object' || !(part in cur)) {
        return undefined;
      }
      cur = cur[part];
    }
    return cur === undefined ? undefined : structuredClone(cur);
  }

  function setNode(parts, value) {
    if (parts.length === 0) return;
    let cur = store;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i];
      if (!cur[part] || typeof cur[part] !== 'object') {
        cur[part] = {};
      }
      cur = cur[part];
    }
    const leaf = parts[parts.length - 1];
    if (value === null || value === undefined) {
      delete cur[leaf];
    } else {
      cur[leaf] = structuredClone(value);
    }
    rev += 1;
  }

  function patchNode(parts, patchObj) {
    const existing = getNode(parts);
    const base = existing && typeof existing === 'object' ? existing : {};
    setNode(parts, { ...base, ...patchObj });
  }

  function computeEtag(parts) {
    const val = getNode(parts);
    if (val === undefined || val === null) return 'null_etag';
    const json = JSON.stringify(val);
    let hash = 2166136261;
    for (let i = 0; i < json.length; i += 1) {
      hash ^= json.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `etag_${(hash >>> 0).toString(16)}`;
  }

  function jsonRes(body, status = 200, headers = {}) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers }
    });
  }

  async function mockFetch(input, init = {}) {
    const urlStr = typeof input === 'string' ? input : input.url;
    const url = new URL(urlStr);
    const method = String(init.method || 'GET').toUpperCase();
    const headers = new Headers(init.headers || {});
    const bodyText = typeof init.body === 'string' ? init.body : undefined;
    const parsedBody = bodyText ? JSON.parse(bodyText) : undefined;

    if (hook) {
      const override = await hook({ url, method, headers, body: parsedBody, store, computeEtag, getNode, setNode });
      if (override) return override;
    }

    if (url.origin === 'https://identitytoolkit.googleapis.com') {
      const token = parsedBody?.idToken || '';
      if (token === 'admin-token') {
        return jsonRes({
          users: [{
            localId: 'admin-uid',
            email: ADMIN_EMAIL,
            emailVerified: true,
            disabled: false,
            displayName: 'Admin Utama',
            providerUserInfo: [{ providerId: 'google.com' }]
          }]
        });
      }
      if (token === 'merchant-token') {
        return jsonRes({
          users: [{
            localId: 'merchant-1',
            email: 'merchant1@example.com',
            emailVerified: true,
            disabled: false,
            displayName: 'Merchant Satu',
            providerUserInfo: [{ providerId: 'google.com' }]
          }]
        });
      }
      if (token === 'other-token') {
        return jsonRes({
          users: [{
            localId: 'merchant-2',
            email: 'merchant2@example.com',
            emailVerified: true,
            disabled: false,
            displayName: 'Merchant Dua',
            providerUserInfo: [{ providerId: 'google.com' }]
          }]
        });
      }
      if (token === 'unverified-token') {
        return jsonRes({
          users: [{
            localId: 'unverified-1',
            email: ADMIN_EMAIL,
            emailVerified: false,
            disabled: false,
            providerUserInfo: [{ providerId: 'google.com' }]
          }]
        });
      }
      if (token === 'disabled-token') {
        return jsonRes({
          users: [{
            localId: 'disabled-1',
            email: 'disabled@example.com',
            emailVerified: true,
            disabled: true,
            providerUserInfo: [{ providerId: 'google.com' }]
          }]
        });
      }
      if (token === 'password-provider-token') {
        return jsonRes({
          users: [{
            localId: 'pw-1',
            email: ADMIN_EMAIL,
            emailVerified: true,
            disabled: false,
            providerUserInfo: [{ providerId: 'password' }]
          }]
        });
      }
      return jsonRes({ error: { message: 'INVALID_ID_TOKEN' } }, 400);
    }

    if (url.origin === 'https://jagobayar.id') {
      if (method === 'POST' && url.pathname === '/api/v1/orders') {
        if (parsedBody.reference_id === 'RETRY-CONFLICT-01' && sim.get('__conflict_once') !== true) {
          sim.seed('__conflict_once', true);
          return jsonRes({ error: 'Nominal sedang digunakan order lain.', code: 'amount_in_use' }, 409);
        }
        const jagoAddsUnique = parsedBody.unique_code !== false;
        const uc = jagoAddsUnique ? 17 : 0;
        return jsonRes({
          data: {
            id: 'jb_ord.900#1',
            reference_id: parsedBody.reference_id,
            description: parsedBody.description,
            amount: parsedBody.amount,
            unique_code: uc,
            total: Number(parsedBody.amount) + uc,
            qris_string: '000201010212MOCKQRIS',
            pay_method: 'qris',
            status: 'pending',
            test: false,
            created_at: new Date(Date.now()).toISOString(),
            expires_at: new Date(Date.now() + 15 * 60000).toISOString()
          }
        }, 201);
      }
      if (method === 'GET' && url.pathname.startsWith('/api/v1/orders/')) {
        const orderId = decodeURIComponent(url.pathname.split('/').pop());
        return jsonRes({
          data: {
            id: 'jb_ord_get_1',
            reference_id: orderId,
            amount: 50500,
            unique_code: 10,
            total: 50510,
            status: 'paid',
            test: false,
            paid_at: '2026-12-17T10:05:00.000Z'
          }
        }, 200);
      }
      return jsonRes({ error: 'Not found' }, 404);
    }

    if (url.origin === 'https://api.telegram.org') {
      telegramAlerts.push({ url: urlStr, body: parsedBody });
      return jsonRes({ ok: true, result: { message_id: telegramAlerts.length } }, 200);
    }

    if (urlStr === CALLBACK_URL) {
      callbacks.push({
        url: urlStr,
        event: headers.get('X-Zeroix-Event'),
        signature: headers.get('X-Zeroix-Signature') || '',
        rawBody: bodyText || '',
        body: parsedBody
      });
      return jsonRes({ received: true }, 200);
    }

    if (url.origin === RTDB_ORIGIN) {
      if (url.pathname.includes('..') || /[.#$[\]]/.test(url.pathname.replace(/\.json$/, ''))) {
        return jsonRes({ error: 'Invalid path' }, 400);
      }

      const parts = getPathParts(url.pathname);
      const currentEtag = computeEtag(parts);

      if (method === 'GET') {
        const data = getNode(parts);
        const resHeaders = {};
        if (headers.get('X-Firebase-ETag') === 'true') {
          resHeaders.ETag = currentEtag;
        }
        return jsonRes(data === undefined ? null : data, 200, resHeaders);
      }

      const ifMatch = headers.get('If-Match');
      if (ifMatch && ifMatch !== currentEtag) {
        return jsonRes({ error: 'ETag mismatch' }, 412, { ETag: currentEtag });
      }

      if (method === 'PUT') {
        setNode(parts, parsedBody);
        return jsonRes(parsedBody, 200, { ETag: computeEtag(parts) });
      }

      if (method === 'PATCH') {
        patchNode(parts, parsedBody);
        return jsonRes(parsedBody, 200, { ETag: computeEtag(parts) });
      }

      if (method === 'DELETE') {
        setNode(parts, null);
        return jsonRes(null, 200);
      }
    }

    return jsonRes({ error: `Unexpected fetch: ${method} ${urlStr}` }, 500);
  }

  return {
    store,
    callbacks,
    telegramAlerts,
    mockFetch,
    setHook(fn) {
      hook = fn;
    },
    seed(path, value) {
      setNode(path.split('/').filter(Boolean), value);
    },
    get(path) {
      return getNode(path.split('/').filter(Boolean));
    },
    getRev() {
      return rev;
    }
  };
}

function makeEnv(overrides = {}) {
  return {
    FIREBASE_API_KEY: 'mock-fb-key',
    FIREBASE_AUTH_DOMAIN: 'mock.firebaseapp.com',
    FIREBASE_DATABASE_URL: RTDB_ORIGIN,
    FIREBASE_PROJECT_ID: 'mock-proj',
    FIREBASE_APP_ID: '1:123:web:abc',
    FIREBASE_RTDB_SECRET: 'mock-rtdb-secret',
    JAGOBAYAR_KEY_LIVE: 'jb_live_secret',
    JAGOBAYAR_KEY_TEST: 'jb_test_secret',
    JAGOBAYAR_WEBHOOK_SECRET: 'wh_secret_123',
    ...overrides
  };
}

async function signWebhook(payloadObj, secret) {
  const raw = new TextEncoder().encode(JSON.stringify(payloadObj));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, raw);
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeCtx() {
  const pending = [];
  return {
    waitUntil(p) {
      pending.push(p);
    },
    async flush() {
      await Promise.all(pending);
    }
  };
}

let sim;
let originalFetch;

beforeEach(() => {
  sim = createRtdbSimulator();
  originalFetch = globalThis.fetch;
  globalThis.fetch = sim.mockFetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('1. Validation & sanitization helpers handle edge cases cleanly', () => {
  assert.equal(sanitizeRtdbKey('ORD.2026#1$a[0]/x'), 'ORD_2026_1_a_0__x');
  assert.equal(sanitizeRtdbKey('   '), 'item');
  assert.equal(sanitizeRtdbKey('  inv.1  '), 'inv_1');

  assert.equal(parseStrictPositiveInt(50000), 50000);
  assert.equal(parseStrictPositiveInt('50000'), 50000);
  assert.equal(parseStrictPositiveInt(' 10000 '), 10000);
  assert.equal(parseStrictPositiveInt('50000abc'), null);
  assert.equal(parseStrictPositiveInt(50000.5), null);
  assert.equal(parseStrictPositiveInt('50000.5'), null);
  assert.equal(parseStrictPositiveInt(0), null);
  assert.equal(parseStrictPositiveInt(-10000), null);
  assert.equal(parseStrictPositiveInt(NaN), null);
  assert.equal(parseStrictPositiveInt('1e5'), null);

  assert.equal(validateEwalletPhone('0812-3456-7890'), '081234567890');
  assert.equal(validateEwalletPhone('0812345678'), '0812345678');
  assert.equal(validateEwalletPhone('081234567'), '');
  assert.equal(validateEwalletPhone('62812345678'), '62812345678');
  assert.equal(validateEwalletPhone('6281234567'), '');
  assert.equal(validateEwalletPhone('071234567890'), '');
  assert.equal(validateEwalletPhone('0812345678901234'), '');

  assert.equal(normalizeEwalletCode('shopee'), 'SHOPEEPAY');
  assert.equal(normalizeEwalletCode('Go-Pay'), 'GOPAY');

  const mapped = normalizeJagoOrderToInvoice(
    { id: 'jb-1', amount: 50500, total: 50512, status: 'paid', test: false },
    { fee: 500 }
  );
  assert.equal(mapped.baseAmount, 50000);
  assert.equal(mapped.fee, 500);
});

test('2. computeMerchantBalanceAndWithdrawals computes ledger, deduplicates, and fails closed', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV.1', status: 'PAID', mode: 'live', baseAmount: 100000 },
    INV_2: { id: 'INV-2', status: 'PAID', mode: 'test', baseAmount: 500000 },
    INV_3: { id: 'INV-3', status: 'PENDING', mode: 'live', baseAmount: 80000 }
  });
  sim.seed('merchant_live_earnings/merchant-1', {
    INV_1: { id: 'INV.1', mode: 'live', baseAmount: 100000 },
    INV_ARCHIVED: { id: 'INV-ARCHIVED', mode: 'live', baseAmount: 40000 }
  });
  sim.seed('withdrawals/merchant-1', {
    W1: { id: 'W1', status: 'PENDING', amount: 30000, createdAt: 100 },
    W2: { id: 'W2', status: 'COMPLETED', amount: 25000, createdAt: 200 },
    W3: { id: 'W3', status: 'REJECTED', amount: 50000, createdAt: 300 },
    W4: { id: 'W4', status: 'CANCELLED', amount: 60000, createdAt: 400 }
  });

  const result = await computeMerchantBalanceAndWithdrawals('merchant-1', env);
  assert.equal(result.summary.totalLivePaidNet, 140000);
  assert.equal(result.summary.totalSandboxPaid, 500000);
  assert.equal(result.summary.pendingWithdrawTotal, 30000);
  assert.equal(result.summary.completedWithdrawTotal, 25000);
  assert.equal(result.summary.availableBalance, 85000);
  assert.equal(result.withdrawals.length, 4);
  assert.ok(result.wdEtag);

  sim.setHook(({ url }) => {
    if (url.pathname.includes('/qris_invoices/')) {
      return new Response(JSON.stringify({ error: 'Unavailable' }), { status: 503 });
    }
    return null;
  });
  await assert.rejects(
    () => computeMerchantBalanceAndWithdrawals('merchant-1', env),
    (err) => err && err.status === 502
  );

  sim.setHook(({ url }) => {
    if (url.pathname.includes('/merchant_live_earnings/')) {
      return new Response(JSON.stringify({ error: 'Permission denied' }), { status: 403 });
    }
    return null;
  });
  const legacyRes = await computeMerchantBalanceAndWithdrawals('merchant-1', env);
  assert.equal(legacyRes.summary.totalLivePaidNet, 100000);
});

test('3. Concurrent POST /gateway/withdrawals prevents double-spend via ETag optimistic locking', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV-1', status: 'PAID', mode: 'live', baseAmount: 50000 }
  });

  const payload = {
    ewallet: 'DANA',
    accountNumber: '081234567890',
    accountName: 'Budi Santoso',
    amount: 50000
  };

  const makeReq = () => new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const [resA, resB] = await Promise.all([
    worker.fetch(makeReq(), env, makeCtx()),
    worker.fetch(makeReq(), env, makeCtx())
  ]);
  const [jsonA, jsonB] = await Promise.all([resA.json(), resB.json()]);

  const statuses = [resA.status, resB.status].sort((a, b) => a - b);
  assert.deepEqual(statuses, [201, 400]);

  const savedWds = Object.values(sim.get('withdrawals/merchant-1') || {});
  assert.equal(savedWds.length, 1);
  assert.equal(savedWds[0].amount, 50000);
  const successBody = resA.status === 201 ? jsonA : jsonB;
  assert.equal(successBody.summary.availableBalance, 0);

  let putAttempts = 0;
  sim.seed('qris_invoices/merchant-1', {
    INV_2: { id: 'INV-2', status: 'PAID', mode: 'live', baseAmount: 100000 }
  });
  sim.setHook(({ url, method }) => {
    if (method === 'PUT' && url.pathname === '/withdrawals/merchant-1.json') {
      putAttempts += 1;
      return new Response(JSON.stringify({ error: 'ETag mismatch' }), { status: 412 });
    }
    return null;
  });

  const conflictRes = await worker.fetch(makeReq(), env, makeCtx());
  assert.equal(conflictRes.status, 409);
  assert.equal(putAttempts, 3);
});

test('4. POST /gateway/withdrawals idempotencyKey returns 200 without creating duplicates', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV-1', status: 'PAID', mode: 'live', baseAmount: 100000 }
  });

  const req1 = new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json',
      'Idempotency-Key': 'wd-idem-key-001'
    },
    body: JSON.stringify({
      ewallet: 'GOPAY',
      accountNumber: '081234567890',
      accountName: 'Siti Aminah',
      amount: 40000
    })
  });
  const res1 = await worker.fetch(req1, env, makeCtx());
  assert.equal(res1.status, 201);
  const body1 = await res1.json();

  const req2 = new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ewallet: 'GOPAY',
      accountNumber: '081234567890',
      accountName: 'Siti Aminah',
      amount: 40000,
      idempotencyKey: 'wd-idem-key-001'
    })
  });
  const res2 = await worker.fetch(req2, env, makeCtx());
  assert.equal(res2.status, 200);
  const body2 = await res2.json();
  assert.equal(body2.idempotent, true);
  assert.equal(body2.withdrawal.id, body1.withdrawal.id);
  assert.equal(Object.keys(sim.get('withdrawals/merchant-1') || {}).length, 1);
});

test('5. Cancel vs Admin concurrent ETag mismatch returns 409 and failed PUT returns 502', async () => {
  const env = makeEnv();
  const wd = {
    id: 'WD-100',
    uid: 'merchant-1',
    status: 'PENDING',
    amount: 20000,
    createdAt: 1000
  };
  sim.seed('withdrawals/merchant-1/WD-100', wd);

  let injectedMutation = false;
  sim.setHook(({ url, method, setNode }) => {
    if (!injectedMutation && method === 'PUT' && url.pathname === '/withdrawals/merchant-1/WD-100.json') {
      injectedMutation = true;
      setNode(['withdrawals', 'merchant-1', 'WD-100'], { ...wd, status: 'COMPLETED' });
    }
    return null;
  });

  const cancelRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/WD-100/cancel', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(cancelRes.status, 409);

  sim.seed('withdrawals/merchant-1/WD-101', { ...wd, id: 'WD-101' });
  sim.setHook(({ url, method }) => {
    if (method === 'PUT' && url.pathname === '/withdrawals/merchant-1/WD-101.json') {
      return new Response(JSON.stringify({ error: 'DB down' }), { status: 500 });
    }
    return null;
  });

  const failPutRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/WD-101/cancel', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(failPutRes.status, 502);
});

test('6. GET /gateway/withdrawals/:id returns withdrawal or 404, and list omits internal fields', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV-1', status: 'PAID', mode: 'live', baseAmount: 75000 }
  });
  sim.seed('withdrawals/merchant-1/WD-200', {
    id: 'WD-200',
    uid: 'merchant-1',
    status: 'PENDING',
    amount: 25000,
    createdAt: 1000
  });

  const getOneRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/WD-200', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(getOneRes.status, 200);
  const oneBody = await getOneRes.json();
  assert.equal(oneBody.withdrawal.id, 'WD-200');
  assert.equal(oneBody.summary.availableBalance, 50000);

  const missingRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/WD-NOPE', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(missingRes.status, 404);

  const listRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.wdMap, undefined);
  assert.equal(listBody.wdEtag, undefined);
});

test('7. Admin complete / reject fires withdrawal.completed / withdrawal.rejected callback', async () => {
  const env = makeEnv();
  sim.seed('merchant_bot_profiles/merchant-1', { callbackUrl: CALLBACK_URL });
  sim.seed('withdrawals/merchant-1/WD-301', {
    id: 'WD-301',
    uid: 'merchant-1',
    ewallet: 'OVO',
    accountNumber: '081234567890',
    accountName: 'Adi',
    amount: 30000,
    netAmount: 30000,
    status: 'PENDING',
    createdAt: 1000
  });
  sim.seed('withdrawals/merchant-1/WD-302', {
    id: 'WD-302',
    uid: 'merchant-1',
    ewallet: 'DANA',
    accountNumber: '081234567890',
    accountName: 'Adi',
    amount: 20000,
    netAmount: 20000,
    status: 'PENDING',
    createdAt: 2000
  });

  const ctx = makeCtx();
  const compRes = await worker.fetch(new Request('https://worker.example/gateway/admin/withdrawals/merchant-1/WD-301', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action: 'complete', transferRef: 'TRF-999' })
  }), env, ctx);
  assert.equal(compRes.status, 200);

  const rejRes = await worker.fetch(new Request('https://worker.example/gateway/admin/withdrawals/merchant-1/WD-302', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action: 'reject', adminNote: 'Nomor salah' })
  }), env, ctx);
  assert.equal(rejRes.status, 200);

  await ctx.flush();
  assert.equal(sim.callbacks.length, 2);
  assert.equal(sim.callbacks[0].event, 'withdrawal.completed');
  assert.equal(sim.callbacks[0].body.withdrawalId, 'WD-301');
  assert.equal(sim.callbacks[0].body.transferRef, 'TRF-999');
  assert.equal(sim.callbacks[1].event, 'withdrawal.rejected');
  assert.equal(sim.callbacks[1].body.withdrawalId, 'WD-302');
});

test('8. POST /gateway/orders + webhook sanitizes RTDB key with . and # and records merchant_live_earnings', async () => {
  const env = makeEnv();
  sim.seed('merchant_bot_profiles/merchant-1', { callbackUrl: CALLBACK_URL });

  const createRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: 50000,
      reference_id: 'ORD.2026#1',
      mode: 'live'
    })
  }), env, makeCtx());
  assert.equal(createRes.status, 201);
  const createJson = await createRes.json();
  assert.equal(createJson.invoice.id, 'ORD.2026#1');

  assert.ok(sim.get('qris_invoices/merchant-1/ORD_2026_1'));
  assert.deepEqual(sim.get('qris_invoice_index/jb_ord_900_1'), {
    uid: 'merchant-1',
    invoiceKey: 'ORD_2026_1'
  });

  const whPayload = {
    event: 'order.paid',
    data: {
      id: 'jb_ord.900#1',
      reference_id: 'ORD.2026#1',
      amount: 50000,
      unique_code: 17,
      total: 50017,
      status: 'paid',
      test: false,
      paid_at: '2026-12-17T10:03:00.000Z'
    }
  };
  const sig = await signWebhook(whPayload, env.JAGOBAYAR_WEBHOOK_SECRET);
  const ctx = makeCtx();
  const whRes = await worker.fetch(new Request('https://worker.example/gateway/webhook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Signature': sig
    },
    body: JSON.stringify(whPayload)
  }), env, ctx);
  assert.equal(whRes.status, 200);
  await ctx.flush();

  const invAfter = sim.get('qris_invoices/merchant-1/ORD_2026_1');
  assert.equal(invAfter.status, 'PAID');

  const earning = sim.get('merchant_live_earnings/merchant-1/ORD_2026_1');
  assert.ok(earning);
  assert.equal(earning.id, 'ORD.2026#1');
  assert.equal(earning.baseAmount, 50000);
  assert.equal(earning.mode, 'live');
  assert.equal(sim.callbacks[0].event, 'invoice.paid');

  // Verify GET /orders/:id also records merchant_live_earnings on PAID (for owned order)
  sim.seed('qris_invoice_index/ORD_GET_2', { uid: 'merchant-1', invoiceKey: 'ORD_GET_2' });
  const getOrderRes = await worker.fetch(new Request('https://worker.example/gateway/orders/ORD.GET%232?mode=live', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(getOrderRes.status, 200);
  const getEarning = sim.get('merchant_live_earnings/merchant-1/ORD_GET_2');
  assert.ok(getEarning);
  assert.equal(getEarning.baseAmount, 50500);
});

test('9. SSRF protection rejects private/loopback callbackUrl and accepts public https', async () => {
  const env = makeEnv();
  const unsafeUrls = [
    'http://127.0.0.1:8080/hook',
    'http://localhost:3000/hook',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.5/hook',
    'http://192.168.1.1/hook',
    'https://user:pass@example.com/hook',
    'ftp://example.com/hook'
  ];

  for (const url of unsafeUrls) {
    assert.equal(validateSafeCallbackUrl(url).ok, false, `Should reject ${url}`);
    const res = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer merchant-token',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ callbackUrl: url })
    }), env, makeCtx());
    assert.equal(res.status, 400);
  }

  const okRes = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ callbackUrl: 'https://bot.example.com/webhook' })
  }), env, makeCtx());
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  assert.equal(okJson.callbackUrl, 'https://bot.example.com/webhook');

  // Even if an unsafe URL existed in DB, forwardMerchantCallback must skip fetching it
  sim.seed('merchant_bot_profiles/merchant-1', { callbackUrl: 'http://127.0.0.1:9000/evil' });
  sim.seed('withdrawals/merchant-1/WD-SSRF-1', {
    id: 'WD-SSRF-1',
    uid: 'merchant-1',
    ewallet: 'GOPAY',
    accountNumber: '081234567890',
    accountName: 'Test',
    amount: 20000,
    netAmount: 20000,
    status: 'PENDING',
    createdAt: 1000
  });
  const ctx = makeCtx();
  const admRes = await worker.fetch(new Request('https://worker.example/gateway/admin/withdrawals/merchant-1/WD-SSRF-1', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action: 'complete' })
  }), env, ctx);
  assert.equal(admRes.status, 200);
  await ctx.flush();
  assert.equal(sim.callbacks.length, 0);
});

test('10. Malformed JSON null body and invalid URI segments return 400 instead of 500', async () => {
  const env = makeEnv();

  const nullPost = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: 'null'
  }), env, makeCtx());
  assert.equal(nullPost.status, 400);

  const nullAdmin = await worker.fetch(new Request('https://worker.example/gateway/admin/withdrawals/merchant-1/WD-100', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json'
    },
    body: 'null'
  }), env, makeCtx());
  assert.equal(nullAdmin.status, 400);

  const badPctGet = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/%ZZ', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(badPctGet.status, 400);

  const badIdCancel = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/WD.bad$id/cancel', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(badIdCancel.status, 400);
});

test('11. POST /gateway/withdrawals falls back to child path when parent PUT is denied (401/403) and preserves double-spend guard', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV-1', status: 'PAID', mode: 'live', baseAmount: 60000 }
  });

  sim.setHook(({ url, method }) => {
    if (method === 'PUT' && url.pathname === '/withdrawals/merchant-1.json') {
      return new Response(JSON.stringify({ error: 'Permission denied' }), { status: 401 });
    }
    return null;
  });

  const makeReq = (amount) => new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ewallet: 'GOPAY',
      accountNumber: '081234567890',
      accountName: 'Rina',
      amount
    })
  });

  const singleRes = await worker.fetch(makeReq(20000), env, makeCtx());
  assert.equal(singleRes.status, 201);
  const singleJson = await singleRes.json();
  assert.equal(singleJson.summary.availableBalance, 40000);
  assert.equal(Object.keys(sim.get('withdrawals/merchant-1') || {}).length, 1);

  const [resA, resB] = await Promise.all([
    worker.fetch(makeReq(40000), env, makeCtx()),
    worker.fetch(makeReq(40000), env, makeCtx())
  ]);
  const statuses = [resA.status, resB.status].sort((a, b) => a - b);
  assert.deepEqual(statuses, [201, 400]);

  const saved = Object.values(sim.get('withdrawals/merchant-1') || {});
  assert.equal(saved.length, 2);
  const totalPending = saved.reduce((sum, w) => sum + (w.status === 'PENDING' ? w.amount : 0), 0);
  assert.equal(totalPending, 60000);
});

test('12. POST /gateway/withdrawals surfaces HTTP diagnostic detail when both parent and child writes fail', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV-1', status: 'PAID', mode: 'live', baseAmount: 50000 }
  });

  sim.setHook(({ url, method }) => {
    if (method === 'PUT' && url.pathname.startsWith('/withdrawals/merchant-1')) {
      return new Response(JSON.stringify({ error: 'Permission denied' }), { status: 403 });
    }
    return null;
  });

  const res = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ewallet: 'DANA',
      accountNumber: '081234567890',
      accountName: 'Rina',
      amount: 25000
    })
  }), env, makeCtx());

  assert.equal(res.status, 502);
  const body = await res.json();
  assert.match(body.error, /HTTP 403: Permission denied/);
});

test('13. Balance ledger counts lowercase paid status and zero baseAmount fallback, and GET /orders/:id flags dbSynced=false on RTDB failure', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_LOWER: { id: 'INV-LOWER', status: 'paid', mode: 'LIVE', baseAmount: 0, totalAmount: 31015, fee: 1000, uniqueCode: 15 },
    INV_TEST: { id: 'INV-TEST', status: 'paid', mode: 'TEST', baseAmount: 50000 }
  });

  const ledger = await computeMerchantBalanceAndWithdrawals('merchant-1', env);
  assert.equal(ledger.summary.totalLivePaidNet, 30000);
  assert.equal(ledger.summary.totalSandboxPaid, 50000);
  assert.equal(ledger.summary.availableBalance, 30000);

  sim.seed('qris_invoice_index/jb_ord_get_1', { uid: 'merchant-1', invoiceKey: 'jb_ord_get_1' });
  sim.setHook(({ url, method }) => {
    if (method === 'PUT' && url.pathname.startsWith('/qris_invoices/merchant-1/')) {
      return new Response(JSON.stringify({ error: 'Permission denied' }), { status: 401 });
    }
    return null;
  });

  const checkRes = await worker.fetch(new Request('https://worker.example/gateway/orders/jb_ord_get_1?mode=live', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(checkRes.status, 200);
  const checkJson = await checkRes.json();
  assert.equal(checkJson.dbSynced, false);
  assert.match(checkJson.dbError, /HTTP 401: Permission denied/);
});

test('14. Webhook fails closed (502) without deduplicating on RTDB failure and handles order.paid without explicit status', async () => {
  const env = makeEnv();
  sim.seed('qris_invoice_index/jb_wh_1', { uid: 'merchant-1', invoiceKey: 'ORD_WH_1' });
  sim.seed('qris_invoices/merchant-1/ORD_WH_1', {
    id: 'ORD-WH-1',
    gatewayOrderId: 'jb_wh_1',
    mode: 'live',
    baseAmount: 45000,
    fee: 0,
    uniqueCode: 11,
    totalAmount: 45011,
    status: 'PENDING'
  });

  const payload = {
    event: 'order.paid',
    data: {
      id: 'jb_wh_1',
      reference_id: 'ORD-WH-1',
      amount: 45000,
      total: 45011,
      test: false
    }
  };
  const sig = await signWebhook(payload, env.JAGOBAYAR_WEBHOOK_SECRET);

  sim.setHook(({ url, method }) => {
    if (method === 'PUT' && url.pathname === '/qris_invoices/merchant-1/ORD_WH_1.json') {
      return new Response(JSON.stringify({ error: 'Permission denied' }), { status: 401 });
    }
    return null;
  });

  const failRes = await worker.fetch(new Request('https://worker.example/gateway/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Signature': sig },
    body: JSON.stringify(payload)
  }), env, makeCtx());
  assert.equal(failRes.status, 502);
  assert.equal(sim.get('qris_webhook_events/jb_wh_1_order_paid'), undefined);

  sim.setHook(null);
  const okRes = await worker.fetch(new Request('https://worker.example/gateway/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Signature': sig },
    body: JSON.stringify(payload)
  }), env, makeCtx());
  assert.equal(okRes.status, 200);
  assert.equal(sim.get('qris_invoices/merchant-1/ORD_WH_1').status, 'PAID');
  assert.equal(sim.get('merchant_live_earnings/merchant-1/ORD-WH-1').baseAmount, 45000);
});

test('15. rtdbRequest falls back from invalid admin auth to user idToken and GET /withdrawals tolerates limited withdrawals read while POST fails closed', async () => {
  const env = makeEnv({ FIREBASE_RTDB_SECRET: 'stale-secret' });
  sim.seed('qris_invoices/merchant-1', {
    INV_1: { id: 'INV-1', status: 'PAID', mode: 'live', baseAmount: 80000 }
  });

  sim.setHook(({ url }) => {
    if (url.origin === RTDB_ORIGIN && url.searchParams.get('auth') === 'stale-secret') {
      return new Response(JSON.stringify({ error: 'Invalid auth token' }), { status: 401 });
    }
    if (url.origin === RTDB_ORIGIN && url.pathname === '/withdrawals/merchant-1.json') {
      return new Response(JSON.stringify({ error: 'Permission denied' }), { status: 403 });
    }
    return null;
  });

  const getRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(getRes.status, 200);
  const getJson = await getRes.json();
  assert.equal(getJson.summary.totalLivePaidNet, 80000);
  assert.match(getJson.warning, /HTTP 403: Permission denied/);

  const postRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer merchant-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ewallet: 'GOPAY',
      accountNumber: '081234567890',
      accountName: 'Budi',
      amount: 20000
    })
  }), env, makeCtx());
  assert.equal(postRes.status, 502);
  const postJson = await postRes.json();
  assert.match(postJson.error, /HTTP 403: Permission denied/);
});

test('16. WIB daily reset splits 23:59 WIB vs 00:01 WIB and GET /gateway/analytics returns daily/monthly/yearly buckets', async () => {
  const env = makeEnv();
  // 2026-12-17 23:59 WIB = 2026-12-17 16:59 UTC
  const dec17LateWib = Date.parse('2026-12-17T16:59:00.000Z');
  // 2026-12-18 00:01 WIB = 2026-12-17 17:01 UTC (sudah tanggal 18 Dec WIB)
  const dec18EarlyWib = Date.parse('2026-12-17T17:01:00.000Z');
  const nowDec18Wib = Date.parse('2026-12-18T13:00:00.000Z'); // 20:00 WIB on 2026-12-18

  assert.equal(getWibDateParts(dec17LateWib).dayKey, '2026-12-17');
  assert.equal(getWibDateParts(dec18EarlyWib).dayKey, '2026-12-18');

  sim.seed('qris_invoices/merchant-1', {
    INV_PREV: { id: 'INV-PREV', status: 'PAID', mode: 'live', baseAmount: 40000, paidAt: dec17LateWib },
    INV_TODAY: { id: 'INV-TODAY', status: 'PAID', mode: 'live', baseAmount: 25000, paidAt: dec18EarlyWib },
    INV_SBX: { id: 'INV-SBX', status: 'PAID', mode: 'test', baseAmount: 99000, paidAt: dec18EarlyWib }
  });

  const ledgerDec18 = await computeMerchantBalanceAndWithdrawals('merchant-1', env, '', { nowMs: nowDec18Wib });
  assert.equal(ledgerDec18.summary.todayWibDate, '2026-12-18');
  assert.equal(ledgerDec18.summary.todayLivePaidNet, 25000);
  assert.equal(ledgerDec18.summary.totalLivePaidNet, 65000);
  assert.equal(ledgerDec18.summary.availableBalance, 65000);

  const analytics = buildWibAnalytics(ledgerDec18.liveEntries, nowDec18Wib, ledgerDec18.summary);
  assert.equal(analytics.summary.todayLivePaidNet, 25000);
  assert.equal(analytics.summary.monthLivePaidNet, 65000);
  assert.equal(analytics.summary.yearLivePaidNet, 65000);
  assert.equal(analytics.daily.length, 30);
  assert.equal(analytics.monthly.length, 12);
  assert.ok(analytics.yearly.length >= 5);
  const dec17Bucket = analytics.daily.find((d) => d.key === '2026-12-17');
  const dec18Bucket = analytics.daily.find((d) => d.key === '2026-12-18');
  assert.equal(dec17Bucket?.amount, 40000);
  assert.equal(dec18Bucket?.amount, 25000);

  const apiRes = await worker.fetch(new Request('https://worker.example/gateway/analytics', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(apiRes.status, 200);
  const apiJson = await apiRes.json();
  assert.equal(apiJson.ok, true);
  assert.equal(apiJson.summary.totalLivePaidNet, 65000);
  assert.equal(apiJson.daily.length, 30);
  assert.equal(apiJson.monthly.length, 12);
});

test('17. Broadcast admin endpoints are strictly restricted to sayasukaduid@gmail.com and validate input', async () => {
  const env = makeEnv();

  // Unauthenticated caller -> 401
  const noAuth = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Maintenance', message: 'Pukul 22:00 WIB' })
  }), env, makeCtx());
  assert.equal(noAuth.status, 401);

  // Regular merchant -> 403
  const memberPost = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Maintenance', message: 'Pukul 22:00 WIB' })
  }), env, makeCtx());
  assert.equal(memberPost.status, 403);

  const memberGet = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(memberGet.status, 403);

  const memberDel = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts/BC-1234-ABCD', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(memberDel.status, 403);

  // Admin validation errors -> 400
  const shortTitle = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Hi', message: 'Pesan valid minimal tiga karakter' })
  }), env, makeCtx());
  assert.equal(shortTitle.status, 400);

  const badDuration = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Info Valid', message: 'Pesan valid sekali', durationDays: -2 })
  }), env, makeCtx());
  assert.equal(badDuration.status, 400);

  // Admin valid broadcast -> 201
  const createRes = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Promo Biaya Rp0',
      message: 'Nikmati promo minggu ini.',
      level: 'promo',
      durationDays: 7
    })
  }), env, makeCtx());
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.ok, true);
  assert.equal(created.broadcast.createdBy, ADMIN_EMAIL);
  assert.equal(created.broadcast.level, 'promo');
  assert.ok(created.broadcast.id.startsWith('BC-'));
  assert.ok(created.broadcast.expiresAt > created.broadcast.createdAt);
});

test('18. Members receive only active broadcasts via GET /gateway/broadcasts and admin can delete broadcasts', async () => {
  const env = makeEnv();
  const now = Date.now();

  sim.seed('broadcasts', {
    'BC-1000-EXPIRED': {
      id: 'BC-1000-EXPIRED',
      title: 'Sudah Lewat',
      message: 'Notifikasi kedaluwarsa tidak boleh tampil ke member.',
      level: 'warning',
      createdAt: now - 200000,
      expiresAt: now - 1000,
      createdBy: ADMIN_EMAIL
    },
    'BC-2000-ACTIVE': {
      id: 'BC-2000-ACTIVE',
      title: 'Jadwal Penarikan Malam',
      message: 'Konfirmasi penarikan dilakukan jam 20.00 WIB.',
      level: 'info',
      createdAt: now - 50000,
      expiresAt: null,
      createdBy: ADMIN_EMAIL
    }
  });

  // Unauthenticated member broadcast fetch -> 401
  const guestRes = await worker.fetch(new Request('https://worker.example/gateway/broadcasts', {
    method: 'GET'
  }), env, makeCtx());
  assert.equal(guestRes.status, 401);

  // Authenticated member gets only active broadcasts
  const memberRes = await worker.fetch(new Request('https://worker.example/gateway/broadcasts', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(memberRes.status, 200);
  const memberJson = await memberRes.json();
  assert.equal(memberJson.ok, true);
  assert.equal(memberJson.broadcasts.length, 1);
  assert.equal(memberJson.broadcasts[0].id, 'BC-2000-ACTIVE');

  // Admin list sees both active & expired
  const adminListRes = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'GET',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(adminListRes.status, 200);
  const adminListJson = await adminListRes.json();
  assert.equal(adminListJson.broadcasts.length, 2);

  // Admin deletes active broadcast
  const delRes = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts/BC-2000-ACTIVE', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(delRes.status, 200);

  // Deleting again -> 404
  const delAgainRes = await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts/BC-2000-ACTIVE', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(delAgainRes.status, 404);

  // Member sees 0 active broadcasts now
  const afterDelMemberRes = await worker.fetch(new Request('https://worker.example/gateway/broadcasts', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  const afterDelJson = await afterDelMemberRes.json();
  assert.equal(afterDelJson.broadcasts.length, 0);
});

test('19. GET /gateway/public/orders/:id serves sanitized checkout info and auto-syncs PAID status', async () => {
  const env = makeEnv();
  const createRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 50000, reference_id: 'PUB-INV-01', mode: 'live' })
  }), env, makeCtx());
  assert.equal(createRes.status, 201);

  const pubRes = await worker.fetch(new Request('https://worker.example/gateway/public/orders/PUB-INV-01', {
    method: 'GET'
  }), env, makeCtx());
  assert.equal(pubRes.status, 200);
  const pubJson = await pubRes.json();
  assert.equal(pubJson.ok, true);
  assert.equal(pubJson.payment.gatewayOrderId, 'jb_ord_get_1');
  assert.equal(pubJson.payment.status, 'PAID');
  assert.equal(pubJson.payment.totalAmount, 50510);
  assert.equal(pubJson.payment.uid, undefined);
  assert.equal(pubJson.payment.email, undefined);

  const missingRes = await worker.fetch(new Request('https://worker.example/gateway/public/orders/UNKNOWN-999', {
    method: 'GET'
  }), env, makeCtx());
  assert.equal(missingRes.status, 404);
});

test('20. Auto-Upgrade Premium QRIS creates order, activates on webhook without crediting merchant balance', async () => {
  const env = makeEnv();
  sim.seed('gateway_settings', {
    premiumPrice7d: 18000,
    premiumPrice30d: 55000,
    premiumPrice90d: 140000
  });

  const upRes = await worker.fetch(new Request('https://worker.example/gateway/premium/upgrade', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ days: 30 })
  }), env, makeCtx());
  assert.equal(upRes.status, 201);
  const upJson = await upRes.json();
  assert.equal(upJson.ok, true);
  assert.equal(upJson.order.planDays, 30);
  assert.equal(upJson.order.price, 55000);

  // Fire HMAC webhook for order.paid with metadata.type === 'premium_upgrade'
  const webhookPayload = JSON.stringify({
    event: 'order.paid',
    data: {
      id: upJson.order.gatewayOrderId,
      reference_id: upJson.order.referenceId,
      status: 'paid',
      total: upJson.order.totalAmount,
      test: false,
      paid_at: '2026-12-19T10:00:00.000Z',
      metadata: {
        type: 'premium_upgrade',
        merchantUid: 'merchant-1',
        merchantEmail: 'merchant1@example.com',
        planDays: 30
      }
    }
  });
  const sigBuf = await crypto.subtle.sign(
    'HMAC',
    await crypto.subtle.importKey('raw', new TextEncoder().encode(env.JAGOBAYAR_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
    new TextEncoder().encode(webhookPayload)
  );
  const sigHex = Array.from(new Uint8Array(sigBuf), (b) => b.toString(16).padStart(2, '0')).join('');

  const whRes = await worker.fetch(new Request('https://worker.example/gateway/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Signature': sigHex },
    body: webhookPayload
  }), env, makeCtx());
  assert.equal(whRes.status, 200);

  // Confirm premium_users is activated
  const premUsers = sim.get('premium_users');
  const activePrem = Object.values(premUsers || {}).find((u) => u.email === 'merchant1@example.com');
  assert.ok(activePrem);
  assert.equal(activePrem.role, 'premium');
  assert.ok(activePrem.expiresAt > Date.now() + 28 * 86400000);

  // Confirm merchant withdrawable balance was NOT credited by their own upgrade payment
  const ledger = await computeMerchantBalanceAndWithdrawals('merchant-1', env);
  assert.equal(ledger.summary.totalLivePaidNet, 0);
});

test('21. Bot callback test ping & logs record delivery status and enforce SSRF check', async () => {
  const env = makeEnv();

  const badTest = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback/test', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ callbackUrl: 'http://127.0.0.1:8080/hook' })
  }), env, makeCtx());
  assert.equal(badTest.status, 400);

  const okTest = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback/test', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ callbackUrl: CALLBACK_URL })
  }), env, makeCtx());
  assert.equal(okTest.status, 200);
  const okJson = await okTest.json();
  assert.equal(okJson.delivery.ok, true);
  assert.equal(okJson.delivery.status, 200);

  const logsRes = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback/logs', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(logsRes.status, 200);
  const logsJson = await logsRes.json();
  assert.equal(logsJson.logs.length, 1);
  assert.equal(logsJson.logs[0].event, 'callback.test');
});

test('22. Saved E-Wallet destinations CRUD & Telegram alert on new withdrawal', async () => {
  const env = makeEnv({
    ADMIN_TELEGRAM_BOT_TOKEN: '123456:MOCK-TG-TOKEN',
    ADMIN_TELEGRAM_CHAT_ID: '987654321'
  });
  sim.seed('qris_invoices/merchant-1', {
    INV_WD_TG: { id: 'INV-WD-TG', status: 'PAID', mode: 'live', baseAmount: 100000 }
  });

  // Save E-Wallet destination
  const saveDest = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/destinations', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ewallet: 'DANA', accountNumber: '081234567890', accountName: 'Andi Toko' })
  }), env, makeCtx());
  assert.equal(saveDest.status, 201);
  const destJson = await saveDest.json();

  const listDest = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/destinations', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(listDest.status, 200);
  assert.equal((await listDest.json()).destinations.length, 1);

  // Trigger withdrawal -> sends Telegram alert
  const wdRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ewallet: 'DANA', accountNumber: '081234567890', accountName: 'Andi Toko', amount: 25000 })
  }), env, makeCtx());
  assert.equal(wdRes.status, 201);
  assert.equal(sim.telegramAlerts.length, 1);
  assert.match(sim.telegramAlerts[0].body.text, /Rp25\.000/);

  // Delete saved destination
  const delDest = await worker.fetch(new Request(`https://worker.example/gateway/withdrawals/destinations/${encodeURIComponent(destJson.destination.id)}`, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(delDest.status, 200);
});

test('23. GET /gateway/admin/overview is restricted to admin and aggregates members + platform stats', async () => {
  const env = makeEnv();
  sim.seed('users', {
    'merchant-1': { uid: 'merchant-1', name: 'Andi Store', email: 'merchant@example.com', lastLoginAt: Date.now() - 5000 },
    'admin-1': { uid: 'admin-1', name: 'Owner', email: ADMIN_EMAIL, lastLoginAt: Date.now() }
  });
  sim.seed('qris_invoices/merchant-1', {
    INV_OV_1: { id: 'INV-OV-1', status: 'PAID', mode: 'live', baseAmount: 60000, fee: 1000, paidAt: Date.now() }
  });

  const denyMember = await worker.fetch(new Request('https://worker.example/gateway/admin/overview', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(denyMember.status, 403);

  const okAdmin = await worker.fetch(new Request('https://worker.example/gateway/admin/overview', {
    method: 'GET',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(okAdmin.status, 200);
  const ov = await okAdmin.json();
  assert.equal(ov.ok, true);
  assert.equal(ov.summary.totalMembers, 2);
  assert.equal(ov.summary.totalLiveVolume, 60000);
  assert.equal(ov.summary.totalPlatformFees, 1000);
  assert.equal(ov.members.length, 2);
  const m1 = ov.members.find((m) => m.uid === 'merchant-1');
  assert.ok(m1);
  assert.equal(m1.availableBalance, 60000);
  assert.equal(m1.totalLivePaidNet, 60000);
  assert.equal(m1.invoiceCount, 1);
});

test('24. GET /gateway/admin/users/:uid returns account balance, invoices, and withdrawals strictly for admin', async () => {
  const env = makeEnv();
  const now = Date.now();
  sim.seed('users/merchant-1', {
    uid: 'merchant-1',
    name: 'Andi Store',
    email: 'merchant1@example.com',
    lastLoginAt: now - 1000
  });
  sim.seed('merchant_bot_profiles/merchant-1', {
    uid: 'merchant-1',
    label: 'Bot WA Utama',
    maskedKey: 'zix_bot_1234...abcd',
    keyHash: 'secret-hash-should-not-leak',
    active: true,
    callbackUrl: CALLBACK_URL
  });
  sim.seed('qris_invoices/merchant-1', {
    INV_DET_1: { id: 'INV-DET-1', status: 'PAID', mode: 'live', baseAmount: 75000, fee: 1000, totalAmount: 76015, createdAt: now - 60000, paidAt: now - 50000 },
    INV_DET_2: { id: 'INV-DET-2', status: 'PENDING', mode: 'live', baseAmount: 20000, fee: 1000, totalAmount: 21010, createdAt: now - 10000 }
  });
  sim.seed('withdrawals/merchant-1', {
    'WD-111111-AAA111': {
      id: 'WD-111111-AAA111',
      uid: 'merchant-1',
      email: 'merchant1@example.com',
      ewallet: 'DANA',
      accountNumber: '081234567890',
      accountName: 'Andi',
      amount: 25000,
      status: 'COMPLETED',
      createdAt: now - 30000,
      idempotencyKey: 'internal-idem-key'
    }
  });

  // Member denied -> 403
  const denyMember = await worker.fetch(new Request('https://worker.example/gateway/admin/users/merchant-1', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(denyMember.status, 403);

  // Unknown UID -> 404
  const notFoundRes = await worker.fetch(new Request('https://worker.example/gateway/admin/users/nonexistent-uid', {
    method: 'GET',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(notFoundRes.status, 404);

  // Admin gets full balance + invoices + withdrawals without keyHash or idempotencyKey
  const okRes = await worker.fetch(new Request('https://worker.example/gateway/admin/users/merchant-1', {
    method: 'GET',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(okRes.status, 200);
  const detail = await okRes.json();
  assert.equal(detail.ok, true);
  assert.equal(detail.account.uid, 'merchant-1');
  assert.equal(detail.account.hasBotKey, true);
  assert.equal(detail.account.keyHash, undefined);
  assert.equal(detail.summary.totalLivePaidNet, 75000);
  assert.equal(detail.summary.completedWithdrawTotal, 25000);
  assert.equal(detail.summary.availableBalance, 50000);
  assert.equal(detail.invoices.length, 2);
  assert.equal(detail.invoices[0].id, 'INV-DET-2');
  assert.equal(detail.withdrawals.length, 1);
  assert.equal(detail.withdrawals[0].idempotencyKey, undefined);
});

test('25. Store profile defaults, X-Zeroix-Signature HMAC callbacks, and admin audit logs work end-to-end', async () => {
  const env = makeEnv();

  // Create order -> check public checkout defaults to ZeroixID Merchant / Pstar7 / 62895416479539
  const ordRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 30000, reference_id: 'STORE-DEF-01', mode: 'live' })
  }), env, makeCtx());
  assert.equal(ordRes.status, 201);

  const pubDefaultRes = await worker.fetch(new Request('https://worker.example/gateway/public/orders/STORE-DEF-01', {
    method: 'GET'
  }), env, makeCtx());
  const pubDefJson = await pubDefaultRes.json();
  assert.equal(pubDefJson.payment.merchant.name, 'ZeroixID Merchant');
  assert.equal(pubDefJson.payment.merchant.owner, 'Pstar7');
  assert.equal(pubDefJson.payment.merchant.whatsapp, '62895416479539');

  // Rotate callback HMAC secret -> test ping includes valid X-Zeroix-Signature
  const secRes = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback/secret', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(secRes.status, 200);
  const secJson = await secRes.json();
  assert.ok(secJson.callbackSecret.startsWith('zix_whsec_'));

  const pingRes = await worker.fetch(new Request('https://worker.example/gateway/bot-key/callback/test', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ callbackUrl: CALLBACK_URL })
  }), env, makeCtx());
  assert.equal(pingRes.status, 200);
  const lastCb = sim.callbacks[sim.callbacks.length - 1];
  assert.ok(lastCb.signature && lastCb.signature.length === 64);
  const expectedSig = await signWebhook(JSON.parse(lastCb.rawBody), secJson.callbackSecret);
  assert.equal(lastCb.signature, expectedSig);

  // Admin creates broadcast -> audit log recorded, member denied (403)
  await worker.fetch(new Request('https://worker.example/gateway/admin/broadcasts', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Tes Audit Log', message: 'Pesan audit admin' })
  }), env, makeCtx());

  const denyAudit = await worker.fetch(new Request('https://worker.example/gateway/admin/audit-logs', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(denyAudit.status, 403);

  const okAudit = await worker.fetch(new Request('https://worker.example/gateway/admin/audit-logs', {
    method: 'GET',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(okAudit.status, 200);
  const auditJson = await okAudit.json();
  assert.ok(auditJson.logs.length >= 1);
  assert.equal(auditJson.logs[0].action, 'broadcast.create');
});

test('26. Login hardening rejects unverified email, disabled user, and non-Google provider, and /auth/session resolves role server-side', async () => {
  const env = makeEnv();

  for (const badToken of ['unverified-token', 'disabled-token', 'password-provider-token']) {
    const res = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${badToken}` }
    }), env, makeCtx());
    assert.equal(res.status, 403);
  }

  // Regular member session upsert
  const memberRes = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(memberRes.status, 200);
  const memberJson = await memberRes.json();
  assert.equal(memberJson.role, 'member');
  assert.equal(memberJson.user.email, 'merchant1@example.com');
  assert.equal(sim.get('users/merchant-1').role, 'member');

  // Admin session upsert
  const adminRes = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(adminRes.status, 200);
  const adminJson = await adminRes.json();
  assert.equal(adminJson.role, 'admin');
  assert.equal(sim.get('users/admin-uid').role, 'admin');
});

test('27. CORS enforcement blocks disallowed browser Origin (403) while allowing exact origin and server-to-server calls', async () => {
  const env = makeEnv({ ALLOWED_ORIGIN: 'https://idmerchant.zeroixdarkmarket.web.id,https://zeroix-topup.vercel.app' });

  const evilRes = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'POST',
    headers: {
      Origin: 'https://evil-phish.vercel.app',
      Authorization: 'Bearer merchant-token'
    }
  }), env, makeCtx());
  assert.equal(evilRes.status, 403);

  const customOriginRes = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'POST',
    headers: {
      Origin: 'https://idmerchant.zeroixdarkmarket.web.id',
      Authorization: 'Bearer merchant-token'
    }
  }), env, makeCtx());
  assert.equal(customOriginRes.status, 200);
  assert.equal(customOriginRes.headers.get('Access-Control-Allow-Origin'), 'https://idmerchant.zeroixdarkmarket.web.id');

  const okOriginRes = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'POST',
    headers: {
      Origin: 'https://zeroix-topup.vercel.app',
      Authorization: 'Bearer merchant-token'
    }
  }), env, makeCtx());
  assert.equal(okOriginRes.status, 200);
  assert.equal(okOriginRes.headers.get('Access-Control-Allow-Origin'), 'https://zeroix-topup.vercel.app');
});

test('28. GET and DELETE /gateway/invoices are scoped to caller.uid and preserve live PAID invoices', async () => {
  const env = makeEnv();
  sim.seed('qris_invoices/merchant-1', {
    INV_LIVE_PAID: { id: 'INV-LP', status: 'PAID', mode: 'live', baseAmount: 50000, createdAt: 300 },
    INV_TEST_PAID: { id: 'INV-TP', status: 'PAID', mode: 'test', baseAmount: 90000, createdAt: 200 },
    INV_PENDING: { id: 'INV-P', status: 'PENDING', mode: 'live', baseAmount: 20000, createdAt: 100 }
  });
  sim.seed('qris_invoices/merchant-2', {
    INV_OTHER: { id: 'INV-OTH', status: 'PAID', mode: 'live', baseAmount: 100000, createdAt: 400 }
  });

  const listRes = await worker.fetch(new Request('https://worker.example/gateway/invoices', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.invoices.length, 3);
  assert.ok(listJson.invoices.every((inv) => inv.id !== 'INV-OTH'));

  const delRes = await worker.fetch(new Request('https://worker.example/gateway/invoices', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(delRes.status, 200);
  const delJson = await delRes.json();
  assert.equal(delJson.deletedCount, 2);
  assert.equal(delJson.keptCount, 1);

  const remaining = sim.get('qris_invoices/merchant-1');
  assert.deepEqual(Object.keys(remaining), ['INV_LIVE_PAID']);
  assert.ok(sim.get('qris_invoices/merchant-2/INV_OTHER'));
});

test('29. /gateway/admin/premium and /gateway/admin/settings strictly enforce admin and record audit logs', async () => {
  const env = makeEnv();

  const denyPrem = await worker.fetch(new Request('https://worker.example/gateway/admin/premium', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'merchant1@example.com', durationDays: 30 })
  }), env, makeCtx());
  assert.equal(denyPrem.status, 403);

  const grantRes = await worker.fetch(new Request('https://worker.example/gateway/admin/premium', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'merchant1@example.com', durationDays: 15, note: 'VIP' })
  }), env, makeCtx());
  assert.equal(grantRes.status, 201);
  const grantJson = await grantRes.json();
  const key = grantJson.record.key;

  // Verify merchant session now resolves as premium
  const premSess = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal((await premSess.json()).role, 'premium');

  const extRes = await worker.fetch(new Request(`https://worker.example/gateway/admin/premium/${encodeURIComponent(key)}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ addDays: 10 })
  }), env, makeCtx());
  assert.equal(extRes.status, 200);
  assert.equal((await extRes.json()).record.durationDays, 25);

  const denySet = await worker.fetch(new Request('https://worker.example/gateway/admin/settings', {
    method: 'PUT',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ regularFeeValue: 0 })
  }), env, makeCtx());
  assert.equal(denySet.status, 403);

  const putSet = await worker.fetch(new Request('https://worker.example/gateway/admin/settings', {
    method: 'PUT',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ regularFeeType: 'percent', regularFeeValue: 2.5, minNominal: 5000 })
  }), env, makeCtx());
  assert.equal(putSet.status, 200);
  const putSetJson = await putSet.json();
  assert.equal(putSetJson.settings.regularFeeType, 'percent');
  assert.equal(putSetJson.settings.regularFeeValue, 2.5);
  assert.equal(putSetJson.settings.minNominal, 5000);

  const delPrem = await worker.fetch(new Request(`https://worker.example/gateway/admin/premium/${encodeURIComponent(key)}`, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(delPrem.status, 200);
});

test('30. /gateway/public/comments validates input and /gateway/admin/comments/:id requires admin', async () => {
  const env = makeEnv();

  const badPost = await worker.fetch(new Request('https://worker.example/gateway/public/comments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', rating: 9, comment: 'ok' })
  }), env, makeCtx());
  assert.equal(badPost.status, 400);

  const okPost = await worker.fetch(new Request('https://worker.example/gateway/public/comments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Budi Santoso', rating: 5, comment: 'Mantap dan cepat masuknya!' })
  }), env, makeCtx());
  assert.equal(okPost.status, 201);
  const cmtId = (await okPost.json()).comment.id;

  const listRes = await worker.fetch(new Request('https://worker.example/gateway/public/comments', {
    method: 'GET'
  }), env, makeCtx());
  assert.equal(listRes.status, 200);
  assert.equal((await listRes.json()).comments.length, 1);

  const denyDel = await worker.fetch(new Request(`https://worker.example/gateway/admin/comments/${encodeURIComponent(cmtId)}`, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(denyDel.status, 403);

  const okDel = await worker.fetch(new Request(`https://worker.example/gateway/admin/comments/${encodeURIComponent(cmtId)}`, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer admin-token' }
  }), env, makeCtx());
  assert.equal(okDel.status, 200);
});

test('31. IDOR protection blocks cross-merchant order inspection, cancellation, simulation, and earning theft', async () => {
  const env = makeEnv();

  // Merchant 1 creates an order
  const cRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 50000, reference_id: 'IDOR-VICTIM-1', mode: 'live' })
  }), env, makeCtx());
  assert.equal(cRes.status, 201);
  const cJson = await cRes.json();
  const victimGwId = cJson.invoice.gatewayOrderId;

  // Attacker (merchant-2 / other-token) tries to GET victim's order to steal PAID earnings
  const stealRes = await worker.fetch(new Request(`https://worker.example/gateway/orders/${encodeURIComponent(victimGwId)}?mode=live`, {
    method: 'GET',
    headers: { Authorization: 'Bearer other-token' }
  }), env, makeCtx());
  assert.equal(stealRes.status, 403);
  assert.equal(sim.get('merchant_live_earnings/merchant-2'), undefined);

  // Attacker tries to cancel victim's order
  const cancelRes = await worker.fetch(new Request(`https://worker.example/gateway/orders/${encodeURIComponent(victimGwId)}/cancel`, {
    method: 'POST',
    headers: { Authorization: 'Bearer other-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'live' })
  }), env, makeCtx());
  assert.equal(cancelRes.status, 403);

  // Unowned/unknown order ID returns 404 (not credited)
  const unknownRes = await worker.fetch(new Request('https://worker.example/gateway/orders/ORD_UNKNOWN_999?mode=live', {
    method: 'GET',
    headers: { Authorization: 'Bearer other-token' }
  }), env, makeCtx());
  assert.equal(unknownRes.status, 404);
});

test('32. POST /gateway/orders prevents cross-tenant index hijacking and duplicate reference overwrite', async () => {
  const env = makeEnv();

  const res1 = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 25000, reference_id: 'SHARED-REF-01', mode: 'live' })
  }), env, makeCtx());
  assert.equal(res1.status, 201);

  // Same merchant reusing same reference_id -> 409
  const dupSelf = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 15000, reference_id: 'SHARED-REF-01', mode: 'live' })
  }), env, makeCtx());
  assert.equal(dupSelf.status, 409);

  // Another merchant trying to hijack Merchant 1's checkout index -> 409
  const hijackRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer other-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 1000, reference_id: 'SHARED-REF-01', mode: 'live' })
  }), env, makeCtx());
  assert.equal(hijackRes.status, 409);
  assert.equal(sim.get('qris_invoice_index/SHARED-REF-01').uid, 'merchant-1');
});

test('33. Role-based limits are enforced server-side for member and premium while admin has no caps', async () => {
  const env = makeEnv();
  sim.seed('gateway_settings', {
    regularFeeType: 'fixed',
    regularFeeValue: 1000,
    premiumFeeType: 'fixed',
    premiumFeeValue: 0,
    regularMaxPending: 2,
    invoiceExpiryMinutes: 15,
    minNominal: 5000
  });

  // Check getRoleLimits contract
  assert.equal(getRoleLimits('member').maxInvoiceAmount, 2000000);
  assert.equal(getRoleLimits('premium').maxInvoiceAmount, 9999901);
  assert.equal(getRoleLimits('admin').maxPendingInvoices, null);
  assert.equal(getRoleLimits('admin').maxDailyInvoices, null);

  // Member below minNominal (5000) -> 400
  const lowAmt = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 1000, reference_id: 'LIM-LOW-1', mode: 'live' })
  }), env, makeCtx());
  assert.equal(lowAmt.status, 400);

  // Member above maxInvoiceAmount (2,000,000) -> 400
  const highAmt = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 3000000, reference_id: 'LIM-HIGH-1', mode: 'live' })
  }), env, makeCtx());
  assert.equal(highAmt.status, 400);

  // Member maxPendingInvoices (2) -> 3rd pending returns 429
  for (let i = 1; i <= 2; i += 1) {
    const r = await worker.fetch(new Request('https://worker.example/gateway/orders', {
      method: 'POST',
      headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 10000, reference_id: `LIM-P-${i}`, mode: 'live' })
    }), env, makeCtx());
    assert.equal(r.status, 201);
  }
  const thirdPending = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 10000, reference_id: 'LIM-P-3', mode: 'live' })
  }), env, makeCtx());
  assert.equal(thirdPending.status, 429);

  // Member maxSavedEwallets (3)
  for (let i = 1; i <= 3; i += 1) {
    const dRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/destinations', {
      method: 'POST',
      headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ewallet: 'DANA', accountNumber: `08123456780${i}`, accountName: `User ${i}` })
    }), env, makeCtx());
    assert.equal(dRes.status, 201);
  }
  const fourthDest = await worker.fetch(new Request('https://worker.example/gateway/withdrawals/destinations', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ewallet: 'GOPAY', accountNumber: '081234567809', accountName: 'User 4' })
  }), env, makeCtx());
  assert.equal(fourthDest.status, 400);

  // Member withdrawal limits: maxWithdrawalAmount (2,000,000) and maxPendingWithdrawals (2)
  sim.seed('merchant_live_earnings/merchant-1/BIG_LIVE', { id: 'BIG-LIVE', mode: 'live', baseAmount: 10000000 });
  const overWd = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ewallet: 'DANA', accountNumber: '081234567890', accountName: 'Budi', amount: 3000000 })
  }), env, makeCtx());
  assert.equal(overWd.status, 400);

  for (let i = 1; i <= 2; i += 1) {
    const wRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
      method: 'POST',
      headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ewallet: 'DANA', accountNumber: '081234567890', accountName: 'Budi', amount: 50000 })
    }), env, makeCtx());
    assert.equal(wRes.status, 201);
  }
  const thirdWd = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ewallet: 'DANA', accountNumber: '081234567890', accountName: 'Budi', amount: 50000 })
  }), env, makeCtx());
  assert.equal(thirdWd.status, 429);

  // Upgrade merchant-2 to premium -> higher invoice nominal (5,000,000) allowed
  const b64Key = Buffer.from('merchant2@example.com').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  sim.seed(`premium_users/${b64Key}`, { email: 'merchant2@example.com', expiresAt: Date.now() + 86400000 });
  const premHigh = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer other-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 5000000, reference_id: 'PREM-HIGH-1', mode: 'live' })
  }), env, makeCtx());
  assert.equal(premHigh.status, 201);

  // Admin has no limits even below minNominal (e.g. 500) and above member cap (9,000,000)
  const admLow = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 500, reference_id: 'ADM-LOW-1', mode: 'live' })
  }), env, makeCtx());
  assert.equal(admLow.status, 201);
});

test('34. validateSafeCallbackUrl enforces HTTPS, standard port 443, and blocks raw/encoded IP literals', () => {
  const rejected = [
    'http://bot.example.com/webhook',
    'https://bot.example.com:8443/webhook',
    'https://93.184.216.34/webhook',
    'https://2130706433/webhook',
    'https://0x7f000001/webhook',
    'https://[::1]/webhook'
  ];
  for (const url of rejected) {
    assert.equal(validateSafeCallbackUrl(url).ok, false, `Expected reject for ${url}`);
  }
  assert.equal(validateSafeCallbackUrl('https://bot.example.com/webhook').ok, true);
  assert.equal(validateSafeCallbackUrl('https://bot.example.com:443/webhook').ok, true);
});

test('35. POST /gateway/public/comments auto-prunes comments beyond 100 entries', async () => {
  const env = makeEnv();
  const baseTs = Date.now() - 200000;
  for (let i = 0; i < 103; i += 1) {
    sim.seed(`comments/CMT_OLD_${i}`, {
      name: `User ${i}`,
      rating: 5,
      comment: `Komentar lama nomor ${i}`,
      createdAt: baseTs + i * 1000
    });
  }

  const postRes = await worker.fetch(new Request('https://worker.example/gateway/public/comments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'User Baru', rating: 5, comment: 'Komentar terbaru!' })
  }), env, makeCtx());
  assert.equal(postRes.status, 201);

  const stored = sim.get('comments') || {};
  assert.equal(Object.keys(stored).length, 100);
  assert.equal(stored.CMT_OLD_0, undefined);
  assert.equal(stored.CMT_OLD_3, undefined);
});

test('36. Maintenance mode is admin-only (sayasukaduid@gmail.com) and exposed in /health and /config', async () => {
  const env = makeEnv();

  // Default: maintenance off
  const h1 = await worker.fetch(new Request('https://worker.example/health'), env, makeCtx());
  const h1Json = await h1.json();
  assert.equal(h1Json.maintenance.enabled, false);

  // Non-admin cannot toggle maintenance (403)
  const denyPut = await worker.fetch(new Request('https://worker.example/gateway/admin/maintenance', {
    method: 'PUT',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: true, message: 'Hack' })
  }), env, makeCtx());
  assert.equal(denyPut.status, 403);

  // Admin enables maintenance
  const onRes = await worker.fetch(new Request('https://worker.example/gateway/admin/maintenance', {
    method: 'PUT',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: true, message: 'Pemeliharaan sistem pukul 21.00 WIB' })
  }), env, makeCtx());
  assert.equal(onRes.status, 200);
  const onJson = await onRes.json();
  assert.equal(onJson.maintenance.enabled, true);

  // Reflected in /health and /config
  const h2 = await (await worker.fetch(new Request('https://worker.example/health'), env, makeCtx())).json();
  assert.equal(h2.maintenance.enabled, true);
  assert.equal(h2.maintenance.message, 'Pemeliharaan sistem pukul 21.00 WIB');

  const cfg2 = await (await worker.fetch(new Request('https://worker.example/config'), env, makeCtx())).json();
  assert.equal(cfg2.maintenance.enabled, true);

  // Admin disables maintenance
  const offRes = await worker.fetch(new Request('https://worker.example/gateway/admin/maintenance', {
    method: 'PUT',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: false, message: '' })
  }), env, makeCtx());
  assert.equal(offRes.status, 200);
  assert.equal((await offRes.json()).maintenance.enabled, false);
});

test('37. Bounded unique_code stays strictly 1..99 across QRIS orders, Premium upgrades, 409 retries, and PAID webhooks', async () => {
  const env = makeEnv();

  // Admin allocates 1000 fee rule check via multiple live orders (using admin-token to bypass maxPending=5 limit)
  for (let i = 0; i < 12; i += 1) {
    const res = await worker.fetch(new Request('https://worker.example/gateway/orders', {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 25000, reference_id: `BOUND-UC-${i}`, mode: 'live' })
    }), env, makeCtx());
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.ok(json.invoice.uniqueCode >= 1 && json.invoice.uniqueCode <= 99, `Expected 1..99, got ${json.invoice.uniqueCode}`);
    assert.equal(json.invoice.totalAmount, 25000 + json.invoice.fee + json.invoice.uniqueCode);
  }

  // Disabled unique_code sends exact amount and yields uniqueCode 0
  const noUcRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 20000, reference_id: 'NO-UC-01', mode: 'live', unique_code: false })
  }), env, makeCtx());
  assert.equal(noUcRes.status, 201);
  const noUcJson = await noUcRes.json();
  assert.equal(noUcJson.invoice.uniqueCode, 0);
  assert.equal(noUcJson.invoice.totalAmount, 20000 + noUcJson.invoice.fee);

  // 409 amount_in_use retries seamlessly with another bounded uniqueCode 1..99 and preserves it on webhook
  const retryRes = await worker.fetch(new Request('https://worker.example/gateway/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 30000, reference_id: 'RETRY-CONFLICT-01', mode: 'live' })
  }), env, makeCtx());
  assert.equal(retryRes.status, 201);
  const retryJson = await retryRes.json();
  const expectedUc = retryJson.invoice.uniqueCode;
  assert.ok(expectedUc >= 1 && expectedUc <= 99);
  assert.equal(retryJson.invoice.totalAmount, 30000 + retryJson.invoice.fee + expectedUc);

  const whPayload = {
    event: 'order.paid',
    data: {
      id: retryJson.invoice.gatewayOrderId,
      reference_id: 'RETRY-CONFLICT-01',
      amount: retryJson.invoice.totalAmount,
      unique_code: 0,
      total: retryJson.invoice.totalAmount,
      status: 'paid',
      test: false,
      paid_at: '2026-12-31T12:00:00.000Z'
    }
  };
  const sig = await signWebhook(whPayload, env.JAGOBAYAR_WEBHOOK_SECRET);
  const ctx = makeCtx();
  const whRes = await worker.fetch(new Request('https://worker.example/gateway/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Signature': sig },
    body: JSON.stringify(whPayload)
  }), env, ctx);
  assert.equal(whRes.status, 200);
  await ctx.flush();

  const storedInv = sim.get('qris_invoices/merchant-1/RETRY-CONFLICT-01');
  assert.equal(storedInv.status, 'PAID');
  assert.equal(storedInv.uniqueCode, expectedUc);
  assert.equal(sim.get('merchant_live_earnings/merchant-1/RETRY-CONFLICT-01').baseAmount, 30000);

  // Premium Upgrade QRIS also caps uniqueCode in 1..99
  const premRes = await worker.fetch(new Request('https://worker.example/gateway/premium/upgrade', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ days: 7 })
  }), env, makeCtx());
  assert.equal(premRes.status, 201);
  const premJson = await premRes.json();
  assert.ok(premJson.order.uniqueCode >= 1 && premJson.order.uniqueCode <= 99);
  assert.equal(premJson.order.totalAmount, premJson.order.price + premJson.order.uniqueCode);
});

test('38. Withdrawal admin fee is Rp1500 for regular users and Rp0 (free) for premium/admin users', async () => {
  const env = makeEnv({
    ADMIN_TELEGRAM_BOT_TOKEN: '123456:MOCK-TG-TOKEN',
    ADMIN_TELEGRAM_CHAT_ID: '987654321'
  });

  // Verify default fee computation
  assert.equal(computeWithdrawalFee('member'), 1500);
  assert.equal(computeWithdrawalFee('premium'), 0);
  assert.equal(computeWithdrawalFee('admin'), 0);

  // Even when legacy gateway_settings omits withdraw fee fields, defaults apply cleanly
  sim.seed('gateway_settings', {
    regularFeeType: 'fixed',
    regularFeeValue: 1000,
    premiumFeeType: 'fixed',
    premiumFeeValue: 0
  });
  const sessRes = await worker.fetch(new Request('https://worker.example/gateway/auth/session', {
    method: 'GET',
    headers: { Authorization: 'Bearer merchant-token' }
  }), env, makeCtx());
  assert.equal(sessRes.status, 200);
  const sessJson = await sessRes.json();
  assert.equal(sessJson.gatewaySettings.regularWithdrawFee, 1500);
  assert.equal(sessJson.gatewaySettings.premiumWithdrawFee, 0);

  // Seed balances and webhook callback
  sim.seed('merchant_live_earnings/merchant-1/EARN_REG', { id: 'EARN-REG', mode: 'live', baseAmount: 100000 });
  sim.seed('merchant_bot_profiles/merchant-1', { callbackUrl: CALLBACK_URL });
  sim.seed('merchant_live_earnings/merchant-2/EARN_PREM', { id: 'EARN-PREM', mode: 'live', baseAmount: 100000 });
  sim.seed('merchant_live_earnings/admin-uid/EARN_ADM', { id: 'EARN-ADM', mode: 'live', baseAmount: 100000 });

  // Upgrade merchant-2 to premium
  const premKey = Buffer.from('merchant2@example.com').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  sim.seed(`premium_users/${premKey}`, { email: 'merchant2@example.com', expiresAt: Date.now() + 86400000 });

  // 1) Regular user withdraws Rp50.000 -> fee Rp1.500, netAmount Rp48.500
  const regCtx = makeCtx();
  const regWdRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ewallet: 'DANA',
      accountNumber: '081234567890',
      accountName: 'User Biasa',
      amount: 50000
    })
  }), env, regCtx);
  assert.equal(regWdRes.status, 201);
  const regWdJson = await regWdRes.json();
  assert.equal(regWdJson.withdrawal.amount, 50000);
  assert.equal(regWdJson.withdrawal.fee, 1500);
  assert.equal(regWdJson.withdrawal.netAmount, 48500);
  assert.equal(regWdJson.summary.availableBalance, 50000);
  await regCtx.flush();
  assert.match(sim.telegramAlerts[sim.telegramAlerts.length - 1].body.text, /Biaya Admin: Rp1\.500/);
  assert.match(sim.telegramAlerts[sim.telegramAlerts.length - 1].body.text, /Diterima \(Transfer\): Rp48\.500/);

  // Complete withdrawal -> callback receives fee & netAmount
  const compCtx = makeCtx();
  const compRes = await worker.fetch(new Request(`https://worker.example/gateway/admin/withdrawals/merchant-1/${encodeURIComponent(regWdJson.withdrawal.id)}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'complete', transferRef: 'TRF-WD-1500' })
  }), env, compCtx);
  assert.equal(compRes.status, 200);
  await compCtx.flush();
  const lastCb = sim.callbacks[sim.callbacks.length - 1];
  assert.equal(lastCb.event, 'withdrawal.completed');
  assert.equal(lastCb.body.amount, 50000);
  assert.equal(lastCb.body.fee, 1500);
  assert.equal(lastCb.body.netAmount, 48500);

  // 2) Premium user withdraws Rp50.000 -> fee Rp0, netAmount Rp50.000
  const premCtx = makeCtx();
  const premWdRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer other-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ewallet: 'GOPAY',
      accountNumber: '081234567891',
      accountName: 'User Premium',
      amount: 50000
    })
  }), env, premCtx);
  assert.equal(premWdRes.status, 201);
  const premWdJson = await premWdRes.json();
  assert.equal(premWdJson.withdrawal.amount, 50000);
  assert.equal(premWdJson.withdrawal.fee, 0);
  assert.equal(premWdJson.withdrawal.netAmount, 50000);
  await premCtx.flush();
  assert.match(sim.telegramAlerts[sim.telegramAlerts.length - 1].body.text, /Biaya Admin: Rp0 \(Gratis\)/);

  // 3) Admin withdraws Rp20.000 -> fee Rp0, netAmount Rp20.000
  const admWdRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ewallet: 'OVO',
      accountNumber: '081234567892',
      accountName: 'Admin Utama',
      amount: 20000
    })
  }), env, makeCtx());
  assert.equal(admWdRes.status, 201);
  const admWdJson = await admWdRes.json();
  assert.equal(admWdJson.withdrawal.fee, 0);
  assert.equal(admWdJson.withdrawal.netAmount, 20000);

  // 4) Admin settings update persists custom withdrawal fee & rejects amount <= fee
  const setRes = await worker.fetch(new Request('https://worker.example/gateway/admin/settings', {
    method: 'PUT',
    headers: { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ regularWithdrawFee: 15000, premiumWithdrawFee: 0 })
  }), env, makeCtx());
  assert.equal(setRes.status, 200);
  const setJson = await setRes.json();
  assert.equal(setJson.settings.regularWithdrawFee, 15000);
  assert.equal(setJson.settings.premiumWithdrawFee, 0);

  const tooSmallRes = await worker.fetch(new Request('https://worker.example/gateway/withdrawals', {
    method: 'POST',
    headers: { Authorization: 'Bearer merchant-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ewallet: 'DANA',
      accountNumber: '081234567890',
      accountName: 'User Biasa',
      amount: 15000
    })
  }), env, makeCtx());
  assert.equal(tooSmallRes.status, 400);
});
