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

// Config fuera de public_html (buzón destino + bot de Telegram para el aviso instantáneo)
$config = [];
$configFile = dirname(__DIR__, 5) . '/leads/b2b-config.php';
if (is_file($configFile)) {
  $loaded = include $configFile;
  if (is_array($loaded)) {
    $config = $loaded;
  }
}
define('LEAD_TO', $config['lead_to'] ?? 'cordiamedia@gmail.com');
define('LEAD_FROM', $config['lead_from'] ?? 'Crazy Moon <no-reply@luxnovalab.shop>');
define('TELEGRAM_TOKEN', $config['telegram_token'] ?? '');
define('TELEGRAM_CHAT', $config['telegram_chat'] ?? '');
define('SMTP_USER', $config['smtp_user'] ?? '');
define('SMTP_PASS', $config['smtp_pass'] ?? '');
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

function smtpSend(string $to, string $subject, string $body, string $replyTo, string $html = ''): bool
{
  $host = 'smtp.gmail.com';
  $port = 587;
  $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true, 'peer_name' => $host]]);
  $fp = @stream_socket_client("tcp://$host:$port", $errno, $errstr, 12, STREAM_CLIENT_CONNECT, $ctx);
  if (!$fp) {
    return false;
  }
  stream_set_timeout($fp, 12);

  $read = static function () use ($fp): string {
    $data = '';
    while (($line = fgets($fp, 1024)) !== false) {
      $data .= $line;
      if (strlen($line) < 4 || $line[3] === ' ') break;
    }
    return $data;
  };
  $cmd = static function (string $line) use ($fp, $read): string {
    fwrite($fp, $line . "\r\n");
    return $read();
  };
  $ok = static fn(string $resp, string $code): bool => str_starts_with(trim($resp), $code);

  if (!$ok($read(), '220')) { fclose($fp); return false; }
  $ehlo = $cmd('EHLO crazymoon.local');
  if (!$ok($ehlo, '250')) { fclose($fp); return false; }
  if (!$ok($cmd('STARTTLS'), '220')) { fclose($fp); return false; }
  if (!@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) { fclose($fp); return false; }
  if (!$ok($cmd('EHLO crazymoon.local'), '250')) { fclose($fp); return false; }
  if (!$ok($cmd('AUTH LOGIN'), '334')) { fclose($fp); return false; }
  if (!$ok($cmd(base64_encode(SMTP_USER)), '334')) { fclose($fp); return false; }
  if (!$ok($cmd(base64_encode(SMTP_PASS)), '235')) { fclose($fp); return false; }
  if (!$ok($cmd('MAIL FROM:<' . SMTP_USER . '>'), '250')) { fclose($fp); return false; }
  if (!$ok($cmd('RCPT TO:<' . $to . '>'), '250')) { fclose($fp); return false; }
  if (!$ok($cmd('DATA'), '354')) { fclose($fp); return false; }

  $domain = substr(strrchr(SMTP_USER, '@'), 1) ?: 'crazymoon.local';
  $headers = implode("\r\n", [
    'Date: ' . date('r'),
    'From: Crazy Moon <' . SMTP_USER . '>',
    'To: <' . $to . '>',
    'Reply-To: ' . $replyTo,
    'Subject: =?UTF-8?B?' . base64_encode($subject) . '?=',
    'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $domain . '>',
    'MIME-Version: 1.0',
  ]);
  if ($html !== '') {
    $boundary = 'cm-' . bin2hex(random_bytes(8));
    $headers .= "\r\n" . 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';
    $message = $headers . "\r\n\r\n"
      . '--' . $boundary . "\r\n"
      . 'Content-Type: text/plain; charset=UTF-8' . "\r\n"
      . 'Content-Transfer-Encoding: 8bit' . "\r\n\r\n"
      . str_replace("\n", "\r\n", $body) . "\r\n"
      . '--' . $boundary . "\r\n"
      . 'Content-Type: text/html; charset=UTF-8' . "\r\n"
      . 'Content-Transfer-Encoding: 8bit' . "\r\n\r\n"
      . $html . "\r\n"
      . '--' . $boundary . '--';
  } else {
    $headers .= "\r\n" . 'Content-Type: text/plain; charset=UTF-8' . "\r\n" . 'Content-Transfer-Encoding: 8bit';
    $message = $headers . "\r\n\r\n" . str_replace("\n", "\r\n", $body);
  }
  $message = preg_replace('/^\./m', '..', $message);
  fwrite($fp, $message . "\r\n.\r\n");
  $accepted = $ok($read(), '250');
  @$cmd('QUIT');
  fclose($fp);
  return $accepted;
}

function leadHtml(array $data, string $createdAt): string
{
  $row = static function (string $label, string $value): string {
    return '<tr>'
      . '<td style="padding:9px 14px 9px 0;font:600 12px/1.4 Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#9C8F79;white-space:nowrap;vertical-align:top;">' . $label . '</td>'
      . '<td style="padding:9px 0;font:400 16px/1.45 Georgia,serif;color:#F3EADB;vertical-align:top;">' . $value . '</td>'
      . '</tr>';
  };
  $e = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
  $business = $e(BUSINESS_LABELS[$data['businessType']] ?? $data['businessType']);
  $volume = $e(VOLUME_LABELS[$data['volume']] ?? $data['volume']);
  $utm = $e(implode(' / ', array_filter([$data['utmSource'], $data['utmMedium'], $data['utmCampaign']])) ?: '—');
  $digits = preg_replace('/\D/', '', $data['phone']);
  $wa = $digits !== '' ? 'https://wa.me/' . (strlen($digits) === 10 ? '52' . $digits : $digits) : '';
  $msg = $e($data['message'] !== '' ? $data['message'] : '—');

  $html = '<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#0E0C15;">';
  $html .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#15121E;border:1px solid #2A2438;border-radius:14px;">';
  $html .= '<tr><td style="padding:26px 28px 10px;">'
        . '<div style="font:700 12px/1.4 Georgia,serif;letter-spacing:.22em;text-transform:uppercase;color:#C9A227;">Crazy Moon · Socios</div>'
        . '<div style="margin-top:10px;font:700 28px/1.15 Georgia,serif;color:#F3EADB;">Nuevo lead B2B</div>'
        . '<div style="margin-top:6px;font:400 15px/1.4 Georgia,serif;color:#A79E8F;">' . $e($data['company']) . ' · ' . $e($data['city']) . '</div>'
        . '</td></tr>';
  $html .= '<tr><td style="padding:8px 28px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
        . $row('Nombre', $e($data['name']))
        . $row('Negocio', $business)
        . $row('Volumen', $volume)
        . $row('Correo', '<a href="mailto:' . $e($data['email']) . '" style="color:#F3EADB;">' . $e($data['email']) . '</a>')
        . $row('Teléfono', '<a href="tel:' . $e($data['phone']) . '" style="color:#F3EADB;">' . $e($data['phone']) . '</a>')
        . $row('Mensaje', $msg)
        . $row('Origen', $utm)
        . '</table></td></tr>';
  $html .= '<tr><td style="padding:14px 28px 26px;">';
  if ($wa !== '') {
    $html .= '<a href="' . $wa . '" style="display:inline-block;padding:12px 20px;margin-right:10px;border-radius:999px;background:#C9A227;color:#0E0C15;font:700 14px/1 Arial,sans-serif;text-decoration:none;">Responder por WhatsApp</a>';
  }
  $html .= '<a href="mailto:' . $e($data['email']) . '?subject=' . rawurlencode('Crazy Moon · ' . $data['company']) . '" style="display:inline-block;padding:12px 20px;border-radius:999px;border:1px solid #3A3350;color:#F3EADB;font:700 14px/1 Arial,sans-serif;text-decoration:none;">Responder por correo</a>';
  $html .= '</td></tr>';
  $html .= '<tr><td style="padding:14px 28px 22px;border-top:1px solid #2A2438;font:400 12px/1.5 Georgia,serif;color:#8A7F6E;">'
        . 'Recibido ' . $e(mxTime($createdAt)) . ' desde luxnovalab.shop/crazymoon/socios · también quedó guardado en el servidor.'
        . '</td></tr>';
  $html .= '</table></body></html>';
  return $html;
}

function mxTime(string $iso): string
{
  try {
    $d = new DateTimeImmutable($iso, new DateTimeZone('UTC'));
    $d = $d->setTimezone(new DateTimeZone('America/Mexico_City'));
    $months = [1 => 'ene', 2 => 'feb', 3 => 'mar', 4 => 'abr', 5 => 'may', 6 => 'jun', 7 => 'jul', 8 => 'ago', 9 => 'sep', 10 => 'oct', 11 => 'nov', 12 => 'dic'];
    return $d->format('j') . ' ' . $months[(int) $d->format('n')] . ' ' . $d->format('Y') . ' · ' . $d->format('g:i a') . ' (CDMX)';
  } catch (Throwable $e) {
    return $iso;
  }
}

function notifyTelegram(array $data, string $createdAt): bool
{
  if (TELEGRAM_TOKEN === '' || TELEGRAM_CHAT === '') {
    return false;
  }
  $business = BUSINESS_LABELS[$data['businessType']] ?? $data['businessType'];
  $volume = VOLUME_LABELS[$data['volume']] ?? $data['volume'];
  $lines = [
    '🔔 Nuevo lead B2B · ' . $data['company'],
    '',
    '👤 ' . $data['name'],
    '🏢 ' . $business . ' · ' . $data['city'],
    '📦 ' . $volume,
    '✉️ ' . $data['email'] . ' · ' . $data['phone'],
  ];
  if ($data['message'] !== '') {
    $lines[] = '';
    $lines[] = '💬 ' . $data['message'];
  }
  $utm = array_filter([$data['utmSource'], $data['utmMedium'], $data['utmCampaign']]);
  if ($utm) {
    $lines[] = '📈 ' . implode(' / ', $utm);
  }
  $lines[] = '';
  $lines[] = '🕒 ' . mxTime($createdAt);

  $ch = curl_init('https://api.telegram.org/bot' . TELEGRAM_TOKEN . '/sendMessage');
  curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 8,
    CURLOPT_POSTFIELDS => http_build_query([
      'chat_id' => TELEGRAM_CHAT,
      'text' => implode("\n", $lines),
      'disable_web_page_preview' => 'true',
    ]),
  ]);
  $ok = curl_exec($ch) !== false;
  curl_close($ch);
  return $ok;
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
  'Recibido: ' . mxTime($createdAt) . ' · IP ' . $ip,
];
$body = implode("\n", $lines);
if (SMTP_USER !== '' && SMTP_PASS !== '') {
  $sent = smtpSend(LEAD_TO, $subject, $body, $data['email'], leadHtml($data, $createdAt));
  $via = 'smtp';
} else {
  $headers = implode("\r\n", [
    'From: ' . LEAD_FROM,
    'Reply-To: ' . $data['email'],
    'Content-Type: text/plain; charset=UTF-8',
    'MIME-Version: 1.0',
  ]);
  $sent = @mail(
    LEAD_TO,
    '=?UTF-8?B?' . base64_encode($subject) . '?=',
    $body,
    $headers,
    '-fno-reply@luxnovalab.shop'
  );
  $via = 'mail';
}
$telegram = notifyTelegram($data, $createdAt);

respond(200, ['ok' => true, 'mailed' => $sent, 'via' => $via, 'telegram' => $telegram]);
