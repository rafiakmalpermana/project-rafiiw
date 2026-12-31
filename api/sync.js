'use strict';

const crypto = require('node:crypto');

const REDIS_KEY = 'pira-otw-itebeh:state:v2';
const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB guard

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  return { url: url.replace(/\/+$/, ''), token };
}

function isValidPin(providedPin, expectedPin) {
  if (typeof providedPin !== 'string' || typeof expectedPin !== 'string') return false;
  if (!providedPin || !expectedPin) return false;
  const a = crypto.createHash('sha256').update(providedPin).digest();
  const b = crypto.createHash('sha256').update(expectedPin).digest();
  return crypto.timingSafeEqual(a, b);
}

async function redisCommand(config, args) {
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(args)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Upstash Redis error (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  if (data && data.error) {
    throw new Error(`Upstash Redis command error: ${data.error}`);
  }
  return data ? data.result : null;
}

function parseStoredRecord(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }
  if (typeof raw === 'object') return raw;
  return null;
}

function toTimestamp(iso) {
  if (typeof iso !== 'string' || !iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function readRequestBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_PAYLOAD_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method tidak didukung.' });
  }

  const expectedPin = (process.env.SYNC_PIN || '').trim();
  if (!expectedPin) {
    return res.status(503).json({
      ok: false,
      error: 'SYNC_PIN belum diatur di Vercel Environment Variables.'
    });
  }

  const redisConfig = getRedisConfig();
  if (!redisConfig.url || !redisConfig.token) {
    return res.status(503).json({
      ok: false,
      error: 'Database Upstash Redis belum tersambung di Vercel Storage.'
    });
  }

  const providedPin = String(req.headers['x-sync-pin'] || '').trim();
  if (!isValidPin(providedPin, expectedPin)) {
    return res.status(401).json({ ok: false, error: 'PIN Sync salah.' });
  }

  try {
    if (req.method === 'GET') {
      const raw = await redisCommand(redisConfig, ['GET', REDIS_KEY]);
      const record = parseStoredRecord(raw);
      if (!record || !record.state) {
        return res.status(200).json({ ok: true, state: null, updatedAt: null });
      }
      return res.status(200).json({
        ok: true,
        state: record.state,
        updatedAt: record.updatedAt || record.state.lastUpdated || null
      });
    }

    // POST: simpan state terbaru ke Upstash Redis
    let body;
    try {
      body = await readRequestBody(req);
    } catch (err) {
      if (err && err.message === 'PAYLOAD_TOO_LARGE') {
        return res.status(413).json({ ok: false, error: 'Ukuran data melebihi batas 2 MB.' });
      }
      return res.status(400).json({ ok: false, error: 'Format JSON tidak valid.' });
    }

    const incomingState = body && body.state;
    const force = Boolean(body && body.force);

    if (!incomingState || typeof incomingState !== 'object' || incomingState.version !== 2) {
      return res.status(400).json({ ok: false, error: 'Struktur state Pira tidak valid.' });
    }

    const serializedCheck = JSON.stringify(incomingState);
    if (Buffer.byteLength(serializedCheck, 'utf8') > MAX_PAYLOAD_BYTES) {
      return res.status(413).json({ ok: false, error: 'Ukuran data melebihi batas 2 MB.' });
    }

    const incomingUpdatedAt =
      typeof incomingState.lastUpdated === 'string' && toTimestamp(incomingState.lastUpdated) > 0
        ? incomingState.lastUpdated
        : new Date().toISOString();

    if (!force) {
      const existingRaw = await redisCommand(redisConfig, ['GET', REDIS_KEY]);
      const existing = parseStoredRecord(existingRaw);
      const existingTs = toTimestamp(existing && (existing.updatedAt || (existing.state && existing.state.lastUpdated)));
      const incomingTs = toTimestamp(incomingUpdatedAt);

      if (existing && existing.state && existingTs > incomingTs) {
        return res.status(409).json({
          ok: false,
          conflict: true,
          error: 'Data di cloud lebih baru daripada perangkat ini.',
          state: existing.state,
          updatedAt: existing.updatedAt || existing.state.lastUpdated || null
        });
      }
    }

    const storedRecord = {
      app: 'Pira OTW Itebeh',
      version: 2,
      updatedAt: incomingUpdatedAt,
      state: Object.assign({}, incomingState, { lastUpdated: incomingUpdatedAt })
    };

    await redisCommand(redisConfig, ['SET', REDIS_KEY, JSON.stringify(storedRecord)]);

    return res.status(200).json({
      ok: true,
      updatedAt: storedRecord.updatedAt
    });
  } catch (error) {
    console.error('[api/sync] error:', error);
    return res.status(500).json({
      ok: false,
      error: 'Gagal terhubung ke penyimpanan cloud. Coba lagi sebentar.'
    });
  }
};
