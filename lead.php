<?php
// Passes a site-visit request to the "Vastuvika website" web form in Zoho CRM.
// Says ok only when Zoho accepts it. The two long ids are the web form's public
// ids (they appear in any Zoho web form); they are not a login or an API key.
const ZOHO_URL  = 'https://crm.zohopublic.in/crm/WebToLeadForm';
const ZOHO_ORG  = '22e6370f392d3e41fc056791d294d9d00e9e744c509f27755c85f7e468161569';
const ZOHO_FORM = '5586d9f3d0f9bb9ecbdc90665395d1349eefc79ce641c1c0e4b71ffa6984760761a40867f031a752793d44bf916b9ad7';
const SITE      = 'https://vastuvika.com';
const TYPES     = ['plot' => 'Plot', 'flat' => 'Flat', 'shop' => 'Commercial', 'farm' => 'Farm Land'];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(int $code, string $error = ''): void {
    http_response_code($code);
    echo json_encode($error === '' ? ['ok' => true] : ['ok' => false, 'error' => $error]);
    exit;
}
function text(string $key, int $max): string {
    $v = $_POST[$key] ?? '';
    if (!is_string($v) || !preg_match('//u', $v)) return '';
    $v = trim(preg_replace('/[\p{C}\s]+/u', ' ', $v));
    return preg_match('/^.{0,' . $max . '}/u', $v, $m) ? $m[0] : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, 'method');
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== (getenv('LEAD_TEST_ORIGIN') ?: SITE)) out(403, 'origin');
if (text('website', 50) !== '') out(400, 'invalid');            // hidden box that only bots fill

$name = text('name', 60);
$mobile = text('mobile', 10);
$date = text('date', 10);
if ($name === '' || !preg_match('/^[6-9][0-9]{9}$/', $mobile) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || text('consent', 1) !== '1') out(400, 'invalid');

// At most 5 requests in 10 minutes from one connection
$file = sys_get_temp_dir() . '/vlead-' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
if ($h = @fopen($file, 'c+')) {
    flock($h, LOCK_EX);
    $now = time();
    $seen = array_filter(array_map('intval', explode(',', (string) stream_get_contents($h))), fn($t) => $t > $now - 600);
    if (count($seen) >= 5) out(429, 'busy');
    $seen[] = $now;
    ftruncate($h, 0); rewind($h); fwrite($h, implode(',', $seen)); fclose($h);
}

$plot = text('plot', 10);
$body = http_build_query([
    'xnQsjsdp' => ZOHO_ORG, 'zc_gad' => '', 'xmIwtLD' => ZOHO_FORM, 'actionType' => 'TGVhZHM=', 'returnURL' => SITE,
    'aG9uZXlwb3Q' => '',
    'Last Name' => $name, 'Mobile' => $mobile,
    'Lead Source' => 'Website Contact Form', 'Lead Status' => 'New',
    'LEADCF2' => TYPES[text('type', 10)] ?? '-None-',
    'LEADCF3' => text('location', 120),
    'LEADCF6' => text('campaign', 100),
    'Description' => 'Site visit request from vastuvika.com. Property: ' . text('property', 120) . ' (' . text('property_id', 10) . ')'
        . ($plot !== '' ? ', plot ' . $plot : '') . '. Preferred date: ' . $date
        . '. Agreed to be called or sent WhatsApp messages about this visit. Website ref ' . text('ref', 12) . '.',
]);
$c = curl_init(getenv('LEAD_TEST_ZOHO') ?: ZOHO_URL);
curl_setopt_array($c, [
    CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true,
    CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 20,
    CURLOPT_REFERER => SITE . '/', CURLOPT_HTTPHEADER => ['Origin: ' . SITE, 'Expect:'],
]);
$reply = curl_exec($c);
$status = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE);
$next = (string) curl_getinfo($c, CURLINFO_REDIRECT_URL);

// Zoho takes the form and then sends the visitor on to returnURL, by a redirect
// or by a page (status 200) that holds that address.
$page = $reply === false ? '' : str_replace('\\/', '/', html_entity_decode(substr($reply, (int) curl_getinfo($c, CURLINFO_HEADER_SIZE)), ENT_QUOTES | ENT_HTML5));
$went = (in_array($status, [301, 302, 303], true) && parse_url($next, PHP_URL_HOST) === 'vastuvika.com')
    || ($status === 200 && stripos($page, SITE) !== false);
if (!$went) {
    // For the log: the start of the page without the visitor's details
    $start = preg_replace(['/\d{4,}/', '/\s+/'], ['#', ' '], str_ireplace($name, '[name]', substr($page, 0, 600)));
    error_log("lead.php: Zoho reply not recognised, status $status, page: $start");
    out(502, $status === 200 ? 'unconfirmed' : 'zoho');          // 200: it may well have arrived
}
out(200);
