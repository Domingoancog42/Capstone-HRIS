<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type, X-HRIS-Actor-Id, X-HRIS-Actor-Name, X-HRIS-Actor-Role');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/cors.php';
applyCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require __DIR__ . '/connection-pdo.php';
require __DIR__ . '/app-settings-store.php';
require __DIR__ . '/audit-log-helper.php';
require __DIR__ . '/auth-security-helper.php';
require_once __DIR__ . '/session-guard.php';
requireRole(['Admin']);

const AUTH_SETTINGS_KEYS = [
    'lockout_duration_minutes',
    'max_login_attempts',
    'password_expiry_days',
    'password_max_length',
    'session_timeout_minutes',
];

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function parseJsonPayload(): array
{
    $payload = json_decode(file_get_contents('php://input'), true);

    return is_array($payload) ? $payload : [];
}

function getRequestedAction(): string
{
    return trim((string) ($_GET['action'] ?? ''));
}

function usersTableHasLegacyNameColumn(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'name'");
    return (bool) $statement->fetch();
}

function extractAuthSettings(array $settings): array
{
    $authSettings = [];

    foreach (AUTH_SETTINGS_KEYS as $settingKey) {
        if (!array_key_exists($settingKey, $settings)) {
            continue;
        }

        $authSettings[$settingKey] = $settings[$settingKey];
    }

    return $authSettings;
}

function fetchLockedAccounts(PDO $conn): array
{
    $lockedStateMap = fetchLockedUserSecurityState($conn);

    if ($lockedStateMap === []) {
        return [];
    }

    $userIds = array_map('intval', array_keys($lockedStateMap));
    $hasLegacyNameColumn = usersTableHasLegacyNameColumn($conn);
    $usernameSelect = $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`users`.`username`, ''), `users`.`name`, '') AS `username`"
        : "COALESCE(`users`.`username`, '') AS `username`";
    $placeholders = [];
    $params = [];

    foreach ($userIds as $index => $userId) {
        $parameterName = 'user_id_' . $index;
        $placeholders[] = ':' . $parameterName;
        $params[$parameterName] = $userId;
    }

    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            {$usernameSelect},
            COALESCE(`users`.`email`, '') AS `email`,
            COALESCE(`roles`.`name`, '') AS `role`,
            COALESCE(`status_lookup`.`name`, '') AS `status`
         FROM `users`
         LEFT JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         LEFT JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`id` IN (" . implode(', ', $placeholders) . ')'
    );
    $statement->execute($params);

    $usersById = [];

    foreach ($statement->fetchAll() as $row) {
        $usersById[(string) ((int) $row['id'])] = [
            'email' => (string) ($row['email'] ?? ''),
            'id' => (int) $row['id'],
            'role' => (string) ($row['role'] ?? ''),
            'status' => (string) ($row['status'] ?? ''),
            'username' => (string) ($row['username'] ?? ''),
        ];
    }

    $lockedAccounts = [];

    foreach ($userIds as $userId) {
        $userKey = (string) $userId;

        if (!isset($usersById[$userKey])) {
            clearUserSecurityState($conn, $userId);
            continue;
        }

        $lockState = $lockedStateMap[$userKey];
        $lockedUntil = (string) ($lockState['locked_until'] ?? '');
        $lastFailedAt = (string) ($lockState['last_failed_at'] ?? '');
        $lockedUntilTimestamp = strtotime($lockedUntil);
        $lastFailedAtTimestamp = strtotime($lastFailedAt);

        $lockedAccounts[] = [
            ...$usersById[$userKey],
            'last_failed_at' => $lastFailedAt !== '' ? $lastFailedAt : null,
            'last_failed_at_iso' => $lastFailedAtTimestamp === false
                ? null
                : gmdate(DATE_ATOM, $lastFailedAtTimestamp),
            'locked_until' => $lockedUntil !== '' ? $lockedUntil : null,
            'locked_until_iso' => $lockedUntilTimestamp === false
                ? null
                : gmdate(DATE_ATOM, $lockedUntilTimestamp),
        ];
    }

    usort($lockedAccounts, static function (array $left, array $right): int {
        return strcmp((string) ($left['locked_until'] ?? ''), (string) ($right['locked_until'] ?? ''));
    });

    return $lockedAccounts;
}

function fetchLockedAccountById(PDO $conn, int $userId): ?array
{
    foreach (fetchLockedAccounts($conn) as $lockedAccount) {
        if ((int) ($lockedAccount['id'] ?? 0) === $userId) {
            return $lockedAccount;
        }
    }

    return null;
}

try {
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'blockedAccounts' => fetchLockedAccounts($conn),
                'settings' => extractAuthSettings(fetchAppSettings($conn)),
            ]);
            break;

        case 'POST':
            if (getRequestedAction() !== 'unlock') {
                respond(422, [
                    'message' => 'A valid authentication action is required.',
                ]);
            }

            $payload = parseJsonPayload();
            $userId = filter_var($payload['userId'] ?? null, FILTER_VALIDATE_INT);

            if ($userId === false || $userId === null || $userId < 1) {
                respond(422, [
                    'message' => 'A valid locked user id is required.',
                ]);
            }

            $lockedAccount = fetchLockedAccountById($conn, $userId);

            if ($lockedAccount === null) {
                respond(404, [
                    'message' => 'That account is not currently blocked.',
                ]);
            }

            clearUserSecurityState($conn, $userId);

            writeAuditLog(
                $conn,
                'auth',
                'lockout.unlocked',
                'A blocked account was manually unlocked from security settings.',
                'user',
                $userId,
                [
                    'email' => $lockedAccount['email'],
                    'locked_until' => $lockedAccount['locked_until'],
                    'username' => $lockedAccount['username'],
                ]
            );

            respond(200, [
                'message' => 'Blocked account unlocked successfully.',
            ]);
            break;

        case 'PUT':
            $payload = parseJsonPayload();
            $settings = $payload['settings'] ?? $payload;

            if (!is_array($settings) || $settings === []) {
                respond(422, [
                    'message' => 'At least one valid security setting value is required.',
                ]);
            }

            $filteredSettings = extractAuthSettings($settings);

            if ($filteredSettings === []) {
                respond(422, [
                    'message' => 'No supported authentication settings were provided.',
                ]);
            }

            $savedSettings = extractAuthSettings(saveAppSettings($conn, $filteredSettings));

            writeAuditLog(
                $conn,
                'auth',
                'settings.updated',
                'Authentication security settings were updated.',
                'settings',
                'auth',
                [
                    'settings' => $savedSettings,
                ]
            );

            respond(200, [
                'message' => 'Authentication settings updated successfully.',
                'settings' => $savedSettings,
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $throwable) {
    respond(500, [
        'message' => 'Unable to process authentication settings right now.',
    ]);
}
