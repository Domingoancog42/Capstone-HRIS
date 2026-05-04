<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type, X-HRIS-Actor-Id, X-HRIS-Actor-Name, X-HRIS-Actor-Role');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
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
require_once __DIR__ . '/session-guard.php';
requireRole(['Admin']);

const BACKUP_ARCHIVES_TABLE = 'backup_archives';
const BACKUP_FORMAT_JSON = 'json';
const BACKUP_FORMAT_SQL = 'sql';
const INTERNAL_BACKUP_TABLES = ['backup_archives', 'system_backups', 'user_password_metadata'];

const BACKUP_CATEGORY_ORDER = [
    'Access & Settings',
    'Master Data',
    'Requests & Attendance',
    'Finance & Payroll',
    'Performance & Recognition',
    'System Logs',
    'Other Data',
];

const BACKUP_TABLE_METADATA = [
    'roles' => [
        'category' => 'Access & Settings',
        'description' => 'Role names used across dashboard access and approvals.',
        'label' => 'Roles',
    ],
    'role_permissions' => [
        'category' => 'Access & Settings',
        'description' => 'Default module access rules assigned per role.',
        'label' => 'Role Permissions',
    ],
    'user_permissions' => [
        'category' => 'Access & Settings',
        'description' => 'User-specific access overrides layered on top of role templates.',
        'label' => 'User Permission Overrides',
    ],
    'users' => [
        'category' => 'Access & Settings',
        'description' => 'System login accounts and role assignments.',
        'label' => 'Users',
    ],
    'status' => [
        'category' => 'Access & Settings',
        'description' => 'Lookup values used for account status management.',
        'label' => 'Statuses',
    ],
    'settings' => [
        'category' => 'Access & Settings',
        'description' => 'Saved system-wide security and backup preferences.',
        'label' => 'System Settings',
    ],
    'password_reset_codes' => [
        'category' => 'Access & Settings',
        'description' => 'Password reset verification codes awaiting expiry.',
        'label' => 'Password Reset Codes',
    ],
    'employees' => [
        'category' => 'Master Data',
        'description' => 'Primary employee records used across HR workflows.',
        'label' => 'Employees',
    ],
    'divisions' => [
        'category' => 'Master Data',
        'description' => 'Division and office unit definitions.',
        'label' => 'Divisions',
    ],
    'designations' => [
        'category' => 'Master Data',
        'description' => 'Designation and position label records.',
        'label' => 'Designations',
    ],
    'leave_types' => [
        'category' => 'Master Data',
        'description' => 'Configured leave categories available for filing.',
        'label' => 'Leave Types',
    ],
    'leave_balance' => [
        'category' => 'Master Data',
        'description' => 'Employee leave credit balances and usage.',
        'label' => 'Leave Balances',
    ],
    'attendance' => [
        'category' => 'Requests & Attendance',
        'description' => 'Imported or saved attendance data used by DTR workflows.',
        'label' => 'Attendance',
    ],
    'dtr' => [
        'category' => 'Requests & Attendance',
        'description' => 'Daily time record entries and attendance logs.',
        'label' => 'Daily Time Record',
    ],
    'leave_request' => [
        'category' => 'Requests & Attendance',
        'description' => 'Leave filing and approval records.',
        'label' => 'Leave Requests',
    ],
    'travel_orders' => [
        'category' => 'Requests & Attendance',
        'description' => 'Travel order requests and approval states.',
        'label' => 'Travel Orders',
    ],
    'compensatory' => [
        'category' => 'Requests & Attendance',
        'description' => 'Compensatory time off requests and approvals.',
        'label' => 'Compensatory Time Off',
    ],
    'pass_slips' => [
        'category' => 'Requests & Attendance',
        'description' => 'Pass slip requests and review history.',
        'label' => 'Pass Slips',
    ],
    'messages' => [
        'category' => 'Requests & Attendance',
        'description' => 'User-to-user conversation records from the Message module.',
        'label' => 'Messages',
    ],
    'payroll' => [
        'category' => 'Finance & Payroll',
        'description' => 'Payroll runs grouped by period and division.',
        'label' => 'Payroll Runs',
    ],
    'payroll_deduction' => [
        'category' => 'Finance & Payroll',
        'description' => 'Payroll detail rows and deduction snapshots.',
        'label' => 'Payroll Deductions',
    ],
    'gsis' => [
        'category' => 'Finance & Payroll',
        'description' => 'GSIS deduction source data.',
        'label' => 'GSIS Deductions',
    ],
    'phic' => [
        'category' => 'Finance & Payroll',
        'description' => 'PHIC deduction source data.',
        'label' => 'PHIC Deductions',
    ],
    'hdmf' => [
        'category' => 'Finance & Payroll',
        'description' => 'HDMF deduction source data.',
        'label' => 'HDMF Deductions',
    ],
    'other_deduction' => [
        'category' => 'Finance & Payroll',
        'description' => 'Other deduction source data used by payroll.',
        'label' => 'Other Deductions',
    ],
    'tax' => [
        'category' => 'Finance & Payroll',
        'description' => 'Tax deduction source data.',
        'label' => 'Tax Deductions',
    ],
    'loans' => [
        'category' => 'Finance & Payroll',
        'description' => 'Loan master records and balances.',
        'label' => 'Loans',
    ],
    'loan_payments' => [
        'category' => 'Finance & Payroll',
        'description' => 'Loan payment and deduction history.',
        'label' => 'Loan Payments',
    ],
    'opcr_records' => [
        'category' => 'Performance & Recognition',
        'description' => 'Office Performance Commitment Review master records.',
        'label' => 'OPCR Records',
    ],
    'opcr_items' => [
        'category' => 'Performance & Recognition',
        'description' => 'OPCR line items and quarterly measures.',
        'label' => 'OPCR Items',
    ],
    'ipcr_records' => [
        'category' => 'Performance & Recognition',
        'description' => 'Individual Performance Commitment Review master records.',
        'label' => 'IPCR Records',
    ],
    'ipcr_items' => [
        'category' => 'Performance & Recognition',
        'description' => 'IPCR line items and rating measures.',
        'label' => 'IPCR Items',
    ],
    'certificate_templates' => [
        'category' => 'Performance & Recognition',
        'description' => 'Certificate designer templates.',
        'label' => 'Certificate Templates',
    ],
    'employee_certificates' => [
        'category' => 'Performance & Recognition',
        'description' => 'Generated employee certificate records.',
        'label' => 'Employee Certificates',
    ],
    'rewards' => [
        'category' => 'Performance & Recognition',
        'description' => 'Rewards and recognition records.',
        'label' => 'Rewards',
    ],
    'audit_logs' => [
        'category' => 'System Logs',
        'description' => 'Security, backup, and admin audit trail entries.',
        'label' => 'Audit Logs',
    ],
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

function backupArchiveTableName(): string
{
    return '`' . BACKUP_ARCHIVES_TABLE . '`';
}

function backupArchiveTableExists(PDO $conn): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = :table_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => BACKUP_ARCHIVES_TABLE,
    ]);

    return (bool) $statement->fetchColumn();
}

function backupArchiveColumnExists(PDO $conn, string $columnName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = :table_name
           AND COLUMN_NAME = :column_name
         LIMIT 1'
    );
    $statement->execute([
        'column_name' => $columnName,
        'table_name' => BACKUP_ARCHIVES_TABLE,
    ]);

    return (bool) $statement->fetchColumn();
}

function ensureBackupArchiveColumnExists(PDO $conn, string $columnName, string $definition): void
{
    if (backupArchiveColumnExists($conn, $columnName)) {
        return;
    }

    $conn->exec(
        'ALTER TABLE ' . backupArchiveTableName() . ' ADD COLUMN `' . $columnName . '` ' . $definition
    );
}

function ensureBackupArchiveTableExists(PDO $conn): void
{
    if (!backupArchiveTableExists($conn)) {
        $conn->exec(
            'CREATE TABLE IF NOT EXISTS ' . backupArchiveTableName() . ' (
                `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                `backup_name` VARCHAR(255) NOT NULL,
                `backup_type` VARCHAR(50) NOT NULL DEFAULT \'manual\',
                `backup_format` VARCHAR(20) NOT NULL DEFAULT \'json\',
                `backup_payload` LONGTEXT NOT NULL,
                `file_size_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
                `table_count` INT UNSIGNED NOT NULL DEFAULT 0,
                `record_count` BIGINT UNSIGNED NOT NULL DEFAULT 0,
                `included_tables_json` LONGTEXT DEFAULT NULL,
                `status` VARCHAR(30) NOT NULL DEFAULT \'success\',
                `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (`id`),
                KEY `idx_backup_archives_created_at` (`created_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        return;
    }

    ensureBackupArchiveColumnExists($conn, 'backup_format', 'VARCHAR(20) NOT NULL DEFAULT \'json\' AFTER `backup_type`');
    ensureBackupArchiveColumnExists($conn, 'table_count', 'INT UNSIGNED NOT NULL DEFAULT 0 AFTER `file_size_bytes`');
    ensureBackupArchiveColumnExists($conn, 'record_count', 'BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER `table_count`');
    ensureBackupArchiveColumnExists($conn, 'included_tables_json', 'LONGTEXT DEFAULT NULL AFTER `record_count`');
}

function normalizeStoredBackupType(?string $backupType): string
{
    $normalizedType = strtolower(trim((string) $backupType));

    if (in_array($normalizedType, ['manual', 'imported', 'scheduled'], true)) {
        return $normalizedType;
    }

    return 'manual';
}

function normalizeStoredBackupStatus(?string $status): string
{
    $normalizedStatus = strtolower(trim((string) $status));

    if (in_array($normalizedStatus, ['success', 'failed', 'in_progress'], true)) {
        return $normalizedStatus;
    }

    return 'success';
}

function normalizeStoredBackupFormat(?string $format): string
{
    $normalizedFormat = strtolower(trim((string) $format));

    if (in_array($normalizedFormat, [BACKUP_FORMAT_SQL, BACKUP_FORMAT_JSON], true)) {
        return $normalizedFormat;
    }

    return BACKUP_FORMAT_JSON;
}

function decodeArchivePayload(?string $rawPayload): ?array
{
    $decodedPayload = json_decode((string) $rawPayload, true);
    return is_array($decodedPayload) ? $decodedPayload : null;
}

function normalizeIncludedTables($value): array
{
    $sourceTables = is_array($value) ? $value : [];
    $normalizedTables = [];

    foreach ($sourceTables as $tableName) {
        $normalizedTableName = trim((string) $tableName);

        if ($normalizedTableName === '' || preg_match('/^[A-Za-z0-9_]+$/', $normalizedTableName) !== 1) {
            continue;
        }

        $normalizedTables[$normalizedTableName] = $normalizedTableName;
    }

    return array_values($normalizedTables);
}

function filterInternalIncludedTables(array $tables): array
{
    return array_values(array_filter(
        normalizeIncludedTables($tables),
        static fn(string $tableName): bool => !isInternalBackupTable($tableName)
    ));
}

function normalizeArchiveRow(array $row, bool $includePayload = false): array
{
    $includedTables = filterInternalIncludedTables(
        json_decode((string) ($row['included_tables_json'] ?? '[]'), true)
    );
    $archive = [
        'backup_format' => normalizeStoredBackupFormat($row['backup_format'] ?? null),
        'backup_name' => trim((string) ($row['backup_name'] ?? '')) ?: 'Backup',
        'backup_type' => normalizeStoredBackupType($row['backup_type'] ?? null),
        'created_at' => $row['created_at'] ?? null,
        'file_size_bytes' => (int) ($row['file_size_bytes'] ?? 0),
        'id' => (int) ($row['id'] ?? 0),
        'included_tables' => $includedTables,
        'record_count' => (int) ($row['record_count'] ?? 0),
        'status' => normalizeStoredBackupStatus($row['status'] ?? null),
        'table_count' => $includedTables !== []
            ? count($includedTables)
            : (int) ($row['table_count'] ?? 0),
    ];

    if ($includePayload) {
        $payload = decodeArchivePayload($row['backup_payload'] ?? null);
        $archive['backup'] = $payload;

        if ($payload !== null) {
            if ($archive['backup_format'] === BACKUP_FORMAT_JSON && isset($payload['format'])) {
                $archive['backup_format'] = normalizeStoredBackupFormat($payload['format']);
            }

            if ($archive['included_tables'] === []) {
                $archive['included_tables'] = filterInternalIncludedTables($payload['tables'] ?? []);
            }

            if ($archive['included_tables'] !== []) {
                $archive['table_count'] = count($archive['included_tables']);
            } elseif ($archive['table_count'] === 0) {
                $archive['table_count'] = (int) ($payload['table_count'] ?? 0);
            }

            if ($archive['record_count'] === 0) {
                $archive['record_count'] = (int) ($payload['record_count'] ?? 0);
            }
        }
    }

    return $archive;
}

function fetchBackupArchiveById(PDO $conn, int $archiveId, bool $includePayload = false): ?array
{
    ensureBackupArchiveTableExists($conn);

    $columns = '`id`, `backup_name`, `backup_type`, `backup_format`, `file_size_bytes`, `table_count`, `record_count`, `included_tables_json`, `status`, `created_at`';

    if ($includePayload) {
        $columns .= ', `backup_payload`';
    }

    $statement = $conn->prepare(
        'SELECT ' . $columns . '
         FROM ' . backupArchiveTableName() . '
         WHERE `id` = :archive_id
         LIMIT 1'
    );
    $statement->execute([
        'archive_id' => $archiveId,
    ]);

    $row = $statement->fetch();

    return $row ? normalizeArchiveRow($row, $includePayload) : null;
}

function fetchStoredBackupHistory(PDO $conn, int $limit = 25): array
{
    ensureBackupArchiveTableExists($conn);
    $statement = $conn->prepare(
        'SELECT `id`, `backup_name`, `backup_type`, `backup_format`, `file_size_bytes`, `table_count`, `record_count`, `included_tables_json`, `status`, `created_at`
         FROM ' . backupArchiveTableName() . '
         ORDER BY `created_at` DESC, `id` DESC
         LIMIT :row_limit'
    );
    $statement->bindValue(':row_limit', $limit, PDO::PARAM_INT);
    $statement->execute();

    return array_map(
        static fn(array $row): array => normalizeArchiveRow($row),
        $statement->fetchAll()
    );
}

function storeBackupArchive(
    PDO $conn,
    string $backupName,
    string $backupType,
    array $backup,
    string $status = 'success'
): array {
    ensureBackupArchiveTableExists($conn);

    $encodedBackup = json_encode($backup);

    if ($encodedBackup === false) {
        throw new RuntimeException('Unable to encode backup archive payload.');
    }

    $includedTables = filterInternalIncludedTables($backup['tables'] ?? []);
    $backupFormat = normalizeStoredBackupFormat($backup['format'] ?? null);
    $fileContents = $backupFormat === BACKUP_FORMAT_SQL
        ? (string) ($backup['sql'] ?? '')
        : $encodedBackup;

    $statement = $conn->prepare(
        'INSERT INTO ' . backupArchiveTableName() . '
            (`backup_name`, `backup_type`, `backup_format`, `backup_payload`, `file_size_bytes`, `table_count`, `record_count`, `included_tables_json`, `status`)
         VALUES
            (:backup_name, :backup_type, :backup_format, :backup_payload, :file_size_bytes, :table_count, :record_count, :included_tables_json, :status)'
    );
    $statement->execute([
        'backup_format' => $backupFormat,
        'backup_name' => $backupName,
        'backup_payload' => $encodedBackup,
        'backup_type' => normalizeStoredBackupType($backupType),
        'file_size_bytes' => strlen($fileContents),
        'included_tables_json' => json_encode($includedTables),
        'record_count' => (int) ($backup['record_count'] ?? 0),
        'status' => normalizeStoredBackupStatus($status),
        'table_count' => (int) ($backup['table_count'] ?? count($includedTables)),
    ]);

    return fetchBackupArchiveById($conn, (int) $conn->lastInsertId()) ?? [
        'backup_format' => $backupFormat,
        'backup_name' => $backupName,
        'backup_type' => normalizeStoredBackupType($backupType),
        'created_at' => null,
        'file_size_bytes' => strlen($fileContents),
        'id' => 0,
        'included_tables' => $includedTables,
        'record_count' => (int) ($backup['record_count'] ?? 0),
        'status' => normalizeStoredBackupStatus($status),
        'table_count' => (int) ($backup['table_count'] ?? count($includedTables)),
    ];
}

function deleteBackupArchive(PDO $conn, int $archiveId): ?array
{
    $archive = fetchBackupArchiveById($conn, $archiveId);

    if ($archive === null) {
        return null;
    }

    $statement = $conn->prepare(
        'DELETE FROM ' . backupArchiveTableName() . '
         WHERE `id` = :archive_id
         LIMIT 1'
    );
    $statement->execute([
        'archive_id' => $archiveId,
    ]);

    return $archive;
}

function applyBackupRetentionPolicy(PDO $conn): void
{
    $retentionCount = (int) normalizeAppSettingValue(
        'backup_retention_count',
        fetchAppSettingValue(
            $conn,
            'backup_retention_count',
            (string) DEFAULT_APP_SETTINGS['backup_retention_count']
        )
    );

    if ($retentionCount <= 0) {
        return;
    }

    ensureBackupArchiveTableExists($conn);
    $statement = $conn->prepare(
        'DELETE FROM ' . backupArchiveTableName() . '
         WHERE `id` NOT IN (
             SELECT `id`
             FROM (
                 SELECT `id`
                 FROM ' . backupArchiveTableName() . '
                 ORDER BY `created_at` DESC, `id` DESC
                 LIMIT :retention_count
             ) AS `retained_archives`
         )'
    );
    $statement->bindValue(':retention_count', $retentionCount, PDO::PARAM_INT);
    $statement->execute();
}

function legacySystemBackupsTableExists(PDO $conn): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = :table_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => 'system_backups',
    ]);

    return (bool) $statement->fetchColumn();
}

function dropLegacySystemBackupsTable(PDO $conn): void
{
    if (!legacySystemBackupsTableExists($conn)) {
        return;
    }

    ensureAuditLogsTableExists($conn);

    $rows = $conn->query(
        'SELECT `id`, `action_type`, `backup_name`, `table_count`, `record_count`, `performed_by`, `performed_role`, `created_at`
         FROM `system_backups`
         ORDER BY `created_at` ASC, `id` ASC'
    )->fetchAll();
    $lookupStatement = $conn->prepare(
        'SELECT 1
         FROM `audit_logs`
         WHERE `category` = :category
           AND `action` = :action
           AND `entity_type` = :entity_type
           AND `entity_id` = :entity_id
           AND `created_at` = :created_at
         LIMIT 1'
    );
    $insertStatement = $conn->prepare(
        'INSERT INTO `audit_logs`
            (`actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`)
         VALUES
            (NULL, :actor_name, :actor_role, :category, :action, :entity_type, :entity_id, :summary, :details_json, NULL, :created_at)'
    );

    foreach ($rows as $row) {
        $actionType = trim((string) ($row['action_type'] ?? ''));
        $action = $actionType === 'restore' ? 'backup.restored' : 'backup.created';
        $summary = $actionType === 'restore'
            ? 'A backup restore was completed.'
            : 'A manual data backup was created.';
        $entityId = trim((string) ($row['backup_name'] ?? '')) ?: 'Backup';
        $createdAt = (string) ($row['created_at'] ?? '');

        $lookupStatement->execute([
            'action' => $action,
            'category' => 'backup',
            'created_at' => $createdAt,
            'entity_id' => $entityId,
            'entity_type' => 'backup',
        ]);

        if ($lookupStatement->fetchColumn()) {
            continue;
        }

        $insertStatement->execute([
            'action' => $action,
            'actor_name' => $row['performed_by'] ?? null,
            'actor_role' => $row['performed_role'] ?? null,
            'category' => 'backup',
            'created_at' => $createdAt,
            'details_json' => json_encode([
                'record_count' => (int) ($row['record_count'] ?? 0),
                'table_count' => (int) ($row['table_count'] ?? 0),
            ]),
            'entity_id' => $entityId,
            'entity_type' => 'backup',
            'summary' => $summary,
        ]);
    }

    $conn->exec('DROP TABLE IF EXISTS `system_backups`');
}

function fetchAllApplicationTables(PDO $conn): array
{
    $statement = $conn->query('SHOW TABLES');
    $tables = [];

    foreach ($statement->fetchAll(PDO::FETCH_NUM) as $row) {
        $tableName = (string) ($row[0] ?? '');

        if ($tableName === '') {
            continue;
        }

        $tables[] = $tableName;
    }

    return $tables;
}

function isInternalBackupTable(string $tableName): bool
{
    return in_array($tableName, INTERNAL_BACKUP_TABLES, true);
}

function fetchCurrentDatabaseName(PDO $conn): string
{
    $databaseName = $conn->query('SELECT DATABASE()')->fetchColumn();
    return trim((string) $databaseName) ?: 'hris';
}

function formatTableLabel(string $tableName): string
{
    if (isset(BACKUP_TABLE_METADATA[$tableName]['label'])) {
        return BACKUP_TABLE_METADATA[$tableName]['label'];
    }

    return ucwords(str_replace('_', ' ', $tableName));
}

function describeTable(string $tableName): string
{
    if (isset(BACKUP_TABLE_METADATA[$tableName]['description'])) {
        return BACKUP_TABLE_METADATA[$tableName]['description'];
    }

    return 'Data stored in the `' . $tableName . '` table.';
}

function categorizeTable(string $tableName): string
{
    if (isset(BACKUP_TABLE_METADATA[$tableName]['category'])) {
        return BACKUP_TABLE_METADATA[$tableName]['category'];
    }

    return 'Other Data';
}

function fetchTableRecordCount(PDO $conn, string $tableName): int
{
    try {
        return (int) $conn->query(
            'SELECT COUNT(*) FROM `' . str_replace('`', '``', $tableName) . '`'
        )->fetchColumn();
    } catch (Throwable $throwable) {
        return 0;
    }
}

function compareBackupTableEntries(array $leftTable, array $rightTable): int
{
    $leftCategoryIndex = array_search($leftTable['category'], BACKUP_CATEGORY_ORDER, true);
    $rightCategoryIndex = array_search($rightTable['category'], BACKUP_CATEGORY_ORDER, true);
    $leftCategoryIndex = $leftCategoryIndex === false ? PHP_INT_MAX : $leftCategoryIndex;
    $rightCategoryIndex = $rightCategoryIndex === false ? PHP_INT_MAX : $rightCategoryIndex;

    if ($leftCategoryIndex !== $rightCategoryIndex) {
        return $leftCategoryIndex <=> $rightCategoryIndex;
    }

    return strcmp($leftTable['label'], $rightTable['label']);
}

function fetchSelectableBackupTables(PDO $conn): array
{
    $tables = array_values(array_filter(
        fetchAllApplicationTables($conn),
        static fn(string $tableName): bool => !isInternalBackupTable($tableName)
    ));
    $selectableTables = array_map(
        static function (string $tableName) use ($conn): array {
            return [
                'category' => categorizeTable($tableName),
                'count' => fetchTableRecordCount($conn, $tableName),
                'description' => describeTable($tableName),
                'label' => formatTableLabel($tableName),
                'table' => $tableName,
            ];
        },
        $tables
    );

    usort($selectableTables, 'compareBackupTableEntries');

    return $selectableTables;
}

function parseRequestedTables($rawTables): array
{
    if (is_array($rawTables)) {
        return normalizeIncludedTables($rawTables);
    }

    $normalizedValue = trim((string) $rawTables);

    if ($normalizedValue === '' || strtolower($normalizedValue) === 'all') {
        return [];
    }

    return normalizeIncludedTables(explode(',', $normalizedValue));
}

function resolveBackupTableScope(array $requestedTables, array $availableTables): array
{
    $availableLookup = [];
    $orderedTables = [];

    foreach ($availableTables as $table) {
        $tableName = (string) ($table['table'] ?? '');

        if ($tableName === '') {
            continue;
        }

        $availableLookup[$tableName] = true;
        $orderedTables[] = $tableName;
    }

    if ($requestedTables === []) {
        return $orderedTables;
    }

    $requestedLookup = array_fill_keys($requestedTables, true);

    return array_values(array_filter(
        $orderedTables,
        static fn(string $tableName): bool => isset($availableLookup[$tableName], $requestedLookup[$tableName])
    ));
}

function sqlLiteral(PDO $conn, $value): string
{
    if ($value === null) {
        return 'NULL';
    }

    if (is_bool($value)) {
        return $value ? '1' : '0';
    }

    if (is_int($value) || is_float($value)) {
        return (string) $value;
    }

    return $conn->quote((string) $value);
}

function buildSqlBackupDescriptor(PDO $conn, array $tableRows, string $databaseName, ?string $createdAt = null): array
{
    $createdAt = $createdAt ?: gmdate('c');
    $tableNames = array_keys($tableRows);
    $recordCount = 0;
    $sqlLines = [
        '-- HRIS SQL data backup',
        '-- Database: ' . $databaseName,
        '-- Created at (UTC): ' . $createdAt,
        '-- Tables: ' . implode(', ', $tableNames),
        '',
        'SET FOREIGN_KEY_CHECKS = 0;',
        '',
    ];

    foreach ($tableRows as $tableName => $rows) {
        $escapedTableName = '`' . str_replace('`', '``', $tableName) . '`';

        $sqlLines[] = '--';
        $sqlLines[] = '-- Table: ' . $tableName;
        $sqlLines[] = '--';
        $sqlLines[] = 'DELETE FROM ' . $escapedTableName . ';';

        if (is_array($rows) && $rows !== []) {
            $columns = array_keys((array) $rows[0]);
            $columnList = implode(
                ', ',
                array_map(
                    static fn(string $columnName): string => '`' . str_replace('`', '``', $columnName) . '`',
                    $columns
                )
            );

            foreach ($rows as $row) {
                if (!is_array($row)) {
                    continue;
                }

                $valueList = implode(
                    ', ',
                    array_map(
                        static fn(string $columnName): string => sqlLiteral($conn, $row[$columnName] ?? null),
                        $columns
                    )
                );
                $sqlLines[] = 'INSERT INTO ' . $escapedTableName . ' (' . $columnList . ') VALUES (' . $valueList . ');';
                $recordCount++;
            }
        }

        $sqlLines[] = '';
    }

    $sqlLines[] = 'SET FOREIGN_KEY_CHECKS = 1;';

    return [
        'created_at' => $createdAt,
        'database' => $databaseName,
        'format' => BACKUP_FORMAT_SQL,
        'record_count' => $recordCount,
        'sql' => implode(PHP_EOL, $sqlLines),
        'table_count' => count($tableNames),
        'tables' => $tableNames,
        'version' => 2,
    ];
}

function exportSqlBackup(PDO $conn, array $requestedTables = []): array
{
    $availableTables = fetchSelectableBackupTables($conn);
    $selectedTables = resolveBackupTableScope($requestedTables, $availableTables);

    if ($selectedTables === []) {
        respond(422, [
            'message' => 'Please select at least one SQL table to back up.',
        ]);
    }

    $tableRows = [];

    foreach ($selectedTables as $tableName) {
        $rows = $conn->query(
            'SELECT * FROM `' . str_replace('`', '``', $tableName) . '`'
        )->fetchAll(PDO::FETCH_ASSOC);
        $tableRows[$tableName] = $rows;
    }

    return buildSqlBackupDescriptor(
        $conn,
        $tableRows,
        fetchCurrentDatabaseName($conn)
    );
}

function buildSqlBackupFromSnapshot(PDO $conn, array $snapshot): array
{
    $tables = $snapshot['tables'] ?? null;

    if (!is_array($tables) || $tables === []) {
        respond(422, [
            'message' => 'The selected backup does not contain restorable table data.',
        ]);
    }

    $normalizedTableRows = [];

    foreach ($tables as $tableName => $rows) {
        if (!is_string($tableName) || $tableName === '' || isInternalBackupTable($tableName)) {
            continue;
        }

        $normalizedTableRows[$tableName] = is_array($rows) ? $rows : [];
    }

    if ($normalizedTableRows === []) {
        respond(422, [
            'message' => 'The selected backup does not contain restorable SQL tables.',
        ]);
    }

    return buildSqlBackupDescriptor(
        $conn,
        $normalizedTableRows,
        trim((string) ($snapshot['database'] ?? fetchCurrentDatabaseName($conn))) ?: fetchCurrentDatabaseName($conn),
        trim((string) ($snapshot['created_at'] ?? '')) ?: gmdate('c')
    );
}

function fetchBackupTableSummary(PDO $conn): array
{
    return fetchSelectableBackupTables($conn);
}

function restoreDatabaseSnapshot(PDO $conn, array $snapshot): array
{
    $tables = $snapshot['tables'] ?? null;

    if (!is_array($tables) || $tables === []) {
        respond(422, [
            'message' => 'The backup file does not contain any restorable tables.',
        ]);
    }

    $restoredTableCount = 0;
    $restoredRecordCount = 0;
    $restoredTables = [];
    $existingTables = array_flip(fetchAllApplicationTables($conn));

    $conn->beginTransaction();

    try {
        $conn->exec('SET FOREIGN_KEY_CHECKS = 0');

        foreach ($tables as $tableName => $rows) {
            if (!isset($existingTables[$tableName]) || isInternalBackupTable($tableName)) {
                continue;
            }

            $conn->exec('DELETE FROM `' . str_replace('`', '``', $tableName) . '`');

            if (!is_array($rows) || $rows === []) {
                $restoredTableCount++;
                $restoredTables[$tableName] = $tableName;
                continue;
            }

            $columns = array_keys((array) $rows[0]);
            $columnList = implode(
                ', ',
                array_map(
                    static fn(string $columnName): string => '`' . str_replace('`', '``', $columnName) . '`',
                    $columns
                )
            );
            $valueList = implode(
                ', ',
                array_map(
                    static fn(string $columnName): string => ':' . $columnName,
                    $columns
                )
            );
            $statement = $conn->prepare(
                'INSERT INTO `' . str_replace('`', '``', $tableName) . '` (' . $columnList . ') VALUES (' . $valueList . ')'
            );

            foreach ($rows as $row) {
                if (!is_array($row)) {
                    continue;
                }

                $statement->execute($row);
                $restoredRecordCount++;
            }

            $restoredTableCount++;
            $restoredTables[$tableName] = $tableName;
        }

        $conn->exec('SET FOREIGN_KEY_CHECKS = 1');
        $conn->commit();
    } catch (Throwable $throwable) {
        if ($conn->inTransaction()) {
            $conn->rollBack();
        }

        try {
            $conn->exec('SET FOREIGN_KEY_CHECKS = 1');
        } catch (Throwable $innerThrowable) {
        }

        throw $throwable;
    }

    return [
        'record_count' => $restoredRecordCount,
        'table_count' => $restoredTableCount,
        'tables' => array_values($restoredTables),
    ];
}

function splitSqlStatements(string $sql): array
{
    $statements = [];
    $buffer = '';
    $length = strlen($sql);
    $inSingleQuote = false;
    $inDoubleQuote = false;
    $inBacktick = false;
    $inLineComment = false;
    $inBlockComment = false;
    $previousCharacter = '';

    for ($index = 0; $index < $length; $index++) {
        $character = $sql[$index];
        $nextCharacter = $index + 1 < $length ? $sql[$index + 1] : '';

        if ($inLineComment) {
            if ($character === "\n") {
                $inLineComment = false;
            }

            continue;
        }

        if ($inBlockComment) {
            if ($character === '*' && $nextCharacter === '/') {
                $inBlockComment = false;
                $index++;
            }

            continue;
        }

        if (!$inSingleQuote && !$inDoubleQuote && !$inBacktick) {
            if ($character === '-' && $nextCharacter === '-') {
                $followingCharacter = $index + 2 < $length ? $sql[$index + 2] : '';

                if ($followingCharacter === '' || ctype_space($followingCharacter)) {
                    $inLineComment = true;
                    $index++;
                    continue;
                }
            }

            if ($character === '#') {
                $inLineComment = true;
                continue;
            }

            if ($character === '/' && $nextCharacter === '*') {
                $inBlockComment = true;
                $index++;
                continue;
            }
        }

        if ($character === '\'' && !$inDoubleQuote && !$inBacktick && $previousCharacter !== '\\') {
            $inSingleQuote = !$inSingleQuote;
        } elseif ($character === '"' && !$inSingleQuote && !$inBacktick && $previousCharacter !== '\\') {
            $inDoubleQuote = !$inDoubleQuote;
        } elseif ($character === '`' && !$inSingleQuote && !$inDoubleQuote) {
            $inBacktick = !$inBacktick;
        }

        if ($character === ';' && !$inSingleQuote && !$inDoubleQuote && !$inBacktick) {
            $trimmedStatement = trim($buffer);

            if ($trimmedStatement !== '') {
                $statements[] = $trimmedStatement;
            }

            $buffer = '';
            $previousCharacter = '';
            continue;
        }

        $buffer .= $character;
        $previousCharacter = $character;
    }

    $trimmedStatement = trim($buffer);

    if ($trimmedStatement !== '') {
        $statements[] = $trimmedStatement;
    }

    return $statements;
}

function extractTableNameFromSqlStatement(string $statement): ?string
{
    if (preg_match('/^(?:DELETE\s+FROM|INSERT\s+INTO)\s+`?([A-Za-z0-9_]+)`?/i', $statement, $matches) !== 1) {
        return null;
    }

    return trim((string) ($matches[1] ?? '')) ?: null;
}

function inspectSqlBackup(string $sql): array
{
    $statements = splitSqlStatements($sql);
    $tables = [];
    $insertStatementCount = 0;

    foreach ($statements as $statement) {
        $normalizedStatement = strtoupper(ltrim($statement));

        if (
            str_starts_with($normalizedStatement, 'SET FOREIGN_KEY_CHECKS') ||
            str_starts_with($normalizedStatement, 'START TRANSACTION') ||
            str_starts_with($normalizedStatement, 'COMMIT') ||
            str_starts_with($normalizedStatement, 'BEGIN')
        ) {
            continue;
        }

        if (
            str_starts_with($normalizedStatement, 'DELETE FROM') ||
            str_starts_with($normalizedStatement, 'INSERT INTO')
        ) {
            $tableName = extractTableNameFromSqlStatement($statement);

            if ($tableName === null) {
                respond(422, [
                    'message' => 'The SQL backup contains an invalid table statement.',
                ]);
            }

            $tables[$tableName] = $tableName;

            if (str_starts_with($normalizedStatement, 'INSERT INTO')) {
                $insertStatementCount++;
            }

            continue;
        }

        respond(422, [
            'message' => 'Only SQL backup files generated from data delete/insert statements are supported.',
        ]);
    }

    if ($tables === []) {
        respond(422, [
            'message' => 'The SQL backup does not contain any restorable table statements.',
        ]);
    }

    return [
        'record_count' => $insertStatementCount,
        'statements' => $statements,
        'table_count' => count($tables),
        'tables' => array_values($tables),
    ];
}

function sanitizeSqlBackupDescriptor(PDO $conn, string $sql): array
{
    $inspection = inspectSqlBackup($sql);
    $filteredStatements = [];
    $filteredTables = [];
    $recordCount = 0;

    foreach ($inspection['statements'] as $statement) {
        $tableName = extractTableNameFromSqlStatement($statement);

        if ($tableName === null || isInternalBackupTable($tableName)) {
            continue;
        }

        $filteredStatements[] = $statement . ';';
        $filteredTables[$tableName] = $tableName;

        if (str_starts_with(strtoupper(ltrim($statement)), 'INSERT INTO')) {
            $recordCount++;
        }
    }

    if ($filteredTables === []) {
        respond(422, [
            'message' => 'The selected backup does not contain any frontend-facing SQL tables.',
        ]);
    }

    return [
        'created_at' => gmdate('c'),
        'database' => fetchCurrentDatabaseName($conn),
        'format' => BACKUP_FORMAT_SQL,
        'record_count' => $recordCount,
        'sql' => implode(PHP_EOL, array_merge(
            ['SET FOREIGN_KEY_CHECKS = 0;'],
            $filteredStatements,
            ['SET FOREIGN_KEY_CHECKS = 1;']
        )),
        'table_count' => count($filteredTables),
        'tables' => array_values($filteredTables),
        'version' => 2,
    ];
}

function restoreSqlBackup(PDO $conn, string $sql): array
{
    $inspection = inspectSqlBackup($sql);
    $existingTables = array_flip(fetchAllApplicationTables($conn));
    $restoredTables = [];

    $conn->beginTransaction();

    try {
        $conn->exec('SET FOREIGN_KEY_CHECKS = 0');

        foreach ($inspection['statements'] as $statement) {
            $normalizedStatement = strtoupper(ltrim($statement));

            if (
                str_starts_with($normalizedStatement, 'SET FOREIGN_KEY_CHECKS') ||
                str_starts_with($normalizedStatement, 'START TRANSACTION') ||
                str_starts_with($normalizedStatement, 'COMMIT') ||
                str_starts_with($normalizedStatement, 'BEGIN')
            ) {
                continue;
            }

            $tableName = extractTableNameFromSqlStatement($statement);

            if ($tableName === null || !isset($existingTables[$tableName]) || isInternalBackupTable($tableName)) {
                respond(422, [
                    'message' => 'The SQL backup references an unavailable or protected table.',
                ]);
            }

            $conn->exec($statement);
            $restoredTables[$tableName] = $tableName;
        }

        $conn->exec('SET FOREIGN_KEY_CHECKS = 1');
        $conn->commit();
    } catch (Throwable $throwable) {
        if ($conn->inTransaction()) {
            $conn->rollBack();
        }

        try {
            $conn->exec('SET FOREIGN_KEY_CHECKS = 1');
        } catch (Throwable $innerThrowable) {
        }

        throw $throwable;
    }

    return [
        'record_count' => (int) ($inspection['record_count'] ?? 0),
        'table_count' => count($restoredTables),
        'tables' => array_values($restoredTables),
    ];
}

function buildSqlBackupDescriptorFromRawSql(PDO $conn, string $sql, ?array $analysis = null): array
{
    $analysis = $analysis ?? inspectSqlBackup($sql);

    return [
        'created_at' => gmdate('c'),
        'database' => fetchCurrentDatabaseName($conn),
        'format' => BACKUP_FORMAT_SQL,
        'record_count' => (int) ($analysis['record_count'] ?? 0),
        'sql' => $sql,
        'table_count' => (int) ($analysis['table_count'] ?? 0),
        'tables' => normalizeIncludedTables($analysis['tables'] ?? []),
        'version' => 2,
    ];
}

function ensureSqlBackupFileName(string $fileName): string
{
    $normalizedName = trim($fileName);

    if ($normalizedName === '') {
        return 'hris-sql-backup.sql';
    }

    $normalizedName = preg_replace('/\.(json|txt)$/i', '', $normalizedName);

    return preg_match('/\.sql$/i', $normalizedName) === 1
        ? $normalizedName
        : $normalizedName . '.sql';
}

function buildBackupFileName(array $selectedTables): string
{
    $timestamp = gmdate('Ymd-His');
    $tableCount = count($selectedTables);

    if ($tableCount === 1) {
        return ensureSqlBackupFileName('hris-' . $selectedTables[0] . '-backup-' . $timestamp);
    }

    return ensureSqlBackupFileName('hris-sql-backup-' . $tableCount . '-tables-' . $timestamp);
}

function resolveArchiveBackupDescriptor(PDO $conn, array $archive): array
{
    $payload = $archive['backup'] ?? null;

    if (!is_array($payload)) {
        respond(422, [
            'message' => 'The selected backup archive is missing its payload.',
        ]);
    }

    $payloadFormat = normalizeStoredBackupFormat($payload['format'] ?? $archive['backup_format'] ?? null);

    if ($payloadFormat === BACKUP_FORMAT_SQL && trim((string) ($payload['sql'] ?? '')) !== '') {
        return sanitizeSqlBackupDescriptor($conn, (string) ($payload['sql'] ?? ''));
    }

    if (isset($payload['tables']) && is_array($payload['tables'])) {
        return buildSqlBackupFromSnapshot($conn, $payload);
    }

    respond(422, [
        'message' => 'The selected backup archive is not supported anymore.',
    ]);
}

function requestArchiveIdFromQuery(): ?int
{
    $archiveId = filter_input(
        INPUT_GET,
        'id',
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    );

    return $archiveId === false ? null : $archiveId;
}

function requestArchiveIdFromPayload(array $payload): ?int
{
    $archiveId = filter_var(
        $payload['archiveId'] ?? null,
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    );

    return $archiveId === false ? null : $archiveId;
}

try {
    ensureAuditLogsTableExists($conn);
    ensureBackupArchiveTableExists($conn);
    dropLegacySystemBackupsTable($conn);
    $action = trim((string) ($_GET['action'] ?? 'summary'));

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if ($action === 'download') {
            $archiveId = requestArchiveIdFromQuery();

            if ($archiveId !== null) {
                $archive = fetchBackupArchiveById($conn, $archiveId, true);

                if ($archive === null) {
                    respond(404, [
                        'message' => 'The requested backup could not be found.',
                    ]);
                }

                $backupDescriptor = resolveArchiveBackupDescriptor($conn, $archive);

                respond(200, [
                    'archive' => $archive,
                    'fileName' => ensureSqlBackupFileName($archive['backup_name']),
                    'format' => BACKUP_FORMAT_SQL,
                    'sql' => $backupDescriptor['sql'],
                ]);
            }

            $requestedTables = parseRequestedTables($_GET['tables'] ?? '');
            $backup = exportSqlBackup($conn, $requestedTables);
            $backupName = buildBackupFileName($backup['tables']);
            $archive = storeBackupArchive($conn, $backupName, 'manual', $backup);
            applyBackupRetentionPolicy($conn);
            writeAuditLog(
                $conn,
                'backup',
                'backup.created',
                'A manual SQL backup was created.',
                'backup',
                $backupName,
                [
                    'backup_format' => BACKUP_FORMAT_SQL,
                    'record_count' => $backup['record_count'],
                    'table_count' => $backup['table_count'],
                    'tables' => $backup['tables'],
                ]
            );

            respond(200, [
                'archive' => $archive,
                'fileName' => $backupName,
                'format' => BACKUP_FORMAT_SQL,
                'sql' => $backup['sql'],
            ]);
        }

        respond(200, [
            'available_tables' => fetchBackupTableSummary($conn),
            'history' => fetchStoredBackupHistory($conn),
            'supported_format' => BACKUP_FORMAT_SQL,
        ]);
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        respond(405, [
            'message' => 'Method not allowed.',
        ]);
    }

    $payload = parseJsonPayload();

    if ($action === 'delete') {
        $archiveId = requestArchiveIdFromPayload($payload);

        if ($archiveId === null) {
            respond(422, [
                'message' => 'A valid backup archive is required.',
            ]);
        }

        $deletedArchive = deleteBackupArchive($conn, $archiveId);

        if ($deletedArchive === null) {
            respond(404, [
                'message' => 'The selected backup could not be found.',
            ]);
        }

        writeAuditLog(
            $conn,
            'backup',
            'backup.deleted',
            'A stored backup was deleted.',
            'backup',
            $deletedArchive['backup_name'],
            [
                'archive_id' => $deletedArchive['id'],
                'backup_format' => $deletedArchive['backup_format'],
                'backup_type' => $deletedArchive['backup_type'],
                'table_count' => $deletedArchive['table_count'],
            ]
        );

        respond(200, [
            'message' => 'Backup deleted successfully.',
        ]);
    }

    if ($action !== 'restore') {
        respond(422, [
            'message' => 'A valid backup action is required.',
        ]);
    }

    $archiveId = requestArchiveIdFromPayload($payload);
    $backupName = ensureSqlBackupFileName(trim((string) ($payload['fileName'] ?? 'Imported backup')));

    if ($archiveId !== null) {
        $archive = fetchBackupArchiveById($conn, $archiveId, true);

        if ($archive === null) {
            respond(404, [
                'message' => 'The selected backup could not be found.',
            ]);
        }

        $backupDescriptor = resolveArchiveBackupDescriptor($conn, $archive);
        $backupName = ensureSqlBackupFileName($archive['backup_name']);
        $restoreResult = trim((string) ($backupDescriptor['format'] ?? '')) === BACKUP_FORMAT_SQL
            ? restoreSqlBackup($conn, (string) ($backupDescriptor['sql'] ?? ''))
            : restoreDatabaseSnapshot($conn, $archive['backup'] ?? []);
    } elseif (isset($payload['sql'])) {
        $sql = trim((string) $payload['sql']);

        if ($sql === '') {
            respond(422, [
                'message' => 'A valid SQL backup payload is required.',
            ]);
        }

        $restoreResult = restoreSqlBackup($conn, $sql);
        $importedBackup = buildSqlBackupDescriptorFromRawSql($conn, $sql, $restoreResult);
        storeBackupArchive($conn, $backupName, 'imported', $importedBackup);
        applyBackupRetentionPolicy($conn);
    } elseif (isset($payload['backup']) && is_array($payload['backup'])) {
        $legacyBackup = $payload['backup'];
        $restoreResult = restoreDatabaseSnapshot($conn, $legacyBackup);
        $importedBackup = buildSqlBackupFromSnapshot($conn, $legacyBackup);
        storeBackupArchive($conn, $backupName, 'imported', $importedBackup);
        applyBackupRetentionPolicy($conn);
    } else {
        respond(422, [
            'message' => 'A valid SQL backup payload is required.',
        ]);
    }

    writeAuditLog(
        $conn,
        'backup',
        'backup.restored',
        'A SQL backup restore was completed.',
        'backup',
        $backupName,
        [
            'backup_format' => BACKUP_FORMAT_SQL,
            'record_count' => $restoreResult['record_count'] ?? 0,
            'table_count' => $restoreResult['table_count'] ?? 0,
            'tables' => $restoreResult['tables'] ?? [],
        ]
    );

    respond(200, [
        'message' => 'SQL backup restored successfully.',
        'result' => $restoreResult,
    ]);
} catch (Throwable $throwable) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    respond(500, [
        'message' => 'Unable to process backup data right now.',
    ]);
}
?>
