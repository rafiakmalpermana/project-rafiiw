'use strict';

const crypto = require('node:crypto');

const COOKIE_NAME = 'pira_session';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 hari
const MAX_BODY_BYTES = 16 * 1024; // 16 KB

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

function getAuthConfig() {
  const secret = (process.env.AUTH_SECRET || '').trim();
  const username = normalizeUsername(process.env.AUTH_USERNAME || '');
  const password = String(process.env.AUTH_PASSWORD || '');
  const rawDisplay = (process.env.AUTH_DISPLAY_NAME || '').trim();
  const displayName = rawDisplay || (username ? username.charAt(0).toUpperCase() + username.slice(1) : 'Pira');
  return { secret, username, password, displayName };
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

function signSessionPayload(payload, secret) {
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(encodedPayload).digest();
  return `${encodedPayload}.${base64UrlEncode(sig)}`;
}

function verifySessionToken(token, secret, expectedUsername) {
  if (!token || !secret || typeof token !== 'string') return null;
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
  if (!payload || typeof payload.u !== 'string' || !payload.exp || payload.exp <= now) {
    return null;
  }
  if (expectedUsername && normalizeUsername(payload.u) !== normalizeUsername(expectedUsername)) {
    return null;
  }

  return {
    username: normalizeUsername(payload.u),
    displayName: typeof payload.n === 'string' && payload.n.trim() ? payload.n.trim() : payload.u
  };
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

function isSecureRequest(req) {
  const proto = String((req.headers && req.headers['x-forwarded-proto']) || '').toLowerCase();
  if (proto === 'https') return true;
  const host = String((req.headers && req.headers.host) || '').toLowerCase();
  if (!host) return true;
  return !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
}

function buildCookieHeader(req, value, maxAgeSeconds) {
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`
  ];
  if (isSecureRequest(req)) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

function safeCompareText(provided, expected) {
  const a = crypto.createHash('sha256').update(String(provided)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

function safeComparePassword(provided, expected, secret) {
  const salt = crypto.createHmac('sha256', secret).update('pira-otw-itebeh:pw-salt:v1').digest();
  const a = crypto.scryptSync(String(provided), salt, 32);
  const b = crypto.scryptSync(String(expected), salt, 32);
  return crypto.timingSafeEqual(a, b);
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
    if (totalBytes > MAX_BODY_BYTES) {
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

  const config = getAuthConfig();
  if (!config.secret || !config.username || !config.password) {
    const missing = [];
    if (!config.username) missing.push('AUTH_USERNAME');
    if (!config.password) missing.push('AUTH_PASSWORD');
    if (!config.secret) missing.push('AUTH_SECRET');
    return res.status(503).json({
      ok: false,
      error: `Konfigurasi login belum lengkap di Vercel Environment Variables (${missing.join(', ')}).`
    });
  }

  if (req.method === 'GET') {
    const cookies = parseCookies(req.headers && req.headers.cookie);
    const user = verifySessionToken(cookies[COOKIE_NAME], config.secret, config.username);
    if (!user) {
      return res.status(200).json({
        ok: true,
        authenticated: false,
        user: null,
        mode: 'single-user'
      });
    }
    return res.status(200).json({
      ok: true,
      authenticated: true,
      user: {
        username: config.username,
        displayName: config.displayName
      },
      mode: 'single-user'
    });
  }

  let body;
  try {
    body = await readRequestBody(req);
  } catch (err) {
    if (err && err.message === 'PAYLOAD_TOO_LARGE') {
      return res.status(413).json({ ok: false, error: 'Permintaan terlalu besar.' });
    }
    return res.status(400).json({ ok: false, error: 'Format JSON tidak valid.' });
  }

  const action = String((body && body.action) || '').trim().toLowerCase();

  if (action === 'logout') {
    res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
    return res.status(200).json({ ok: true, authenticated: false });
  }

  if (action === 'register') {
    return res.status(403).json({
      ok: false,
      error: 'Pendaftaran akun baru dinonaktifkan. Web ini berjalan dalam mode akun pribadi.'
    });
  }

  if (action !== 'login') {
    return res.status(400).json({ ok: false, error: 'Aksi autentikasi tidak dikenal.' });
  }

  const providedUser = normalizeUsername(body && body.username);
  const providedPass = String((body && body.password) || '');

  if (!providedUser || !providedPass) {
    return res.status(400).json({ ok: false, error: 'Username dan password wajib diisi.' });
  }

  const userMatches = safeCompareText(providedUser, config.username);
  const passMatches = safeComparePassword(providedPass, config.password, config.secret);

  if (!userMatches || !passMatches) {
    return res.status(401).json({ ok: false, error: 'Username atau password salah.' });
  }

  const now = Math.floor(Date.now() / 1000);
  const token = signSessionPayload(
    {
      u: config.username,
      n: config.displayName,
      iat: now,
      exp: now + SESSION_MAX_AGE_SECONDS,
      v: 1
    },
    config.secret
  );

  res.setHeader('Set-Cookie', buildCookieHeader(req, token, SESSION_MAX_AGE_SECONDS));
  return res.status(200).json({
    ok: true,
    authenticated: true,
    user: {
      username: config.username,
      displayName: config.displayName
    },
    mode: 'single-user'
  });
};
