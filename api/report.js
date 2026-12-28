'use strict';

/*
 * POST /api/report — 有料の深層レポートを返す무상태 엔드포인트 (결제사 공통)
 *
 * 受け付けるリクエスト (JSON):
 *   1) { token, lang? }                                  … 以前に発行した HMAC 署名トークン（有料 or デモ）
 *   2) { orderId, orderIdentifier?, profile, lang? }     … Lemon Squeezy: 決済後の戻り URL の order_id を Orders API で検証
 *   3) { paddleTransactionId, profile?, lang? }          … Paddle Billing: ?paddle_txn=txn_... を Transactions API で検証
 *   4) { gumroadLicenseKey, profile, lang? }             … Gumroad: 領収メールのライセンスキーを Licenses API で検証
 *   5) { demo: true, profile, lang? }                    … 決済未設定時のデモ確認用（isDemoAllowed() のときだけ）
 *
 * 検証 후:
 *   - OPENAI_API_KEY があれば AI が文章を仕上げた レポート（mergeAiReport で数値は 엔진 값 고정）
 *   - なければ 사주 엔진 기반 상세 리포트 (평생 대운·2027–2029 전망·연애/결혼·직업/재물·2027 월별·개운 액션)
 *   - AI 呼び出しや JSON が失敗しても、必ず 엔진 レポートに 폴백해서 200을 돌려준다.
 */

const {
  sendJson,
  readJsonBody,
  handlePreflight,
  methodNotAllowed,
  env,
  isLemonSqueezyConfigured,
  isPaddleConfigured,
  isGumroadConfigured,
  paddleApiBase,
  isDemoAllowed,
  langOf,
  sanitizeProfile,
  packProfile,
  unpackProfile,
  signToken,
  verifyToken,
} = require('./_lib.js');
const { buildReport } = require('./_engine.js');
const { generateAiReport } = require('./_ai.js');

const MSG = {
  ja: {
    invalidToken: 'レポートのトークンが無効か、期限切れです。もう一度お試しください。',
    invalidProfile: '生年月日の情報が正しくありません。入力し直してください。',
    missingIdentifier: '決済確認に必要な情報が足りません。領収メールのボタンからもう一度お試しください。',
    orderNotFound: 'ご注文が見つかりませんでした。領収メールのボタンからもう一度お試しください。',
    orderNotPaid: '決済の確認がまだ取れていません。少し待ってから、もう一度お試しください。',
    orderMismatch: 'この注文ではレポートを発行できません。お手数ですがサポートまでご連絡ください。',
    orderVerifyFailed: '決済確認の通信に失敗しました。少し時間をおいてもう一度お試しください。',
    paddleNotFound: 'ご取引が見つかりませんでした。決済完了画面または領収メールからもう一度お試しください。',
    paddleNotPaid: '決済の確認がまだ取れていません。少し待ってから、もう一度お試しください。',
    paddleMismatch: 'この取引ではレポートを発行できません。お手数ですがサポートまでご連絡ください。',
    paddleRefunded: 'この取引は返金済みのため、レポートを発行できません。',
    paddleVerifyFailed: '決済確認の通信に失敗しました。少し時間をおいてもう一度お試しください。',
    gumroadInvalid: 'ライセンスキーが正しくありません。領収メールのキーをもう一度ご確認ください。',
    gumroadRefunded: 'このライセンスは返金または取り消し済みのため、レポートを発行できません。',
    gumroadVerifyFailed: 'ライセンスの確認に失敗しました。少し時間をおいてもう一度お試しください。',
    demoDisabled: '現在デモ版はご利用いただけません。',
  },
  ko: {
    invalidToken: '리포트 토큰이 유효하지 않거나 만료됐어요. 다시 시도해 주세요.',
    invalidProfile: '생년월일 정보가 올바르지 않아요. 다시 입력해 주세요.',
    missingIdentifier: '결제 확인에 필요한 정보가 부족해요. 영수증 메일의 버튼으로 다시 들어와 주세요.',
    orderNotFound: '주문을 찾지 못했어요. 영수증 메일의 버튼으로 다시 들어와 주세요.',
    orderNotPaid: '결제 확인이 아직 끝나지 않았어요. 잠시 후 다시 시도해 주세요.',
    orderMismatch: '이 주문으로는 리포트를 열 수 없어요. 번거롭지만 고객센터로 문의해 주세요.',
    orderVerifyFailed: '결제 확인 통신에 실패했어요. 잠시 후 다시 시도해 주세요.',
    paddleNotFound: '거래를 찾지 못했어요. 결제 완료 화면이나 영수증 메일에서 다시 들어와 주세요.',
    paddleNotPaid: '결제 확인이 아직 끝나지 않았어요. 잠시 후 다시 시도해 주세요.',
    paddleMismatch: '이 거래로는 리포트를 열 수 없어요. 번거롭지만 고객센터로 문의해 주세요.',
    paddleRefunded: '환불된 거래라 리포트를 열 수 없어요.',
    paddleVerifyFailed: '결제 확인 통신에 실패했어요. 잠시 후 다시 시도해 주세요.',
    gumroadInvalid: '라이선스 키가 올바르지 않아요. 영수증 메일의 키를 다시 확인해 주세요.',
    gumroadRefunded: '환불되었거나 취소된 라이선스라 리포트를 열 수 없어요.',
    gumroadVerifyFailed: '라이선스 확인에 실패했어요. 잠시 후 다시 시도해 주세요.',
    demoDisabled: '지금은 데모 버전을 이용할 수 없어요.',
  },
  en: {
    invalidToken: 'Your report token is invalid or has expired. Please try again.',
    invalidProfile: 'The birth information is not valid. Please enter it again.',
    missingIdentifier: 'Some payment verification details are missing. Please use the button in your receipt email again.',
    orderNotFound: 'We could not find that order. Please use the button in your receipt email again.',
    orderNotPaid: 'Your payment is not confirmed yet. Please wait a moment and try again.',
    orderMismatch: 'A report cannot be issued for this order. Please contact support.',
    orderVerifyFailed: 'Payment verification failed to respond. Please try again shortly.',
    paddleNotFound: 'We could not find that transaction. Please come back from the confirmation screen or your receipt email.',
    paddleNotPaid: 'Your payment is not confirmed yet. Please wait a moment and try again.',
    paddleMismatch: 'A report cannot be issued for this transaction. Please contact support.',
    paddleRefunded: 'This transaction has been refunded, so a report cannot be issued.',
    paddleVerifyFailed: 'Payment verification failed to respond. Please try again shortly.',
    gumroadInvalid: 'That license key is not valid. Please check the key in your receipt email again.',
    gumroadRefunded: 'This license has been refunded or revoked, so a report cannot be issued.',
    gumroadVerifyFailed: 'License verification failed to respond. Please try again shortly.',
    demoDisabled: 'The demo version is not available right now.',
  },
};

const PAID_TOKEN_TTL = 60 * 60 * 24 * 365 * 5; // 5 years
const DEMO_TOKEN_TTL = 60 * 60 * 24 * 7; // 7 days

function cleanOrderId(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!s || s.includes('[') || s.includes(']')) return '';
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(s)) return '';
  return s;
}

function cleanIdentifier(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!s || s.includes('[') || s.includes(']')) return '';
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(s)) return '';
  return s;
}

function cleanPaddleTxnId(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!/^txn_[a-z0-9]{10,40}$/i.test(s)) return '';
  return s.toLowerCase();
}

/* ---------- Lemon Squeezy ---------- */

async function verifyOrderWithLemonSqueezy(orderId) {
  const apiKey = env('LEMONSQUEEZY_API_KEY');
  const storeId = env('LEMONSQUEEZY_STORE_ID');
  const variantId = env('LEMONSQUEEZY_VARIANT_ID');

  const res = await fetch(`https://api.lemonsqueezy.com/v1/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers: {
      Accept: 'application/vnd.api+json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(12000),
  });

  if (res.status === 404) return { ok: false, status: 402, code: 'order_not_found' };
  if (!res.ok) {
    console.error('[report] Lemon Squeezy order lookup failed:', res.status);
    return { ok: false, status: 502, code: 'order_verify_failed' };
  }

  const json = await res.json().catch(() => null);
  const data = json && json.data;
  const attrs = data && data.attributes;
  if (!attrs) return { ok: false, status: 502, code: 'order_verify_failed' };

  if (storeId && String(attrs.store_id) !== String(storeId)) {
    return { ok: false, status: 402, code: 'order_mismatch' };
  }
  const item = attrs.first_order_item || {};
  if (variantId && item.variant_id !== undefined && item.variant_id !== null && String(item.variant_id) !== String(variantId)) {
    return { ok: false, status: 402, code: 'order_mismatch' };
  }
  if (attrs.status !== 'paid' || attrs.refunded === true) {
    return { ok: false, status: 402, code: 'order_not_paid' };
  }

  return {
    ok: true,
    orderId: String(data.id || orderId),
    identifier: attrs.identifier ? String(attrs.identifier) : '',
    testMode: Boolean(item.test_mode),
  };
}

/* ---------- Paddle Billing ---------- */

function profileFromCustomData(cd) {
  if (!cd || typeof cd !== 'object') return null;
  return sanitizeProfile({
    name: cd.pn || cd.name || '',
    year: cd.py !== undefined ? cd.py : cd.year,
    month: cd.pm !== undefined ? cd.pm : cd.month,
    day: cd.pd !== undefined ? cd.pd : cd.day,
    hourBranch: cd.phb !== undefined ? cd.phb : cd.hourBranch,
    gender: cd.pg || cd.gender || 'none',
  });
}

async function verifyPaddleTransaction(txnId) {
  const apiKey = env('PADDLE_API_KEY');
  const priceId = env('PADDLE_PRICE_ID');

  const res = await fetch(`${paddleApiBase()}/transactions/${encodeURIComponent(txnId)}?include=adjustments`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(12000),
  });

  if (res.status === 404) return { ok: false, status: 402, code: 'paddle_not_found' };
  if (!res.ok) {
    console.error('[report] Paddle transaction lookup failed:', res.status);
    return { ok: false, status: 502, code: 'paddle_verify_failed' };
  }

  const json = await res.json().catch(() => null);
  const data = json && json.data;
  if (!data) return { ok: false, status: 502, code: 'paddle_verify_failed' };

  const items = Array.isArray(data.items) ? data.items : [];
  const priceMatch = items.some((it) => {
    if (!it) return false;
    const pid = it.price_id || (it.price && it.price.id) || '';
    return String(pid) === String(priceId);
  });
  if (!priceMatch) return { ok: false, status: 402, code: 'paddle_mismatch' };

  const status = String(data.status || '').toLowerCase();
  if (status !== 'completed' && status !== 'paid') {
    return { ok: false, status: 402, code: 'paddle_not_paid' };
  }

  // 환불(adjustment) 확인 — include=adjustments 로 함께 오면 선별적으로 점검
  const adjustments = Array.isArray(data.adjustments) ? data.adjustments : [];
  const refunded = adjustments.some((a) => {
    if (!a) return false;
    const action = String(a.action || '').toLowerCase();
    const st = String(a.status || '').toLowerCase();
    return action === 'refund' && (st === 'approved' || st === 'pending_approval');
  });
  if (refunded) return { ok: false, status: 402, code: 'paddle_refunded' };

  return {
    ok: true,
    transactionId: String(data.id || txnId),
    customData: data.custom_data || {},
    status,
  };
}

/* ---------- Gumroad (라이선스 키) ---------- */

async function verifyGumroadLicense(licenseKey) {
  const productId = env('GUMROAD_PRODUCT_ID');
  const permalink = env('GUMROAD_PRODUCT_PERMALINK');

  const form = new URLSearchParams();
  if (productId) form.set('product_id', productId);
  else form.set('product_permalink', permalink);
  form.set('license_key', licenseKey);
  form.set('increment_uses_count', 'false');

  const res = await fetch('https://api.gumroad.com/v2/licenses/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
    signal: AbortSignal.timeout(12000),
  });

  if (res.status === 404 || res.status === 400) return { ok: false, status: 402, code: 'gumroad_invalid' };
  if (!res.ok) {
    console.error('[report] Gumroad license lookup failed:', res.status);
    return { ok: false, status: 502, code: 'gumroad_verify_failed' };
  }

  const json = await res.json().catch(() => null);
  if (!json || json.success !== true || !json.purchase) {
    return { ok: false, status: 402, code: 'gumroad_invalid' };
  }
  const p = json.purchase;
  if (p.refunded === true || p.chargebacked === true || (p.disputed === true && p.dispute_won !== true) || p.subscription_ended_at) {
    return { ok: false, status: 402, code: 'gumroad_refunded' };
  }

  return { ok: true, saleId: String(p.sale_id || p.id || '') };
}

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST', 'OPTIONS']);

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
  }

  const started = Date.now();
  let lang = langOf(body.lang);
  if (!body.lang && body.token) {
    const peek = verifyToken(body.token);
    if (peek && peek.lang) lang = langOf(peek.lang);
  }
  const msg = MSG[lang] || MSG.ja;

  let profile = null;
  let entitlement = null; // 'paid' | 'demo'
  let paidToken = null;
  let aiAllowed = false;

  /* ---------- 1) 서명 토큰 ---------- */
  if (body.token) {
    const payload = verifyToken(body.token);
    if (!payload) {
      return sendJson(res, 401, { ok: false, error: msg.invalidToken, code: 'invalid_token' });
    }
    if (payload.typ === 'demo') {
      if (!isDemoAllowed()) {
        return sendJson(res, 403, { ok: false, error: msg.demoDisabled, code: 'demo_disabled' });
      }
      entitlement = 'demo';
      profile = unpackProfile(payload.p) || sanitizeProfile(body.profile);
      if (!profile) return sendJson(res, 400, { ok: false, error: msg.invalidProfile, code: 'invalid_profile' });
      paidToken = body.token;
    } else if (payload.typ === 'paid') {
      entitlement = 'paid';
      profile = unpackProfile(payload.p);
      if (!profile) return sendJson(res, 401, { ok: false, error: msg.invalidToken, code: 'invalid_token' });
      // 결제 완료 토큰: 언어만 바꿔 다시 요청하는 것은 허용
      paidToken = body.token;
      aiAllowed = true;
    } else {
      return sendJson(res, 401, { ok: false, error: msg.invalidToken, code: 'invalid_token' });
    }
  }

  /* ---------- 2) Lemon Squeezy: 결제 직후 돌아온 order_id 검증 ---------- */
  if (!entitlement && body.orderId !== undefined && body.orderId !== null && body.orderId !== '') {
    const orderId = cleanOrderId(body.orderId);
    const orderIdentifier = cleanIdentifier(body.orderIdentifier);
    if (!orderId) {
      return sendJson(res, 400, { ok: false, error: msg.missingIdentifier, code: 'missing_identifier' });
    }
    if (!isLemonSqueezyConfigured()) {
      return sendJson(res, 400, { ok: false, error: msg.orderVerifyFailed, code: 'not_configured' });
    }

    profile = sanitizeProfile(body.profile);
    if (!profile) {
      return sendJson(res, 400, { ok: false, error: msg.invalidProfile, code: 'invalid_profile' });
    }

    let verified;
    try {
      verified = await verifyOrderWithLemonSqueezy(orderId);
    } catch (err) {
      console.error('[report] order verification error:', err && err.message ? err.message : err);
      verified = { ok: false, status: 502, code: 'order_verify_failed' };
    }
    if (!verified.ok) {
      const text = {
        order_not_found: msg.orderNotFound,
        order_not_paid: msg.orderNotPaid,
        order_mismatch: msg.orderMismatch,
        order_verify_failed: msg.orderVerifyFailed,
      }[verified.code] || msg.orderVerifyFailed;
      return sendJson(res, verified.status || 402, { ok: false, error: text, code: verified.code });
    }
    // order_identifier 가 함께 왔다면 실제 주문 identifier 와 일치하는지 확인
    if (orderIdentifier && verified.identifier && orderIdentifier.toLowerCase() !== verified.identifier.toLowerCase()) {
      return sendJson(res, 402, { ok: false, error: msg.orderMismatch, code: 'order_mismatch' });
    }

    entitlement = 'paid';
    aiAllowed = true;
    paidToken = signToken({
      typ: 'paid',
      prv: 'lemonsqueezy',
      oid: verified.orderId,
      oi: verified.identifier || orderIdentifier || '',
      p: packProfile(profile),
      lang,
    }, PAID_TOKEN_TTL);
  }

  /* ---------- 3) Paddle Billing: ?paddle_txn=txn_... 검증 ---------- */
  const paddleRaw = body.paddleTransactionId !== undefined ? body.paddleTransactionId
    : (body.paddle_txn !== undefined ? body.paddle_txn : body.transactionId);
  if (!entitlement && paddleRaw !== undefined && paddleRaw !== null && paddleRaw !== '') {
    const txnId = cleanPaddleTxnId(paddleRaw);
    if (!txnId) {
      return sendJson(res, 400, { ok: false, error: msg.paddleNotFound, code: 'paddle_invalid' });
    }
    if (!isPaddleConfigured()) {
      return sendJson(res, 400, { ok: false, error: msg.paddleVerifyFailed, code: 'not_configured' });
    }

    let verified;
    try {
      verified = await verifyPaddleTransaction(txnId);
    } catch (err) {
      console.error('[report] Paddle verification error:', err && err.message ? err.message : err);
      verified = { ok: false, status: 502, code: 'paddle_verify_failed' };
    }
    if (!verified.ok) {
      const text = {
        paddle_not_found: msg.paddleNotFound,
        paddle_not_paid: msg.paddleNotPaid,
        paddle_mismatch: msg.paddleMismatch,
        paddle_refunded: msg.paddleRefunded,
        paddle_verify_failed: msg.paddleVerifyFailed,
      }[verified.code] || msg.paddleVerifyFailed;
      return sendJson(res, verified.status || 402, { ok: false, error: text, code: verified.code });
    }

    // 프로필: 요청 본문 → 없으면 Paddle custom_data 에서 복원 (다른 기기에서 영수증 링크로 돌아온 경우)
    profile = sanitizeProfile(body.profile) || profileFromCustomData(verified.customData);
    if (!profile) {
      return sendJson(res, 400, { ok: false, error: msg.invalidProfile, code: 'invalid_profile' });
    }

    entitlement = 'paid';
    aiAllowed = true;
    paidToken = signToken({
      typ: 'paid',
      prv: 'paddle',
      oid: verified.transactionId,
      oi: '',
      p: packProfile(profile),
      lang,
    }, PAID_TOKEN_TTL);
  }

  /* ---------- 4) Gumroad: 라이선스 키 검증 ---------- */
  const gumKey = String(body.gumroadLicenseKey || body.licenseKey || '').trim();
  if (!entitlement && gumKey) {
    if (!isGumroadConfigured()) {
      return sendJson(res, 400, { ok: false, error: msg.gumroadVerifyFailed, code: 'not_configured' });
    }
    if (!/^[A-Za-z0-9-]{8,80}$/.test(gumKey)) {
      return sendJson(res, 400, { ok: false, error: msg.gumroadInvalid, code: 'gumroad_invalid' });
    }
    profile = sanitizeProfile(body.profile);
    if (!profile) {
      return sendJson(res, 400, { ok: false, error: msg.invalidProfile, code: 'invalid_profile' });
    }

    let verified;
    try {
      verified = await verifyGumroadLicense(gumKey);
    } catch (err) {
      console.error('[report] Gumroad verification error:', err && err.message ? err.message : err);
      verified = { ok: false, status: 502, code: 'gumroad_verify_failed' };
    }
    if (!verified.ok) {
      const text = {
        gumroad_invalid: msg.gumroadInvalid,
        gumroad_refunded: msg.gumroadRefunded,
        gumroad_verify_failed: msg.gumroadVerifyFailed,
      }[verified.code] || msg.gumroadVerifyFailed;
      return sendJson(res, verified.status || 402, { ok: false, error: text, code: verified.code });
    }

    entitlement = 'paid';
    aiAllowed = true;
    paidToken = signToken({
      typ: 'paid',
      prv: 'gumroad',
      oid: verified.saleId || 'gumroad',
      oi: '',
      p: packProfile(profile),
      lang,
    }, PAID_TOKEN_TTL);
  }

  /* ---------- 5) 데모 미리보기 ---------- */
  if (!entitlement && body.demo === true) {
    if (!isDemoAllowed()) {
      return sendJson(res, 403, { ok: false, error: msg.demoDisabled, code: 'demo_disabled' });
    }
    profile = sanitizeProfile(body.profile);
    if (!profile) {
      return sendJson(res, 400, { ok: false, error: msg.invalidProfile, code: 'invalid_profile' });
    }
    entitlement = 'demo';
    paidToken = signToken({ typ: 'demo', p: packProfile(profile), lang }, DEMO_TOKEN_TTL);
  }

  if (!entitlement || !profile) {
    return sendJson(res, 400, {
      ok: false,
      error: 'token, orderId, paddleTransactionId, gumroadLicenseKey, or demo=true is required',
      code: 'missing_entitlement',
    });
  }

  /* ---------- 리포트 생성 ---------- */
  const engineReport = buildReport(profile, lang);
  let report = engineReport;
  let source = entitlement === 'demo' ? 'demo' : 'engine';

  if (entitlement === 'paid' && aiAllowed && env('OPENAI_API_KEY')) {
    try {
      const aiReport = await generateAiReport(engineReport);
      if (aiReport) {
        report = aiReport;
        source = 'ai';
      }
    } catch (err) {
      console.error('[report] AI step failed, using engine report:', err && err.message ? err.message : err);
    }
  }

  report.source = source;
  report.generatedAt = new Date().toISOString();

  console.log(JSON.stringify({
    tag: 'report_issued',
    source,
    lang,
    entitlement,
    chars: JSON.stringify(report).length,
    ms: Date.now() - started,
  }));

  return sendJson(res, 200, {
    ok: true,
    source,
    report,
    token: paidToken,
    save: entitlement === 'paid',
  });
};
