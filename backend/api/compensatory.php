<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type');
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
require_once __DIR__ . '/session-guard.php';
require_once __DIR__ . '/request-approval-guard.php';
require_once __DIR__ . '/request-limit-guard.php';

const COMPENSATORY_STATUS_PENDING = 1;
const COMPENSATORY_STATUS_APPROVED = 2;
const COMPENSATORY_STATUS_REJECTED = 3;
const COMPENSATORY_STATUS_CANCELLED = 4;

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

function buildPublicUrl(string $path): string
{
    if ($path === '') {
        return '';
    }

    if (preg_match('#^https?://#i', $path) === 1 || str_starts_with($path, 'data:')) {
        return $path;
    }

    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = trim((string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
    $normalizedPath = '/' . ltrim($path, '/');

    return $scheme . '://' . $host . $normalizedPath;
}

function getCompensatoryIdFromQuery(): ?int
{
    $rawId = $_GET['id'] ?? null;
    $compensatoryId = filter_var($rawId, FILTER_VALIDATE_INT);

    return $compensatoryId === false ? null : $compensatoryId;
}

const CTO_MAX_HOURS_PER_REQUEST = 4.0;
const CTO_WEEKDAY_MULTIPLIER = 1.0;
const CTO_WEEKEND_HOLIDAY_MULTIPLIER = 1.5;
const CTO_MONTHLY_ACCRUAL_LIMIT = 40.0;

function ensureCompensatoryTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `compensatory` (
            `cto_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` INT UNSIGNED NOT NULL,
            `hours_applied` DECIMAL(5,2) NOT NULL,
            `start_date` DATE NOT NULL,
            `end_date` DATE NOT NULL,
            `status` INT NOT NULL DEFAULT 1,
            `approved_by` INT UNSIGNED DEFAULT NULL,
            `approved_at` DATETIME DEFAULT NULL,
            `rejected_by` INT UNSIGNED DEFAULT NULL,
            `rejected_at` DATETIME DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`cto_id`),
            KEY `idx_compensatory_employee_id` (`employee_id`),
            KEY `idx_compensatory_status` (`status`),
            KEY `idx_compensatory_approved_by` (`approved_by`),
            KEY `idx_compensatory_rejected_by` (`rejected_by`),
            CONSTRAINT `fk_compensatory_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE,
            CONSTRAINT `fk_compensatory_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`)
                ON UPDATE CASCADE
                ON DELETE SET NULL,
            CONSTRAINT `fk_compensatory_rejected_by` FOREIGN KEY (`rejected_by`) REFERENCES `users` (`id`)
                ON UPDATE CASCADE
                ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `cto_credits` (
            `credit_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` INT UNSIGNED NOT NULL,
            `ot_date` DATE NOT NULL,
            `ot_hours` DECIMAL(5,2) NOT NULL,
            `day_type` ENUM('weekday','weekend','holiday') NOT NULL DEFAULT 'weekday',
            `multiplier` DECIMAL(3,2) NOT NULL DEFAULT 1.00,
            `cto_hours_earned` DECIMAL(5,2) NOT NULL,
            `accrual_month` INT NOT NULL,
            `accrual_year` INT NOT NULL,
            `notes` VARCHAR(255) DEFAULT NULL,
            `created_by` INT UNSIGNED DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`credit_id`),
            KEY `idx_cto_credits_employee` (`employee_id`),
            KEY `idx_cto_credits_accrual` (`employee_id`, `accrual_year`, `accrual_month`),
            CONSTRAINT `fk_cto_credits_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
                ON UPDATE CASCADE ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function usersTableHasLegacyNameColumn(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'name'");

    return (bool) $statement->fetch();
}

function compensatoryTableUsesAutoIncrement(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `compensatory` LIKE 'cto_id'");
    $column = $statement->fetch();

    return $column && stripos((string) ($column['Extra'] ?? ''), 'auto_increment') !== false;
}

function getNextCompensatoryId(PDO $conn): int
{
    $statement = $conn->query('SELECT COALESCE(MAX(`cto_id`), 0) + 1 AS `next_id` FROM `compensatory`');

    return (int) $statement->fetchColumn();
}

function validateDate(string $value, string $label): string
{
    $trimmedValue = trim($value);

    if ($trimmedValue === '') {
        respond(422, [
            'message' => sprintf('%s is required.', $label),
        ]);
    }

    $date = DateTime::createFromFormat('Y-m-d', $trimmedValue);

    if (!$date || $date->format('Y-m-d') !== $trimmedValue) {
        respond(422, [
            'message' => sprintf('Please enter a valid %s.', strtolower($label)),
        ]);
    }

    return $trimmedValue;
}

function calculateInclusiveDays(string $startDate, string $endDate): int
{
    $start = new DateTimeImmutable($startDate);
    $end = new DateTimeImmutable($endDate);

    if ($end < $start) {
        respond(422, [
            'message' => 'End date must be on or after start date.',
        ]);
    }

    return (int) $start->diff($end)->days + 1;
}

function normalizeHoursApplied(array $payload): string
{
    $rawValue = trim((string) ($payload['hours_applied'] ?? ''));

    if ($rawValue === '') {
        respond(422, [
            'message' => 'Number of hours applied for is required.',
        ]);
    }

    if (!is_numeric($rawValue)) {
        respond(422, [
            'message' => 'Please enter a valid number of hours applied for.',
        ]);
    }

    $hoursApplied = (float) $rawValue;

    if ($hoursApplied <= 0) {
        respond(422, [
            'message' => 'Hours applied must be greater than zero.',
        ]);
    }

    if ($hoursApplied > CTO_MAX_HOURS_PER_REQUEST) {
        respond(422, [
            'message' => sprintf(
                'CTO filing is limited to a maximum of %g hours per request.',
                CTO_MAX_HOURS_PER_REQUEST
            ),
        ]);
    }

    return number_format($hoursApplied, 2, '.', '');
}

function getMonthlyAccruedHours(PDO $conn, int $employeeId, int $month, int $year): float
{
    $statement = $conn->prepare(
        'SELECT COALESCE(SUM(`cto_hours_earned`), 0) AS `total`
         FROM `cto_credits`
         WHERE `employee_id` = :employee_id
           AND `accrual_month` = :month
           AND `accrual_year` = :year'
    );
    $statement->execute([
        'employee_id' => $employeeId,
        'month' => $month,
        'year' => $year,
    ]);

    return (float) $statement->fetchColumn();
}

function getTotalCtoBalance(PDO $conn, int $employeeId): float
{
    $earnedStatement = $conn->prepare(
        'SELECT COALESCE(SUM(`cto_hours_earned`), 0) FROM `cto_credits` WHERE `employee_id` = :eid'
    );
    $earnedStatement->execute(['eid' => $employeeId]);
    $totalEarned = (float) $earnedStatement->fetchColumn();

    $usedStatement = $conn->prepare(
        'SELECT COALESCE(SUM(`hours_applied`), 0) FROM `compensatory`
         WHERE `employee_id` = :eid AND `status` IN (:approved, :pending)'
    );
    $usedStatement->execute([
        'eid' => $employeeId,
        'approved' => COMPENSATORY_STATUS_APPROVED,
        'pending' => COMPENSATORY_STATUS_PENDING,
    ]);
    $totalUsed = (float) $usedStatement->fetchColumn();

    return round($totalEarned - $totalUsed, 2);
}

function determineDayType(string $dateString): string
{
    $date = new DateTimeImmutable($dateString);
    $dayOfWeek = (int) $date->format('N');

    if ($dayOfWeek >= 6) {
        return 'weekend';
    }

    return 'weekday';
}

function getMultiplierForDayType(string $dayType): float
{
    if ($dayType === 'weekend' || $dayType === 'holiday') {
        return CTO_WEEKEND_HOLIDAY_MULTIPLIER;
    }

    return CTO_WEEKDAY_MULTIPLIER;
}

function validateCreditPayload(PDO $conn, array $payload): array
{
    $employeeId = filter_var($payload['employee_id'] ?? null, FILTER_VALIDATE_INT);

    if ($employeeId === false || $employeeId === null) {
        respond(422, ['message' => 'A valid employee is required.']);
    }

    $otDateRaw = trim((string) ($payload['ot_date'] ?? ''));

    if ($otDateRaw === '') {
        respond(422, ['message' => 'Overtime date is required.']);
    }

    $otDate = DateTime::createFromFormat('Y-m-d', $otDateRaw);

    if (!$otDate || $otDate->format('Y-m-d') !== $otDateRaw) {
        respond(422, ['message' => 'Please enter a valid overtime date.']);
    }

    $otHoursRaw = trim((string) ($payload['ot_hours'] ?? ''));

    if ($otHoursRaw === '' || !is_numeric($otHoursRaw)) {
        respond(422, ['message' => 'Please enter valid overtime hours.']);
    }

    $otHours = (float) $otHoursRaw;

    if ($otHours <= 0) {
        respond(422, ['message' => 'Overtime hours must be greater than zero.']);
    }

    if ($otHours > 24) {
        respond(422, ['message' => 'Overtime hours cannot exceed 24 in a single day.']);
    }

    $dayType = trim((string) ($payload['day_type'] ?? ''));

    if ($dayType === '') {
        $dayType = determineDayType($otDateRaw);
    }

    if (!in_array($dayType, ['weekday', 'weekend', 'holiday'], true)) {
        respond(422, ['message' => 'Invalid day type. Must be weekday, weekend, or holiday.']);
    }

    $multiplier = getMultiplierForDayType($dayType);
    $ctoHoursEarned = round($otHours * $multiplier, 2);
    $accrualMonth = (int) $otDate->format('n');
    $accrualYear = (int) $otDate->format('Y');

    $currentMonthlyTotal = getMonthlyAccruedHours($conn, (int) $employeeId, $accrualMonth, $accrualYear);
    $projectedTotal = $currentMonthlyTotal + $ctoHoursEarned;

    if ($projectedTotal > CTO_MONTHLY_ACCRUAL_LIMIT) {
        $remainingHours = round(CTO_MONTHLY_ACCRUAL_LIMIT - $currentMonthlyTotal, 2);
        respond(422, [
            'message' => sprintf(
                'Monthly CTO accrual limit of %g hours would be exceeded. Current accrual: %g hrs. Remaining capacity: %g hrs.',
                CTO_MONTHLY_ACCRUAL_LIMIT,
                $currentMonthlyTotal,
                max(0, $remainingHours)
            ),
        ]);
    }

    return [
        'employee_id' => (int) $employeeId,
        'ot_date' => $otDateRaw,
        'ot_hours' => number_format($otHours, 2, '.', ''),
        'day_type' => $dayType,
        'multiplier' => number_format($multiplier, 2, '.', ''),
        'cto_hours_earned' => number_format($ctoHoursEarned, 2, '.', ''),
        'accrual_month' => $accrualMonth,
        'accrual_year' => $accrualYear,
        'notes' => trim((string) ($payload['notes'] ?? '')),
        'created_by' => filter_var($payload['created_by'] ?? null, FILTER_VALIDATE_INT) ?: null,
    ];
}

function fetchCtoCreditsForEmployee(PDO $conn, int $employeeId): array
{
    $statement = $conn->prepare(
        'SELECT * FROM `cto_credits` WHERE `employee_id` = :eid ORDER BY `ot_date` DESC, `credit_id` DESC'
    );
    $statement->execute(['eid' => $employeeId]);

    return $statement->fetchAll();
}

function fetchCtoCreditsSummary(PDO $conn, int $employeeId): array
{
    $totalEarnedStmt = $conn->prepare(
        'SELECT COALESCE(SUM(`cto_hours_earned`), 0) FROM `cto_credits` WHERE `employee_id` = :eid'
    );
    $totalEarnedStmt->execute(['eid' => $employeeId]);
    $totalEarned = (float) $totalEarnedStmt->fetchColumn();

    $usedApprovedStmt = $conn->prepare(
        'SELECT COALESCE(SUM(`hours_applied`), 0) FROM `compensatory`
         WHERE `employee_id` = :eid AND `status` = :approved'
    );
    $usedApprovedStmt->execute(['eid' => $employeeId, 'approved' => COMPENSATORY_STATUS_APPROVED]);
    $usedApproved = (float) $usedApprovedStmt->fetchColumn();

    $pendingStmt = $conn->prepare(
        'SELECT COALESCE(SUM(`hours_applied`), 0) FROM `compensatory`
         WHERE `employee_id` = :eid AND `status` = :pending'
    );
    $pendingStmt->execute(['eid' => $employeeId, 'pending' => COMPENSATORY_STATUS_PENDING]);
    $pendingHours = (float) $pendingStmt->fetchColumn();

    $now = new DateTimeImmutable('now');
    $currentMonth = (int) $now->format('n');
    $currentYear = (int) $now->format('Y');
    $monthlyAccrued = getMonthlyAccruedHours($conn, $employeeId, $currentMonth, $currentYear);

    return [
        'total_earned' => round($totalEarned, 2),
        'total_used' => round($usedApproved, 2),
        'pending_hours' => round($pendingHours, 2),
        'available_balance' => round($totalEarned - $usedApproved - $pendingHours, 2),
        'monthly_accrued' => round($monthlyAccrued, 2),
        'monthly_remaining' => round(max(0, CTO_MONTHLY_ACCRUAL_LIMIT - $monthlyAccrued), 2),
        'monthly_limit' => CTO_MONTHLY_ACCRUAL_LIMIT,
        'max_hours_per_request' => CTO_MAX_HOURS_PER_REQUEST,
    ];
}

function fetchEmployeeProfileByEmail(PDO $conn, string $email): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            `employees`.`email`,
            `employees`.`e_signature`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`
         FROM `employees`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `employees`.`email` = :email
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
    ]);

    $employee = $statement->fetch();

    if (!$employee) {
        return null;
    }

    return [
        'designation' => $employee['designation'] ?? '',
        'division' => $employee['division'] ?? '',
        'email' => $employee['email'] ?? '',
        'e_signature' => buildPublicUrl(trim((string) ($employee['e_signature'] ?? ''))),
        'employee_code' => $employee['employee_id'] ?? '',
        'employee_record_id' => (int) $employee['id'],
        'full_name' => trim(implode(' ', array_filter([
            $employee['first_name'] ?? '',
            $employee['middle_name'] ?? '',
            $employee['last_name'] ?? '',
        ]))),
    ];
}

function fetchEmployeeProfileById(PDO $conn, int $employeeRecordId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            `employees`.`email`,
            `employees`.`e_signature`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`
         FROM `employees`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `employees`.`id` = :employee_id
         LIMIT 1"
    );
    $statement->execute([
        'employee_id' => $employeeRecordId,
    ]);

    $employee = $statement->fetch();

    if (!$employee) {
        return null;
    }

    return [
        'designation' => $employee['designation'] ?? '',
        'division' => $employee['division'] ?? '',
        'email' => $employee['email'] ?? '',
        'e_signature' => buildPublicUrl(trim((string) ($employee['e_signature'] ?? ''))),
        'employee_code' => $employee['employee_id'] ?? '',
        'employee_record_id' => (int) $employee['id'],
        'full_name' => trim(implode(' ', array_filter([
            $employee['first_name'] ?? '',
            $employee['middle_name'] ?? '',
            $employee['last_name'] ?? '',
        ]))),
    ];
}

function getCurrentEmployeeIdYear(): string
{
    return (new DateTimeImmutable('now'))->format('Y');
}

function formatEmployeeCode(string $year, int $sequence): string
{
    return sprintf('EMP%s-%02d', $year, $sequence);
}

function generateNextEmployeeCode(PDO $conn): string
{
    $year = getCurrentEmployeeIdYear();
    $statement = $conn->prepare(
        "SELECT MAX(CAST(SUBSTRING_INDEX(`employee_id`, '-', -1) AS UNSIGNED)) AS `max_sequence`
         FROM `employees`
         WHERE `employee_id` REGEXP :employee_id_pattern"
    );
    $statement->execute([
        'employee_id_pattern' => '^EMP' . $year . '-[0-9]+$',
    ]);

    $maxSequence = (int) ($statement->fetchColumn() ?: 0);

    return formatEmployeeCode($year, $maxSequence + 1);
}

function fetchDefaultDivisionAndDesignation(PDO $conn): ?array
{
    $statement = $conn->query(
        "SELECT
            `divisions`.`id` AS `division_id`,
            `designations`.`id` AS `designation_id`
         FROM `designations`
         INNER JOIN `divisions` ON `divisions`.`id` = `designations`.`division_id`
         ORDER BY `divisions`.`id` ASC, `designations`.`id` ASC
         LIMIT 1"
    );

    $row = $statement->fetch();

    if (!$row) {
        return null;
    }

    return [
        'designation_id' => (int) $row['designation_id'],
        'division_id' => (int) $row['division_id'],
    ];
}

function extractNamePartsFromIdentity(string $value): array
{
    $localPart = trim(strtolower(strtok($value, '@') ?: $value));
    $segments = preg_split('/[^a-z0-9]+/i', $localPart) ?: [];
    $segments = array_values(array_filter($segments, static fn ($segment) => $segment !== ''));

    if ($segments === []) {
        return [
            'first_name' => 'Employee',
            'last_name' => 'User',
        ];
    }

    $firstName = ucfirst($segments[0]);
    $lastName = count($segments) > 1 ? ucfirst($segments[count($segments) - 1]) : 'User';

    return [
        'first_name' => $firstName,
        'last_name' => $lastName,
    ];
}

function provisionEmployeeProfileForEmail(PDO $conn, string $email): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `users`.`username`,
            `users`.`email`
         FROM `users`
         WHERE `users`.`email` = :email
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
    ]);

    $user = $statement->fetch();

    if (!$user) {
        return null;
    }

    $defaults = fetchDefaultDivisionAndDesignation($conn);

    if ($defaults === null) {
        return null;
    }

    $nameParts = extractNamePartsFromIdentity((string) ($user['username'] ?? $email));
    $employeeCode = generateNextEmployeeCode($conn);
    $insertStatement = $conn->prepare(
        'INSERT INTO `employees` (
            `employee_id`,
            `first_name`,
            `last_name`,
            `email`,
            `division_id`,
            `designation_id`,
            `status`
        ) VALUES (
            :employee_id,
            :first_name,
            :last_name,
            :email,
            :division_id,
            :designation_id,
            :status
        )'
    );
    $insertStatement->execute([
        'designation_id' => $defaults['designation_id'],
        'division_id' => $defaults['division_id'],
        'email' => $email,
        'employee_id' => $employeeCode,
        'first_name' => $nameParts['first_name'],
        'last_name' => $nameParts['last_name'],
        'status' => 'Active',
    ]);

    return fetchEmployeeProfileById($conn, (int) $conn->lastInsertId());
}

function validateCreatePayload(PDO $conn, array $payload): array
{
    $employeeId = filter_var($payload['employee_id'] ?? null, FILTER_VALIDATE_INT);
    $employeeEmail = trim((string) ($payload['employee_email'] ?? ''));
    $hoursApplied = normalizeHoursApplied($payload);
    $startDate = validateDate((string) ($payload['start_date'] ?? ''), 'Start date');
    $endDate = validateDate((string) ($payload['end_date'] ?? ''), 'End date');

    if ($employeeId === false && ($employeeEmail === '' || !filter_var($employeeEmail, FILTER_VALIDATE_EMAIL))) {
        respond(422, [
            'message' => 'A valid employee is required.',
        ]);
    }

    $employeeProfile = $employeeId !== false && $employeeId !== null
        ? fetchEmployeeProfileById($conn, (int) $employeeId)
        : fetchEmployeeProfileByEmail($conn, $employeeEmail);

    if ($employeeProfile === null && $employeeEmail !== '') {
        $employeeProfile = provisionEmployeeProfileForEmail($conn, $employeeEmail);
    }

    if ($employeeProfile === null) {
        respond(422, [
            'message' => 'The selected employee record was not found.',
        ]);
    }

    calculateInclusiveDays($startDate, $endDate);

    $balance = getTotalCtoBalance($conn, $employeeProfile['employee_record_id']);

    if ($balance < (float) $hoursApplied) {
        respond(422, [
            'message' => sprintf(
                'Insufficient CTO balance. Available: %g hrs. Requested: %s hrs.',
                $balance,
                $hoursApplied
            ),
        ]);
    }

    return [
        'employee_id' => $employeeProfile['employee_record_id'],
        'end_date' => $endDate,
        'hours_applied' => $hoursApplied,
        'start_date' => $startDate,
        'status' => COMPENSATORY_STATUS_PENDING,
    ];
}

function validateEditPayload(PDO $conn, array $payload): array
{
    $validatedPayload = validateCreatePayload($conn, $payload);

    return [
        'employee_id' => $validatedPayload['employee_id'],
        'end_date' => $validatedPayload['end_date'],
        'hours_applied' => $validatedPayload['hours_applied'],
        'start_date' => $validatedPayload['start_date'],
        'status' => COMPENSATORY_STATUS_PENDING,
    ];
}

function validateDecisionPayload(array $payload): array
{
    $status = filter_var($payload['status'] ?? null, FILTER_VALIDATE_INT);
    $adminUserId = filter_var($payload['admin_user_id'] ?? null, FILTER_VALIDATE_INT);

    if (!in_array($status, [COMPENSATORY_STATUS_APPROVED, COMPENSATORY_STATUS_REJECTED, COMPENSATORY_STATUS_CANCELLED], true)) {
        respond(422, [
            'message' => 'A valid decision status is required.',
        ]);
    }

    if (
        in_array($status, [COMPENSATORY_STATUS_APPROVED, COMPENSATORY_STATUS_REJECTED], true) &&
        ($adminUserId === false || $adminUserId === null)
    ) {
        respond(422, [
            'message' => 'A valid admin user id is required.',
        ]);
    }

    return [
        'admin_user_id' => ($adminUserId === false || $adminUserId === null)
            ? null
            : (int) $adminUserId,
        'status' => (int) $status,
    ];
}

function fetchCompensatoryRequests(PDO $conn, bool $hasLegacyNameColumn, ?string $employeeEmail = null): array
{
    $approverDisplaySelect = $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`approved_user`.`username`, ''), `approved_user`.`name`, `approved_user`.`email`, '')"
        : "COALESCE(NULLIF(`approved_user`.`username`, ''), `approved_user`.`email`, '')";
    $rejectorDisplaySelect = $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`rejected_user`.`username`, ''), `rejected_user`.`name`, `rejected_user`.`email`, '')"
        : "COALESCE(NULLIF(`rejected_user`.`username`, ''), `rejected_user`.`email`, '')";
    $query = "SELECT
            `compensatory`.`cto_id`,
            CONCAT('CTO-', LPAD(`compensatory`.`cto_id`, 3, '0')) AS `request_code`,
            `compensatory`.`employee_id` AS `employee_record_id`,
            `employees`.`employee_id` AS `employee_code`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `employee_name`,
            `employees`.`email` AS `employee_email`,
            COALESCE(`employees`.`e_signature`, '') AS `employee_signature`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`,
            `compensatory`.`hours_applied`,
            `compensatory`.`start_date`,
            `compensatory`.`end_date`,
            DATEDIFF(`compensatory`.`end_date`, `compensatory`.`start_date`) + 1 AS `inclusive_days`,
            `compensatory`.`status`,
            CASE `compensatory`.`status`
                WHEN 1 THEN 'Pending'
                WHEN 2 THEN 'Approved'
                WHEN 3 THEN 'Rejected'
                WHEN 4 THEN 'Cancelled'
                ELSE 'Unknown'
            END AS `status_label`,
            `compensatory`.`approved_by`,
            `compensatory`.`approved_at`,
            COALESCE(`approved_user`.`email`, '') AS `approved_by_email`,
            COALESCE(`approved_role`.`name`, '') AS `approved_by_role`,
            COALESCE(`approved_employee`.`e_signature`, '') AS `approved_by_signature`,
            `compensatory`.`rejected_by`,
            `compensatory`.`rejected_at`,
            `compensatory`.`created_at`,
            {$approverDisplaySelect} AS `approved_by_name`,
            {$rejectorDisplaySelect} AS `rejected_by_name`,
            COALESCE((
                SELECT SUM(`cto_credits`.`cto_hours_earned`)
                FROM `cto_credits`
                WHERE `cto_credits`.`employee_id` = `compensatory`.`employee_id`
            ), 0) AS `total_hours_earned`
         FROM `compensatory`
         INNER JOIN `employees` ON `employees`.`id` = `compensatory`.`employee_id`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `users` AS `approved_user` ON `approved_user`.`id` = `compensatory`.`approved_by`
         LEFT JOIN `roles` AS `approved_role` ON `approved_role`.`id` = `approved_user`.`role_id`
         LEFT JOIN `employees` AS `approved_employee`
            ON LOWER(TRIM(`approved_employee`.`email`)) = LOWER(TRIM(`approved_user`.`email`))
         LEFT JOIN `users` AS `rejected_user` ON `rejected_user`.`id` = `compensatory`.`rejected_by`";
    $params = [];

    if ($employeeEmail !== null) {
        $query .= ' WHERE `employees`.`email` = :employee_email';
        $params['employee_email'] = $employeeEmail;
    }

    $query .= ' ORDER BY `compensatory`.`created_at` DESC, `compensatory`.`cto_id` DESC';
    $statement = $conn->prepare($query);
    $statement->execute($params);

    $requests = $statement->fetchAll();

    return array_map(static function (array $request): array {
        $request['employee_signature'] = buildPublicUrl(
            trim((string) ($request['employee_signature'] ?? ''))
        );
        $request['approved_by_signature'] = buildPublicUrl(
            trim((string) ($request['approved_by_signature'] ?? ''))
        );

        return $request;
    }, $requests);
}

function fetchCompensatoryRequestById(PDO $conn, bool $hasLegacyNameColumn, int $compensatoryId): ?array
{
    $requests = fetchCompensatoryRequests($conn, $hasLegacyNameColumn);

    foreach ($requests as $request) {
        if ((int) $request['cto_id'] === $compensatoryId) {
            return $request;
        }
    }

    return null;
}

try {
    ensureCompensatoryTableExists($conn);
    $hasLegacyNameColumn = usersTableHasLegacyNameColumn($conn);

    $action = trim((string) ($_GET['action'] ?? ''));

    if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'add_credit') {
        $payload = validateCreditPayload($conn, parseJsonPayload());

        $statement = $conn->prepare(
            'INSERT INTO `cto_credits` (
                `employee_id`, `ot_date`, `ot_hours`, `day_type`, `multiplier`,
                `cto_hours_earned`, `accrual_month`, `accrual_year`, `notes`, `created_by`
            ) VALUES (
                :employee_id, :ot_date, :ot_hours, :day_type, :multiplier,
                :cto_hours_earned, :accrual_month, :accrual_year, :notes, :created_by
            )'
        );
        $statement->execute($payload);

        $summary = fetchCtoCreditsSummary($conn, $payload['employee_id']);

        respond(201, [
            'message' => sprintf(
                'CTO credit of %s hours recorded (OT: %s hrs × %s multiplier).',
                $payload['cto_hours_earned'],
                $payload['ot_hours'],
                $payload['multiplier']
            ),
            'credit' => [
                'credit_id' => (int) $conn->lastInsertId(),
                'employee_id' => $payload['employee_id'],
                'ot_date' => $payload['ot_date'],
                'ot_hours' => $payload['ot_hours'],
                'day_type' => $payload['day_type'],
                'multiplier' => $payload['multiplier'],
                'cto_hours_earned' => $payload['cto_hours_earned'],
            ],
            'balance' => $summary,
        ]);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'credits') {
        $employeeIdParam = filter_var($_GET['employee_id'] ?? null, FILTER_VALIDATE_INT);

        if ($employeeIdParam === false || $employeeIdParam === null) {
            respond(422, ['message' => 'A valid employee ID is required.']);
        }

        $credits = fetchCtoCreditsForEmployee($conn, $employeeIdParam);
        $summary = fetchCtoCreditsSummary($conn, $employeeIdParam);

        respond(200, [
            'credits' => $credits,
            'balance' => $summary,
        ]);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'balance') {
        $employeeIdParam = filter_var($_GET['employee_id'] ?? null, FILTER_VALIDATE_INT);

        if ($employeeIdParam === false || $employeeIdParam === null) {
            respond(422, ['message' => 'A valid employee ID is required.']);
        }

        respond(200, [
            'balance' => fetchCtoCreditsSummary($conn, $employeeIdParam),
        ]);
    }

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            $employeeEmail = isset($_GET['employee_email'])
                ? trim((string) $_GET['employee_email'])
                : null;

            if ($employeeEmail !== null && $employeeEmail !== '' && !filter_var($employeeEmail, FILTER_VALIDATE_EMAIL)) {
                respond(422, [
                    'message' => 'Please provide a valid employee email.',
                ]);
            }

            $employeeProfile = $employeeEmail ? fetchEmployeeProfileByEmail($conn, $employeeEmail) : null;
            $balanceSummary = null;

            if ($employeeProfile) {
                $balanceSummary = fetchCtoCreditsSummary($conn, $employeeProfile['employee_record_id']);
            }

            respond(200, [
                'employee' => $employeeProfile,
                'compensatoryRequests' => fetchCompensatoryRequests(
                    $conn,
                    $hasLegacyNameColumn,
                    $employeeEmail ?: null
                ),
                'ctoBalance' => $balanceSummary,
            ]);
            break;

        case 'POST':
            enforceRequestLimit($conn, 'compensatory_limit', 'compensatory request');
            $payload = validateCreatePayload($conn, parseJsonPayload());
            $usesAutoIncrement = compensatoryTableUsesAutoIncrement($conn);
            $insertedCompensatoryId = null;

            if ($usesAutoIncrement) {
                $statement = $conn->prepare(
                    'INSERT INTO `compensatory` (
                        `employee_id`,
                        `hours_applied`,
                        `start_date`,
                        `end_date`,
                        `status`
                    ) VALUES (
                        :employee_id,
                        :hours_applied,
                        :start_date,
                        :end_date,
                        :status
                    )'
                );
            } else {
                $insertedCompensatoryId = getNextCompensatoryId($conn);
                $statement = $conn->prepare(
                    'INSERT INTO `compensatory` (
                        `cto_id`,
                        `employee_id`,
                        `hours_applied`,
                        `start_date`,
                        `end_date`,
                        `status`
                    ) VALUES (
                        :cto_id,
                        :employee_id,
                        :hours_applied,
                        :start_date,
                        :end_date,
                        :status
                    )'
                );
                $payload['cto_id'] = $insertedCompensatoryId;
            }

            $statement->execute($payload);

            if ($insertedCompensatoryId === null) {
                $insertedCompensatoryId = (int) $conn->lastInsertId();
            }

            respond(201, [
                'message' => 'Compensatory time off submitted successfully.',
                'compensatoryRequest' => fetchCompensatoryRequestById(
                    $conn,
                    $hasLegacyNameColumn,
                    $insertedCompensatoryId
                ),
            ]);
            break;

        case 'PUT':
            $compensatoryId = getCompensatoryIdFromQuery();

            if ($compensatoryId === null) {
                respond(422, [
                    'message' => 'A valid compensatory request id is required.',
                ]);
            }

            $existingRequest = fetchCompensatoryRequestById($conn, $hasLegacyNameColumn, $compensatoryId);

            if ($existingRequest === null) {
                respond(404, [
                    'message' => 'The selected compensatory request was not found.',
                ]);
            }

            $rawPayload = parseJsonPayload();

            if (($rawPayload['mode'] ?? '') === 'edit') {
                if ((int) $existingRequest['status'] !== COMPENSATORY_STATUS_PENDING) {
                    respond(422, [
                        'message' => 'Only pending compensatory requests can be edited.',
                    ]);
                }

                $payload = validateEditPayload($conn, $rawPayload);
                $statement = $conn->prepare(
                    'UPDATE `compensatory`
                     SET
                        `employee_id` = :employee_id,
                        `hours_applied` = :hours_applied,
                        `start_date` = :start_date,
                        `end_date` = :end_date,
                        `status` = :status,
                        `approved_by` = NULL,
                        `approved_at` = NULL,
                        `rejected_by` = NULL,
                        `rejected_at` = NULL
                     WHERE `cto_id` = :cto_id'
                );
                $statement->execute([
                    'cto_id' => $compensatoryId,
                    'employee_id' => $payload['employee_id'],
                    'end_date' => $payload['end_date'],
                    'hours_applied' => $payload['hours_applied'],
                    'start_date' => $payload['start_date'],
                    'status' => $payload['status'],
                ]);

                respond(200, [
                    'message' => 'Compensatory request updated successfully.',
                    'compensatoryRequest' => fetchCompensatoryRequestById($conn, $hasLegacyNameColumn, $compensatoryId),
                ]);
            }

            $payload = validateDecisionPayload($rawPayload);

            if (
                in_array($payload['status'], [COMPENSATORY_STATUS_APPROVED, COMPENSATORY_STATUS_REJECTED], true) &&
                $payload['admin_user_id'] !== null &&
                isUserTryingToReviewOwnRequest(
                    $conn,
                    $payload['admin_user_id'],
                    $existingRequest['employee_email'] ?? null
                )
            ) {
                respond(403, [
                    'message' => 'You cannot approve or reject your own compensatory request. Another user must review it.',
                ]);
            }

            $isApproved = $payload['status'] === COMPENSATORY_STATUS_APPROVED;
            $isRejected = $payload['status'] === COMPENSATORY_STATUS_REJECTED;
            $statement = $conn->prepare(
                'UPDATE `compensatory`
                 SET
                    `status` = :status,
                    `approved_by` = :approved_by,
                    `approved_at` = :approved_at,
                    `rejected_by` = :rejected_by,
                    `rejected_at` = :rejected_at
                 WHERE `cto_id` = :cto_id'
            );
            $statement->execute([
                'approved_at' => $isApproved ? (new DateTimeImmutable())->format('Y-m-d H:i:s') : null,
                'approved_by' => $isApproved ? $payload['admin_user_id'] : null,
                'cto_id' => $compensatoryId,
                'rejected_at' => $isRejected ? (new DateTimeImmutable())->format('Y-m-d H:i:s') : null,
                'rejected_by' => $isRejected ? $payload['admin_user_id'] : null,
                'status' => $payload['status'],
            ]);

            respond(200, [
                'message' => 'Compensatory request updated successfully.',
                'compensatoryRequest' => fetchCompensatoryRequestById($conn, $hasLegacyNameColumn, $compensatoryId),
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (PDOException $exception) {
    respond(500, [
        'message' => 'Unable to process compensatory requests right now.',
    ]);
}
?>
