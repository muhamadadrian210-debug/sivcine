import { neon } from '@neondatabase/serverless';

let schemaPromise = null;

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  if (!schemaPromise) {
    schemaPromise = Promise.all([
      sql`
        CREATE TABLE IF NOT EXISTS community_photos (
          id BIGSERIAL PRIMARY KEY,
          creator_name VARCHAR(40) NOT NULL,
          social_platform VARCHAR(16) NOT NULL DEFAULT 'ig',
          social_handle VARCHAR(48) NOT NULL,
          device_model VARCHAR(64) NOT NULL,
          lut_name VARCHAR(64) NOT NULL,
          caption VARCHAR(140) NOT NULL DEFAULT '',
          image_url TEXT NOT NULL,
          width INT NOT NULL DEFAULT 0,
          height INT NOT NULL DEFAULT 0,
          ai_status VARCHAR(16) NOT NULL DEFAULT 'approved',
          ai_reason VARCHAR(160) NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      sql`
        CREATE TABLE IF NOT EXISTS community_feedback (
          id BIGSERIAL PRIMARY KEY,
          sender_name VARCHAR(40) NOT NULL,
          social_handle VARCHAR(48) NOT NULL DEFAULT '',
          category VARCHAR(24) NOT NULL DEFAULT 'saran',
          device_model VARCHAR(64) NOT NULL DEFAULT '',
          message VARCHAR(400) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `
    ]).catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return { sql, ensureReady: () => schemaPromise };
}

export function cleanText(value, maxLen) {
  return String(value || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}
