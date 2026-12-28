'use strict';

/*
 * saju-eto-deploy — OpenAI 기반 리포트 문장 생성 (선택).
 * OPENAI_API_KEY 가 없거나 호출이 실패하면 null 을 반환하고, 호출부가 엔진 리포트로 대체한다.
 */

const { env } = require('./_lib.js');
const { mergeAiReport, buildAiInput } = require('./_engine.js');

const LANG_LABEL = {
  ja: 'Japanese (日本語)',
  ko: 'Korean (한국어)',
  en: 'English',
};

function systemPrompt(lang) {
  const label = LANG_LABEL[lang] || LANG_LABEL.ja;
  return [
    `You are the lead fortune writer for "十二支占い" (Twelve Zodiac Fortune), a gentle, cute Japanese-style saju (四柱推命) web service.`,
    `Write EVERY string in ${label}. Do not mix other languages (except the given Hanja/pillar characters such as 甲子).`,
    `Tone: warm, encouraging and trustworthy — like a skilled, kind counselor. Avoid scary, fatalistic or absolute predictions (no "will definitely", no illness, death, divorce or financial ruin predictions).`,
    `The content is entertainment and self-reflection, not medical, legal, investment or tax advice.`,
    `You are given verified chart facts and computed scores/pillars. NEVER change those numbers, pillar characters, ages, years or scores. Do not invent extra pillars or numbers.`,
    `Write fresh, specific sentences that refer to the given chart facts (day master, element balance, Ten Gods, branch relations, zodiac characters).`,
    `Avoid repeating the same sentence pattern in every item; make each item feel individually written.`,
    `Do not mention AI, prompts, JSON or "as an AI".`,
    `Return ONLY a valid JSON object that matches the requested schema exactly (no markdown, no comments).`,
  ].join(' ');
}

const SCHEMA_HINT = {
  summary: { paragraphs: ['string (3–4 paragraphs, each ~2–3 sentences)'] },
  dayun: {
    intro: 'string (1–2 sentences introducing the decade luck cycle)',
    items: [{ theme: 'string (short title, <= 14 chars)', text: 'string (2–3 sentences for this decade)' }],
  },
  outlook: {
    intro: 'string (1 sentence)',
    items: [{ keyword: 'string (short phrase)', text: 'string (2 sentences for this year)' }],
  },
  love: {
    paragraphs: ['string (3–4 paragraphs)'],
    tips: ['string (3 short practical tips)'],
  },
  career: {
    paragraphs: ['string (4–5 paragraphs)'],
    tips: ['string (3 short practical tips)'],
  },
  monthly: {
    items: [{ keyword: 'string (short phrase)', text: 'string (2 sentences for this month)' }],
  },
  actions: { bullets: ['string (4–5 lucky actions)'] },
};

async function generateAiReport(engineReport) {
  const key = env('OPENAI_API_KEY');
  if (!key) return null;

  const model = env('OPENAI_MODEL') || 'gpt-4o-mini';
  const lang = engineReport.lang;
  const input = buildAiInput(engineReport);

  const dayunCount = input.dayun.length;
  const outlookCount = input.outlook.length;
  const monthlyCount = input.monthly.length;

  const userText = [
    `Write the Premium In-depth Report in ${LANG_LABEL[lang] || LANG_LABEL.ja}.`,
    `Return ONE JSON object with exactly these top-level keys: summary, dayun, outlook, love, career, monthly, actions.`,
    `Required lengths (order must match the given lists): dayun.items = ${dayunCount} items; outlook.items = ${outlookCount} items; monthly.items = ${monthlyCount} items (January → December).`,
    `Schema: ${JSON.stringify(SCHEMA_HINT)}`,
    `Input facts and precomputed lists: ${JSON.stringify(input)}`,
  ].join('\n');

  const body = {
    model,
    messages: [
      { role: 'system', content: systemPrompt(lang) },
      { role: 'user', content: userText },
    ],
    response_format: { type: 'json_object' },
  };
  if (/^(o\d|o-|gpt-5)/i.test(model)) {
    body.max_completion_tokens = 3200;
  } else {
    body.temperature = 0.8;
    body.max_tokens = lang === 'en' ? 2600 : 3400;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`OpenAI error ${res.status}: ${errText.slice(0, 300)}`);
    }
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('OpenAI returned no content');
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      throw new Error('OpenAI returned invalid JSON');
    }
    const merged = mergeAiReport(engineReport, parsed);
    if (!merged) throw new Error('OpenAI JSON did not match the report schema');
    merged.source = 'ai';
    merged.aiModel = model;
    return merged;
  } catch (err) {
    console.error('[report] AI generation failed, falling back to engine report:', err && err.message ? err.message : err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { generateAiReport };
