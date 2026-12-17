import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLead, buildLeadEmail, escapeHtml } from '../server/b2b-lead.mjs';

const valid = {
  name: 'Ana López',
  company: 'Hotel Luna',
  businessType: 'hotel',
  city: 'Puebla',
  email: 'Ana@Example.com',
  phone: '+52 222 123 4567',
  volume: '100-500l',
  message: 'Queremos minibar.',
  consent: true,
  website: '',
  elapsedMs: 5000,
  utmSource: 'linkedin',
  utmMedium: 'social',
  utmCampaign: 'socios-2026',
};

test('accepts a complete lead and normalizes fields', () => {
  const result = validateLead({ ...valid, email: '  Ana@Example.com ' });
  assert.equal(result.ok, true);
  assert.equal(result.spam, false);
  assert.equal(result.data.email, 'ana@example.com');
  assert.equal(result.data.name, 'Ana López');
});

test('silently drops honeypot and bot-speed submissions', () => {
  assert.deepEqual(validateLead({ ...valid, website: 'http://spam.test' }), { ok: true, spam: true, data: null });
  assert.deepEqual(validateLead({ ...valid, elapsedMs: 200 }), { ok: true, spam: true, data: null });
});

test('rejects missing required fields and bad enum values', () => {
  const result = validateLead({ businessType: 'castillo', email: 'no', phone: '1', consent: false });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes('Name')));
  assert.ok(result.errors.some((error) => error.includes('Email')));
  assert.ok(result.errors.some((error) => error.includes('Phone')));
  assert.ok(result.errors.some((error) => error.includes('Business type')));
  assert.ok(result.errors.some((error) => error.includes('consent')));
});

test('rejects oversized message and invalid volume', () => {
  const result = validateLead({ ...valid, message: 'x'.repeat(2001), volume: 'miles' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes('Message')));
  assert.ok(result.errors.some((error) => error.includes('Volume')));
});

test('builds an email with escaped values and reply-to data', () => {
  const data = validateLead({ ...valid, name: '<script>alert(1)</script>', message: 'Línea 1\nLínea 2' }).data;
  const email = buildLeadEmail(data);
  assert.match(email.subject, /Hotel Luna/);
  assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(email.html, /<script>alert/);
  assert.match(email.html, /Línea 1<br>Línea 2/);
  assert.match(email.text, /Correo: ana@example.com/);
  assert.match(email.text, /Origen \(UTM\): linkedin \/ social \/ socios-2026/);
  assert.equal(escapeHtml(`"'&<>`), '&quot;&#39;&amp;&lt;&gt;');
});

test('accepts optional campaign UTMs and rejects invalid ones', () => {
  const accepted = validateLead({ ...valid, utmSource: '', utmMedium: '', utmCampaign: '' });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.data.utmSource, '');
  assert.match(buildLeadEmail(accepted.data).text, /Origen \(UTM\): —/);

  const tooLong = validateLead({ ...valid, utmSource: 'x'.repeat(101) });
  assert.equal(tooLong.ok, false);
  assert.ok(tooLong.errors.some((error) => error.includes('Campaign parameters')));

  const control = validateLead({ ...valid, utmCampaign: 'bad\nline' });
  assert.equal(control.ok, false);
});
