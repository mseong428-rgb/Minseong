'use strict';

/*
 * /api/checkout — 결제 시작점 (결제사 자동 분기)
 *
 *   GET  /api/checkout  → 공개 설정만 돌려준다: { ok, provider, demo, clientToken?, environment?, productUrl? }
 *   POST /api/checkout  → 결제창 URL/정보를 만든다.
 *        body: { lang, name?, profile?: { year, month, day, hourBranch, gender } }
 *
 * 결제사 선택 (환경변수 자동 분기, _lib.paymentProvider):
 *   1) PADDLE_API_KEY + PADDLE_PRICE_ID            → Paddle Billing (POST /transactions で checkout.url 생성)
 *   2) LEMONSQUEEZY_API_KEY + STORE_ID + VARIANT_ID → Lemon Squeezy Checkout API
 *   3) GUMROAD_PRODUCT_ID / GUMROAD_PRODUCT_PERMALINK → Gumroad (상품 URL만 안내, 라이선스 키로 /api/report 열기)
 *   4) 아무것도 없음                                → 데모 모드 { ok, demo:true, url:null, message }
 */

const {
  sendJson,
  readJsonBody,
  handlePreflight,
  methodNotAllowed,
  env,
  isLemonSqueezyConfigured,
  isPaddleConfigured,
  paymentProvider,
  paddleEnvironment,
  paddleApiBase,
  langOf,
  baseUrlOf,
  sanitizeProfile,
  randomId,
} = require('./_lib.js');

const DEMO_MSG = {
  ja: '決済はまだ準備中です。いまはデモ版として詳細レポートを無料でお試しいただけます。',
  ko: '결제 연동을 아직 준비 중이에요. 지금은 데모 버전으로 상세 심층 리포트를 미리 보실 수 있어요.',
  en: 'Payments are not connected yet. You can preview the full report for free in demo mode.',
};

const ERR_MSG = {
  ja: '決済ページを開けませんでした。少し時間をおいて、もう一度お試しください。',
  ko: '결제 페이지를 열지 못했어요. 잠시 후 다시 시도해 주세요.',
  en: 'Could not open the checkout page. Please try again in a moment.',
};

const MISSING_CLIENT_TOKEN_MSG = {
  ja: '決済の設定がまだ完了していません（PADDLE_CLIENT_TOKEN が未設定です）。',
  ko: '결제 설정이 아직 끝나지 않았어요(PADDLE_CLIENT_TOKEN 누락).',
  en: 'Checkout setup is not complete yet (PADDLE_CLIENT_TOKEN is missing).',
};

const CHECKOUT_TEXT = {
  ja: {
    receiptBtn: '詳細レポートを見る',
    receiptNote: 'お支払いありがとうございます。下のボタンから詳細鑑定レポートをお楽しみください。',
  },
  ko: {
    receiptBtn: '상세 리포트 보기',
    receiptNote: '결제해 주셔서 감사합니다. 아래 버튼을 누르면 상세 심층 리포트가 열립니다.',
  },
  en: {
    receiptBtn: 'Open my detailed report',
    receiptNote: 'Thank you for your purchase! Tap the button below to open your in-depth report.',
  },
};

/* ---------- Paddle Billing: create a transaction with hosted checkout link ---------- */
async function handlePaddle(req, res, body, lang, profile) {
  const apiKey = env('PADDLE_API_KEY');
  const priceId = env('PADDLE_PRICE_ID');
  const clientToken = env('PADDLE_CLIENT_TOKEN');

  if (!clientToken) {
    return sendJson(res, 503, {
      ok: false,
      provider: 'paddle',
      code: 'paddle_client_token_missing',
      error: MISSING_CLIENT_TOKEN_MSG[lang],
    });
  }

  const base = baseUrlOf(req);
  const ref = randomId(8);

  // Paddle custom_data: flat key-value only (nesting not recommended).
  const custom_data = { product: 'saju_eto_report', lang, ref };
  if (profile) {
    custom_data.py = String(profile.year);
    custom_data.pm = String(profile.month);
    custom_data.pd = String(profile.day);
    custom_data.phb = profile.hourBranch === null ? '' : String(profile.hourBranch);
    custom_data.pg = profile.gender;
    if (profile.name) custom_data.pn = profile.name;
  }

  const payload = {
    items: [{ price_id: priceId, quantity: 1 }],
    collection_mode: 'automatic',
    custom_data,
  };
  // checkout.url = 승인된 사이트 주소를 넘기면 Paddle이 그 주소 + ?_ptxn=txn_... 링크를 만든다.
  if (base) payload.checkout = { url: `${base}/` };

  try {
    const paddleRes = await fetch(`${paddleApiBase()}/transactions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const data = await paddleRes.json().catch(() => null);
    const txn = data && data.data;
    const url = txn && txn.checkout && txn.checkout.url;

    if (!paddleRes.ok || !txn || !txn.id || !url) {
      console.error('[checkout] Paddle API error:', paddleRes.status, JSON.stringify(data).slice(0, 600));
      return sendJson(res, 502, { ok: false, provider: 'paddle', code: 'checkout_failed', error: ERR_MSG[lang] });
    }

    return sendJson(res, 200, {
      ok: true,
      provider: 'paddle',
      demo: false,
      url,
      transactionId: txn.id,
      clientToken,
      environment: paddleEnvironment(),
      ref,
    });
  } catch (err) {
    console.error('[checkout] Paddle request failed:', err && err.message ? err.message : err);
    return sendJson(res, 502, { ok: false, provider: 'paddle', code: 'checkout_failed', error: ERR_MSG[lang] });
  }
}

/* ---------- Lemon Squeezy: create a checkout ---------- */
async function handleLemonSqueezy(req, res, lang, profile) {
  const apiKey = env('LEMONSQUEEZY_API_KEY');
  const storeId = env('LEMONSQUEEZY_STORE_ID');
  const variantId = env('LEMONSQUEEZY_VARIANT_ID');

  const base = baseUrlOf(req);
  const ref = randomId(8);

  const custom = { product: 'saju_eto_report', lang, ref };
  if (profile) {
    custom.birth = `${profile.year}-${String(profile.month).padStart(2, '0')}-${String(profile.day).padStart(2, '0')}`;
    if (profile.hourBranch !== null) custom.hour_branch = String(profile.hourBranch);
  }

  const attributes = {
    checkout_options: {
      locale: lang,
      button_color: '#F29CA3',
      button_text_color: '#3A2E28',
      headings_color: '#3A2E28',
      primary_text_color: '#3A2E28',
    },
    checkout_data: {
      custom,
    },
    product_options: {
      receipt_button_text: CHECKOUT_TEXT[lang].receiptBtn,
      receipt_thank_you_note: CHECKOUT_TEXT[lang].receiptNote,
    },
  };

  if (profile && profile.name) {
    attributes.checkout_data.name = profile.name;
  }

  // 결제 완료 후 돌아올 주소. Lemon Squeezy가 [order_id], [order_identifier] 링크 변수를 실제 값으로 치환한다.
  // 다른 기기에서 영수증 링크로 돌아오더라도 같은 명식 리포트가 열리도록 입력 프로필도 함께 넘긴다.
  if (base) {
    const params = ['order_id=[order_id]', 'order_identifier=[order_identifier]', 'unlocked=1'];
    if (profile) {
      params.push(`py=${profile.year}`, `pm=${profile.month}`, `pd=${profile.day}`);
      params.push(`phb=${profile.hourBranch === null ? '' : profile.hourBranch}`);
      params.push(`pg=${profile.gender}`);
      if (profile.name) params.push(`pn=${encodeURIComponent(profile.name)}`);
    }
    const redirectUrl = `${base}/?${params.join('&')}`;
    attributes.product_options.redirect_url = redirectUrl;
    attributes.product_options.receipt_link_url = redirectUrl;
  }

  const payload = {
    data: {
      type: 'checkouts',
      attributes,
      relationships: {
        store: { data: { type: 'stores', id: String(storeId) } },
        variant: { data: { type: 'variants', id: String(variantId) } },
      },
    },
  };

  try {
    const lsRes = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });

    const data = await lsRes.json().catch(() => null);
    const url = data && data.data && data.data.attributes && data.data.attributes.url;

    if (!lsRes.ok || !url) {
      console.error('[checkout] Lemon Squeezy API error:', lsRes.status, JSON.stringify(data).slice(0, 600));
      return sendJson(res, 502, { ok: false, provider: 'lemonsqueezy', code: 'checkout_failed', error: ERR_MSG[lang] });
    }

    return sendJson(res, 200, { ok: true, provider: 'lemonsqueezy', demo: false, url, checkoutUrl: url, ref });
  } catch (err) {
    console.error('[checkout] Lemon Squeezy request failed:', err && err.message ? err.message : err);
    return sendJson(res, 502, { ok: false, provider: 'lemonsqueezy', code: 'checkout_failed', error: ERR_MSG[lang] });
  }
}

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;

  const provider = paymentProvider();

  /* ---------- GET: 공개 설정 (프론트가 결제사별 UI를 고를 때 & Paddle _ptxn 착지 페이지용) ---------- */
  if (req.method === 'GET') {
    const cfg = { ok: true, provider, demo: provider === 'demo' };
    if (provider === 'paddle') {
      cfg.environment = paddleEnvironment();
      cfg.clientToken = env('PADDLE_CLIENT_TOKEN');
      cfg.hasClientToken = Boolean(cfg.clientToken);
    } else if (provider === 'gumroad') {
      cfg.productUrl = env('GUMROAD_PRODUCT_URL');
    }
    return sendJson(res, 200, cfg);
  }

  if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST', 'OPTIONS']);

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
  }

  const lang = langOf(body.lang);

  let profile = null;
  if (body.profile !== undefined && body.profile !== null) {
    profile = sanitizeProfile(body.profile);
    if (!profile) {
      return sendJson(res, 400, { ok: false, error: 'Invalid birth profile', code: 'invalid_profile' });
    }
  }

  /* ---------- 1) Paddle Billing ---------- */
  if (isPaddleConfigured()) {
    return handlePaddle(req, res, body, lang, profile);
  }

  /* ---------- 2) Lemon Squeezy ---------- */
  if (isLemonSqueezyConfigured()) {
    return handleLemonSqueezy(req, res, lang, profile);
  }

  /* ---------- 3) Gumroad: 상품 URL만 안내 (라이선스 키는 /api/report 에서 검증) ---------- */
  if (provider === 'gumroad') {
    return sendJson(res, 200, {
      ok: true,
      provider: 'gumroad',
      demo: false,
      url: env('GUMROAD_PRODUCT_URL') || null,
      productUrl: env('GUMROAD_PRODUCT_URL') || null,
    });
  }

  /* ---------- 4) 데모 / 안내 모드 (결제 환경변수 미설정) ---------- */
  const missing = [
    'PADDLE_API_KEY', 'PADDLE_PRICE_ID', 'PADDLE_CLIENT_TOKEN',
    'LEMONSQUEEZY_API_KEY', 'LEMONSQUEEZY_STORE_ID', 'LEMONSQUEEZY_VARIANT_ID',
    'GUMROAD_PRODUCT_ID',
  ].filter((k) => !env(k));
  return sendJson(res, 200, {
    ok: true,
    provider: 'demo',
    demo: true,
    url: null,
    checkoutUrl: null,
    message: DEMO_MSG[lang],
    missing,
  });
};
