<?php
/**
 * Simple IP-based Rate Limiter using the database.
 *
 * Usage:
 *   require_once __DIR__ . '/rate-limiter.php';
 *   enforceRateLimit($conn, 'password_reset', 5, 15);
 *   // Allows 5 attempts per IP within 15 minutes
 */

require_once __DIR__ . '/app-settings-store.php';

const RATE_LIMIT_TABLE = 'rate_limits';

function ensureRateLimitTableExists(PDO $conn): void
{
    if (tableExists($conn, RATE_LIMIT_TABLE)) {
        return;
    }

    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `" . RATE_LIMIT_TABLE . "` (
            `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `action_key` VARCHAR(100) NOT NULL,
            `ip_address` VARCHAR(64) NOT NULL,
            `attempted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_rate_limits_lookup` (`action_key`, `ip_address`, `attempted_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );
}

function getClientIpForRateLimit(): string
{
    $remoteAddress = trim((string) ($_SERVER['REMOTE_ADDR'] ?? ''));

    return $remoteAddress !== '' ? $remoteAddress : '0.0.0.0';
}

function cleanupExpiredRateLimitEntries(PDO $conn, string $actionKey, int $windowMinutes): void
{
    $statement = $conn->prepare(
        'DELETE FROM `' . RATE_LIMIT_TABLE . '`
         WHERE `action_key` = :action_key
           AND `attempted_at` < DATE_SUB(UTC_TIMESTAMP(), INTERVAL :window_minutes MINUTE)'
    );
    $statement->execute([
        'action_key' => $actionKey,
        'window_minutes' => $windowMinutes,
    ]);
}

function recordRateLimitAttempt(PDO $conn, string $actionKey, string $ipAddress): void
{
    $statement = $conn->prepare(
        'INSERT INTO `' . RATE_LIMIT_TABLE . '` (`action_key`, `ip_address`)
         VALUES (:action_key, :ip_address)'
    );
    $statement->execute([
        'action_key' => $actionKey,
        'ip_address' => $ipAddress,
    ]);
}

function countRecentAttempts(PDO $conn, string $actionKey, string $ipAddress, int $windowMinutes): int
{
    $statement = $conn->prepare(
        'SELECT COUNT(*)
         FROM `' . RATE_LIMIT_TABLE . '`
         WHERE `action_key` = :action_key
           AND `ip_address` = :ip_address
           AND `attempted_at` >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL :window_minutes MINUTE)'
    );
    $statement->execute([
        'action_key' => $actionKey,
        'ip_address' => $ipAddress,
        'window_minutes' => $windowMinutes,
    ]);

    return (int) $statement->fetchColumn();
}

/**
 * Enforce a rate limit for the given action. Halts with 429 if exceeded.
 *
 * @param PDO    $conn           Database connection.
 * @param string $actionKey      Unique identifier for the action being limited.
 * @param int    $maxAttempts    Maximum number of attempts allowed in the window.
 * @param int    $windowMinutes  Size of the sliding window in minutes.
 */
function enforceRateLimit(PDO $conn, string $actionKey, int $maxAttempts = 5, int $windowMinutes = 15): void
{
    ensureRateLimitTableExists($conn);
    cleanupExpiredRateLimitEntries($conn, $actionKey, $windowMinutes);

    $ipAddress = getClientIpForRateLimit();
    $recentAttempts = countRecentAttempts($conn, $actionKey, $ipAddress, $windowMinutes);

    if ($recentAttempts >= $maxAttempts) {
        http_response_code(429);
        echo json_encode([
            'message' => 'Too many requests. Please try again later.',
        ]);
        exit;
    }

    recordRateLimitAttempt($conn, $actionKey, $ipAddress);
}
