export const BUSINESS_TYPES = ['hotel', 'centro-comercial', 'bar-restaurante', 'distribuidor', 'otro'];
export const VOLUMES = ['por-definir', 'menos-100l', '100-500l', '500-1500l', 'mas-1500l'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s().-]{5,29}$/;

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

function field(value, min, max, label, errors) {
  const text = clean(value);
  if (text.length < min) {
    errors.push(`${label} is required`);
  } else if (text.length > max) {
    errors.push(`${label} is too long`);
  }
  return text;
}

export function validateLead(payload) {
  const input = payload && typeof payload === 'object' ? payload : {};
  const errors = [];

  // Honeypot or bot-speed submissions are reported as handled but not sent.
  if (clean(input.website) !== '') {
    return { ok: true, spam: true, data: null };
  }
  const elapsed = Number(input.elapsedMs);
  if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 1500) {
    return { ok: true, spam: true, data: null };
  }

  const name = field(input.name, 2, 120, 'Name', errors);
  const company = field(input.company, 2, 160, 'Company', errors);
  const city = field(input.city, 2, 100, 'City', errors);
  const businessType = clean(input.businessType);
  if (!BUSINESS_TYPES.includes(businessType)) errors.push('Business type is invalid');

  const email = clean(input.email).toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) errors.push('Email is invalid');

  const phone = clean(input.phone);
  if (!PHONE_RE.test(phone)) errors.push('Phone is invalid');

  const volume = clean(input.volume) || 'por-definir';
  if (!VOLUMES.includes(volume)) errors.push('Volume is invalid');

  const message = clean(input.message);
  if (message.length > 2000) errors.push('Message is too long');

  const utmSource = clean(input.utmSource);
  const utmMedium = clean(input.utmMedium);
  const utmCampaign = clean(input.utmCampaign);
  for (const value of [utmSource, utmMedium, utmCampaign]) {
    if (value.length > 100 || /[\u0000-\u001f\u007f]/.test(value)) {
      errors.push('Campaign parameters are invalid');
      break;
    }
  }

  const consent = input.consent === true || input.consent === 'true' || input.consent === 'on';
  if (!consent) errors.push('Privacy consent is required');

  if (errors.length) return { ok: false, errors, data: null };

  return {
    ok: true,
    spam: false,
    data: {
      name,
      company,
      businessType,
      city,
      email,
      phone,
      volume,
      message,
      consent,
      utmSource,
      utmMedium,
      utmCampaign,
    },
  };
}

const BUSINESS_LABELS = {
  hotel: 'Hotel / motel',
  'centro-comercial': 'Centro comercial / shopping center',
  'bar-restaurante': 'Bar / restaurante',
  distribuidor: 'Distribuidor / exportación',
  otro: 'Otro',
};

const VOLUME_LABELS = {
  'por-definir': 'Por definir',
  'menos-100l': 'Menos de 100 L / mes',
  '100-500l': '100–500 L / mes',
  '500-1500l': '500–1,500 L / mes',
  'mas-1500l': 'Más de 1,500 L / mes',
};

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildLeadEmail(data) {
  const rows = [
    ['Nombre', data.name],
    ['Empresa', data.company],
    ['Tipo de negocio', BUSINESS_LABELS[data.businessType] ?? data.businessType],
    ['Ciudad', data.city],
    ['Correo', data.email],
    ['Teléfono / WhatsApp', data.phone],
    ['Volumen estimado', VOLUME_LABELS[data.volume] ?? data.volume],
    ['Mensaje', data.message || '—'],
    ['Origen (UTM)', [data.utmSource, data.utmMedium, data.utmCampaign].filter(Boolean).join(' / ') || '—'],
  ];
  const subject = `Nuevo lead B2B — ${data.company} (${BUSINESS_LABELS[data.businessType] ?? data.businessType})`;
  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  const html = `<h1>Nuevo lead B2B</h1><table cellpadding="6" cellspacing="0" border="1">${rows
    .map(
      ([label, value]) =>
        `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('')}</table><p>Responder directamente a ${escapeHtml(data.email)}.</p>`;
  return { subject, text, html };
}
