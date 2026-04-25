<?php

const DEFAULT_APP_SETTINGS = [
    'backup_auto_enabled' => 0,
    'backup_frequency' => 'weekly',
    'backup_retention_count' => 30,
    'backup_schedule_time' => '02:00',
    'backup_scope_tables' => 'all',
    'compensatory_limit' => 0,
    'leave_request_limit' => 0,
    'lockout_duration_minutes' => 15,
    'math_captcha_enabled' => 1,
    'max_login_attempts' => 5,
    'pass_slip_limit' => 0,
    'password_expiry_days' => 90,
    'password_max_length' => 64,
    'password_min_category_count' => 3,
    'password_min_length' => 8,
    'password_reset_expiry_minutes' => 15,
    'session_timeout_minutes' => 30,
    'travel_order_limit' => 0,
    'two_factor_enabled' => 1,
];
const APP_SETTINGS_TABLE = 'settings';
const LEGACY_APP_SETTINGS_TABLE = 'app_settings';

function appSettingsTableName(): string
{
    return '`' . APP_SETTINGS_TABLE . '`';
}

function tableExists(PDO $conn, string $tableName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = :table_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => $tableName,
    ]);

    return (bool) $statement->fetchColumn();
}

function ensureAppSettingsTableExists(PDO $conn): void
{
    $settingsTable = appSettingsTableName();

    if (tableExists($conn, APP_SETTINGS_TABLE)) {
        return;
    }

    if (tableExists($conn, LEGACY_APP_SETTINGS_TABLE)) {
        $conn->exec(
            'RENAME TABLE `' . LEGACY_APP_SETTINGS_TABLE . '` TO ' . $settingsTable
        );
        return;
    }

    $conn->exec(
        'CREATE TABLE IF NOT EXISTS ' . $settingsTable . ' (
            `setting_key` VARCHAR(100) NOT NULL,
            `setting_value` TEXT NOT NULL,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`setting_key`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
}

function seedDefaultAppSettings(PDO $conn): void
{
    $settingsTable = appSettingsTableName();
    $statement = $conn->prepare(
        'INSERT INTO ' . $settingsTable . ' (`setting_key`, `setting_value`)
         VALUES (:setting_key, :setting_value)
         ON DUPLICATE KEY UPDATE `setting_key` = `setting_key`'
    );

    foreach (DEFAULT_APP_SETTINGS as $settingKey => $settingValue) {
        $statement->execute([
            'setting_key' => $settingKey,
            'setting_value' => (string) $settingValue,
        ]);
    }
}

function ensureAppSettingRowExists(PDO $conn, string $settingKey, string $defaultValue): void
{
    ensureAppSettingsTableExists($conn);
    $settingsTable = appSettingsTableName();
    $statement = $conn->prepare(
        'INSERT INTO ' . $settingsTable . ' (`setting_key`, `setting_value`)
         VALUES (:setting_key, :setting_value)
         ON DUPLICATE KEY UPDATE `setting_key` = `setting_key`'
    );
    $statement->execute([
        'setting_key' => $settingKey,
        'setting_value' => $defaultValue,
    ]);
}

function fetchAppSettingValue(PDO $conn, string $settingKey, ?string $defaultValue = null): ?string
{
    ensureAppSettingsTableExists($conn);

    if ($defaultValue !== null) {
        ensureAppSettingRowExists($conn, $settingKey, $defaultValue);
    }

    $statement = $conn->prepare(
        'SELECT `setting_value`
         FROM ' . appSettingsTableName() . '
         WHERE `setting_key` = :setting_key
         LIMIT 1'
    );
    $statement->execute([
        'setting_key' => $settingKey,
    ]);

    $value = $statement->fetchColumn();

    return $value === false ? $defaultValue : (string) $value;
}

function saveAppSettingValue(PDO $conn, string $settingKey, string $settingValue): void
{
    ensureAppSettingsTableExists($conn);
    $settingsTable = appSettingsTableName();
    $statement = $conn->prepare(
        'INSERT INTO ' . $settingsTable . ' (`setting_key`, `setting_value`)
         VALUES (:setting_key, :setting_value)
         ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`)'
    );
    $statement->execute([
        'setting_key' => $settingKey,
        'setting_value' => $settingValue,
    ]);
}

function normalizeBooleanAppSettingValue($settingValue, int $fallbackValue): int
{
    if (is_bool($settingValue)) {
        return $settingValue ? 1 : 0;
    }

    $normalizedValue = strtolower(trim((string) $settingValue));

    if (in_array($normalizedValue, ['1', 'true', 'yes', 'on'], true)) {
        return 1;
    }

    if (in_array($normalizedValue, ['0', 'false', 'no', 'off'], true)) {
        return 0;
    }

    return $fallbackValue;
}

function normalizeBackupFrequencyAppSettingValue($settingValue): string
{
    $normalizedValue = strtolower(trim((string) $settingValue));
    $allowedValues = ['daily', 'weekly', 'monthly'];

    return in_array($normalizedValue, $allowedValues, true)
        ? $normalizedValue
        : DEFAULT_APP_SETTINGS['backup_frequency'];
}

function normalizeBackupScheduleTimeAppSettingValue($settingValue): string
{
    $normalizedValue = trim((string) $settingValue);

    if (preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $normalizedValue) === 1) {
        return $normalizedValue;
    }

    return DEFAULT_APP_SETTINGS['backup_schedule_time'];
}

function normalizeBackupScopeTablesAppSettingValue($settingValue): string
{
    $normalizedValue = strtolower(trim((string) $settingValue));

    if ($normalizedValue === '' || $normalizedValue === 'all') {
        return 'all';
    }

    $tableNames = array_values(array_unique(array_filter(
        array_map(
            static fn(string $tableName): string => trim($tableName),
            explode(',', (string) $settingValue)
        ),
        static fn(string $tableName): bool => preg_match('/^[A-Za-z0-9_]+$/', $tableName) === 1
    )));

    return $tableNames === [] ? 'all' : implode(',', $tableNames);
}

function normalizeAppSettingValue(string $settingKey, $settingValue)
{
    if (in_array($settingKey, ['backup_auto_enabled', 'math_captcha_enabled', 'two_factor_enabled'], true)) {
        return normalizeBooleanAppSettingValue(
            $settingValue,
            DEFAULT_APP_SETTINGS[$settingKey]
        );
    }

    if ($settingKey === 'backup_frequency') {
        return normalizeBackupFrequencyAppSettingValue($settingValue);
    }

    if ($settingKey === 'backup_schedule_time') {
        return normalizeBackupScheduleTimeAppSettingValue($settingValue);
    }

    if ($settingKey === 'backup_scope_tables') {
        return normalizeBackupScopeTablesAppSettingValue($settingValue);
    }

    $numericValue = filter_var($settingValue, FILTER_VALIDATE_INT);

    if ($numericValue === false) {
        return DEFAULT_APP_SETTINGS[$settingKey];
    }

    return match ($settingKey) {
        'backup_retention_count' => max(0, min(365, $numericValue)),
        'compensatory_limit',
        'leave_request_limit',
        'pass_slip_limit',
        'travel_order_limit' => max(0, min(99999, $numericValue)),
        'password_expiry_days' => max(0, min(3650, $numericValue)),
        'password_max_length' => max(6, min(256, $numericValue)),
        'password_min_length' => max(8, min(128, $numericValue)),
        'password_min_category_count' => max(1, min(4, $numericValue)),
        'session_timeout_minutes' => max(1, min(1440, $numericValue)),
        'max_login_attempts' => max(1, min(20, $numericValue)),
        'lockout_duration_minutes' => max(1, min(1440, $numericValue)),
        'password_reset_expiry_minutes' => max(5, min(120, $numericValue)),
        default => $numericValue,
    };
}

function fetchAppSettings(PDO $conn): array
{
    ensureAppSettingsTableExists($conn);
    seedDefaultAppSettings($conn);
    $settingsTable = appSettingsTableName();

    $statement = $conn->query(
        'SELECT `setting_key`, `setting_value`
         FROM ' . $settingsTable
    );
    $settings = DEFAULT_APP_SETTINGS;

    foreach ($statement->fetchAll() as $row) {
        $settingKey = (string) ($row['setting_key'] ?? '');

        if (!array_key_exists($settingKey, DEFAULT_APP_SETTINGS)) {
            continue;
        }

        $settings[$settingKey] = normalizeAppSettingValue(
            $settingKey,
            $row['setting_value'] ?? DEFAULT_APP_SETTINGS[$settingKey]
        );
    }

    return $settings;
}

function saveAppSettings(PDO $conn, array $settings): array
{
    ensureAppSettingsTableExists($conn);
    $settingsTable = appSettingsTableName();

    $statement = $conn->prepare(
        'INSERT INTO ' . $settingsTable . ' (`setting_key`, `setting_value`)
         VALUES (:setting_key, :setting_value)
         ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`)'
    );

    foreach ($settings as $settingKey => $settingValue) {
        if (!array_key_exists($settingKey, DEFAULT_APP_SETTINGS)) {
            continue;
        }

        $normalizedValue = normalizeAppSettingValue($settingKey, $settingValue);
        $statement->execute([
            'setting_key' => $settingKey,
            'setting_value' => (string) $normalizedValue,
        ]);
    }

    return fetchAppSettings($conn);
}
