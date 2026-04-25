<?php

require_once __DIR__ . '/app-settings-store.php';

const LEGACY_USER_SECURITY_STATE_TABLE = 'user_security_state';
const USER_SECURITY_STATE_SETTING_KEY = 'security_runtime_state';
const USER_PASSWORD_METADATA_TABLE = 'user_password_metadata';

function ensureUserPasswordMetadataTableExists(PDO $conn): void
{
    if (tableExists($conn, USER_PASSWORD_METADATA_TABLE)) {
        return;
    }

    $conn->exec(
        'CREATE TABLE IF NOT EXISTS `' . USER_PASSWORD_METADATA_TABLE . '` (
            `user_id` INT UNSIGNED NOT NULL,
            `password_updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`user_id`),
            CONSTRAINT `fk_user_password_metadata_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
}

function touchUserPasswordUpdatedAt(PDO $conn, int $userId, ?string $passwordUpdatedAt = null): void
{
    ensureUserPasswordMetadataTableExists($conn);

    $timestamp = trim((string) $passwordUpdatedAt);

    if ($timestamp === '' || strtotime($timestamp) === false) {
        $timestamp = gmdate('Y-m-d H:i:s');
    }

    $statement = $conn->prepare(
        'INSERT INTO `' . USER_PASSWORD_METADATA_TABLE . '` (`user_id`, `password_updated_at`)
         VALUES (:user_id, :password_updated_at)
         ON DUPLICATE KEY UPDATE `password_updated_at` = VALUES(`password_updated_at`)'
    );
    $statement->execute([
        'password_updated_at' => $timestamp,
        'user_id' => $userId,
    ]);
}

function fetchUserPasswordUpdatedAt(PDO $conn, int $userId, ?string $fallbackTimestamp = null): ?string
{
    ensureUserPasswordMetadataTableExists($conn);

    $statement = $conn->prepare(
        'SELECT `password_updated_at`
         FROM `' . USER_PASSWORD_METADATA_TABLE . '`
         WHERE `user_id` = :user_id
         LIMIT 1'
    );
    $statement->execute([
        'user_id' => $userId,
    ]);

    $passwordUpdatedAt = $statement->fetchColumn();

    if (is_string($passwordUpdatedAt) && $passwordUpdatedAt !== '') {
        return $passwordUpdatedAt;
    }

    return $fallbackTimestamp;
}

function isUserPasswordExpired(
    PDO $conn,
    int $userId,
    int $passwordExpiryDays,
    ?string $fallbackTimestamp = null
): bool {
    if ($passwordExpiryDays <= 0) {
        return false;
    }

    $passwordUpdatedAt = fetchUserPasswordUpdatedAt($conn, $userId, $fallbackTimestamp);

    if (!$passwordUpdatedAt) {
        return false;
    }

    $passwordUpdatedAtTimestamp = strtotime($passwordUpdatedAt);

    if ($passwordUpdatedAtTimestamp === false) {
        return false;
    }

    return $passwordUpdatedAtTimestamp <= (time() - ($passwordExpiryDays * 86400));
}

function getUserPasswordExpiryState(
    PDO $conn,
    int $userId,
    int $passwordExpiryDays,
    ?string $fallbackTimestamp = null
): array {
    $expiryState = [
        'enabled' => $passwordExpiryDays > 0,
        'expired' => false,
        'expiresAt' => null,
        'expiresInDays' => null,
        'passwordUpdatedAt' => null,
    ];

    if ($passwordExpiryDays <= 0) {
        return $expiryState;
    }

    $passwordUpdatedAt = fetchUserPasswordUpdatedAt($conn, $userId, $fallbackTimestamp);

    if (!$passwordUpdatedAt) {
        return $expiryState;
    }

    $passwordUpdatedAtTimestamp = strtotime($passwordUpdatedAt);

    if ($passwordUpdatedAtTimestamp === false) {
        return $expiryState;
    }

    $passwordExpiryTimestamp = $passwordUpdatedAtTimestamp + ($passwordExpiryDays * 86400);
    $remainingSeconds = $passwordExpiryTimestamp - time();

    $expiryState['expiresAt'] = gmdate(DATE_ATOM, $passwordExpiryTimestamp);
    $expiryState['passwordUpdatedAt'] = gmdate(DATE_ATOM, $passwordUpdatedAtTimestamp);

    if ($remainingSeconds <= 0) {
        $expiryState['expired'] = true;
        $expiryState['expiresInDays'] = 0;
        return $expiryState;
    }

    $expiryState['expiresInDays'] = (int) ceil($remainingSeconds / 86400);

    return $expiryState;
}

function normalizeUserSecurityStateMap($rawState): array
{
    if (is_string($rawState)) {
        $rawState = json_decode($rawState, true);
    }

    if (!is_array($rawState)) {
        return [];
    }

    $normalizedState = [];

    foreach ($rawState as $userId => $state) {
        $normalizedUserId = filter_var($userId, FILTER_VALIDATE_INT);

        if ($normalizedUserId === false || $normalizedUserId < 1 || !is_array($state)) {
            continue;
        }

        $failedAttempts = max(0, (int) ($state['failed_attempts'] ?? 0));
        $lockedUntil = trim((string) ($state['locked_until'] ?? ''));
        $lastFailedAt = trim((string) ($state['last_failed_at'] ?? ''));

        if ($lockedUntil !== '' && strtotime($lockedUntil) === false) {
            $lockedUntil = '';
        }

        if ($lastFailedAt !== '' && strtotime($lastFailedAt) === false) {
            $lastFailedAt = '';
        }

        if ($failedAttempts === 0 && $lockedUntil === '' && $lastFailedAt === '') {
            continue;
        }

        $normalizedState[(string) $normalizedUserId] = [
            'failed_attempts' => $failedAttempts,
            'locked_until' => $lockedUntil !== '' ? $lockedUntil : null,
            'last_failed_at' => $lastFailedAt !== '' ? $lastFailedAt : null,
        ];
    }

    return $normalizedState;
}

function encodeUserSecurityStateMap(array $stateMap): string
{
    $normalizedState = normalizeUserSecurityStateMap($stateMap);

    if ($normalizedState === []) {
        return '{}';
    }

    $encodedState = json_encode($normalizedState);

    return is_string($encodedState) ? $encodedState : '{}';
}

function migrateLegacyUserSecurityStateTable(PDO $conn): void
{
    if (!tableExists($conn, LEGACY_USER_SECURITY_STATE_TABLE)) {
        return;
    }

    ensureAppSettingsTableExists($conn);

    $legacyRows = $conn->query(
        'SELECT `user_id`, `failed_attempts`, `locked_until`, `last_failed_at`
         FROM `' . LEGACY_USER_SECURITY_STATE_TABLE . '`'
    )->fetchAll();
    $legacyState = [];

    foreach ($legacyRows as $row) {
        $legacyState[(string) ((int) $row['user_id'])] = [
            'failed_attempts' => (int) ($row['failed_attempts'] ?? 0),
            'locked_until' => $row['locked_until'] ?? null,
            'last_failed_at' => $row['last_failed_at'] ?? null,
        ];
    }

    $startedTransaction = false;
    $shouldDropLegacyTable = !$conn->inTransaction();

    if (!$conn->inTransaction()) {
        $conn->beginTransaction();
        $startedTransaction = true;
    }

    try {
        ensureAppSettingRowExists($conn, USER_SECURITY_STATE_SETTING_KEY, '{}');

        $statement = $conn->prepare(
            'SELECT `setting_value`
             FROM ' . appSettingsTableName() . '
             WHERE `setting_key` = :setting_key
             LIMIT 1
             FOR UPDATE'
        );
        $statement->execute([
            'setting_key' => USER_SECURITY_STATE_SETTING_KEY,
        ]);

        $currentState = normalizeUserSecurityStateMap($statement->fetchColumn());
        $mergedState = array_replace($currentState, normalizeUserSecurityStateMap($legacyState));

        saveAppSettingValue($conn, USER_SECURITY_STATE_SETTING_KEY, encodeUserSecurityStateMap($mergedState));

        if ($startedTransaction && $conn->inTransaction()) {
            $conn->commit();
        }

        if ($shouldDropLegacyTable) {
            $conn->exec('DROP TABLE IF EXISTS `' . LEGACY_USER_SECURITY_STATE_TABLE . '`');
        }
    } catch (Throwable $throwable) {
        if ($startedTransaction && $conn->inTransaction()) {
            $conn->rollBack();
        }

        throw $throwable;
    }
}

function fetchAllUserSecurityState(PDO $conn): array
{
    migrateLegacyUserSecurityStateTable($conn);

    return normalizeUserSecurityStateMap(
        fetchAppSettingValue($conn, USER_SECURITY_STATE_SETTING_KEY, '{}')
    );
}

function lockUserSecurityStateMap(PDO $conn): array
{
    migrateLegacyUserSecurityStateTable($conn);

    $startedTransaction = false;

    if (!$conn->inTransaction()) {
        $conn->beginTransaction();
        $startedTransaction = true;
    }

    try {
        ensureAppSettingRowExists($conn, USER_SECURITY_STATE_SETTING_KEY, '{}');

        $statement = $conn->prepare(
            'SELECT `setting_value`
             FROM ' . appSettingsTableName() . '
             WHERE `setting_key` = :setting_key
             LIMIT 1
             FOR UPDATE'
        );
        $statement->execute([
            'setting_key' => USER_SECURITY_STATE_SETTING_KEY,
        ]);

        return [
            'started_transaction' => $startedTransaction,
            'state_map' => normalizeUserSecurityStateMap($statement->fetchColumn()),
        ];
    } catch (Throwable $throwable) {
        if ($startedTransaction && $conn->inTransaction()) {
            $conn->rollBack();
        }

        throw $throwable;
    }
}

function persistUserSecurityStateMap(PDO $conn, array $stateMap, bool $startedTransaction): void
{
    try {
        saveAppSettingValue($conn, USER_SECURITY_STATE_SETTING_KEY, encodeUserSecurityStateMap($stateMap));

        if ($startedTransaction && $conn->inTransaction()) {
            $conn->commit();
        }
    } catch (Throwable $throwable) {
        if ($startedTransaction && $conn->inTransaction()) {
            $conn->rollBack();
        }

        throw $throwable;
    }
}

function fetchUserSecurityState(PDO $conn, int $userId): ?array
{
    $stateMap = fetchAllUserSecurityState($conn);
    $state = $stateMap[(string) $userId] ?? null;

    return is_array($state) ? $state : null;
}

function clearUserSecurityState(PDO $conn, int $userId): void
{
    $lockedState = lockUserSecurityStateMap($conn);
    $stateMap = $lockedState['state_map'];
    unset($stateMap[(string) $userId]);

    persistUserSecurityStateMap($conn, $stateMap, $lockedState['started_transaction']);
}

function fetchLockedUserSecurityState(PDO $conn): array
{
    $stateMap = fetchAllUserSecurityState($conn);
    $lockedUsers = [];

    foreach ($stateMap as $userId => $state) {
        $lockedUntil = trim((string) ($state['locked_until'] ?? ''));

        if ($lockedUntil === '') {
            continue;
        }

        $lockedUntilTimestamp = strtotime($lockedUntil);

        if ($lockedUntilTimestamp !== false && $lockedUntilTimestamp > time()) {
            $lockedUsers[(string) $userId] = $state;
            continue;
        }

        if ((int) ($state['failed_attempts'] ?? 0) === 0) {
            clearUserSecurityState($conn, (int) $userId);
        }
    }

    return $lockedUsers;
}

function registerFailedLoginAttempt(
    PDO $conn,
    int $userId,
    int $maxLoginAttempts,
    int $lockoutDurationMinutes
): array {
    $lockedState = lockUserSecurityStateMap($conn);
    $stateMap = $lockedState['state_map'];
    $currentState = $stateMap[(string) $userId] ?? [];
    $failedAttempts = (int) ($currentState['failed_attempts'] ?? 0) + 1;
    $lockedUntil = null;

    if ($failedAttempts >= $maxLoginAttempts) {
        $lockedUntil = gmdate('Y-m-d H:i:s', time() + ($lockoutDurationMinutes * 60));
        $failedAttempts = 0;
    }

    $stateMap[(string) $userId] = [
        'failed_attempts' => $failedAttempts,
        'locked_until' => $lockedUntil,
        'last_failed_at' => gmdate('Y-m-d H:i:s'),
    ];

    persistUserSecurityStateMap($conn, $stateMap, $lockedState['started_transaction']);

    return [
        'failed_attempts' => $failedAttempts,
        'is_locked' => $lockedUntil !== null,
        'locked_until' => $lockedUntil,
    ];
}

function isUserTemporarilyLocked(PDO $conn, int $userId): bool
{
    $state = fetchUserSecurityState($conn, $userId);

    if (!$state || empty($state['locked_until'])) {
        return false;
    }

    if (strtotime((string) $state['locked_until']) > time()) {
        return true;
    }

    if ((int) ($state['failed_attempts'] ?? 0) === 0) {
        clearUserSecurityState($conn, $userId);
    }

    return false;
}
