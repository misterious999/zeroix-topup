// Vercel Serverless Function: Webhook penerima notifikasi QRIS Listener.
// Wajib set Environment Variable QRIS_LISTENER_SECRET (dan opsional FIREBASE_RTDB_SECRET) di Vercel Dashboard.

const FIREBASE_DB_URL = (
  process.env.FIREBASE_DATABASE_URL ||
  'https://website--topup-default-rtdb.asia-southeast1.firebasedatabase.app'
).replace(/\/+$/, '');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'Zeroix Gateway QRIS Listener Webhook',
      methodRequired: 'POST',
      configured: Boolean(process.env.QRIS_LISTENER_SECRET)
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Gunakan POST.' });
  }

  const expectedSecret = process.env.QRIS_LISTENER_SECRET;
  if (!expectedSecret) {
    return res.status(503).json({
      ok: false,
      error: 'QRIS_LISTENER_SECRET belum disetel pada Environment Variables Vercel.'
    });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch {
    return res.status(400).json({ ok: false, error: 'Payload JSON tidak valid.' });
  }
  const providedSecret = req.headers['x-listener-secret'] || body.secret || '';
  if (String(providedSecret) !== String(expectedSecret)) {
    return res.status(401).json({ ok: false, error: 'Secret listener tidak valid.' });
  }

  const amount = Number(body.amount);
  const merchantUid = String(body.merchantUid || '').trim();
  const sender = String(body.sender || 'QRIS Listener').slice(0, 60);

  if (!merchantUid || Number.isNaN(amount) || amount <= 0) {
    return res.status(400).json({
      ok: false,
      error: 'Field merchantUid dan amount (> 0) wajib dikirim.'
    });
  }

  const authSuffix = process.env.FIREBASE_RTDB_SECRET
    ? `?auth=${encodeURIComponent(process.env.FIREBASE_RTDB_SECRET)}`
    : '';

  try {
    const invRes = await fetch(
      `${FIREBASE_DB_URL}/qris_invoices/${encodeURIComponent(merchantUid)}.json${authSuffix}`,
      { method: 'GET', headers: { Accept: 'application/json' } }
    );

    if (!invRes.ok) {
      return res.status(502).json({
        ok: false,
        error: `Gagal membaca invoice dari Firebase (HTTP ${invRes.status}).`
      });
    }

    const invoicesMap = (await invRes.json()) || {};
    const now = Date.now();
    const matchedEntry = Object.entries(invoicesMap).find(([, inv]) => (
      inv &&
      inv.status === 'PENDING' &&
      Number(inv.totalAmount) === amount &&
      (!inv.expiresAt || Number(inv.expiresAt) >= now)
    ));

    if (!matchedEntry) {
      return res.status(200).json({
        ok: true,
        matched: false,
        amount,
        message: 'Tidak ada invoice PENDING yang cocok dengan nominal tersebut.'
      });
    }

    const [invoiceKey, matchedInv] = matchedEntry;
    const paidAt = Date.now();

    const patchRes = await fetch(
      `${FIREBASE_DB_URL}/qris_invoices/${encodeURIComponent(merchantUid)}/${encodeURIComponent(invoiceKey)}.json${authSuffix}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'PAID',
          paidAt,
          paidByListener: sender
        })
      }
    );

    if (!patchRes.ok) {
      return res.status(502).json({
        ok: false,
        error: `Invoice cocok namun gagal memperbarui status di Firebase (HTTP ${patchRes.status}).`
      });
    }

    return res.status(200).json({
      ok: true,
      matched: true,
      invoiceId: matchedInv.id || invoiceKey,
      amount,
      status: 'PAID',
      paidAt
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Kesalahan internal saat memproses sinyal QRIS.' });
  }
}
