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

require __DIR__ . '/connection-pdo.php';
require_once __DIR__ . '/session-guard.php';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function ensureEmployeeServiceRecordsTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `employee_service_records` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` INT NOT NULL,
            `date_from` DATE NOT NULL,
            `date_to` DATE NULL,
            `designation` VARCHAR(180) DEFAULT NULL,
            `employment_status` VARCHAR(100) DEFAULT NULL,
            `salary` DECIMAL(12,2) DEFAULT NULL,
            `salary_type` VARCHAR(50) DEFAULT NULL,
            `leave_without_pay` TINYINT(1) NOT NULL DEFAULT 0,
            `separation_cause` VARCHAR(180) DEFAULT NULL,
            `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_employee_service_records_employee_id` (`employee_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function fetchEmployeeRecordByEmail(PDO $conn, string $email): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            COALESCE(`employees`.`employee_id`, '') AS `employee_id`,
            COALESCE(`employees`.`first_name`, '') AS `first_name`,
            COALESCE(`employees`.`middle_name`, '') AS `middle_name`,
            COALESCE(`employees`.`last_name`, '') AS `last_name`,
            TRIM(CONCAT(
                COALESCE(`employees`.`first_name`, ''),
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                COALESCE(`employees`.`last_name`, '')
            )) AS `full_name`,
            `employees`.`date_hired`,
            `employees`.`employment_status`,
            `employees`.`basic_salary`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            COALESCE(`designations`.`name`, '') AS `designation`,
            COALESCE(`divisions`.`name`, '') AS `division`
         FROM `employees`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE `employees`.`email` = :email
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
    ]);

    $employeeRecord = $statement->fetch();
    return is_array($employeeRecord) ? $employeeRecord : null;
}

function fetchEmployeeServiceRecords(PDO $conn, int $employeeRecordId): array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `date_from`,
            `date_to`,
            COALESCE(`designation`, '') AS `designation`,
            COALESCE(`employment_status`, '') AS `employment_status`,
            `salary`,
            COALESCE(`salary_type`, '') AS `salary_type`,
            `leave_without_pay`,
            COALESCE(`separation_cause`, '') AS `separation_cause`
         FROM `employee_service_records`
         WHERE `employee_id` = :employee_id
         ORDER BY `date_from` DESC, `date_to` DESC, `id` DESC"
    );
    $statement->execute([
        'employee_id' => $employeeRecordId,
    ]);

    return $statement->fetchAll() ?: [];
}

function formatNullableDate($value): ?string
{
    $normalizedValue = trim((string) $value);
    return $normalizedValue === '' ? null : $normalizedValue;
}

function normalizeRecordRow(array $row): array
{
    return [
        'dateFrom' => formatNullableDate($row['date_from'] ?? null),
        'dateTo' => formatNullableDate($row['date_to'] ?? null),
        'designation' => trim((string) ($row['designation'] ?? '')),
        'status' => trim((string) ($row['employment_status'] ?? '')),
        'salary' => isset($row['salary']) ? (float) $row['salary'] : null,
        'salaryType' => trim((string) ($row['salary_type'] ?? '')),
        'leaveWithoutPay' => ((int) ($row['leave_without_pay'] ?? 0)) === 1,
        'separationCause' => trim((string) ($row['separation_cause'] ?? '')),
    ];
}

function buildFallbackServiceRecord(array $employeeRecord): array
{
    return [
        'dateFrom' => formatNullableDate($employeeRecord['date_hired'] ?? null),
        'dateTo' => null,
        'designation' => trim((string) ($employeeRecord['designation'] ?? '')),
        'status' => trim((string) ($employeeRecord['employment_status'] ?? '')),
        'salary' => isset($employeeRecord['basic_salary']) ? (float) $employeeRecord['basic_salary'] : null,
        'salaryType' => trim((string) ($employeeRecord['salary_rate'] ?? '')),
        'leaveWithoutPay' => false,
        'separationCause' => '',
    ];
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        respond(405, [
            'message' => 'Method not allowed.',
        ]);
    }

    $sessionUser = getSessionUser();
    $sessionEmail = trim((string) ($sessionUser['email'] ?? ''));

    if ($sessionEmail === '' || !filter_var($sessionEmail, FILTER_VALIDATE_EMAIL)) {
        respond(401, [
            'message' => 'Authentication required. Please sign in again.',
        ]);
    }

    ensureEmployeeServiceRecordsTableExists($conn);

    $employeeRecord = fetchEmployeeRecordByEmail($conn, $sessionEmail);

    if ($employeeRecord === null) {
        respond(200, [
            'employee' => [
                'division' => '',
                'employeeId' => '',
                'fullName' => trim((string) ($sessionUser['username'] ?? $sessionEmail)),
                'hasEmployeeRecord' => false,
            ],
            'records' => [],
            'source' => 'empty',
        ]);
    }

    $records = array_map(
        'normalizeRecordRow',
        fetchEmployeeServiceRecords($conn, (int) $employeeRecord['id'])
    );

    $source = 'table';

    if ($records === []) {
        $records = [buildFallbackServiceRecord($employeeRecord)];
        $source = 'profile-fallback';
    }

    respond(200, [
        'employee' => [
            'division' => trim((string) ($employeeRecord['division'] ?? '')),
            'employeeId' => trim((string) ($employeeRecord['employee_id'] ?? '')),
            'fullName' => trim((string) ($employeeRecord['full_name'] ?? '')),
            'hasEmployeeRecord' => true,
        ],
        'records' => $records,
        'source' => $source,
    ]);
} catch (Throwable $throwable) {
    error_log('Service record API error: ' . $throwable->getMessage());

    respond(500, [
        'message' => 'Unable to load the service record right now.',
    ]);
}
