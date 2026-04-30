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
require __DIR__ . '/audit-log-helper.php';
require_once __DIR__ . '/session-guard.php';

const MONETIZATION_READ_ROLES = ['Admin', 'HR Head', 'HR Staff', 'Chief', 'Regional Director'];
const MONETIZATION_CREATE_ROLES = ['Admin', 'HR Head'];
const MONETIZATION_APPROVE_ROLES = ['Admin', 'Regional Director'];
const MONETIZATION_RELEASE_ROLES = ['Admin', 'HR Head'];
const MONETIZATION_STATUSES = ['Pending', 'Approved', 'Rejected', 'Released'];
const MONETIZATION_ACTIVE_COMMITMENT_STATUSES = ['Pending', 'Approved', 'Released'];
const MONETIZATION_APPROVED_COMMITMENT_STATUSES = ['Approved', 'Released'];
const MONETIZATION_MONTHLY_WORKING_DAYS = 22;
const MONETIZATION_HOURLY_WORKING_HOURS = 176;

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

function getCurrentActorContext(): array
{
    $sessionUser = getSessionUser() ?? [];
    $headerActorId = filter_input(INPUT_SERVER, 'HTTP_X_HRIS_ACTOR_ID', FILTER_VALIDATE_INT);
    $headerActorName = trim((string) ($_SERVER['HTTP_X_HRIS_ACTOR_NAME'] ?? ''));
    $headerActorRole = trim((string) ($_SERVER['HTTP_X_HRIS_ACTOR_ROLE'] ?? ''));

    return [
        'actor_id' => isset($sessionUser['id'])
            ? (int) $sessionUser['id']
            : ($headerActorId === false ? null : $headerActorId),
        'actor_name' => $sessionUser['username']
            ?? ($headerActorName !== '' ? $headerActorName : null),
        'actor_role' => $sessionUser['role']
            ?? ($headerActorRole !== '' ? $headerActorRole : null),
    ];
}

function getCurrentActorRole(): string
{
    $actorContext = getCurrentActorContext();

    return trim((string) ($actorContext['actor_role'] ?? ''));
}

function requireMonetizationRole(array $allowedRoles, string $message): void
{
    if (!in_array(getCurrentActorRole(), $allowedRoles, true)) {
        respond(403, [
            'message' => $message,
        ]);
    }
}

function getMonetizationIdFromQuery(): ?int
{
    $rawId = $_GET['id'] ?? null;
    $monetizationId = filter_var($rawId, FILTER_VALIDATE_INT);

    return $monetizationId === false ? null : $monetizationId;
}

function roundCurrency(float $value): float
{
    return round($value, 2);
}

function formatDecimal(float $value): string
{
    return number_format($value, 2, '.', '');
}

function normalizeMonthlyBasicSalary($basicSalaryValue, ?string $salaryRate): float
{
    $basicSalary = (float) $basicSalaryValue;

    if ($basicSalary <= 0) {
        return 0.0;
    }

    $normalizedRate = strtolower(trim((string) $salaryRate));

    switch ($normalizedRate) {
        case 'annual':
            return roundCurrency($basicSalary / 12);
        case 'daily':
            return roundCurrency($basicSalary * MONETIZATION_MONTHLY_WORKING_DAYS);
        case 'hourly':
            return roundCurrency($basicSalary * MONETIZATION_HOURLY_WORKING_HOURS);
        case 'monthly':
        default:
            return roundCurrency($basicSalary);
    }
}

function calculateDailyRate($basicSalaryValue, ?string $salaryRate): float
{
    $monthlyBasic = normalizeMonthlyBasicSalary($basicSalaryValue, $salaryRate);

    if ($monthlyBasic <= 0) {
        return 0.0;
    }

    return roundCurrency($monthlyBasic / MONETIZATION_MONTHLY_WORKING_DAYS);
}

function validateDateValue(?string $value, string $label, bool $defaultToday = false): string
{
    $trimmedValue = trim((string) $value);

    if ($trimmedValue === '' && $defaultToday) {
        return (new DateTimeImmutable('now'))->format('Y-m-d');
    }

    if ($trimmedValue === '') {
        respond(422, [
            'message' => sprintf('%s is required.', $label),
        ]);
    }

    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $trimmedValue);

    if (!$date || $date->format('Y-m-d') !== $trimmedValue) {
        respond(422, [
            'message' => sprintf('Please provide a valid %s.', strtolower($label)),
        ]);
    }

    return $trimmedValue;
}

function normalizeOptionalText(array $payload, string $key, int $maxLength): ?string
{
    $value = trim((string) ($payload[$key] ?? ''));

    if ($value === '') {
        return null;
    }

    if (mb_strlen($value) > $maxLength) {
        respond(422, [
            'message' => sprintf('%s must not exceed %d characters.', str_replace('_', ' ', $key), $maxLength),
        ]);
    }

    return $value;
}

function normalizePositiveDays($value): float
{
    $rawValue = trim((string) $value);

    if ($rawValue === '' || !is_numeric($rawValue)) {
        respond(422, [
            'message' => 'Requested monetization days must be a valid number.',
        ]);
    }

    $days = (float) $rawValue;

    if ($days <= 0) {
        respond(422, [
            'message' => 'Requested monetization days must be greater than zero.',
        ]);
    }

    if ($days > 365) {
        respond(422, [
            'message' => 'Requested monetization days are too high.',
        ]);
    }

    return round($days, 2);
}

function ensureLeaveBalanceTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `leave_balance` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` INT UNSIGNED NOT NULL,
            `leave_type` VARCHAR(100) NOT NULL,
            `total_credits` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
            `used_credits` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
            `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uniq_leave_balance_employee_type` (`employee_id`, `leave_type`),
            KEY `idx_leave_balance_employee_id` (`employee_id`),
            CONSTRAINT `fk_leave_balance_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function ensureLeaveMonetizationTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `leave_monetization` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` INT UNSIGNED NOT NULL,
            `leave_balance_id` INT UNSIGNED DEFAULT NULL,
            `leave_type` VARCHAR(100) NOT NULL,
            `requested_days` DECIMAL(6,2) NOT NULL,
            `remaining_before` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
            `remaining_after` DECIMAL(6,2) DEFAULT NULL,
            `monthly_basic_salary` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            `daily_rate` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            `gross_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            `request_date` DATE NOT NULL,
            `payout_date` DATE DEFAULT NULL,
            `payroll_reference` VARCHAR(100) DEFAULT NULL,
            `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
            `remarks` VARCHAR(500) DEFAULT NULL,
            `decision_note` VARCHAR(500) DEFAULT NULL,
            `requested_by` INT UNSIGNED DEFAULT NULL,
            `approved_by` INT UNSIGNED DEFAULT NULL,
            `approved_at` DATETIME DEFAULT NULL,
            `rejected_by` INT UNSIGNED DEFAULT NULL,
            `rejected_at` DATETIME DEFAULT NULL,
            `released_by` INT UNSIGNED DEFAULT NULL,
            `released_at` DATETIME DEFAULT NULL,
            `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_leave_monetization_employee_id` (`employee_id`),
            KEY `idx_leave_monetization_balance_id` (`leave_balance_id`),
            KEY `idx_leave_monetization_status` (`status`),
            KEY `idx_leave_monetization_request_date` (`request_date`),
            CONSTRAINT `fk_leave_monetization_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE,
            CONSTRAINT `fk_leave_monetization_balance_id` FOREIGN KEY (`leave_balance_id`) REFERENCES `leave_balance` (`id`)
                ON UPDATE CASCADE
                ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function getYearlyLimitForLeaveType(string $leaveType): ?float
{
    $normalizedType = strtolower(trim($leaveType));

    if (in_array($normalizedType, ['vacation leave', 'vacation', 'vl'], true)) {
        return 10.0;
    }

    return null;
}

function getYearlyMonetizedDays(
    PDO $conn,
    int $employeeId,
    string $leaveType,
    int $year,
    ?int $excludeId = null,
    bool $includePending = true
): float {
    $statuses = $includePending
        ? MONETIZATION_ACTIVE_COMMITMENT_STATUSES
        : MONETIZATION_APPROVED_COMMITMENT_STATUSES;
    $statusPlaceholders = [];
    $params = [
        'employee_id' => $employeeId,
        'leave_type' => $leaveType,
        'request_year' => $year,
    ];

    foreach ($statuses as $index => $status) {
        $placeholder = 'status_' . $index;
        $statusPlaceholders[] = ':' . $placeholder;
        $params[$placeholder] = $status;
    }

    $query = sprintf(
        "SELECT COALESCE(SUM(`requested_days`), 0)
         FROM `leave_monetization`
         WHERE `employee_id` = :employee_id
           AND `leave_type` = :leave_type
           AND YEAR(`request_date`) = :request_year
           AND `status` IN (%s)
           AND COALESCE(`is_archived`, 0) = 0",
        implode(', ', $statusPlaceholders)
    );

    if ($excludeId !== null) {
        $query .= ' AND `id` <> :exclude_id';
        $params['exclude_id'] = $excludeId;
    }

    $statement = $conn->prepare($query);
    $statement->execute($params);

    return (float) $statement->fetchColumn();
}

function fetchLeaveBalanceForMonetization(
    PDO $conn,
    int $employeeId,
    int $leaveBalanceId,
    bool $forUpdate = false
): ?array {
    $query = "SELECT
            `leave_balance`.`id`,
            `leave_balance`.`employee_id`,
            `leave_balance`.`leave_type`,
            `leave_balance`.`total_credits`,
            `leave_balance`.`used_credits`,
            (`leave_balance`.`total_credits` - `leave_balance`.`used_credits`) AS `remaining_credits`,
            `employees`.`basic_salary`,
            `employees`.`salary_rate`
         FROM `leave_balance`
         INNER JOIN `employees` ON `employees`.`id` = `leave_balance`.`employee_id`
         WHERE `leave_balance`.`id` = :leave_balance_id
           AND `leave_balance`.`employee_id` = :employee_id
           AND COALESCE(`leave_balance`.`is_archived`, 0) = 0
         LIMIT 1";

    if ($forUpdate) {
        $query .= ' FOR UPDATE';
    }

    $statement = $conn->prepare($query);
    $statement->execute([
        'employee_id' => $employeeId,
        'leave_balance_id' => $leaveBalanceId,
    ]);
    $balance = $statement->fetch();

    return is_array($balance) ? $balance : null;
}

function validateRequestPayload(
    PDO $conn,
    array $payload,
    ?int $existingRequestId = null,
    bool $includePendingForAnnualLimit = true,
    bool $lockBalance = false
): array {
    $employeeId = filter_var($payload['employee_id'] ?? null, FILTER_VALIDATE_INT);
    $leaveBalanceId = filter_var($payload['leave_balance_id'] ?? null, FILTER_VALIDATE_INT);
    $requestedDays = normalizePositiveDays($payload['requested_days'] ?? null);
    $requestDate = validateDateValue(
        isset($payload['request_date']) ? (string) $payload['request_date'] : null,
        'Request date',
        true
    );
    $remarks = normalizeOptionalText($payload, 'remarks', 500);

    if ($employeeId === false || $employeeId === null || $employeeId < 1) {
        respond(422, [
            'message' => 'Please select a valid employee.',
        ]);
    }

    if ($leaveBalanceId === false || $leaveBalanceId === null || $leaveBalanceId < 1) {
        respond(422, [
            'message' => 'Please select the leave balance to monetize.',
        ]);
    }

    $balance = fetchLeaveBalanceForMonetization(
        $conn,
        (int) $employeeId,
        (int) $leaveBalanceId,
        $lockBalance
    );

    if ($balance === null) {
        respond(422, [
            'message' => 'The selected active leave balance was not found.',
        ]);
    }

    $remainingCredits = max(0.0, (float) ($balance['remaining_credits'] ?? 0));

    if ($requestedDays > $remainingCredits + 0.00001) {
        respond(422, [
            'message' => 'Requested monetization days exceed the employee leave balance.',
        ]);
    }

    $requestYear = (int) (new DateTimeImmutable($requestDate))->format('Y');
    $yearlyLimit = getYearlyLimitForLeaveType((string) $balance['leave_type']);
    $yearlyUsedDays = getYearlyMonetizedDays(
        $conn,
        (int) $employeeId,
        (string) $balance['leave_type'],
        $requestYear,
        $existingRequestId,
        $includePendingForAnnualLimit
    );
    $availableThisYear = $yearlyLimit === null
        ? $remainingCredits
        : min($remainingCredits, max(0.0, $yearlyLimit - $yearlyUsedDays));

    if ($requestedDays > $availableThisYear + 0.00001) {
        respond(422, [
            'message' => sprintf(
                'Only %.2f monetizable day(s) are available for this leave type in %d.',
                $availableThisYear,
                $requestYear
            ),
        ]);
    }

    $monthlyBasicSalary = normalizeMonthlyBasicSalary(
        $balance['basic_salary'] ?? 0,
        $balance['salary_rate'] ?? null
    );
    $dailyRate = calculateDailyRate(
        $balance['basic_salary'] ?? 0,
        $balance['salary_rate'] ?? null
    );

    if ($dailyRate <= 0) {
        respond(422, [
            'message' => 'The selected employee needs a valid salary before leave can be monetized.',
        ]);
    }

    return [
        'daily_rate' => $dailyRate,
        'gross_amount' => roundCurrency($dailyRate * $requestedDays),
        'leave_balance_id' => (int) $leaveBalanceId,
        'leave_type' => (string) $balance['leave_type'],
        'monthly_basic_salary' => $monthlyBasicSalary,
        'remaining_before' => $remainingCredits,
        'requested_days' => $requestedDays,
        'request_date' => $requestDate,
        'remarks' => $remarks,
        'employee_id' => (int) $employeeId,
    ];
}

function fetchActiveEmployeesWithBalances(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id` AS `employee_code`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            `employees`.`email`,
            `employees`.`basic_salary`,
            `employees`.`salary_rate`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`,
            `leave_balance`.`id` AS `balance_id`,
            `leave_balance`.`leave_type`,
            `leave_balance`.`total_credits`,
            `leave_balance`.`used_credits`,
            (`leave_balance`.`total_credits` - `leave_balance`.`used_credits`) AS `remaining_credits`
         FROM `employees`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `leave_balance`
            ON `leave_balance`.`employee_id` = `employees`.`id`
           AND COALESCE(`leave_balance`.`is_archived`, 0) = 0
         WHERE `employees`.`status` = 'Active'
           AND COALESCE(`employees`.`is_archived`, 0) = 0
         ORDER BY `employees`.`last_name` ASC, `employees`.`first_name` ASC, `leave_balance`.`leave_type` ASC"
    );

    $rows = $statement->fetchAll();
    $employees = [];
    $currentYear = (int) (new DateTimeImmutable('now'))->format('Y');

    foreach ($rows as $row) {
        $employeeId = (int) ($row['id'] ?? 0);

        if (!isset($employees[$employeeId])) {
            $monthlyBasicSalary = normalizeMonthlyBasicSalary(
                $row['basic_salary'] ?? 0,
                $row['salary_rate'] ?? null
            );
            $dailyRate = calculateDailyRate(
                $row['basic_salary'] ?? 0,
                $row['salary_rate'] ?? null
            );

            $employees[$employeeId] = [
                'basic_salary' => $row['basic_salary'],
                'balances' => [],
                'daily_rate' => $dailyRate,
                'designation' => $row['designation'] ?? '',
                'division' => $row['division'] ?? '',
                'email' => $row['email'] ?? '',
                'employee_code' => $row['employee_code'] ?? '',
                'full_name' => $row['full_name'] ?? '',
                'id' => $employeeId,
                'monthly_basic_salary' => $monthlyBasicSalary,
                'salary_rate' => $row['salary_rate'] ?? '',
            ];
        }

        if (empty($row['balance_id'])) {
            continue;
        }

        $remainingCredits = max(0.0, (float) ($row['remaining_credits'] ?? 0));
        $leaveType = (string) ($row['leave_type'] ?? '');
        $yearlyLimit = getYearlyLimitForLeaveType($leaveType);
        $yearlyUsedDays = getYearlyMonetizedDays(
            $conn,
            $employeeId,
            $leaveType,
            $currentYear,
            null,
            true
        );
        $availableThisYear = $yearlyLimit === null
            ? $remainingCredits
            : min($remainingCredits, max(0.0, $yearlyLimit - $yearlyUsedDays));

        $employees[$employeeId]['balances'][] = [
            'available_this_year' => round($availableThisYear, 2),
            'balance_id' => (int) $row['balance_id'],
            'daily_rate' => $employees[$employeeId]['daily_rate'],
            'estimated_one_day_amount' => $employees[$employeeId]['daily_rate'],
            'leave_type' => $leaveType,
            'remaining_credits' => round($remainingCredits, 2),
            'total_credits' => (float) ($row['total_credits'] ?? 0),
            'used_credits' => (float) ($row['used_credits'] ?? 0),
            'yearly_limit' => $yearlyLimit,
            'yearly_used_days' => round($yearlyUsedDays, 2),
        ];
    }

    return array_values($employees);
}

function fetchMonetizationRequests(PDO $conn, ?int $requestId = null): array
{
    $query = "SELECT
            `leave_monetization`.`id`,
            CONCAT('LM-', LPAD(`leave_monetization`.`id`, 4, '0')) AS `request_code`,
            `leave_monetization`.`employee_id`,
            `leave_monetization`.`leave_balance_id`,
            `leave_monetization`.`leave_type`,
            `leave_monetization`.`requested_days`,
            `leave_monetization`.`remaining_before`,
            `leave_monetization`.`remaining_after`,
            `leave_monetization`.`monthly_basic_salary`,
            `leave_monetization`.`daily_rate`,
            `leave_monetization`.`gross_amount`,
            `leave_monetization`.`request_date`,
            `leave_monetization`.`payout_date`,
            `leave_monetization`.`payroll_reference`,
            `leave_monetization`.`status`,
            `leave_monetization`.`remarks`,
            `leave_monetization`.`decision_note`,
            `leave_monetization`.`requested_by`,
            `leave_monetization`.`approved_by`,
            `leave_monetization`.`approved_at`,
            `leave_monetization`.`rejected_by`,
            `leave_monetization`.`rejected_at`,
            `leave_monetization`.`released_by`,
            `leave_monetization`.`released_at`,
            COALESCE(`leave_monetization`.`is_archived`, 0) AS `is_archived`,
            `leave_monetization`.`created_at`,
            `leave_monetization`.`updated_at`,
            `employees`.`employee_id` AS `employee_code`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `employee_name`,
            `employees`.`email` AS `employee_email`,
            `employees`.`salary_rate`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`,
            (`leave_balance`.`total_credits` - `leave_balance`.`used_credits`) AS `current_remaining_credits`,
            COALESCE(`request_user`.`username`, `request_user`.`email`, '') AS `requested_by_name`,
            COALESCE(`approved_user`.`username`, `approved_user`.`email`, '') AS `approved_by_name`,
            COALESCE(`rejected_user`.`username`, `rejected_user`.`email`, '') AS `rejected_by_name`,
            COALESCE(`released_user`.`username`, `released_user`.`email`, '') AS `released_by_name`
         FROM `leave_monetization`
         INNER JOIN `employees` ON `employees`.`id` = `leave_monetization`.`employee_id`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `leave_balance` ON `leave_balance`.`id` = `leave_monetization`.`leave_balance_id`
         LEFT JOIN `users` AS `request_user` ON `request_user`.`id` = `leave_monetization`.`requested_by`
         LEFT JOIN `users` AS `approved_user` ON `approved_user`.`id` = `leave_monetization`.`approved_by`
         LEFT JOIN `users` AS `rejected_user` ON `rejected_user`.`id` = `leave_monetization`.`rejected_by`
         LEFT JOIN `users` AS `released_user` ON `released_user`.`id` = `leave_monetization`.`released_by`";
    $params = [];

    if ($requestId !== null) {
        $query .= ' WHERE `leave_monetization`.`id` = :id';
        $params['id'] = $requestId;
    }

    $query .= " ORDER BY
        COALESCE(`leave_monetization`.`is_archived`, 0) ASC,
        CASE `leave_monetization`.`status`
            WHEN 'Pending' THEN 1
            WHEN 'Approved' THEN 2
            WHEN 'Released' THEN 3
            WHEN 'Rejected' THEN 4
            ELSE 5
        END ASC,
        `leave_monetization`.`created_at` DESC,
        `leave_monetization`.`id` DESC";

    $statement = $conn->prepare($query);
    $statement->execute($params);

    return $statement->fetchAll();
}

function fetchMonetizationRequestById(PDO $conn, int $requestId): ?array
{
    $requests = fetchMonetizationRequests($conn, $requestId);

    return $requests[0] ?? null;
}

function buildSummary(array $requests, array $employees): array
{
    $summary = [
        'active_employee_count' => count($employees),
        'approved_count' => 0,
        'eligible_employee_count' => 0,
        'pending_count' => 0,
        'rejected_count' => 0,
        'released_amount' => 0.0,
        'released_count' => 0,
        'total_payable_amount' => 0.0,
    ];

    foreach ($employees as $employee) {
        $eligibleBalances = array_filter(
            $employee['balances'] ?? [],
            static fn (array $balance): bool =>
                (float) ($balance['available_this_year'] ?? 0) > 0
                && (float) ($balance['daily_rate'] ?? 0) > 0
        );

        if ($eligibleBalances !== []) {
            $summary['eligible_employee_count']++;
        }
    }

    foreach ($requests as $request) {
        if ((int) ($request['is_archived'] ?? 0) === 1) {
            continue;
        }

        $status = (string) ($request['status'] ?? '');
        $grossAmount = (float) ($request['gross_amount'] ?? 0);

        if ($status === 'Pending') {
            $summary['pending_count']++;
        } elseif ($status === 'Approved') {
            $summary['approved_count']++;
            $summary['total_payable_amount'] += $grossAmount;
        } elseif ($status === 'Released') {
            $summary['released_count']++;
            $summary['released_amount'] += $grossAmount;
        } elseif ($status === 'Rejected') {
            $summary['rejected_count']++;
        }
    }

    $summary['released_amount'] = roundCurrency($summary['released_amount']);
    $summary['total_payable_amount'] = roundCurrency($summary['total_payable_amount']);

    return $summary;
}

function buildListPayload(PDO $conn): array
{
    $employees = fetchActiveEmployeesWithBalances($conn);
    $requests = fetchMonetizationRequests($conn);

    return [
        'employees' => $employees,
        'requests' => $requests,
        'summary' => buildSummary($requests, $employees),
    ];
}

function updateLeaveBalanceUsedCredits(PDO $conn, int $leaveBalanceId, float $nextUsedCredits): void
{
    $statement = $conn->prepare(
        "UPDATE `leave_balance`
         SET `used_credits` = :used_credits
         WHERE `id` = :id"
    );
    $statement->execute([
        'id' => $leaveBalanceId,
        'used_credits' => formatDecimal($nextUsedCredits),
    ]);
}

try {
    ensureLeaveBalanceTableExists($conn);
    ensureLeaveMonetizationTableExists($conn);
    $actorContext = getCurrentActorContext();
    $actorId = isset($actorContext['actor_id']) ? (int) $actorContext['actor_id'] : null;

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            requireMonetizationRole(
                MONETIZATION_READ_ROLES,
                'You do not have permission to view leave monetization records.'
            );

            respond(200, buildListPayload($conn));
            break;

        case 'POST':
            requireMonetizationRole(
                MONETIZATION_CREATE_ROLES,
                'Only Admin and HR Head users can create leave monetization requests.'
            );

            $payload = validateRequestPayload($conn, parseJsonPayload());
            $statement = $conn->prepare(
                "INSERT INTO `leave_monetization` (
                    `employee_id`,
                    `leave_balance_id`,
                    `leave_type`,
                    `requested_days`,
                    `remaining_before`,
                    `monthly_basic_salary`,
                    `daily_rate`,
                    `gross_amount`,
                    `request_date`,
                    `remarks`,
                    `requested_by`,
                    `status`
                ) VALUES (
                    :employee_id,
                    :leave_balance_id,
                    :leave_type,
                    :requested_days,
                    :remaining_before,
                    :monthly_basic_salary,
                    :daily_rate,
                    :gross_amount,
                    :request_date,
                    :remarks,
                    :requested_by,
                    'Pending'
                )"
            );
            $statement->execute([
                'daily_rate' => formatDecimal($payload['daily_rate']),
                'employee_id' => $payload['employee_id'],
                'gross_amount' => formatDecimal($payload['gross_amount']),
                'leave_balance_id' => $payload['leave_balance_id'],
                'leave_type' => $payload['leave_type'],
                'monthly_basic_salary' => formatDecimal($payload['monthly_basic_salary']),
                'remaining_before' => formatDecimal($payload['remaining_before']),
                'remarks' => $payload['remarks'],
                'request_date' => $payload['request_date'],
                'requested_by' => $actorId,
                'requested_days' => formatDecimal($payload['requested_days']),
            ]);

            $requestId = (int) $conn->lastInsertId();
            $createdRequest = fetchMonetizationRequestById($conn, $requestId);

            writeAuditLog(
                $conn,
                'payroll',
                'leave-monetization.created',
                'A leave monetization request was created.',
                'leave_monetization',
                $requestId,
                [
                    'request' => $createdRequest,
                ],
                $actorContext
            );

            respond(201, array_merge(buildListPayload($conn), [
                'message' => 'Leave monetization request created successfully.',
                'request' => $createdRequest,
            ]));
            break;

        case 'PUT':
            $requestId = getMonetizationIdFromQuery();

            if ($requestId === null) {
                respond(422, [
                    'message' => 'A valid leave monetization id is required.',
                ]);
            }

            $existingRequest = fetchMonetizationRequestById($conn, $requestId);

            if ($existingRequest === null) {
                respond(404, [
                    'message' => 'The selected leave monetization request was not found.',
                ]);
            }

            $rawPayload = parseJsonPayload();

            if (array_key_exists('isArchived', $rawPayload)) {
                requireMonetizationRole(
                    MONETIZATION_CREATE_ROLES,
                    'Only Admin and HR Head users can archive leave monetization requests.'
                );

                $statement = $conn->prepare(
                    "UPDATE `leave_monetization`
                     SET `is_archived` = :is_archived
                     WHERE `id` = :id"
                );
                $statement->execute([
                    'id' => $requestId,
                    'is_archived' => (int) ((bool) $rawPayload['isArchived']),
                ]);

                $updatedRequest = fetchMonetizationRequestById($conn, $requestId);

                writeAuditLog(
                    $conn,
                    'payroll',
                    (bool) $rawPayload['isArchived']
                        ? 'leave-monetization.archived'
                        : 'leave-monetization.restored',
                    (bool) $rawPayload['isArchived']
                        ? 'A leave monetization request was archived.'
                        : 'A leave monetization request was restored.',
                    'leave_monetization',
                    $requestId,
                    [
                        'after' => $updatedRequest,
                        'before' => $existingRequest,
                    ],
                    $actorContext
                );

                respond(200, array_merge(buildListPayload($conn), [
                    'message' => (bool) $rawPayload['isArchived']
                        ? 'Leave monetization request archived successfully.'
                        : 'Leave monetization request restored successfully.',
                    'request' => $updatedRequest,
                ]));
            }

            $action = trim((string) ($rawPayload['action'] ?? ''));

            if (($rawPayload['mode'] ?? '') === 'edit') {
                requireMonetizationRole(
                    MONETIZATION_CREATE_ROLES,
                    'Only Admin and HR Head users can edit leave monetization requests.'
                );

                if (($existingRequest['status'] ?? '') !== 'Pending') {
                    respond(422, [
                        'message' => 'Only pending leave monetization requests can be edited.',
                    ]);
                }

                $payload = validateRequestPayload($conn, $rawPayload, $requestId);
                $statement = $conn->prepare(
                    "UPDATE `leave_monetization`
                     SET
                        `employee_id` = :employee_id,
                        `leave_balance_id` = :leave_balance_id,
                        `leave_type` = :leave_type,
                        `requested_days` = :requested_days,
                        `remaining_before` = :remaining_before,
                        `remaining_after` = NULL,
                        `monthly_basic_salary` = :monthly_basic_salary,
                        `daily_rate` = :daily_rate,
                        `gross_amount` = :gross_amount,
                        `request_date` = :request_date,
                        `remarks` = :remarks,
                        `decision_note` = NULL
                     WHERE `id` = :id"
                );
                $statement->execute([
                    'daily_rate' => formatDecimal($payload['daily_rate']),
                    'employee_id' => $payload['employee_id'],
                    'gross_amount' => formatDecimal($payload['gross_amount']),
                    'id' => $requestId,
                    'leave_balance_id' => $payload['leave_balance_id'],
                    'leave_type' => $payload['leave_type'],
                    'monthly_basic_salary' => formatDecimal($payload['monthly_basic_salary']),
                    'remaining_before' => formatDecimal($payload['remaining_before']),
                    'remarks' => $payload['remarks'],
                    'request_date' => $payload['request_date'],
                    'requested_days' => formatDecimal($payload['requested_days']),
                ]);

                $updatedRequest = fetchMonetizationRequestById($conn, $requestId);

                writeAuditLog(
                    $conn,
                    'payroll',
                    'leave-monetization.updated',
                    'A leave monetization request was updated.',
                    'leave_monetization',
                    $requestId,
                    [
                        'after' => $updatedRequest,
                        'before' => $existingRequest,
                    ],
                    $actorContext
                );

                respond(200, array_merge(buildListPayload($conn), [
                    'message' => 'Leave monetization request updated successfully.',
                    'request' => $updatedRequest,
                ]));
            }

            if ($action === 'approve') {
                requireMonetizationRole(
                    MONETIZATION_APPROVE_ROLES,
                    'Only Admin and Regional Director users can approve leave monetization requests.'
                );

                if (($existingRequest['status'] ?? '') !== 'Pending') {
                    respond(422, [
                        'message' => 'Only pending leave monetization requests can be approved.',
                    ]);
                }

                $decisionNote = normalizeOptionalText($rawPayload, 'decision_note', 500);
                $approvedAt = (new DateTimeImmutable('now'))->format('Y-m-d H:i:s');

                try {
                    $conn->beginTransaction();

                    $payload = validateRequestPayload(
                        $conn,
                        [
                            'employee_id' => $existingRequest['employee_id'],
                            'leave_balance_id' => $existingRequest['leave_balance_id'],
                            'remarks' => $existingRequest['remarks'],
                            'request_date' => $existingRequest['request_date'],
                            'requested_days' => $existingRequest['requested_days'],
                        ],
                        $requestId,
                        false,
                        true
                    );
                    $remainingAfter = max(
                        0.0,
                        (float) $payload['remaining_before'] - (float) $payload['requested_days']
                    );
                    $newUsedCredits = (float) $payload['remaining_before'];
                    $balance = fetchLeaveBalanceForMonetization(
                        $conn,
                        (int) $payload['employee_id'],
                        (int) $payload['leave_balance_id'],
                        true
                    );

                    if ($balance === null) {
                        $conn->rollBack();
                        respond(422, [
                            'message' => 'The selected leave balance is no longer available.',
                        ]);
                    }

                    $newUsedCredits = (float) ($balance['used_credits'] ?? 0)
                        + (float) $payload['requested_days'];

                    updateLeaveBalanceUsedCredits(
                        $conn,
                        (int) $payload['leave_balance_id'],
                        $newUsedCredits
                    );

                    $statement = $conn->prepare(
                        "UPDATE `leave_monetization`
                         SET
                            `status` = 'Approved',
                            `remaining_before` = :remaining_before,
                            `remaining_after` = :remaining_after,
                            `monthly_basic_salary` = :monthly_basic_salary,
                            `daily_rate` = :daily_rate,
                            `gross_amount` = :gross_amount,
                            `decision_note` = :decision_note,
                            `approved_by` = :approved_by,
                            `approved_at` = :approved_at,
                            `rejected_by` = NULL,
                            `rejected_at` = NULL
                         WHERE `id` = :id"
                    );
                    $statement->execute([
                        'approved_at' => $approvedAt,
                        'approved_by' => $actorId,
                        'daily_rate' => formatDecimal($payload['daily_rate']),
                        'decision_note' => $decisionNote,
                        'gross_amount' => formatDecimal($payload['gross_amount']),
                        'id' => $requestId,
                        'monthly_basic_salary' => formatDecimal($payload['monthly_basic_salary']),
                        'remaining_after' => formatDecimal($remainingAfter),
                        'remaining_before' => formatDecimal($payload['remaining_before']),
                    ]);

                    $conn->commit();
                } catch (Throwable $exception) {
                    if ($conn->inTransaction()) {
                        $conn->rollBack();
                    }

                    throw $exception;
                }

                $updatedRequest = fetchMonetizationRequestById($conn, $requestId);

                writeAuditLog(
                    $conn,
                    'payroll',
                    'leave-monetization.approved',
                    'A leave monetization request was approved.',
                    'leave_monetization',
                    $requestId,
                    [
                        'after' => $updatedRequest,
                        'before' => $existingRequest,
                    ],
                    $actorContext
                );

                respond(200, array_merge(buildListPayload($conn), [
                    'message' => 'Leave monetization request approved successfully.',
                    'request' => $updatedRequest,
                ]));
            }

            if ($action === 'reject') {
                requireMonetizationRole(
                    MONETIZATION_APPROVE_ROLES,
                    'Only Admin and Regional Director users can reject leave monetization requests.'
                );

                if (($existingRequest['status'] ?? '') !== 'Pending') {
                    respond(422, [
                        'message' => 'Only pending leave monetization requests can be rejected.',
                    ]);
                }

                $decisionNote = normalizeOptionalText($rawPayload, 'decision_note', 500);
                $statement = $conn->prepare(
                    "UPDATE `leave_monetization`
                     SET
                        `status` = 'Rejected',
                        `decision_note` = :decision_note,
                        `rejected_by` = :rejected_by,
                        `rejected_at` = :rejected_at,
                        `approved_by` = NULL,
                        `approved_at` = NULL
                     WHERE `id` = :id"
                );
                $statement->execute([
                    'decision_note' => $decisionNote,
                    'id' => $requestId,
                    'rejected_at' => (new DateTimeImmutable('now'))->format('Y-m-d H:i:s'),
                    'rejected_by' => $actorId,
                ]);

                $updatedRequest = fetchMonetizationRequestById($conn, $requestId);

                writeAuditLog(
                    $conn,
                    'payroll',
                    'leave-monetization.rejected',
                    'A leave monetization request was rejected.',
                    'leave_monetization',
                    $requestId,
                    [
                        'after' => $updatedRequest,
                        'before' => $existingRequest,
                    ],
                    $actorContext
                );

                respond(200, array_merge(buildListPayload($conn), [
                    'message' => 'Leave monetization request rejected.',
                    'request' => $updatedRequest,
                ]));
            }

            if ($action === 'release') {
                requireMonetizationRole(
                    MONETIZATION_RELEASE_ROLES,
                    'Only Admin and HR Head users can release leave monetization payments.'
                );

                if (($existingRequest['status'] ?? '') !== 'Approved') {
                    respond(422, [
                        'message' => 'Only approved leave monetization requests can be released.',
                    ]);
                }

                $payoutDate = validateDateValue(
                    isset($rawPayload['payout_date']) ? (string) $rawPayload['payout_date'] : null,
                    'Payout date',
                    true
                );
                $payrollReference = normalizeOptionalText($rawPayload, 'payroll_reference', 100);
                $decisionNote = normalizeOptionalText($rawPayload, 'decision_note', 500);
                $statement = $conn->prepare(
                    "UPDATE `leave_monetization`
                     SET
                        `status` = 'Released',
                        `payout_date` = :payout_date,
                        `payroll_reference` = :payroll_reference,
                        `decision_note` = COALESCE(:decision_note, `decision_note`),
                        `released_by` = :released_by,
                        `released_at` = :released_at
                     WHERE `id` = :id"
                );
                $statement->execute([
                    'decision_note' => $decisionNote,
                    'id' => $requestId,
                    'payout_date' => $payoutDate,
                    'payroll_reference' => $payrollReference,
                    'released_at' => (new DateTimeImmutable('now'))->format('Y-m-d H:i:s'),
                    'released_by' => $actorId,
                ]);

                $updatedRequest = fetchMonetizationRequestById($conn, $requestId);

                writeAuditLog(
                    $conn,
                    'payroll',
                    'leave-monetization.released',
                    'A leave monetization payment was released.',
                    'leave_monetization',
                    $requestId,
                    [
                        'after' => $updatedRequest,
                        'before' => $existingRequest,
                    ],
                    $actorContext
                );

                respond(200, array_merge(buildListPayload($conn), [
                    'message' => 'Leave monetization payment marked as released.',
                    'request' => $updatedRequest,
                ]));
            }

            respond(422, [
                'message' => 'Please provide a valid leave monetization action.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (PDOException $exception) {
    if (isset($conn) && $conn instanceof PDO && $conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log(sprintf(
        'leave-monetization.php failed: %s in %s:%d',
        $exception->getMessage(),
        $exception->getFile(),
        $exception->getLine()
    ));

    respond(500, [
        'message' => 'Unable to process leave monetization right now.',
    ]);
} catch (Throwable $exception) {
    if (isset($conn) && $conn instanceof PDO && $conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log(sprintf(
        'leave-monetization.php failed: %s in %s:%d',
        $exception->getMessage(),
        $exception->getFile(),
        $exception->getLine()
    ));

    respond(500, [
        'message' => 'Unable to process leave monetization right now.',
    ]);
}
