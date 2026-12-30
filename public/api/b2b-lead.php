<?php
/**
 * Endpoint B2B para Hostinger (LiteSpeed + PHP 8.3).
 * Equivalente funcional de api/b2b-lead.mjs (Vercel + Resend) para que el
 * formulario de /socios/ funcione en el hosting compartido.
 *
 * - Valida el payload con las mismas reglas que el validador de Node.
 * - Rate-limit por IP: 5 envíos cada 10 minutos.
 * - Guarda cada lead en ~/leads/b2b-leads.jsonl (fuera de public_html).
 * - Avisa por correo al buzón configurado en LEAD_TO (mail() de Hostinger).
 */

declare(strict_types=1);

const LEAD_TO = 'cordiamedia@gmail.com';
const LEAD_FROM = 'Crazy Moon <no-reply@luxnovalab.shop>';
const BUSINESS_TYPES = ['hotel', 'centro-comercial', 'bar-restaurante', 'distribuidor', 'otro'];
const VOLUMES = ['por-definir', 'menos-100l', '100-500l', '500-1500l', 'mas-1500l'];
const BUSINESS_LABELS = [
  'hotel' => 'Hotel / motel',
  'centro-comercial' => 'Centro comercial',
  'bar-restaurante' => 'Bar / restaurante',
  'distribuidor' => 'Distribuidor / exportación',
  'otro' => 'Otro',
];
const VOLUME_LABELS = [
  'por-definir' => 'Por definir',
  'menos-100l' => 'Menos de 100 L / mes',
  '100-500l' => '100–500 L / mes',
  '500-1500l' => '500–1,500 L / mes',
  'mas-1500l' => 'Más de 1,500 L / mes',
];
const DEFAULT_ORIGINS = [
  'https://luxnovalab.shop',
  'https://www.luxnovalab.shop',
  'https://crazymoon-web.vercel.app',
];

function respond(int $status, array $payload): void
{
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

function clean($value): string
{
  return is_string($value) ? trim($value) : '';
}

function allowedOrigin(string $origin): ?string
{
  if ($origin === '') {
    return null;
  }
  $configured = array_filter(array_map('trim', explode(',', getenv('LEAD_ALLOWED_ORIGINS') ?: '')));
  $allowed = array_merge(DEFAULT_ORIGINS, $configured);
  if (in_array($origin, $allowed, true)) {
    return $origin;
  }
  if (preg_match('~^https://crazymoon-web-[a-z0-9-]+\.vercel\.app$~', $origin)) {
    return $origin;
  }
  return null;
}

function rateLimited(string $ip): bool
{
  $window = 600;
  $max = 5;
  $file = sys_get_temp_dir() . '/cm-b2b-' . sha1($ip) . '.json';
  $now = time();
  $hits = [];
  if (is_file($file)) {
    $raw = @file_get_contents($file);
    $decoded = $raw ? json_decode($raw, true) : null;
    if (is_array($decoded)) {
      $hits = array_values(array_filter($decoded, static fn($t) => is_int($t) && $now - $t < $window));
    }
  }
  $hits[] = $now;
  @file_put_contents($file, json_encode($hits), LOCK_EX);
  return count($hits) > $max;
}

function validateLead(array $input): array
{
  $errors = [];

  // Honeypot o envío demasiado rápido: se responde ok sin guardar.
  if (clean($input['website'] ?? '') !== '') {
    return ['ok' => true, 'spam' => true, 'data' => null, 'errors' => []];
  }
  $elapsed = $input['elapsedMs'] ?? null;
  if ($elapsed !== null && is_numeric($elapsed) && (float) $elapsed >= 0 && (float) $elapsed < 1500) {
    return ['ok' => true, 'spam' => true, 'data' => null, 'errors' => []];
  }

  $text = static function (string $key, int $min, int $max, string $label) use ($input, &$errors): string {
    $value = clean($input[$key] ?? '');
    if (mb_strlen($value) < $min) {
      $errors[] = "$label is required";
    } elseif (mb_strlen($value) > $max) {
      $errors[] = "$label is too long";
    }
    return $value;
  };

  $name = $text('name', 2, 120, 'Name');
  $company = $text('company', 2, 160, 'Company');
  $city = $text('city', 2, 100, 'City');

  $businessType = clean($input['businessType'] ?? '');
  if (!in_array($businessType, BUSINESS_TYPES, true)) {
    $errors[] = 'Business type is invalid';
  }

  $email = strtolower(clean($input['email'] ?? ''));
  if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $email) || strlen($email) > 254) {
    $errors[] = 'Email is invalid';
  }

  $phone = clean($input['phone'] ?? '');
  if (!preg_match('/^[+\d][\d\s().-]{5,29}$/', $phone)) {
    $errors[] = 'Phone is invalid';
  }

  $volume = clean($input['volume'] ?? '') ?: 'por-definir';
  if (!in_array($volume, VOLUMES, true)) {
    $errors[] = 'Volume is invalid';
  }

  $message = clean($input['message'] ?? '');
  if (mb_strlen($message) > 2000) {
    $errors[] = 'Message is too long';
  }

  $utm = [];
  foreach (['utmSource', 'utmMedium', 'utmCampaign'] as $key) {
    $value = clean($input[$key] ?? '');
    if (strlen($value) > 100 || preg_match('/[\x00-\x1f\x7f]/', $value)) {
      $errors[] = 'Campaign parameters are invalid';
      break;
    }
    $utm[$key] = $value;
  }

  $consentRaw = $input['consent'] ?? false;
  $consent = $consentRaw === true || $consentRaw === 'true' || $consentRaw === 'on';
  if (!$consent) {
    $errors[] = 'Privacy consent is required';
  }

  if ($errors) {
    return ['ok' => false, 'spam' => false, 'data' => null, 'errors' => $errors];
  }

  return [
    'ok' => true,
    'spam' => false,
    'errors' => [],
    'data' => [
      'name' => $name,
      'company' => $company,
      'businessType' => $businessType,
      'city' => $city,
      'email' => $email,
      'phone' => $phone,
      'volume' => $volume,
      'message' => $message,
      'consent' => $consent,
      'utmSource' => $utm['utmSource'] ?? '',
      'utmMedium' => $utm['utmMedium'] ?? '',
      'utmCampaign' => $utm['utmCampaign'] ?? '',
    ],
  ];
}

$origin = allowedOrigin((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
if ($origin !== null) {
  header("Access-Control-Allow-Origin: $origin");
  header('Vary: Origin');
  header('Access-Control-Allow-Methods: POST, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
  http_response_code($origin !== null ? 204 : 403);
  exit;
}
if ($method !== 'POST') {
  respond(405, ['ok' => false, 'error' => 'METHOD']);
}

$ip = trim(explode(',', (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown'))[0]);
if (rateLimited($ip)) {
  respond(429, ['ok' => false, 'error' => 'RATE_LIMITED']);
}

$raw = file_get_contents('php://input');
$payload = json_decode((string) $raw, true);
$result = validateLead(is_array($payload) ? $payload : []);
if (!$result['ok']) {
  respond(400, ['ok' => false, 'error' => 'VALIDATION', 'fields' => $result['errors']]);
}
if ($result['spam']) {
  respond(200, ['ok' => true]);
}

$data = $result['data'];
$createdAt = gmdate('c');

// 1) Guardar (fuente de verdad, fuera de public_html)
$leadFile = dirname(__DIR__, 5) . '/leads/b2b-leads.jsonl';
@mkdir(dirname($leadFile), 0750, true);
$record = $data + ['createdAt' => $createdAt, 'ip' => $ip, 'source' => 'hostinger-php'];
@file_put_contents($leadFile, json_encode($record, JSON_UNESCAPED_UNICODE) . PHP_EOL, FILE_APPEND | LOCK_EX);

// 2) Avisar por correo (best-effort: si falla, el lead ya quedó guardado)
$subject = 'Nuevo lead B2B · ' . $data['company'];
$lines = [
  'Solicitud de distribución / socios desde la web',
  '',
  'Nombre:             ' . $data['name'],
  'Empresa:            ' . $data['company'],
  'Tipo de negocio:    ' . (BUSINESS_LABELS[$data['businessType']] ?? $data['businessType']),
  'Ciudad:             ' . $data['city'],
  'Correo:             ' . $data['email'],
  'Teléfono/WhatsApp:  ' . $data['phone'],
  'Volumen estimado:   ' . (VOLUME_LABELS[$data['volume']] ?? $data['volume']),
  'Mensaje:            ' . ($data['message'] !== '' ? $data['message'] : '—'),
  'Origen (UTM):       ' . (implode(' / ', array_filter([$data['utmSource'], $data['utmMedium'], $data['utmCampaign']])) ?: '—'),
  '',
  'Recibido: ' . $createdAt . ' · IP ' . $ip,
];
$body = implode("\n", $lines);
$headers = implode("\r\n", [
  'From: ' . LEAD_FROM,
  'Reply-To: ' . $data['email'],
  'Content-Type: text/plain; charset=UTF-8',
  'MIME-Version: 1.0',
]);
$sent = @mail(LEAD_TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);

respond(200, ['ok' => true, 'mailed' => $sent]);
