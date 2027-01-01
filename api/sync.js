'use strict';

const crypto = require('node:crypto');

const COOKIE_NAME = 'pira_session';
const CREDENTIALS_REDIS_KEY = 'pira-otw-itebeh:auth:credentials';
const REDIS_KEY_PREFIX = 'pira-otw-itebeh:state:v2:';
const LEGACY_REDIS_KEY = 'pira-otw-itebeh:state:v2';
const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB guard

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  return { url: url.replace(/\/+$/, ''), token };
}

function base64UrlDecode(str) {
  const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

function parseCookies(cookieHeader) {
  const out = {};
  if (typeof cookieHeader !== 'string' || !cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) return;
    try {
      out[key] = decodeURIComponent(val);
    } catch (error) {
      out[key] = val;
    }
  });
  return out;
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

async function loadActiveCredentials(redisConfig) {
  const raw = await redisCommand(redisConfig, ['GET', CREDENTIALS_REDIS_KEY]);
  const stored = parseStoredRecord(raw);
  if (
    stored &&
    typeof stored.username === 'string' &&
    stored.username.trim() &&
    typeof stored.passwordHash === 'string' &&
    stored.passwordHash.trim()
  ) {
    const cleanUser = normalizeUsername(stored.username);
    return {
      username: cleanUser,
      displayName:
        typeof stored.displayName === 'string' && stored.displayName.trim()
          ? stored.displayName.trim()
          : cleanUser,
      credVersion: Number.isInteger(stored.credVersion) && stored.credVersion >= 1 ? stored.credVersion : 1
    };
  }

  const envUser = normalizeUsername(process.env.AUTH_USERNAME || '');
  if (!envUser) return null;
  return {
    username: envUser,
    displayName: (process.env.AUTH_DISPLAY_NAME || '').trim() || envUser,
    credVersion: 0
  };
}

function verifySessionFromRequest(req, secret, activeCreds) {
  const cookies = parseCookies(req.headers && req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token || !secret || !activeCreds || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
  let providedSig;
  try {
    providedSig = base64UrlDecode(encodedSig);
  } catch (error) {
    return null;
  }
  if (providedSig.length !== expectedSig.length || !crypto.timingSafeEqual(providedSig, expectedSig)) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload).toString('utf8'));
  } catch (error) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  const userKey = normalizeUsername(payload && payload.u);
  if (!userKey || !payload.exp || payload.exp <= now) return null;
  if (userKey !== normalizeUsername(activeCreds.username)) return null;

  const tokenCredVersion = Number(payload.cv) || 0;
  const activeCredVersion = Number(activeCreds.credVersion) || 0;
  if (tokenCredVersion !== activeCredVersion) return null;

  return {
    username: activeCreds.username,
    displayName: activeCreds.displayName
  };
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

  const authSecret = (process.env.AUTH_SECRET || '').trim();
  if (!authSecret) {
    return res.status(503).json({
      ok: false,
      error: 'AUTH_SECRET belum diatur di Vercel Environment Variables.'
    });
  }

  const redisConfig = getRedisConfig();
  if (!redisConfig.url || !redisConfig.token) {
    return res.status(503).json({
      ok: false,
      error: 'Database Upstash Redis belum tersambung di Vercel Storage.'
    });
  }

  let activeCreds;
  try {
    activeCreds = await loadActiveCredentials(redisConfig);
  } catch (error) {
    console.error('[api/sync] loadActiveCredentials error:', error);
    return res.status(500).json({
      ok: false,
      error: 'Gagal memverifikasi akun dari penyimpanan cloud.'
    });
  }

  const sessionUser = verifySessionFromRequest(req, authSecret, activeCreds);
  if (!sessionUser) {
    return res.status(401).json({
      ok: false,
      error: 'Sesi login belum aktif atau sudah kedaluwarsa. Silakan masuk kembali.'
    });
  }

  const userRedisKey = `${REDIS_KEY_PREFIX}${sessionUser.username}`;

  try {
    if (req.method === 'GET') {
      let raw = await redisCommand(redisConfig, ['GET', userRedisKey]);
      let record = parseStoredRecord(raw);

      // Migrasi mulus dari key Cloud Sync versi PIN sebelumnya jika akun baru pertama kali sync
      if (!record || !record.state) {
        const legacyRaw = await redisCommand(redisConfig, ['GET', LEGACY_REDIS_KEY]);
        const legacyRecord = parseStoredRecord(legacyRaw);
        if (legacyRecord && legacyRecord.state) {
          record = legacyRecord;
          await redisCommand(
            redisConfig,
            ['SET', userRedisKey, JSON.stringify(Object.assign({}, legacyRecord, { owner: sessionUser.username }))]
          );
        }
      }

      if (!record || !record.state) {
        return res.status(200).json({ ok: true, state: null, updatedAt: null });
      }

      return res.status(200).json({
        ok: true,
        state: record.state,
        updatedAt: record.updatedAt || record.state.lastUpdated || null
      });
    }

    // POST: simpan state terbaru milik user ke Upstash Redis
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
      const existingRaw = await redisCommand(redisConfig, ['GET', userRedisKey]);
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
      owner: sessionUser.username,
      updatedAt: incomingUpdatedAt,
      state: Object.assign({}, incomingState, { lastUpdated: incomingUpdatedAt })
    };

    await redisCommand(redisConfig, ['SET', userRedisKey, JSON.stringify(storedRecord)]);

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
