'use strict';

/*
 * saju-eto-deploy — shared helpers for Vercel Serverless Functions.
 * Node.js standard library only (no external dependencies).
 */

const crypto = require('node:crypto');

const MAX_BODY_BYTES = 32 * 1024;
const TOKEN_VERSION = 1;
const LANGS = ['ja', 'ko', 'en'];

/* ---------- HTTP ---------- */

function sendJson(res, status, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (extraHeaders) {
    Object.keys(extraHeaders).forEach((k) => res.setHeader(k, extraHeaders[k]));
  }
  res.end(body);
}

function httpError(status, message, code) {
  const err = new Error(message);
  err.statusCode = status;
  if (code) err.code = code;
  return err;
}

/**
 * Read the raw request body as UTF-8 text.
 * Works both with Vercel Node functions (bodyParser disabled) and a plain Node http server.
 * If the platform already parsed req.body, it is re-serialized as a fallback.
 */
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    if (typeof req.body === 'string') return resolve(req.body);
    if (Buffer.isBuffer(req.body)) return resolve(req.body.toString('utf8'));
    if (req.body && typeof req.body === 'object') return resolve(JSON.stringify(req.body));

    let size = 0;
    let settled = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        reject(httpError(413, 'Request body is too large'));
        try { req.destroy(); } catch (e) { /* ignore */ }
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

async function readJsonBody(req) {
  const raw = await readRawBody(req);
  if (!raw || !raw.trim()) return {};
  if (raw.length > MAX_BODY_BYTES) throw httpError(413, 'Request body is too large');
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw httpError(400, 'Request body must be a JSON object');
    }
    return parsed;
  } catch (err) {
    if (err && err.statusCode) throw err;
    throw httpError(400, 'Invalid JSON body');
  }
}

function handlePreflight(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.end();
    return true;
  }
  return false;
}

function methodNotAllowed(res, methods) {
  sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { Allow: (methods || ['POST']).join(', ') });
}

/* ---------- env / config ---------- */

function env(name) {
  const v = process.env[name];
  return typeof v === 'string' ? v.trim() : '';
}

function isLemonSqueezyConfigured() {
  return Boolean(env('LEMONSQUEEZY_API_KEY') && env('LEMONSQUEEZY_STORE_ID') && env('LEMONSQUEEZY_VARIANT_ID'));
}

/**
 * Paddle Billing: PADDLE_API_KEY + PADDLE_PRICE_ID 가 있으면 활성.
 * (브라우저 결제창을 열려면 PADDLE_CLIENT_TOKEN 도 필요하다 — checkout.js 에서 검사)
 */
function isPaddleConfigured() {
  return Boolean(env('PADDLE_API_KEY') && env('PADDLE_PRICE_ID'));
}

/** Gumroad 우회로: 라이선스 키 검증으로 리포트 열기 */
function isGumroadConfigured() {
  return Boolean(env('GUMROAD_PRODUCT_ID') || env('GUMROAD_PRODUCT_PERMALINK'));
}

/**
 * 결제사 자동 분기:
 *   1) PADDLE_API_KEY + PADDLE_PRICE_ID → 'paddle'
 *   2) LEMONSQUEEZY_API_KEY + STORE_ID + VARIANT_ID → 'lemonsqueezy'
 *   3) GUMROAD_PRODUCT_ID / GUMROAD_PRODUCT_PERMALINK → 'gumroad'
 *   4) 그 외 → 'demo'
 */
function paymentProvider() {
  if (isPaddleConfigured()) return 'paddle';
  if (isLemonSqueezyConfigured()) return 'lemonsqueezy';
  if (isGumroadConfigured()) return 'gumroad';
  return 'demo';
}

function paddleEnvironment() {
  const explicit = env('PADDLE_ENVIRONMENT').toLowerCase();
  if (explicit === 'sandbox') return 'sandbox';
  if (explicit === 'production' || explicit === 'live') return 'production';
  return /sdbx|sandbox/i.test(env('PADDLE_API_KEY')) ? 'sandbox' : 'production';
}

function paddleApiBase() {
  return paddleEnvironment() === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
}

/**
 * Demo preview (free engine report through /api/report) is available by default ONLY while
 * no payment provider is configured. Once a provider is set it turns off,
 * unless ALLOW_DEMO=true is set explicitly (for testing before launch).
 */
function isDemoAllowed() {
  if (env('ALLOW_DEMO') === 'true') return true;
  if (env('ALLOW_DEMO') === 'false') return false;
  return paymentProvider() === 'demo';
}

function langOf(v) {
  return LANGS.includes(v) ? v : 'ja';
}

function baseUrlOf(req) {
  const configured = env('PUBLIC_URL');
  if (configured) return configured.replace(/\/+$/, '');
  const origin = req && req.headers && req.headers.origin;
  if (origin && /^https?:\/\//i.test(origin)) return String(origin).replace(/\/+$/, '');
  const host = req && req.headers && (req.headers['x-forwarded-host'] || req.headers.host);
  if (host) {
    const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim() || 'https';
    return `${proto}://${String(host).split(',')[0].trim()}`;
  }
  return '';
}

/* ---------- profile validation ---------- */

function sanitizeProfile(input) {
  const p = input && typeof input === 'object' ? input : null;
  if (!p) return null;

  const year = Number(p.year !== undefined ? p.year : p.y);
  const month = Number(p.month !== undefined ? p.month : p.m);
  const day = Number(p.day !== undefined ? p.day : p.d);

  if (!Number.isInteger(year) || year < 1940 || year > 2026) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;

  let hbRaw = p.hourBranch !== undefined ? p.hourBranch : p.hb;
  let hourBranch = null;
  if (hbRaw !== null && hbRaw !== undefined && hbRaw !== '') {
    hourBranch = Number(hbRaw);
    if (!Number.isInteger(hourBranch) || hourBranch < 0 || hourBranch > 11) return null;
  }

  let gender = p.gender;
  if (gender !== 'f' && gender !== 'm' && gender !== 'none') gender = 'none';

  const name = String(p.name !== undefined ? p.name : (p.n !== undefined ? p.n : ''))
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 24);

  return { name, year, month, day, hourBranch, gender };
}

// Compact form stored inside tokens: { n, y, m, d, hb, g }
function packProfile(p) {
  return { n: p.name || '', y: p.year, m: p.month, d: p.day, hb: p.hourBranch === null ? null : p.hourBranch, g: p.gender || 'none' };
}

function unpackProfile(p) {
  if (!p || typeof p !== 'object') return null;
  return sanitizeProfile({
    name: p.n || p.name || '',
    year: p.y !== undefined ? p.y : p.year,
    month: p.m !== undefined ? p.m : p.month,
    day: p.d !== undefined ? p.d : p.day,
    hourBranch: p.hb !== undefined ? p.hb : p.hourBranch,
    gender: p.g || p.gender,
  });
}

/* ---------- stateless signed tokens (HMAC-SHA256) ---------- */

function signingSecret() {
  return env('REPORT_TOKEN_SECRET') || env('LEMONSQUEEZY_WEBHOOK_SECRET') || 'saju-eto-demo-secret';
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecode(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  return Buffer.from(s + pad, 'base64');
}

function hmacHex(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  try {
    return crypto.timingSafeEqual(ba, bb);
  } catch (e) {
    return false;
  }
}

/**
 * Create a stateless signed token.
 * payload: plain JSON object (must contain `typ`)
 */
function signToken(payload, ttlSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const body = Object.assign({ v: TOKEN_VERSION, iat: now }, payload);
  if (ttlSeconds) body.exp = now + ttlSeconds;
  const payloadPart = b64url(JSON.stringify(body));
  const sigPart = b64url(crypto.createHmac('sha256', signingSecret()).update(payloadPart).digest());
  return `${payloadPart}.${sigPart}`;
}

/**
 * Verify a stateless signed token. Returns payload object, or null if invalid/expired.
 */
function verifyToken(token) {
  if (typeof token !== 'string' || token.length < 16 || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadPart, sigPart] = parts;
  if (!payloadPart || !sigPart) return null;

  const expected = b64url(crypto.createHmac('sha256', signingSecret()).update(payloadPart).digest());
  if (!safeEqualHex(expected, sigPart)) return null;

  let payload;
  try {
    payload = JSON.parse(b64urlDecode(payloadPart).toString('utf8'));
  } catch (e) {
    return null;
  }
  if (!payload || typeof payload !== 'object' || payload.v !== TOKEN_VERSION) return null;
  if (typeof payload.exp === 'number' && payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function randomId(bytes) {
  return crypto.randomBytes(bytes || 10).toString('hex');
}

module.exports = {
  LANGS,
  MAX_BODY_BYTES,
  TOKEN_VERSION,
  sendJson,
  httpError,
  readRawBody,
  readJsonBody,
  handlePreflight,
  methodNotAllowed,
  env,
  isLemonSqueezyConfigured,
  isPaddleConfigured,
  isGumroadConfigured,
  paymentProvider,
  paddleEnvironment,
  paddleApiBase,
  isDemoAllowed,
  langOf,
  baseUrlOf,
  sanitizeProfile,
  packProfile,
  unpackProfile,
  signingSecret,
  signToken,
  verifyToken,
  hmacHex,
  safeEqualHex,
  randomId,
};
