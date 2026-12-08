const ipBuckets = new Map();

/**
 * Inspects true binary magic bytes of decoded image data (never trusts client-declared MIME type alone).
 */
export function verifyImageMagicBytes(base64Data, declaredMime) {
  if (!base64Data || base64Data.length < 24) return false;
  let head;
  try {
    head = Buffer.from(base64Data.slice(0, 32), 'base64');
  } catch {
    return false;
  }
  if (head.length < 12) return false;

  if (declaredMime === 'image/jpeg') {
    return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  }
  if (declaredMime === 'image/png') {
    return (
      head[0] === 0x89 &&
      head[1] === 0x50 &&
      head[2] === 0x4e &&
      head[3] === 0x47 &&
      head[4] === 0x0d &&
      head[5] === 0x0a &&
      head[6] === 0x1a &&
      head[7] === 0x0a
    );
  }
  if (declaredMime === 'image/webp') {
    const riff = head.slice(0, 4).toString('ascii') === 'RIFF';
    const webp = head.slice(8, 12).toString('ascii') === 'WEBP';
    return riff && webp;
  }
  return false;
}

export function sanitizeStrictText(value, maxLen) {
  return String(value || '')
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isJsonRequest(req) {
  const ct = String(req.headers?.['content-type'] || '').toLowerCase();
  return ct.includes('application/json');
}

export function checkRateLimit(req, bucketName, maxReq, windowMs) {
  const fwd = String(req.headers?.['x-forwarded-for'] || '');
  const ip = (fwd.split(',')[0] || req.headers?.['x-real-ip'] || 'unknown').trim().slice(0, 64);
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const prev = ipBuckets.get(key) || [];
  const active = prev.filter((ts) => now - ts < windowMs);
  if (active.length >= maxReq) {
    ipBuckets.set(key, active);
    return false;
  }
  active.push(now);
  ipBuckets.set(key, active);
  if (ipBuckets.size > 2000) {
    ipBuckets.clear();
  }
  return true;
}
