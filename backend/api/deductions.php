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
require __DIR__ . '/audit-log-helper.php';
require_once __DIR__ . '/session-guard.php';

requireRole(['Admin', 'HR Head']);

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

function normalizeDeductionCategory($value): string
{
    return strtolower(trim((string) $value));
}

function normalizeMoneyValue($value): ?float
{
    if ($value === null || $value === '') {
        return null;
    }

    $normalizedValue = str_replace(',', '', trim((string) $value));

    if (!is_numeric($normalizedValue)) {
        return null;
    }

    return round((float) $normalizedValue, 2);
}

function deductionColumnExists(PDO $conn, string $tableName, string $columnName): bool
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
        'table_name' => $tableName,
    ]);

    return $statement->fetchColumn() !== false;
}

function ensureDeductionTablesExist(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `gsis` (
            `gsis_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `gsis_type` VARCHAR(100) NOT NULL,
            `amount` DECIMAL(10,2) NOT NULL,
            PRIMARY KEY (`gsis_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `hdmf` (
            `hdmf_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `hdmf_type` VARCHAR(100) NOT NULL,
            `amount` DECIMAL(10,2) NOT NULL,
            PRIMARY KEY (`hdmf_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `phic` (
            `phic_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `phic_type` VARCHAR(100) NOT NULL DEFAULT 'Premium',
            `contribution` DECIMAL(10,2) NOT NULL,
            PRIMARY KEY (`phic_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $conn->exec("ALTER TABLE `gsis` MODIFY `gsis_type` VARCHAR(100) NOT NULL");
    $conn->exec("ALTER TABLE `hdmf` MODIFY `hdmf_type` VARCHAR(100) NOT NULL");

    if (!deductionColumnExists($conn, 'phic', 'phic_type')) {
        $conn->exec("ALTER TABLE `phic` ADD COLUMN `phic_type` VARCHAR(100) NOT NULL DEFAULT 'Premium' AFTER `phic_id`");
    }
}

function fetchGsisDeductions(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `gsis_id` AS `id`,
            `gsis_type` AS `type`,
            `amount`
         FROM `gsis`
         ORDER BY `gsis_id` DESC"
    );

    return $statement->fetchAll();
}

function fetchHdmfDeductions(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `hdmf_id` AS `id`,
            `hdmf_type` AS `type`,
            `amount`
         FROM `hdmf`
         ORDER BY `hdmf_id` DESC"
    );

    return $statement->fetchAll();
}

function fetchPhicDeductions(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `phic_id` AS `id`,
            COALESCE(NULLIF(`phic_type`, ''), 'Premium') AS `type`,
            `contribution` AS `amount`
         FROM `phic`
         ORDER BY `phic_id` DESC"
    );

    return $statement->fetchAll();
}

function fetchDeductionRecordById(PDO $conn, string $category, int $id): ?array
{
    if ($category === 'gsis') {
        $statement = $conn->prepare(
            "SELECT
                `gsis_id` AS `id`,
                `gsis_type` AS `type`,
                `amount`
             FROM `gsis`
             WHERE `gsis_id` = :id
             LIMIT 1"
        );
    } elseif ($category === 'hdmf') {
        $statement = $conn->prepare(
            "SELECT
                `hdmf_id` AS `id`,
                `hdmf_type` AS `type`,
                `amount`
             FROM `hdmf`
             WHERE `hdmf_id` = :id
             LIMIT 1"
        );
    } else {
        $statement = $conn->prepare(
            "SELECT
                `phic_id` AS `id`,
                COALESCE(NULLIF(`phic_type`, ''), 'Premium') AS `type`,
                `contribution` AS `amount`
             FROM `phic`
             WHERE `phic_id` = :id
             LIMIT 1"
        );
    }

    $statement->execute(['id' => $id]);
    $record = $statement->fetch();

    return $record ?: null;
}

function fetchDeductionCollections(PDO $conn): array
{
    return [
        'gsis' => fetchGsisDeductions($conn),
        'hdmf' => fetchHdmfDeductions($conn),
        'phic' => fetchPhicDeductions($conn),
    ];
}

function insertDeduction(PDO $conn, string $category, ?string $type, float $amount): array
{
    if ($category === 'gsis') {
        $statement = $conn->prepare(
            'INSERT INTO `gsis` (`gsis_type`, `amount`) VALUES (:type, :amount)'
        );
        $statement->execute([
            'amount' => $amount,
            'type' => $type,
        ]);
    } elseif ($category === 'hdmf') {
        $statement = $conn->prepare(
            'INSERT INTO `hdmf` (`hdmf_type`, `amount`) VALUES (:type, :amount)'
        );
        $statement->execute([
            'amount' => $amount,
            'type' => $type,
        ]);
    } else {
        $statement = $conn->prepare(
            'INSERT INTO `phic` (`phic_type`, `contribution`) VALUES (:type, :amount)'
        );
        $statement->execute([
            'amount' => $amount,
            'type' => $type ?? 'Premium',
        ]);
    }

    $deductionId = (int) $conn->lastInsertId();

    return fetchDeductionRecordById($conn, $category, $deductionId) ?? [
        'amount' => $amount,
        'id' => $deductionId,
        'type' => $type ?? 'Premium',
    ];
}

try {
    ensureDeductionTablesExist($conn);

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'deductions' => fetchDeductionCollections($conn),
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $category = normalizeDeductionCategory($payload['category'] ?? '');
            $amount = normalizeMoneyValue($payload['amount'] ?? $payload['contribution'] ?? null);
            $type = trim((string) ($payload['type'] ?? $payload['name'] ?? ''));

            if (!in_array($category, ['gsis', 'hdmf', 'phic'], true)) {
                respond(422, [
                    'message' => 'Please select a valid deduction category.',
                ]);
            }

            if ($type === '') {
                respond(422, [
                    'message' => 'Deduction name is required.',
                ]);
            }

            if (mb_strlen($type) > 100) {
                respond(422, [
                    'message' => 'Deduction name must not exceed 100 characters.',
                ]);
            }

            if ($amount === null || $amount <= 0) {
                respond(422, [
                    'message' => 'Please provide a deduction amount greater than zero.',
                ]);
            }

            if ($amount > 99999999.99) {
                respond(422, [
                    'message' => 'Deduction amount is too large.',
                ]);
            }

            $deduction = insertDeduction($conn, $category, $type, $amount);
            writeAuditLog(
                $conn,
                'payroll',
                'deduction.created',
                'A payroll deduction was added.',
                "{$category}_deduction",
                $deduction['id'] ?? null,
                [
                    'category' => strtoupper($category),
                    'deduction' => $deduction,
                ]
            );

            respond(201, [
                'deduction' => $deduction,
                'deductions' => fetchDeductionCollections($conn),
                'message' => 'Deduction added successfully.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $exception) {
    error_log('Deductions API error: ' . $exception->getMessage());
    respond(500, [
        'message' => 'Unable to process deductions right now.',
    ]);
}
