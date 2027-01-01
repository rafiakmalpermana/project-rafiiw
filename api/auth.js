'use strict';

const crypto = require('node:crypto');

const COOKIE_NAME = 'pira_session';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 hari
const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const CREDENTIALS_REDIS_KEY = 'pira-otw-itebeh:auth:credentials';
const STATE_REDIS_KEY_PREFIX = 'pira-otw-itebeh:state:v2:';
const LEGACY_STATE_REDIS_KEY = 'pira-otw-itebeh:state:v2';
const USERNAME_REGEX = /^[a-z0-9_.-]{3,24}$/;

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

function defaultDisplayName(username) {
  const clean = normalizeUsername(username);
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Pira';
}

function getEnvAuthConfig() {
  const secret = (process.env.AUTH_SECRET || '').trim();
  const username = normalizeUsername(process.env.AUTH_USERNAME || '');
  const password = String(process.env.AUTH_PASSWORD || '');
  const rawDisplay = (process.env.AUTH_DISPLAY_NAME || '').trim();
  const displayName = rawDisplay || defaultDisplayName(username);
  return { secret, username, password, rawDisplay, displayName };
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  return { url: url.replace(/\/+$/, ''), token };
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

function parseStoredJson(raw) {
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

async function loadActiveCredentials(envConfig, redisConfig) {
  if (redisConfig && redisConfig.url && redisConfig.token) {
    const raw = await redisCommand(redisConfig, ['GET', CREDENTIALS_REDIS_KEY]);
    const stored = parseStoredJson(raw);
    if (
      stored &&
      typeof stored.username === 'string' &&
      stored.username.trim() &&
      typeof stored.passwordHash === 'string' &&
      stored.passwordHash.trim() &&
      typeof stored.salt === 'string' &&
      stored.salt.trim()
    ) {
      const cleanUser = normalizeUsername(stored.username);
      return {
        source: 'redis',
        username: cleanUser,
        displayName:
          typeof stored.displayName === 'string' && stored.displayName.trim()
            ? stored.displayName.trim()
            : defaultDisplayName(cleanUser),
        passwordHash: stored.passwordHash.trim(),
        salt: stored.salt.trim(),
        credVersion: Number.isInteger(stored.credVersion) && stored.credVersion >= 1 ? stored.credVersion : 1,
        updatedAt: stored.updatedAt || null
      };
    }
  }

  if (!envConfig.username || !envConfig.password) {
    return null;
  }

  return {
    source: 'env',
    username: envConfig.username,
    displayName: envConfig.displayName,
    password: envConfig.password,
    credVersion: 0,
    updatedAt: null
  };
}

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return { salt, passwordHash };
}

function safeCompareText(provided, expected) {
  const a = crypto.createHash('sha256').update(String(provided)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyPassword(providedPassword, activeCreds, secret) {
  if (!activeCreds || typeof providedPassword !== 'string') return false;

  if (activeCreds.source === 'redis') {
    let expectedBuf;
    try {
      expectedBuf = Buffer.from(activeCreds.passwordHash, 'hex');
    } catch (error) {
      return false;
    }
    if (!expectedBuf.length) return false;
    const derived = crypto.scryptSync(String(providedPassword), activeCreds.salt, expectedBuf.length);
    return derived.length === expectedBuf.length && crypto.timingSafeEqual(derived, expectedBuf);
  }

  const salt = crypto.createHmac('sha256', secret).update('pira-otw-itebeh:pw-salt:v1').digest();
  const a = crypto.scryptSync(String(providedPassword), salt, 32);
  const b = crypto.scryptSync(String(activeCreds.password), salt, 32);
  return crypto.timingSafeEqual(a, b);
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

function verifySessionToken(token, secret, activeCreds) {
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
  if (!payload || typeof payload.u !== 'string' || !payload.exp || payload.exp <= now) {
    return null;
  }
  if (normalizeUsername(payload.u) !== normalizeUsername(activeCreds.username)) {
    return null;
  }

  const tokenCredVersion = Number(payload.cv) || 0;
  const activeCredVersion = Number(activeCreds.credVersion) || 0;
  if (tokenCredVersion !== activeCredVersion) {
    return null;
  }

  return {
    username: activeCreds.username,
    displayName: activeCreds.displayName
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

function issueSessionCookie(req, res, secret, user, credVersion) {
  const now = Math.floor(Date.now() / 1000);
  const token = signSessionPayload(
    {
      u: user.username,
      n: user.displayName,
      cv: Number(credVersion) || 0,
      iat: now,
      exp: now + SESSION_MAX_AGE_SECONDS,
      v: 2
    },
    secret
  );
  res.setHeader('Set-Cookie', buildCookieHeader(req, token, SESSION_MAX_AGE_SECONDS));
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

async function migrateUserCloudState(redisConfig, oldUsername, newUsername) {
  const oldKey = `${STATE_REDIS_KEY_PREFIX}${oldUsername}`;
  const newKey = `${STATE_REDIS_KEY_PREFIX}${newUsername}`;
  if (oldKey === newKey) return false;

  let sourceRaw = await redisCommand(redisConfig, ['GET', oldKey]);
  let sourceRecord = parseStoredJson(sourceRaw);

  if (!sourceRecord || !sourceRecord.state) {
    const legacyRaw = await redisCommand(redisConfig, ['GET', LEGACY_STATE_REDIS_KEY]);
    const legacyRecord = parseStoredJson(legacyRaw);
    if (legacyRecord && legacyRecord.state) {
      sourceRecord = legacyRecord;
    }
  }

  if (!sourceRecord || !sourceRecord.state) return false;

  const migratedRecord = Object.assign({}, sourceRecord, {
    owner: newUsername,
    migratedFrom: oldUsername,
    migratedAt: new Date().toISOString()
  });

  await redisCommand(redisConfig, ['SET', newKey, JSON.stringify(migratedRecord)]);
  return true;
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

  const envConfig = getEnvAuthConfig();
  const redisConfig = getRedisConfig();

  if (!envConfig.secret) {
    return res.status(503).json({
      ok: false,
      error: 'Konfigurasi login belum lengkap di Vercel Environment Variables (AUTH_SECRET).'
    });
  }

  let activeCreds;
  try {
    activeCreds = await loadActiveCredentials(envConfig, redisConfig);
  } catch (error) {
    console.error('[api/auth] loadActiveCredentials error:', error);
    return res.status(500).json({
      ok: false,
      error: 'Gagal membaca konfigurasi akun dari penyimpanan cloud.'
    });
  }

  if (!activeCreds) {
    const missing = [];
    if (!envConfig.username) missing.push('AUTH_USERNAME');
    if (!envConfig.password) missing.push('AUTH_PASSWORD');
    return res.status(503).json({
      ok: false,
      error: `Konfigurasi login belum lengkap di Vercel Environment Variables (${missing.join(', ')}).`
    });
  }

  if (req.method === 'GET') {
    const cookies = parseCookies(req.headers && req.headers.cookie);
    const user = verifySessionToken(cookies[COOKIE_NAME], envConfig.secret, activeCreds);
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
        username: activeCreds.username,
        displayName: activeCreds.displayName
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

  if (action === 'login') {
    const providedUser = normalizeUsername(body && body.username);
    const providedPass = String((body && body.password) || '');

    if (!providedUser || !providedPass) {
      return res.status(400).json({ ok: false, error: 'Username dan password wajib diisi.' });
    }

    const userMatches = safeCompareText(providedUser, activeCreds.username);
    const passMatches = verifyPassword(providedPass, activeCreds, envConfig.secret);

    if (!userMatches || !passMatches) {
      return res.status(401).json({ ok: false, error: 'Username atau password salah.' });
    }

    issueSessionCookie(
      req,
      res,
      envConfig.secret,
      { username: activeCreds.username, displayName: activeCreds.displayName },
      activeCreds.credVersion
    );

    return res.status(200).json({
      ok: true,
      authenticated: true,
      user: {
        username: activeCreds.username,
        displayName: activeCreds.displayName
      },
      mode: 'single-user'
    });
  }

  if (action === 'update_credentials') {
    if (!redisConfig.url || !redisConfig.token) {
      return res.status(503).json({
        ok: false,
        error: 'Database Upstash Redis belum tersambung di Vercel Storage sehingga perubahan akun tidak dapat disimpan.'
      });
    }

    const currentUsername = normalizeUsername(body && body.currentUsername);
    const currentPassword = String((body && body.currentPassword) || '');
    const rawNewUsername = String((body && body.newUsername) || '').trim();
    const cleanNewUsername = rawNewUsername ? normalizeUsername(rawNewUsername) : '';
    const newPassword = String((body && body.newPassword) || '');
    const keepSession = Boolean(body && body.keepSession);

    if (!currentUsername || !currentPassword) {
      return res.status(400).json({
        ok: false,
        error: 'Username dan password saat ini wajib diisi untuk verifikasi.'
      });
    }

    const currentUserOk = safeCompareText(currentUsername, activeCreds.username);
    const currentPassOk = verifyPassword(currentPassword, activeCreds, envConfig.secret);

    if (!currentUserOk || !currentPassOk) {
      return res.status(401).json({
        ok: false,
        error: 'Username atau password saat ini salah.'
      });
    }

    if (cleanNewUsername && !USERNAME_REGEX.test(cleanNewUsername)) {
      return res.status(400).json({
        ok: false,
        error: 'Username baru harus 3–24 karakter dan hanya boleh huruf kecil, angka, titik (.), garis bawah (_), atau strip (-).'
      });
    }

    if (newPassword && (newPassword.length < 6 || newPassword.length > 128)) {
      return res.status(400).json({
        ok: false,
        error: 'Password baru harus terdiri dari 6 sampai 128 karakter.'
      });
    }

    const wantsUsernameChange = Boolean(cleanNewUsername && cleanNewUsername !== activeCreds.username);
    const wantsPasswordChange = Boolean(newPassword);

    if (!wantsUsernameChange && !wantsPasswordChange) {
      if (cleanNewUsername && cleanNewUsername === activeCreds.username) {
        return res.status(400).json({
          ok: false,
          error: 'Username baru sama dengan username saat ini. Masukkan username yang berbeda atau isi password baru.'
        });
      }
      return res.status(400).json({
        ok: false,
        error: 'Isi minimal username baru atau password baru untuk menyimpan perubahan.'
      });
    }

    if (wantsPasswordChange && !wantsUsernameChange && newPassword === currentPassword) {
      return res.status(400).json({
        ok: false,
        error: 'Password baru tidak boleh sama dengan password saat ini.'
      });
    }

    const previousUsername = activeCreds.username;
    const finalUsername = wantsUsernameChange ? cleanNewUsername : previousUsername;

    const wasAutoDisplay =
      !activeCreds.displayName ||
      activeCreds.displayName.trim().toLowerCase() === previousUsername;
    const finalDisplayName =
      wantsUsernameChange && wasAutoDisplay
        ? defaultDisplayName(finalUsername)
        : activeCreds.displayName || defaultDisplayName(finalUsername);

    let finalSalt;
    let finalPasswordHash;

    if (wantsPasswordChange) {
      const hashed = hashPassword(newPassword);
      finalSalt = hashed.salt;
      finalPasswordHash = hashed.passwordHash;
    } else if (activeCreds.source === 'redis') {
      finalSalt = activeCreds.salt;
      finalPasswordHash = activeCreds.passwordHash;
    } else {
      // Migrasi dari env Vercel ke hash scryptSync acak (tidak pernah simpan plaintext)
      const hashed = hashPassword(currentPassword);
      finalSalt = hashed.salt;
      finalPasswordHash = hashed.passwordHash;
    }

    const nextCredVersion = (Number(activeCreds.credVersion) || 0) + 1;
    const nextRecord = {
      username: finalUsername,
      displayName: finalDisplayName,
      passwordHash: finalPasswordHash,
      salt: finalSalt,
      credVersion: nextCredVersion,
      updatedAt: new Date().toISOString()
    };

    try {
      // Migrasi data progres di cloud terlebih dahulu sebelum menyimpan kredensial baru
      if (wantsUsernameChange) {
        await migrateUserCloudState(redisConfig, previousUsername, finalUsername);
      }
      await redisCommand(redisConfig, ['SET', CREDENTIALS_REDIS_KEY, JSON.stringify(nextRecord)]);
    } catch (error) {
      console.error('[api/auth] update_credentials error:', error);
      return res.status(500).json({
        ok: false,
        error: 'Gagal menyimpan perubahan akun ke penyimpanan cloud. Coba lagi sebentar.'
      });
    }

    // Jika user sudah login (membuka dari 07 / Data & Backup), terbitkan sesi baru dengan cv terbaru.
    // Jika diubah dari gerbang login sebelum masuk, kosongkan cookie lama agar user masuk ulang dengan akun barunya.
    if (keepSession) {
      issueSessionCookie(
        req,
        res,
        envConfig.secret,
        { username: finalUsername, displayName: finalDisplayName },
        nextCredVersion
      );
    } else {
      res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
    }

    return res.status(200).json({
      ok: true,
      updated: true,
      authenticated: keepSession,
      usernameChanged: wantsUsernameChange,
      passwordChanged: wantsPasswordChange,
      previousUsername,
      user: {
        username: finalUsername,
        displayName: finalDisplayName
      },
      mode: 'single-user'
    });
  }

  return res.status(400).json({ ok: false, error: 'Aksi autentikasi tidak dikenal.' });
};
