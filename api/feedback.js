import { getSql } from './_db.js';
import { checkRateLimit, isJsonRequest, sanitizeStrictText } from './_security.js';

export default async function handler(req, res) {
  const db = getSql();

  if (req.method === 'GET') {
    if (!db) {
      res.status(200).json({ configured: false, items: [] });
      return;
    }
    try {
      await db.ensureReady();
      const rows = await db.sql`
        SELECT id, sender_name, social_handle, category, device_model, message, created_at
        FROM community_feedback
        ORDER BY created_at DESC
        LIMIT 16
      `;
      res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=30');
      res.status(200).json({ configured: true, items: rows });
    } catch {
      res.status(500).json({ error: 'Gagal memuat masukan komunitas.' });
    }
    return;
  }

  if (req.method === 'POST') {
    if (!isJsonRequest(req)) {
      res.status(415).json({ error: 'Content-Type harus application/json.' });
      return;
    }
    if (!checkRateLimit(req, 'feedback', 10, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Terlalu sering mengirim masukan. Coba lagi sebentar.' });
      return;
    }
    if (!db) {
      res.status(503).json({
        configured: false,
        error: 'DATABASE_URL belum dikonfigurasi di Vercel Environment Variables.'
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (body.website_hp_trap) {
      res.status(400).json({ error: 'Permintaan ditolak.' });
      return;
    }

    const senderName = sanitizeStrictText(body.senderName, 40);
    const socialHandle = sanitizeStrictText(body.socialHandle || '', 48).replace(/[^a-zA-Z0-9._@]/g, '');
    const allowedCats = new Set(['saran', 'fitur', 'lut', 'bug']);
    const category = allowedCats.has(body.category) ? body.category : 'saran';
    const deviceModel = sanitizeStrictText(body.deviceModel || '', 64);
    const message = sanitizeStrictText(body.message, 400);

    if (!senderName || message.length < 4) {
      res.status(400).json({ error: 'Isi nama dan masukan minimal 4 karakter.' });
      return;
    }

    try {
      await db.ensureReady();
      const rows = await db.sql`
        INSERT INTO community_feedback (sender_name, social_handle, category, device_model, message)
        VALUES (${senderName}, ${socialHandle}, ${category}, ${deviceModel}, ${message})
        RETURNING id, sender_name, social_handle, category, device_model, message, created_at
      `;
      res.status(201).json({ ok: true, item: rows[0] });
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan masukan ke database.' });
    }
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
