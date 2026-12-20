import { validateLead, buildLeadEmail } from '../server/b2b-lead.mjs';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const hits = new Map();

const DEFAULT_ORIGINS = [
  'https://luxnovalab.shop',
  'https://www.luxnovalab.shop',
  'https://crazymoon-web.vercel.app',
];

function allowedOrigin(origin) {
  if (!origin) return null;
  const configured = String(process.env.LEAD_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if ([...DEFAULT_ORIGINS, ...configured].includes(origin)) return origin;
  if (/^https:\/\/crazymoon-web-[a-z0-9-]+\.vercel\.app$/.test(origin)) return origin;
  return null;
}

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.some((time) => now - time < WINDOW_MS)) hits.delete(key);
    }
  }
  return recent.length > MAX_REQUESTS;
}

function parseBody(req) {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return req.body && typeof req.body === 'object' ? req.body : null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const origin = allowedOrigin(String(req.headers.origin ?? ''));
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    return res.status(origin ? 204 : 403).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'METHOD' });
  }

  const ip = String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? 'unknown')
    .split(',')[0]
    .trim();
  if (rateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'RATE_LIMITED' });
  }

  const payload = parseBody(req);
  const result = validateLead(payload);
  if (!result.ok) {
    return res.status(400).json({ ok: false, error: 'VALIDATION', fields: result.errors });
  }
  if (result.spam) {
    return res.status(200).json({ ok: true });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.B2B_TO_EMAIL;
  const from = process.env.B2B_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error('b2b-lead: missing RESEND_API_KEY, B2B_TO_EMAIL or B2B_FROM_EMAIL');
    return res.status(503).json({ ok: false, error: 'SEND_FAILED' });
  }

  const { subject, text, html } = buildLeadEmail(result.data);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: to.split(',').map((address) => address.trim()).filter(Boolean),
        reply_to: result.data.email,
        subject,
        text,
        html,
      }),
    });
    if (!response.ok) {
      console.error(`b2b-lead: Resend responded ${response.status}`);
      return res.status(502).json({ ok: false, error: 'SEND_FAILED' });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error(`b2b-lead: Resend request failed (${error?.name ?? 'Error'})`);
    return res.status(502).json({ ok: false, error: 'SEND_FAILED' });
  }
}
