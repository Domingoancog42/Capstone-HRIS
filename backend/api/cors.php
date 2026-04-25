<?php
require_once __DIR__ . '/env-loader.php';

function normalizeCorsOrigin(string $origin): string
{
    return rtrim(trim($origin), '/');
}

function getRequestHostName(): string
{
    $host = trim((string) ($_SERVER['HTTP_HOST'] ?? ''));

    if ($host === '') {
        return '';
    }

    if (preg_match('/^\[(.+)\](?::\d+)?$/', $host, $matches) === 1) {
        return strtolower($matches[1]);
    }

    if (substr_count($host, ':') === 1) {
        [$host] = explode(':', $host, 2);
    }

    return strtolower($host);
}

function getConfiguredCorsOrigins(): array
{
    static $origins = null;

    if ($origins !== null) {
        return $origins;
    }

    $origins = array_values(array_filter(array_map(
        static fn (string $origin): string => normalizeCorsOrigin($origin),
        explode(',', env('CORS_ALLOWED_ORIGINS', ''))
    )));

    return $origins;
}

function isAllowedCorsOrigin(string $origin): bool
{
    $normalizedOrigin = normalizeCorsOrigin($origin);

    if ($normalizedOrigin === '') {
        return false;
    }

    if (in_array($normalizedOrigin, getConfiguredCorsOrigins(), true)) {
        return true;
    }

    $originParts = parse_url($normalizedOrigin);

    if (!is_array($originParts)) {
        return false;
    }

    $originHost = strtolower((string) ($originParts['host'] ?? ''));
    $originScheme = strtolower((string) ($originParts['scheme'] ?? ''));

    if ($originHost === '' || !in_array($originScheme, ['http', 'https'], true)) {
        return false;
    }

    $allowedHosts = array_filter(array_unique([
        'localhost',
        '127.0.0.1',
        '::1',
        getRequestHostName(),
    ]));

    return in_array($originHost, $allowedHosts, true);
}

function applyCorsHeaders(): void
{
    $origin = normalizeCorsOrigin((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));

    if ($origin === '' || !isAllowedCorsOrigin($origin)) {
        return;
    }

    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}
