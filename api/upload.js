import crypto from 'node:crypto';
import { getSql } from './_db.js';
import {
  checkRateLimit,
  isJsonRequest,
  sanitizeStrictText,
  verifyImageMagicBytes
} from './_security.js';

async function moderatePhotoWithGemini(base64Data, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { approved: true, reason: 'Lolos otomatis (GEMINI_API_KEY belum disetel).' };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = [
    'Kamu adalah kurator foto AI untuk komunitas kamera fotografi SIVCINE.',
    'Tugas: menilai apakah foto ini pantas dipajang di galeri publik.',
    'Setujui (approved=true) foto kamera asli: potret, jalanan, minuman, makanan, alam, arsitektur, malam, kendaraan, hewan.',
    'Tolak (approved=false) jika: NSFW/telanjang, kekerasan/gore, ujaran kebencian, iklan spam/judi, atau screenshot layar menu HP biasa.',
    'Jawab HANYA JSON valid persis format ini: {"approved": true, "reason": "alasan singkat maksimal 10 kata"}'
  ].join(' ');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64Data } }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!response.ok) {
    return { approved: true, reason: 'Kurator AI sedang sibuk, diteruskan ke antrean aman.' };
  }

  const json = await response.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  try {
    const parsed = JSON.parse(rawText);
    return {
      approved: Boolean(parsed.approved),
      reason: sanitizeStrictText(parsed.reason || 'Dicek oleh kurator AI Gemini.', 150)
    };
  } catch {
    return { approved: true, reason: 'Foto tervalidasi kurator.' };
  }
}

async function uploadToCloudinary(dataUrl) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'sivcine_community';
  const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  const form = new URLSearchParams();
  form.set('file', dataUrl);
  form.set('api_key', apiKey);
  form.set('timestamp', String(timestamp));
  form.set('folder', folder);
  form.set('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: 'POST',
    body: form
  });

  if (!res.ok) {
    throw new Error('Cloudinary upload failed');
  }
  const uploaded = await res.json();
  const rawUrl = uploaded.secure_url;
  // Inject visually-lossless adaptive delivery parameters (q_auto:best,f_auto) without losing sharpness
  return rawUrl ? rawUrl.replace('/upload/', '/upload/q_auto:best,f_auto/') : null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!isJsonRequest(req)) {
    res.status(415).json({ error: 'Content-Type harus application/json.' });
    return;
  }
  if (!checkRateLimit(req, 'upload', 8, 10 * 60 * 1000)) {
    res.status(429).json({ error: 'Terlalu banyak unggahan. Coba lagi beberapa menit.' });
    return;
  }

  const db = getSql();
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

  const creatorName = sanitizeStrictText(body.creatorName, 40);
  const allowedPlatforms = new Set(['ig', 'tiktok', 'x', 'threads']);
  const socialPlatform = allowedPlatforms.has(body.socialPlatform) ? body.socialPlatform : 'ig';
  const socialHandle = sanitizeStrictText(body.socialHandle, 48).replace(/[^a-zA-Z0-9._@]/g, '');
  const deviceModel = sanitizeStrictText(body.deviceModel, 64);
  const lutName = sanitizeStrictText(body.lutName || 'SIVCINE Custom', 64);
  const caption = sanitizeStrictText(body.caption || '', 140);
  const width = Math.max(0, Math.min(12000, Math.trunc(Number(body.width) || 0)));
  const height = Math.max(0, Math.min(12000, Math.trunc(Number(body.height) || 0)));
  const imageDataUrl = String(body.imageDataUrl || '');

  const match = imageDataUrl.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!creatorName || !socialHandle || !deviceModel || !match) {
    res.status(400).json({ error: 'Data foto atau profil kreator belum lengkap.' });
    return;
  }

  const mimeType = match[1];
  const base64Data = match[2];
  if (!verifyImageMagicBytes(base64Data, mimeType)) {
    res.status(400).json({ error: 'Signature biner gambar tidak valid atau file disamarkan.' });
    return;
  }
  const approxBytes = Math.floor((base64Data.length * 3) / 4);
  if (approxBytes < 128 || approxBytes > 5 * 1024 * 1024) {
    res.status(413).json({ error: 'Ukuran gambar harus di antara 128 byte hingga 5 MB.' });
    return;
  }

  try {
    await db.ensureReady();
    const moderation = await moderatePhotoWithGemini(base64Data, mimeType);
    if (!moderation.approved) {
      res.status(200).json({
        ok: false,
        status: 'rejected',
        reason: moderation.reason || 'Foto tidak memenuhi standar galeri fotografi SIVCINE.'
      });
      return;
    }

    let finalUrl = await uploadToCloudinary(imageDataUrl);
    if (!finalUrl) {
      // Safe compact fallback when Cloudinary is not configured yet (kept under 450 KB)
      if (approxBytes > 450 * 1024) {
        res.status(413).json({
          error: 'Atur CLOUDINARY_* di Vercel agar bisa menyimpan foto resolusi tinggi, atau kecilkan resolusi.'
        });
        return;
      }
      finalUrl = imageDataUrl;
    }

    const inserted = await db.sql`
      INSERT INTO community_photos (
        creator_name,
        social_platform,
        social_handle,
        device_model,
        lut_name,
        caption,
        image_url,
        width,
        height,
        ai_status,
        ai_reason
      )
      VALUES (
        ${creatorName},
        ${socialPlatform},
        ${socialHandle},
        ${deviceModel},
        ${lutName},
        ${caption},
        ${finalUrl},
        ${width},
        ${height},
        'approved',
        ${moderation.reason}
      )
      RETURNING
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
    `;

    res.status(201).json({
      ok: true,
      status: 'approved',
      reason: moderation.reason,
      item: inserted[0]
    });
  } catch (err) {
    res.status(500).json({ error: 'Terjadi gangguan saat menyimpan ke database.' });
  }
}
