<?php
/**
 * PocketPoker — Cloudflare TURN credentials proxy.
 *
 * Holds the TURN API secret server-side (never leaks to the browser) and
 * returns short-lived iceServers for the client's WebRTC config.
 *
 * Response shape (array of RTCIceServer):
 *   [{"urls": [...]}, {"urls": [...], "username": "...", "credential": "..."}]
 *
 * Cached on disk so we don't hit Cloudflare on every page load.
 */

header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');
set_time_limit(30);

// -- Fill in your Cloudflare TURN credentials ------------------------------
$KEY_ID = '934d904ea4521d84a54777c59b8c5262';
$SECRET = '3cae50db561f1e3987d41be0a66ab6206132202aae4abef20e89965ba4173f55';
// --------------------------------------------------------------------------

$TTL         = 86400;      // 24h credential lifetime (Cloudflare max)
$CACHE_BUF   = 600;        // refresh 10 min before expiry
$CACHE_FILE  = __DIR__ . '/turn-cache.json';  // no leading dot — some hosts hide dotfiles

// Serve cached credentials if still valid
if (is_readable($CACHE_FILE)) {
    $raw = file_get_contents($CACHE_FILE);
    $cached = $raw ? json_decode($raw, true) : null;
    if (is_array($cached) && ($cached['expiresAt'] ?? 0) > time() + $CACHE_BUF) {
        echo json_encode($cached['iceServers']);
        exit;
    }
}

// Fetch fresh credentials from Cloudflare
$ch = curl_init('https://rtc.live.cloudflare.com/v1/turn/keys/' . $KEY_ID . '/credentials/generate-ice-servers');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_HTTPHEADER     => [
        'Authorization: Bearer ' . $SECRET,
        'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS     => json_encode(['ttl' => $TTL]),
    CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_TIMEOUT        => 20,
]);
$body   = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if ($status < 200 || $status >= 300 || !$body) {
    http_response_code(502);
    echo json_encode([]);
    exit;
}

$parsed = json_decode($body, true);
$ice    = $parsed['iceServers'] ?? null;
if (!is_array($ice)) {
    http_response_code(502);
    echo json_encode([]);
    exit;
}

// Cloudflare returns iceServers as an array already; older shape would be a
// single object. Normalize so frontend always gets an array.
$iceServers = isset($ice[0]) ? $ice : [$ice];

@file_put_contents($CACHE_FILE, json_encode([
    'iceServers' => $iceServers,
    'expiresAt'  => time() + $TTL,
]));

echo json_encode($iceServers);
