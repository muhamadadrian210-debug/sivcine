import { getSql } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const db = getSql();
  if (!db) {
    res.status(200).json({ configured: false, items: [] });
    return;
  }

  try {
    await db.ensureReady();
    const rows = await db.sql`
      SELECT
        id,
        creator_name,
        social_platform,
        social_handle,
        device_model,
        lut_name,
        caption,
        image_url,
        width,
        height,
        created_at
      FROM community_photos
      WHERE ai_status = 'approved'
      ORDER BY created_at DESC
      LIMIT 36
    `;
    res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=60');
    res.status(200).json({ configured: true, items: rows });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memuat galeri dari database.' });
  }
}
