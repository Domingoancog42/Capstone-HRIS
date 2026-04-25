<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/cors.php';
applyCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        'message' => 'Method not allowed.',
    ]);
    exit;
}

require __DIR__ . '/connection-pdo.php';
require __DIR__ . '/app-settings-store.php';
require_once __DIR__ . '/session-guard.php';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

$sessionUser = getSessionUser() ?? [];
$sessionTimeoutMinutes = (int) (fetchAppSettings($conn)['session_timeout_minutes'] ?? DEFAULT_APP_SETTINGS['session_timeout_minutes']);

respond(200, [
    'sessionUser' => [
        'email' => trim((string) ($sessionUser['email'] ?? '')),
        'id' => (int) ($sessionUser['id'] ?? 0),
        'role' => trim((string) ($sessionUser['role'] ?? '')),
        'sessionTimeoutMinutes' => $sessionTimeoutMinutes,
        'status' => trim((string) ($sessionUser['status'] ?? '')),
        'username' => trim((string) ($sessionUser['username'] ?? '')),
    ],
    'settings' => [
        'session_timeout_minutes' => $sessionTimeoutMinutes,
    ],
]);
