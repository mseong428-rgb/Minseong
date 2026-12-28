'use strict';

/*
 * POST /api/webhook — 결제 웹훅 수신구 (Paddle Billing + Lemon Squeezy 공용)
 *
 * 헤더로 결제사를 구분한다:
 *   - Paddle Billing  : `Paddle-Signature: ts=...;h1=...`
 *                       서명 대상 = `${ts}:${rawBody}` , HMAC-SHA256 hex, 키 = PADDLE_WEBHOOK_SECRET (pdl_ntfset_...)
 *                       타임스탬프 창(기본 300초)으로 재전송 공격 방지
 *   - Lemon Squeezy   : `X-Signature: <hex>`
 *                       서명 대상 = rawBody , HMAC-SHA256 hex, 키 = LEMONSQUEEZY_WEBHOOK_SECRET
 *
 * 서명이 맞으면 200을 돌려주고(결제사 재시도 중단), 주문/거래 요약을 서버 로그(Vercel Logs)에 남긴다.
 * 실제 리포트 발급은 클라이언트가 돌아온 order_id / transactionId 로 /api/report 가 결제사 API를
 * 직접 조회해 검증하므로(무상태), 이 엔드포인트는 서명 검증 + 기록/감사 용도다.
 *
 * Vercel Node Function 에서 원문(raw) 바디를 그대로 받기 위해 bodyParser 를 끈다.
 */

const crypto = require('node:crypto');
const {
  sendJson,
  readRawBody,
  methodNotAllowed,
  env,
  safeEqualHex,
} = require('./_lib.js');

/* ---------- signature helpers ---------- */

function verifyLemonSqueezySignature(raw, signature, secret) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return safeEqualHex(expected, String(signature).trim().toLowerCase());
}

function parsePaddleSignature(header) {
  const out = { ts: '', h1: [] };
  String(header || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k === 'ts') out.ts = v;
    else if (k === 'h1' && v) out.h1.push(v.toLowerCase());
  });
  return out;
}

function verifyPaddleSignature(raw, header, secret, toleranceSec) {
  if (!secret || !header) return { ok: false, reason: 'missing_signature' };
  const { ts, h1 } = parsePaddleSignature(header);
  if (!ts || !h1.length) return { ok: false, reason: 'malformed_signature' };
  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum)) return { ok: false, reason: 'bad_timestamp' };
  const tolerance = Number.isFinite(toleranceSec) ? toleranceSec : 300;
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > tolerance) {
    return { ok: false, reason: 'stale_timestamp' };
  }
  const expected = crypto.createHmac('sha256', secret).update(`${ts}:${raw}`).digest('hex');
  if (!h1.some((sig) => safeEqualHex(expected, sig))) return { ok: false, reason: 'bad_signature' };
  return { ok: true };
}

/* ---------- Paddle Billing ---------- */

function handlePaddleWebhook(req, res, raw) {
  const secret = env('PADDLE_WEBHOOK_SECRET');
  if (!secret) {
    return sendJson(res, 500, { ok: false, error: 'PADDLE_WEBHOOK_SECRET is not configured' });
  }
  const header = req.headers && (req.headers['paddle-signature'] || req.headers['Paddle-Signature']);
  const tol = Number(env('PADDLE_WEBHOOK_TOLERANCE_SEC') || 300);
  const verified = verifyPaddleSignature(raw, header, secret, tol);
  if (!verified.ok) {
    console.warn('[webhook] Paddle signature rejected:', verified.reason);
    return sendJson(res, 401, { ok: false, provider: 'paddle', error: 'Invalid signature', reason: verified.reason });
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON body' });
  }

  const eventType = event && event.event_type ? String(event.event_type) : 'unknown';
  const data = (event && event.data) || {};
  const custom = (data && data.custom_data) || {};

  // 개인정보(이메일 등)는 남기지 않고 거래 식별에 필요한 값만 기록한다.
  console.log(JSON.stringify({
    tag: 'paddle_webhook',
    event: eventType,
    transactionId: data.id || null,
    status: data.status || null,
    eventId: event.event_id || null,
    product: custom.product || null,
    lang: custom.lang || null,
    ref: custom.ref || null,
  }));

  return sendJson(res, 200, {
    ok: true,
    provider: 'paddle',
    received: true,
    event: eventType,
    transactionId: data.id || null,
    status: data.status || null,
  });
}

/* ---------- Lemon Squeezy ---------- */

function handleLemonSqueezyWebhook(req, res, raw) {
  const secret = env('LEMONSQUEEZY_WEBHOOK_SECRET');
  if (!secret) {
    return sendJson(res, 500, { ok: false, error: 'LEMONSQUEEZY_WEBHOOK_SECRET is not configured' });
  }
  const signature = req.headers && (req.headers['x-signature'] || req.headers['X-Signature']);
  if (!verifyLemonSqueezySignature(raw, signature, secret)) {
    console.warn('[webhook] Lemon Squeezy Invalid signature — request rejected');
    return sendJson(res, 401, { ok: false, provider: 'lemonsqueezy', error: 'Invalid signature' });
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON body' });
  }

  const meta = (event && event.meta) || {};
  const data = (event && event.data) || {};
  const attrs = data.attributes || {};
  const custom = meta.custom_data || {};
  const eventName = meta.event_name || String((req.headers && req.headers['x-event-name']) || 'unknown');

  const storeId = env('LEMONSQUEEZY_STORE_ID');
  const variantId = env('LEMONSQUEEZY_VARIANT_ID');

  let storeOk = true;
  let variantOk = true;
  if (eventName === 'order_created') {
    if (storeId && attrs.store_id !== undefined && attrs.store_id !== null) {
      storeOk = String(attrs.store_id) === String(storeId);
    }
    const item = attrs.first_order_item;
    if (variantId && item && item.variant_id !== undefined && item.variant_id !== null) {
      variantOk = String(item.variant_id) === String(variantId);
    }
  }

  console.log(JSON.stringify({
    tag: 'lemonsqueezy_webhook',
    event: eventName,
    orderId: data.id || null,
    status: attrs.status || null,
    refunded: attrs.refunded === true,
    storeOk,
    variantOk,
    product: custom.product || null,
    lang: custom.lang || null,
    ref: custom.ref || null,
  }));

  return sendJson(res, 200, {
    ok: true,
    provider: 'lemonsqueezy',
    received: true,
    event: eventName,
    orderId: data.id || null,
    status: attrs.status || null,
    refunded: attrs.refunded === true,
    storeOk,
    variantOk,
  });
}

/* ---------- entry ---------- */

async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  let raw;
  try {
    raw = await readRawBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, error: err.message || 'Could not read body' });
  }
  if (!raw || !raw.trim()) {
    return sendJson(res, 400, { ok: false, error: 'Missing request body' });
  }

  const paddleSig = req.headers && (req.headers['paddle-signature'] || req.headers['Paddle-Signature']);
  const lsSig = req.headers && (req.headers['x-signature'] || req.headers['X-Signature']);

  if (paddleSig) return handlePaddleWebhook(req, res, raw);
  if (lsSig) return handleLemonSqueezyWebhook(req, res, raw);

  // 서명 헤더가 없으면 설정된 시크릿 기준으로 안내
  if (env('PADDLE_WEBHOOK_SECRET') && !env('LEMONSQUEEZY_WEBHOOK_SECRET')) {
    return handlePaddleWebhook(req, res, raw);
  }
  return handleLemonSqueezyWebhook(req, res, raw);
}

module.exports = handler;
// Vercel Node Function: keep the raw body for HMAC verification
module.exports.config = { api: { bodyParser: false } };
