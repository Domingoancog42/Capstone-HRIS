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
require_once __DIR__ . '/loan-helper.php';
require_once __DIR__ . '/session-guard.php';

const PAYROLL_MANAGE_ROLES = ['Admin', 'HR Head'];
const PAYROLL_READ_ROLES = ['Admin', 'HR Head', 'HR Staff', 'Chief', 'Regional Director'];
const PAYROLL_EMPLOYEE_TYPES = ['Regular', 'JO', 'Contractual'];
const PAYROLL_WORK_DAYS_PER_MONTH = 22;

const PAYROLL_DEDUCTION_COLUMNS = [
    'gsis',
    'lr',
    'emergency_loan',
    'policy_loan',
    'oul_1',
    'oul_2',
    'oul_loan_1',
    'oul_loan_2',
    'gsis_housing_loan',
    'educational_loan',
    'compute_loan',
    'gfal',
    'gsis_mpl',
    'gsis_mpl_lite',
    'cpl',
    'phic_premium',
    'hdmf',
    'hdmf_mpl',
    'hdmf_calamity_loan',
    'housing_loan',
    'mp2',
    'lbp_salary_loan',
    'cola_disallowance',
    'praise_disallowance',
    'enp_mowel',
    'ucpb_salary_loan',
    'mgbea_10',
    'wtax',
];

const PAYROLL_STORED_DEDUCTION_COLUMNS = [
    'lr',
    'emergency_loan',
    'policy_loan',
    'oul_1',
    'oul_2',
    'oul_loan_1',
    'oul_loan_2',
    'gsis_housing_loan',
    'educational_loan',
    'compute_loan',
    'gfal',
    'gsis_mpl',
    'gsis_mpl_lite',
    'cpl',
    'hdmf_mpl',
    'hdmf_calamity_loan',
    'housing_loan',
    'mp2',
    'lbp_salary_loan',
    'cola_disallowance',
    'praise_disallowance',
    'enp_mowel',
    'ucpb_salary_loan',
    'mgbea_10',
];

const GSIS_TYPE_TO_DEDUCTION_KEY = [
    'L&R' => 'lr',
    'Emergency Loan' => 'emergency_loan',
    'Policy Loan' => 'policy_loan',
    'GFAL' => 'gfal',
    'MPL' => 'gsis_mpl',
    'MPL LITE' => 'gsis_mpl_lite',
    'CPL' => 'cpl',
];

const HDMF_TYPE_TO_DEDUCTION_KEY = [
    'PREMIUM' => 'hdmf',
    'MPL' => 'hdmf_mpl',
    'CALAMITY LOAN' => 'hdmf_calamity_loan',
    'HOUSING LOAN' => 'housing_loan',
    'MP2' => 'mp2',
];

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function parseJsonPayload(): array
{
    $rawPayload = file_get_contents('php://input');

    if ($rawPayload === '' && PHP_SAPI === 'cli') {
        $rawPayload = file_get_contents('php://stdin');
    }

    $payload = json_decode($rawPayload, true);
    return is_array($payload) ? $payload : [];
}

function getCurrentUser(): array
{
    return getSessionUser() ?? [];
}

function getCurrentUserRole(): string
{
    return trim((string) (getCurrentUser()['role'] ?? ''));
}

function requireAnyRole(array $allowedRoles, string $message): void
{
    if (!in_array(getCurrentUserRole(), $allowedRoles, true)) {
        respond(403, [
            'message' => $message,
        ]);
    }
}

function requestWantsSelfScope(): bool
{
    return filter_var($_GET['self'] ?? false, FILTER_VALIDATE_BOOLEAN);
}

function money($value): float
{
    return round((float) $value, 2);
}

function normalizeEmploymentType(?string $value): string
{
    $normalizedValue = strtolower(trim((string) $value));
    $aliases = [
        'contract of service' => 'JO',
        'contractual' => 'Contractual',
        'jo' => 'JO',
        'job order' => 'JO',
        'permanent' => 'Regular',
        'regular' => 'Regular',
    ];

    return $aliases[$normalizedValue] ?? trim((string) $value);
}

function validateEmploymentType($value): string
{
    $employmentType = normalizeEmploymentType((string) $value);

    if (!in_array($employmentType, PAYROLL_EMPLOYEE_TYPES, true)) {
        respond(422, [
            'message' => 'Please select a valid employment type.',
        ]);
    }

    return $employmentType;
}

function normalizeEmployeeIds($value): array
{
    if (is_string($value)) {
        $value = array_filter(array_map('trim', explode(',', $value)));
    }

    if (!is_array($value)) {
        return [];
    }

    $ids = [];

    foreach ($value as $rawId) {
        $employeeId = filter_var($rawId, FILTER_VALIDATE_INT);

        if ($employeeId === false || $employeeId < 1) {
            continue;
        }

        $ids[(int) $employeeId] = (int) $employeeId;
    }

    return array_values($ids);
}

function createPlaceholders(array $values, string $prefix, array &$params): string
{
    $placeholders = [];

    foreach (array_values($values) as $index => $value) {
        $parameterName = sprintf('%s_%d', $prefix, $index);
        $placeholders[] = ':' . $parameterName;
        $params[$parameterName] = $value;
    }

    return implode(', ', $placeholders);
}

function payrollColumnExists(PDO $conn, string $tableName, string $columnName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`COLUMNS`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
           AND `COLUMN_NAME` = :column_name
         LIMIT 1'
    );
    $statement->execute([
        'column_name' => $columnName,
        'table_name' => $tableName,
    ]);

    return (bool) $statement->fetchColumn();
}

function payrollIndexExists(PDO $conn, string $tableName, string $indexName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`STATISTICS`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
           AND `INDEX_NAME` = :index_name
         LIMIT 1'
    );
    $statement->execute([
        'index_name' => $indexName,
        'table_name' => $tableName,
    ]);

    return (bool) $statement->fetchColumn();
}

function ensurePayrollBatchColumns(PDO $conn): void
{
    if (!payrollColumnExists($conn, 'payroll', 'batch_id')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD COLUMN `batch_id` VARCHAR(36) NULL DEFAULT NULL AFTER `payroll_id`'
        );
    }

    if (!payrollColumnExists($conn, 'payroll', 'batch_seq')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD COLUMN `batch_seq` INT UNSIGNED NULL DEFAULT NULL AFTER `batch_id`'
        );
    }

    if (!payrollIndexExists($conn, 'payroll', 'idx_payroll_batch_id')) {
        $conn->exec('CREATE INDEX `idx_payroll_batch_id` ON `payroll` (`batch_id`)');
    }

    if (!payrollIndexExists($conn, 'payroll', 'idx_payroll_batch_seq')) {
        $conn->exec('CREATE INDEX `idx_payroll_batch_seq` ON `payroll` (`batch_seq`)');
    }

    backfillPayrollBatchMetadata($conn);
}

function backfillPayrollBatchMetadata(PDO $conn): void
{
    $missingBatchIds = (int) $conn
        ->query("SELECT COUNT(*) FROM `payroll` WHERE `batch_id` IS NULL OR `batch_id` = ''")
        ->fetchColumn();

    if ($missingBatchIds > 0) {
        $rows = $conn->query(
            "SELECT `payroll_id`, `period_start`, `period_end`, `created_at`, `batch_id`
             FROM `payroll`
             ORDER BY `created_at` ASC, `payroll_id` ASC"
        )->fetchAll();
        $updateBatchId = $conn->prepare(
            'UPDATE `payroll` SET `batch_id` = :batch_id WHERE `payroll_id` = :payroll_id'
        );
        $batchesByPeriod = [];

        foreach ($rows as $row) {
            if (trim((string) ($row['batch_id'] ?? '')) !== '') {
                continue;
            }

            $periodKey = ($row['period_start'] ?? '') . '|' . ($row['period_end'] ?? '');
            $createdAt = strtotime((string) ($row['created_at'] ?? '')) ?: 0;
            $batchId = null;

            foreach ($batchesByPeriod[$periodKey] ?? [] as $batchInfo) {
                if (abs($createdAt - $batchInfo['created_at']) <= 5) {
                    $batchId = $batchInfo['batch_id'];
                    break;
                }
            }

            if ($batchId === null) {
                $batchId = bin2hex(random_bytes(16));
                $batchesByPeriod[$periodKey][] = [
                    'batch_id' => $batchId,
                    'created_at' => $createdAt,
                ];
            }

            $updateBatchId->execute([
                'batch_id' => $batchId,
                'payroll_id' => (int) $row['payroll_id'],
            ]);
        }
    }

    $nextSequence = (int) $conn
        ->query('SELECT COALESCE(MAX(`batch_seq`), 0) + 1 FROM `payroll`')
        ->fetchColumn();
    $batchesMissingSequence = $conn->query(
        "SELECT `batch_id`
         FROM `payroll`
         WHERE `batch_id` IS NOT NULL AND `batch_id` <> ''
         GROUP BY `batch_id`
         HAVING MIN(COALESCE(`batch_seq`, 0)) = 0
         ORDER BY MIN(`created_at`) ASC, MIN(`payroll_id`) ASC"
    )->fetchAll();
    $updateSequence = $conn->prepare(
        'UPDATE `payroll` SET `batch_seq` = :batch_seq WHERE `batch_id` = :batch_id'
    );

    foreach ($batchesMissingSequence as $batch) {
        $updateSequence->execute([
            'batch_id' => (string) $batch['batch_id'],
            'batch_seq' => $nextSequence,
        ]);
        $nextSequence += 1;
    }
}

function validateDateValue($value, string $label): string
{
    $normalizedValue = trim((string) $value);
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $normalizedValue);

    if (!$date || $date->format('Y-m-d') !== $normalizedValue) {
        respond(422, [
            'message' => sprintf('Please provide a valid %s.', $label),
        ]);
    }

    return $normalizedValue;
}

function resolvePeriodFromInput(array $source): array
{
    $periodStart = trim((string) ($source['period_start'] ?? ''));
    $periodEnd = trim((string) ($source['period_end'] ?? ''));

    if ($periodStart !== '' || $periodEnd !== '') {
        $start = validateDateValue($periodStart, 'period start date');
        $end = validateDateValue($periodEnd, 'period end date');

        if ($start > $end) {
            respond(422, [
                'message' => 'Payroll period start date must be before or equal to the end date.',
            ]);
        }

        $startDate = DateTimeImmutable::createFromFormat('!Y-m-d', $start);

        return [
            'end_date' => $end,
            'month' => (int) $startDate->format('n'),
            'start_date' => $start,
            'year' => (int) $startDate->format('Y'),
        ];
    }

    $month = filter_var($source['month'] ?? null, FILTER_VALIDATE_INT);
    $year = filter_var($source['year'] ?? null, FILTER_VALIDATE_INT);

    if ($month === false || $month < 1 || $month > 12) {
        $month = (int) (new DateTimeImmutable('now'))->format('n');
    }

    if ($year === false || $year < 1900 || $year > 2200) {
        $year = (int) (new DateTimeImmutable('now'))->format('Y');
    }

    $startDate = DateTimeImmutable::createFromFormat('!Y-n-j', sprintf('%d-%d-1', $year, $month));
    $endDate = $startDate->modify('last day of this month');

    return [
        'end_date' => $endDate->format('Y-m-d'),
        'month' => $month,
        'start_date' => $startDate->format('Y-m-d'),
        'year' => $year,
    ];
}

function buildPeriodPayload(array $period): array
{
    $startDate = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $period['start_date']);
    $endDate = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $period['end_date']);
    $label = $startDate->format('F Y');

    if ($startDate->format('Y-m') !== $endDate->format('Y-m')) {
        $label = sprintf('%s - %s', $startDate->format('M j, Y'), $endDate->format('M j, Y'));
    }

    return [
        'end_date' => $endDate->format('Y-m-d'),
        'label' => $label,
        'month' => (int) $period['month'],
        'start_date' => $startDate->format('Y-m-d'),
        'year' => (int) $period['year'],
    ];
}

function buildPayrollCode(array $record): string
{
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', (string) ($record['period_start'] ?? date('Y-m-d')));
    $year = $date ? (int) $date->format('Y') : (int) date('Y');
    $seq = (int) ($record['batch_seq'] ?? $record['payroll_id'] ?? 0);

    return sprintf('PR-%d-%04d', $year, $seq);
}

function fetchSessionEmployee(PDO $conn): ?array
{
    $email = trim((string) (getCurrentUser()['email'] ?? ''));

    if ($email === '') {
        return null;
    }

    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            `employees`.`email`,
            `employees`.`division_id`,
            COALESCE(`divisions`.`name`, '') AS `division_name`
         FROM `employees`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE LOWER(TRIM(`employees`.`email`)) = LOWER(TRIM(:email))
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
    ]);

    $employee = $statement->fetch();
    return $employee ?: null;
}

function fetchDivision(PDO $conn, int $divisionId): ?array
{
    $statement = $conn->prepare(
        'SELECT `id`, `name`, COALESCE(`is_archived`, 0) AS `is_archived`
         FROM `divisions`
         WHERE `id` = :id
         LIMIT 1'
    );
    $statement->execute([
        'id' => $divisionId,
    ]);

    $division = $statement->fetch();
    return $division ?: null;
}

function fetchEmployeesForPayroll(PDO $conn, ?int $divisionId, ?string $employeeType, array $employeeIds = []): array
{
    $params = [];
    $conditions = [
        "LOWER(TRIM(`employees`.`status`)) = 'active'",
        'COALESCE(`employees`.`is_archived`, 0) = 0',
    ];

    if ($divisionId !== null) {
        $conditions[] = '`employees`.`division_id` = :division_id';
        $params['division_id'] = $divisionId;
    }

    if ($employeeIds !== []) {
        $conditions[] = '`employees`.`id` IN (' . createPlaceholders($employeeIds, 'employee_id', $params) . ')';
    }

    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            `employees`.`division_id`,
            COALESCE(`divisions`.`name`, '') AS `division`,
            `employees`.`designation_id`,
            COALESCE(`designations`.`name`, '') AS `designation`,
            `employees`.`basic_salary`,
            `employees`.`salary_rate`,
            `employees`.`employment_status`
         FROM `employees`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE " . implode(' AND ', $conditions) . "
         ORDER BY `employees`.`last_name` ASC, `employees`.`first_name` ASC, `employees`.`id` ASC"
    );
    $statement->execute($params);

    $employees = $statement->fetchAll();

    if ($employeeType === null || $employeeType === '') {
        return $employees;
    }

    return array_values(array_filter(
        $employees,
        static fn(array $employee): bool => normalizeEmploymentType($employee['employment_status'] ?? '') === $employeeType
    ));
}

function countWeekdaysInclusive(string $startDate, string $endDate): int
{
    $start = DateTimeImmutable::createFromFormat('!Y-m-d', $startDate);
    $end = DateTimeImmutable::createFromFormat('!Y-m-d', $endDate);

    if (!$start || !$end) {
        return PAYROLL_WORK_DAYS_PER_MONTH;
    }

    $days = 0;

    for ($date = $start; $date <= $end; $date = $date->modify('+1 day')) {
        if ((int) $date->format('N') <= 5) {
            $days += 1;
        }
    }

    return max(1, $days);
}

function resolveDailyRate(array $employee): float
{
    $salary = money($employee['basic_salary'] ?? 0);
    $salaryRate = strtolower(trim((string) ($employee['salary_rate'] ?? '')));

    if ($salary <= 0) {
        return 0.0;
    }

    if (str_contains($salaryRate, 'day') || str_contains($salaryRate, 'daily')) {
        return $salary;
    }

    return money($salary / PAYROLL_WORK_DAYS_PER_MONTH);
}

function getDefaultDeductionValues(): array
{
    return array_fill_keys(PAYROLL_DEDUCTION_COLUMNS, 0.0);
}

function getStoredDeductionValues(array $deductions): array
{
    $storedValues = [];

    foreach (PAYROLL_STORED_DEDUCTION_COLUMNS as $column) {
        $storedValues[$column] = money($deductions[$column] ?? 0);
    }

    return $storedValues;
}

function sumDeductionValues(array $deductions): float
{
    return money(array_reduce(
        $deductions,
        static fn(float $sum, $value): float => $sum + (float) $value,
        0.0
    ));
}

function mergeStoredDeductions(array $baseDeductions, array $extraDeductions): array
{
    foreach (getStoredDeductionValues($extraDeductions) as $column => $amount) {
        $baseDeductions[$column] = money((float) ($baseDeductions[$column] ?? 0) + $amount);
    }

    return $baseDeductions;
}

function buildPayrollDeductionColumnSelectSql(): string
{
    return implode('', array_map(
        static fn(string $column): string => sprintf(
            ",\n            `payroll_deduction`.`%s`",
            $column
        ),
        PAYROLL_STORED_DEDUCTION_COLUMNS
    ));
}

function fetchDefaultDeductionSelection(PDO $conn): array
{
    $selection = [
        'deductions' => getDefaultDeductionValues(),
        'hdmf_id' => null,
        'gsis_id' => null,
        'phic_id' => null,
        'total' => 0.0,
    ];

    $phic = $conn->query('SELECT `phic_id`, `contribution` FROM `phic` ORDER BY `phic_id` ASC LIMIT 1')->fetch();
    if ($phic) {
        $selection['phic_id'] = (int) $phic['phic_id'];
        $selection['deductions']['phic_premium'] = money($phic['contribution'] ?? 0);
    }

    $gsis = $conn->query('SELECT `gsis_id`, `gsis_type`, `amount` FROM `gsis` ORDER BY `gsis_id` ASC LIMIT 1')->fetch();
    if ($gsis) {
        $selection['gsis_id'] = (int) $gsis['gsis_id'];
        $key = GSIS_TYPE_TO_DEDUCTION_KEY[$gsis['gsis_type']] ?? 'gsis';
        $selection['deductions'][$key] = money($gsis['amount'] ?? 0);
    }

    $hdmf = $conn->query('SELECT `hdmf_id`, `hdmf_type`, `amount` FROM `hdmf` ORDER BY `hdmf_id` ASC LIMIT 1')->fetch();
    if ($hdmf) {
        $selection['hdmf_id'] = (int) $hdmf['hdmf_id'];
        $key = HDMF_TYPE_TO_DEDUCTION_KEY[$hdmf['hdmf_type']] ?? 'hdmf';
        $selection['deductions'][$key] = money($hdmf['amount'] ?? 0);
    }

    foreach (PAYROLL_DEDUCTION_COLUMNS as $column) {
        $selection['total'] = money($selection['total'] + (float) ($selection['deductions'][$column] ?? 0));
    }

    return $selection;
}

function fetchDeductionValuesForRow(PDO $conn, array $deductionRow): array
{
    $deductions = getDefaultDeductionValues();

    if (!empty($deductionRow['phic_id'])) {
        $statement = $conn->prepare('SELECT `contribution` FROM `phic` WHERE `phic_id` = :id LIMIT 1');
        $statement->execute(['id' => (int) $deductionRow['phic_id']]);
        $deductions['phic_premium'] = money($statement->fetchColumn() ?: 0);
    }

    if (!empty($deductionRow['gsis_id'])) {
        $statement = $conn->prepare('SELECT `gsis_type`, `amount` FROM `gsis` WHERE `gsis_id` = :id LIMIT 1');
        $statement->execute(['id' => (int) $deductionRow['gsis_id']]);
        $gsis = $statement->fetch();

        if ($gsis) {
            $key = GSIS_TYPE_TO_DEDUCTION_KEY[$gsis['gsis_type']] ?? 'gsis';
            $deductions[$key] = money($gsis['amount'] ?? 0);
        }
    }

    if (!empty($deductionRow['hdmf_id'])) {
        $statement = $conn->prepare('SELECT `hdmf_type`, `amount` FROM `hdmf` WHERE `hdmf_id` = :id LIMIT 1');
        $statement->execute(['id' => (int) $deductionRow['hdmf_id']]);
        $hdmf = $statement->fetch();

        if ($hdmf) {
            $key = HDMF_TYPE_TO_DEDUCTION_KEY[$hdmf['hdmf_type']] ?? 'hdmf';
            $deductions[$key] = money($hdmf['amount'] ?? 0);
        }
    }

    foreach (PAYROLL_STORED_DEDUCTION_COLUMNS as $column) {
        $deductions[$column] = money(
            (float) ($deductions[$column] ?? 0) + (float) ($deductionRow[$column] ?? 0)
        );
    }

    $deductions['total'] = money($deductionRow['total_deduction'] ?? 0);

    return $deductions;
}

function calculateWithholdingTax(float $monthlyCompensation): float
{
    if ($monthlyCompensation <= 20833) {
        return 0.0;
    }
    if ($monthlyCompensation <= 33332) {
        return money(0.15 * ($monthlyCompensation - 20833));
    }
    if ($monthlyCompensation <= 66666) {
        return money(2500.00 + 0.20 * ($monthlyCompensation - 33333));
    }
    if ($monthlyCompensation <= 166666) {
        return money(10833.33 + 0.25 * ($monthlyCompensation - 66667));
    }
    if ($monthlyCompensation <= 666666) {
        return money(40833.33 + 0.30 * ($monthlyCompensation - 166667));
    }
    return money(200833.33 + 0.35 * ($monthlyCompensation - 666667));
}

function buildPreviewRow(
    array $employee,
    array $period,
    array $deductionSelection,
    int $sequence,
    array $extraDeductions = []
): array
{
    $dailyRate = resolveDailyRate($employee);
    $workDays = countWeekdaysInclusive($period['start_date'], $period['end_date']);
    $grossPay = money($dailyRate * $workDays);
    $rowDeductions = $grossPay > 0
        ? mergeStoredDeductions($deductionSelection['deductions'], $extraDeductions)
        : getDefaultDeductionValues();
    $baseDeductions = $grossPay > 0
        ? money(($deductionSelection['total'] ?? 0) + sumDeductionValues($extraDeductions))
        : 0.0;
    $wtax = $grossPay > 0 ? calculateWithholdingTax($grossPay) : 0.0;
    $totalDeductions = money($baseDeductions + $wtax);
    $netPay = money($grossPay - $totalDeductions);

    return [
        'sequence' => $sequence,
        'employee_name' => trim((string) ($employee['full_name'] ?? '')),
        'designation' => trim((string) ($employee['designation'] ?? '')),
        'work_days' => $workDays,
        'daily_rate' => $dailyRate,
        'wtax' => $wtax,
        'compensation' => [
            'basic_salary' => $grossPay,
            'bscr' => $grossPay,
            'daily_rate' => $dailyRate,
            'total' => $grossPay,
        ],
        'deductions' => array_merge($rowDeductions, [
            'wtax' => $wtax,
            'total' => $totalDeductions,
        ]),
        'net_pay' => $netPay,
        'source_ids' => [
            'gsis_id' => $deductionSelection['gsis_id'],
            'phic_id' => $deductionSelection['phic_id'],
            'hdmf_id' => $deductionSelection['hdmf_id'],
        ],
        'meta' => [
            'division' => trim((string) ($employee['division'] ?? '')),
            'division_id' => (int) ($employee['division_id'] ?? 0),
            'employee_id' => trim((string) ($employee['employee_id'] ?? '')),
            'employee_record_id' => (int) ($employee['id'] ?? 0),
            'employment_status' => normalizeEmploymentType($employee['employment_status'] ?? ''),
            'salary_rate' => trim((string) ($employee['salary_rate'] ?? '')),
            'work_days' => $workDays,
        ],
    ];
}

function calculateGrandTotals(array $rows): array
{
    $totals = [
        'compensation' => [
            'basic_salary' => 0.0,
            'bscr' => 0.0,
            'daily_rate' => 0.0,
            'total' => 0.0,
        ],
        'deductions' => array_merge(array_fill_keys(PAYROLL_DEDUCTION_COLUMNS, 0.0), [
            'wtax' => 0.0,
            'total' => 0.0,
        ]),
        'net_pay' => 0.0,
        'wtax' => 0.0,
    ];

    foreach ($rows as $row) {
        foreach ($totals['compensation'] as $key => $value) {
            $totals['compensation'][$key] = money($value + (float) ($row['compensation'][$key] ?? 0));
        }

        foreach ($totals['deductions'] as $key => $value) {
            $totals['deductions'][$key] = money($value + (float) ($row['deductions'][$key] ?? 0));
        }

        $totals['net_pay'] = money($totals['net_pay'] + (float) ($row['net_pay'] ?? 0));
        $totals['wtax'] = money($totals['wtax'] + (float) ($row['wtax'] ?? 0));
    }

    return $totals;
}

function buildPreviewPayload(PDO $conn, array $input): array
{
    $period = resolvePeriodFromInput($input);
    $divisionId = filter_var($input['division_id'] ?? null, FILTER_VALIDATE_INT);
    $divisionId = $divisionId === false ? null : $divisionId;
    $employeeType = trim((string) ($input['employee_type'] ?? ''));
    $employeeType = $employeeType !== '' ? validateEmploymentType($employeeType) : null;
    $employeeIds = normalizeEmployeeIds($input['selected_employee_ids'] ?? $input['employee_ids'] ?? []);
    $employees = fetchEmployeesForPayroll($conn, $divisionId, $employeeType, $employeeIds);
    $deductionSelection = fetchDefaultDeductionSelection($conn);
    $payrollEmployeeIds = array_map(
        static fn(array $employee): int => (int) ($employee['id'] ?? 0),
        $employees
    );
    $loanDeductionsByEmployee = previewLoansForPayroll($conn, $period, $payrollEmployeeIds);
    $rows = [];
    $sequence = 1;

    foreach ($employees as $employee) {
        $employeeId = (int) ($employee['id'] ?? 0);
        $rows[] = buildPreviewRow(
            $employee,
            $period,
            $deductionSelection,
            $sequence,
            $loanDeductionsByEmployee[$employeeId] ?? []
        );
        $sequence += 1;
    }

    $division = $divisionId !== null ? fetchDivision($conn, $divisionId) : null;

    return [
        'filters' => [
            'division_id' => $divisionId,
            'division_name' => $division['name'] ?? 'All Divisions',
            'employee_type' => $employeeType ?? 'All',
        ],
        'grand_totals' => calculateGrandTotals($rows),
        'period' => buildPeriodPayload($period),
        'preview' => true,
        'row_count' => count($rows),
        'rows' => $rows,
    ];
}

function insertPayrollDeduction(
    PDO $conn,
    int $payrollId,
    array $deductionSelection,
    array $extraDeductions = []
): void
{
    $storedDeductions = getStoredDeductionValues($extraDeductions);
    $baseColumns = [
        'payroll_id',
        'phic_id',
        'gsis_id',
        'hdmf_id',
        'total_deduction',
        'remarks',
    ];
    $storedColumns = array_values(array_filter(
        PAYROLL_STORED_DEDUCTION_COLUMNS,
        static fn(string $column): bool => array_key_exists($column, $storedDeductions)
    ));
    $columns = array_merge($baseColumns, $storedColumns);
    $placeholders = array_map(
        static fn(string $column): string => ':' . $column,
        $columns
    );
    $params = [
        'gsis_id' => $deductionSelection['gsis_id'],
        'hdmf_id' => $deductionSelection['hdmf_id'],
        'payroll_id' => $payrollId,
        'phic_id' => $deductionSelection['phic_id'],
        'remarks' => 'Default statutory deductions plus active loan deductions for this payroll period.',
        'total_deduction' => money($deductionSelection['total'] ?? 0),
    ];

    foreach ($storedColumns as $column) {
        $params[$column] = $storedDeductions[$column] ?? 0.0;
    }

    $statement = $conn->prepare(
        sprintf(
            'INSERT INTO `payroll_deduction` (`%s`) VALUES (%s)',
            implode('`, `', $columns),
            implode(', ', $placeholders)
        )
    );
    $statement->execute($params);
}

function createPayroll(PDO $conn, array $payload): array
{
    requireAnyRole(PAYROLL_MANAGE_ROLES, 'Only Admin and HR Head users can create payroll records.');

    $divisionId = filter_var($payload['division_id'] ?? null, FILTER_VALIDATE_INT);
    $employeeType = validateEmploymentType($payload['employee_type'] ?? '');
    $selectedEmployeeIds = normalizeEmployeeIds($payload['selected_employee_ids'] ?? []);
    $period = resolvePeriodFromInput($payload);

    if ($divisionId === false || $divisionId < 1) {
        respond(422, [
            'message' => 'Please select a valid division.',
        ]);
    }

    $division = fetchDivision($conn, (int) $divisionId);

    if ($division === null || (int) $division['is_archived'] === 1) {
        respond(422, [
            'message' => 'The selected division is not available.',
        ]);
    }

    if ($selectedEmployeeIds === []) {
        respond(422, [
            'message' => 'Please select at least one employee for payroll.',
        ]);
    }

    $employees = fetchEmployeesForPayroll($conn, (int) $divisionId, $employeeType, $selectedEmployeeIds);
    $foundEmployeeIds = array_map(static fn(array $employee): int => (int) $employee['id'], $employees);
    $missingEmployeeIds = array_values(array_diff($selectedEmployeeIds, $foundEmployeeIds));

    if ($missingEmployeeIds !== []) {
        respond(422, [
            'message' => 'One or more selected employees are no longer active in this division and employment type.',
        ]);
    }

    $deductionSelection = fetchDefaultDeductionSelection($conn);
    $payrollIds = [];
    $workDays = countWeekdaysInclusive($period['start_date'], $period['end_date']);
    $batchId = bin2hex(random_bytes(16));

    $conn->beginTransaction();

    // Get next batch sequence number
    $maxSeq = (int) $conn->query("SELECT COALESCE(MAX(`batch_seq`), 0) FROM `payroll`")->fetchColumn();
    $batchSeq = $maxSeq + 1;

    $statement = $conn->prepare(
        'INSERT INTO `payroll` (
            `batch_id`,
            `batch_seq`,
            `employee_id`,
            `daily_rate`,
            `period_start`,
            `period_end`,
            `gross_pay`,
            `net_pay`,
            `status`
        ) VALUES (
            :batch_id,
            :batch_seq,
            :employee_id,
            :daily_rate,
            :period_start,
            :period_end,
            :gross_pay,
            :net_pay,
            :status
        )'
    );

    foreach ($employees as $employee) {
        $dailyRate = resolveDailyRate($employee);
        $grossPay = money($dailyRate * $workDays);
        $employeeDeductionSelection = $grossPay > 0
            ? $deductionSelection
            : [
                'gsis_id' => null,
                'hdmf_id' => null,
                'phic_id' => null,
                'total' => 0.0,
            ];
        $baseDeduction = money($employeeDeductionSelection['total'] ?? 0);
        $wtax = $grossPay > 0 ? calculateWithholdingTax($grossPay) : 0.0;
        $totalDeduction = money($baseDeduction + $wtax);
        $netPay = money($grossPay - $totalDeduction);

        $statement->execute([
            'batch_id' => $batchId,
            'batch_seq' => $batchSeq,
            'daily_rate' => $dailyRate,
            'employee_id' => (int) $employee['id'],
            'gross_pay' => $grossPay,
            'net_pay' => $netPay,
            'period_end' => $period['end_date'],
            'period_start' => $period['start_date'],
            'status' => 'Draft',
        ]);

        $payrollId = (int) $conn->lastInsertId();
        $payrollIds[] = $payrollId;

        $loanDeductionsByEmployee = $grossPay > 0
            ? applyLoansForPayroll($conn, $payrollId, $period, [(int) $employee['id']])
            : [];
        $loanDeductions = $loanDeductionsByEmployee[(int) $employee['id']] ?? [];
        $loanDeductionTotal = sumDeductionValues($loanDeductions);

        if ($loanDeductionTotal > 0) {
            $employeeDeductionSelection['deductions'] = mergeStoredDeductions(
                $employeeDeductionSelection['deductions'] ?? getDefaultDeductionValues(),
                $loanDeductions
            );
            $employeeDeductionSelection['total'] = money(
                ($employeeDeductionSelection['total'] ?? 0) + $loanDeductionTotal
            );
            $totalDeduction = money(($employeeDeductionSelection['total'] ?? 0) + $wtax);
            $netPay = money($grossPay - $totalDeduction);

            $updatePayrollStatement = $conn->prepare(
                'UPDATE `payroll`
                 SET `net_pay` = :net_pay
                 WHERE `payroll_id` = :payroll_id'
            );
            $updatePayrollStatement->execute([
                'net_pay' => $netPay,
                'payroll_id' => $payrollId,
            ]);
        }

        insertPayrollDeduction($conn, $payrollId, $employeeDeductionSelection, $loanDeductions);
    }

    $conn->commit();

    return [
        'message' => 'Payroll created successfully.',
        'batch_id' => $batchId,
        'payroll_code' => sprintf('PR-%d-%04d', (int) date('Y'), $batchSeq),
        'payroll_ids' => $payrollIds,
        'row_count' => count($payrollIds),
    ];
}

function fetchPayrollRecord(PDO $conn, int $payrollId, ?int $employeeRecordId = null): ?array
{
    $params = [
        'payroll_id' => $payrollId,
    ];
    $storedDeductionSelect = buildPayrollDeductionColumnSelectSql();
    $query = "SELECT
            `payroll`.*,
            `payroll_deduction`.`deduction_id`,
            `payroll_deduction`.`phic_id`,
            `payroll_deduction`.`gsis_id`,
            `payroll_deduction`.`hdmf_id`,
            `payroll_deduction`.`total_deduction`,
            `payroll_deduction`.`remarks`{$storedDeductionSelect},
            `employees`.`id` AS `employee_record_id`,
            `employees`.`employee_id` AS `employee_code`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `employee_name`,
            `employees`.`division_id` AS `employee_division_id`,
            COALESCE(`employee_division`.`name`, '') AS `employee_division`,
            COALESCE(`designations`.`name`, '') AS `designation`,
            `employees`.`salary_rate`,
            `employees`.`employment_status`
        FROM `payroll`
        INNER JOIN `employees` ON `employees`.`id` = `payroll`.`employee_id`
        LEFT JOIN `payroll_deduction` ON `payroll_deduction`.`payroll_id` = `payroll`.`payroll_id`
        LEFT JOIN `divisions` AS `employee_division` ON `employee_division`.`id` = `employees`.`division_id`
        LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
        WHERE `payroll`.`payroll_id` = :payroll_id";

    if ($employeeRecordId !== null) {
        $query .= ' AND `payroll`.`employee_id` = :employee_record_id';
        $params['employee_record_id'] = $employeeRecordId;
    }

    $query .= ' LIMIT 1';
    $statement = $conn->prepare($query);
    $statement->execute($params);

    $record = $statement->fetch();
    return $record ?: null;
}

function buildSavedPayrollRow(PDO $conn, array $record, int $sequence): array
{
    $deductions = fetchDeductionValuesForRow($conn, $record);
    $grossPay = money($record['gross_pay'] ?? 0);
    $dailyRate = money($record['daily_rate'] ?? 0);
    $workDays = $dailyRate > 0 ? (int) round($grossPay / $dailyRate) : 0;
    $wtax = $grossPay > 0 ? calculateWithholdingTax($grossPay) : 0.0;
    $deductions['wtax'] = $wtax;
    $deductions['total'] = money(($deductions['total'] ?? 0) + $wtax);
    $netPay = money($grossPay - $deductions['total']);

    return [
        'sequence' => $sequence,
        'employee_name' => trim((string) ($record['employee_name'] ?? '')),
        'designation' => trim((string) ($record['designation'] ?? '')),
        'work_days' => $workDays,
        'daily_rate' => $dailyRate,
        'wtax' => $wtax,
        'compensation' => [
            'basic_salary' => $grossPay,
            'bscr' => $grossPay,
            'daily_rate' => $dailyRate,
            'total' => $grossPay,
        ],
        'deductions' => $deductions,
        'net_pay' => $netPay,
        'meta' => [
            'division' => trim((string) ($record['employee_division'] ?? '')),
            'division_id' => (int) ($record['employee_division_id'] ?? 0),
            'employee_id' => trim((string) ($record['employee_code'] ?? '')),
            'employee_record_id' => (int) ($record['employee_record_id'] ?? 0),
            'employment_status' => normalizeEmploymentType($record['employment_status'] ?? ''),
            'salary_rate' => trim((string) ($record['salary_rate'] ?? '')),
        ],
    ];
}

function fetchPayrollDetail(PDO $conn, int $payrollId, ?int $employeeRecordId): array
{
    $record = fetchPayrollRecord($conn, $payrollId, $employeeRecordId);

    if ($record === null) {
        respond(404, [
            'message' => 'The selected payroll record was not found.',
        ]);
    }

    $periodStart = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $record['period_start']);
    $period = [
        'end_date' => $record['period_end'],
        'month' => (int) ($periodStart ? $periodStart->format('n') : date('n')),
        'start_date' => $record['period_start'],
        'year' => (int) ($periodStart ? $periodStart->format('Y') : date('Y')),
    ];
    $rows = [
        buildSavedPayrollRow($conn, $record, 1),
    ];

    return [
        'filters' => [
            'division_id' => (int) ($record['employee_division_id'] ?? 0) ?: null,
            'division_name' => $record['employee_division'] ?: 'No Division',
            'employee_type' => normalizeEmploymentType($record['employment_status'] ?? ''),
        ],
        'generated_at' => $record['created_at'] ?? null,
        'grand_totals' => calculateGrandTotals($rows),
        'payroll_code' => buildPayrollCode($record),
        'payroll_id' => (int) $record['payroll_id'],
        'period' => buildPeriodPayload($period),
        'preview' => false,
        'rejection_reason' => null,
        'row_count' => count($rows),
        'rows' => $rows,
        'status' => $record['status'] ?? 'Draft',
    ];
}

function formatHistoryRecord(PDO $conn, array $record): array
{
    $periodStart = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $record['period_start']);
    $period = [
        'end_date' => $record['period_end'],
        'month' => (int) ($periodStart ? $periodStart->format('n') : date('n')),
        'start_date' => $record['period_start'],
        'year' => (int) ($periodStart ? $periodStart->format('Y') : date('Y')),
    ];
    $deductionTotal = money($record['total_deduction'] ?? 0);

    return [
        'batch_id' => $record['batch_id'] ?? null,
        'division_id' => (int) ($record['employee_division_id'] ?? 0) ?: null,
        'division_name' => $record['employee_division'] ?: 'No Division',
        'employee_id' => trim((string) ($record['employee_code'] ?? '')),
        'employee_type' => normalizeEmploymentType($record['employment_status'] ?? ''),
        'full_name' => trim((string) ($record['employee_name'] ?? '')),
        'generated_at' => $record['created_at'] ?? null,
        'grand_totals' => [
            'compensation' => [
                'total' => money($record['gross_pay'] ?? 0),
            ],
            'deductions' => [
                'total' => $deductionTotal,
            ],
            'net_pay' => money($record['net_pay'] ?? 0),
        ],
        'payroll_code' => buildPayrollCode($record),
        'payroll_id' => (int) $record['payroll_id'],
        'period' => buildPeriodPayload($period),
        'rejection_reason' => null,
        'row_count' => 1,
        'status' => $record['status'] ?? 'Draft',
    ];
}

function fetchPayrollHistory(PDO $conn, ?int $employeeRecordId = null): array
{
    $params = [];
    $where = [];

    if ($employeeRecordId !== null) {
        $where[] = '`payroll`.`employee_id` = :employee_record_id';
        $where[] = "`payroll`.`status` IN ('Approved', 'Released')";
        $params['employee_record_id'] = $employeeRecordId;
    }

    $query = "SELECT
            `payroll`.*,
            `payroll_deduction`.`total_deduction`,
            `employees`.`id` AS `employee_record_id`,
            `employees`.`employee_id` AS `employee_code`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `employee_name`,
            `employees`.`division_id` AS `employee_division_id`,
            COALESCE(`employee_division`.`name`, '') AS `employee_division`,
            COALESCE(`designations`.`name`, '') AS `designation`,
            `employees`.`salary_rate`,
            `employees`.`employment_status`
        FROM `payroll`
        INNER JOIN `employees` ON `employees`.`id` = `payroll`.`employee_id`
        LEFT JOIN `payroll_deduction` ON `payroll_deduction`.`payroll_id` = `payroll`.`payroll_id`
        LEFT JOIN `divisions` AS `employee_division` ON `employee_division`.`id` = `employees`.`division_id`
        LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`";

    if ($where !== []) {
        $query .= ' WHERE ' . implode(' AND ', $where);
    }

    $query .= ' ORDER BY `payroll`.`created_at` DESC, `payroll`.`payroll_id` DESC';
    $statement = $conn->prepare($query);
    $statement->execute($params);

    $allRecords = $statement->fetchAll();

    // For employee self-view, return individual records
    if ($employeeRecordId !== null) {
        return array_map(
            static fn(array $record): array => formatHistoryRecord($conn, $record),
            $allRecords
        );
    }

    // For admin view, group records by batch_id
    $batches = [];
    foreach ($allRecords as $record) {
        $batchId = $record['batch_id'] ?? ('single_' . $record['payroll_id']);
        if (!isset($batches[$batchId])) {
            $batches[$batchId] = [];
        }
        $batches[$batchId][] = $record;
    }

    $grouped = [];
    foreach ($batches as $batchId => $records) {
        $first = $records[0];
        $periodStart = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $first['period_start']);
        $period = [
            'end_date' => $first['period_end'],
            'month' => (int) ($periodStart ? $periodStart->format('n') : date('n')),
            'start_date' => $first['period_start'],
            'year' => (int) ($periodStart ? $periodStart->format('Y') : date('Y')),
        ];

        $totalGross = 0.0;
        $totalDeductions = 0.0;
        $totalNet = 0.0;
        foreach ($records as $r) {
            $totalGross = money($totalGross + (float) ($r['gross_pay'] ?? 0));
            $totalDeductions = money($totalDeductions + (float) ($r['total_deduction'] ?? 0));
            $totalNet = money($totalNet + (float) ($r['net_pay'] ?? 0));
        }

        $grouped[] = [
            'batch_id' => $first['batch_id'] ?? null,
            'division_id' => (int) ($first['employee_division_id'] ?? 0) ?: null,
            'division_name' => $first['employee_division'] ?: 'No Division',
            'employee_type' => normalizeEmploymentType($first['employment_status'] ?? ''),
            'generated_at' => $first['created_at'] ?? null,
            'grand_totals' => [
                'compensation' => ['total' => $totalGross],
                'deductions' => ['total' => $totalDeductions],
                'net_pay' => $totalNet,
            ],
            'payroll_code' => buildPayrollCode($first),
            'payroll_id' => (int) $first['payroll_id'],
            'period' => buildPeriodPayload($period),
            'rejection_reason' => null,
            'row_count' => count($records),
            'status' => $first['status'] ?? 'Draft',
        ];
    }

    return $grouped;
}

function fetchBatchDetail(PDO $conn, string $batchId): array
{
    $storedDeductionSelect = buildPayrollDeductionColumnSelectSql();
    $statement = $conn->prepare(
        "SELECT
            `payroll`.*,
            `payroll_deduction`.`deduction_id`,
            `payroll_deduction`.`phic_id`,
            `payroll_deduction`.`gsis_id`,
            `payroll_deduction`.`hdmf_id`,
            `payroll_deduction`.`total_deduction`,
            `payroll_deduction`.`remarks`{$storedDeductionSelect},
            `employees`.`id` AS `employee_record_id`,
            `employees`.`employee_id` AS `employee_code`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `employee_name`,
            `employees`.`division_id` AS `employee_division_id`,
            COALESCE(`employee_division`.`name`, '') AS `employee_division`,
            COALESCE(`designations`.`name`, '') AS `designation`,
            `employees`.`salary_rate`,
            `employees`.`employment_status`
        FROM `payroll`
        INNER JOIN `employees` ON `employees`.`id` = `payroll`.`employee_id`
        LEFT JOIN `payroll_deduction` ON `payroll_deduction`.`payroll_id` = `payroll`.`payroll_id`
        LEFT JOIN `divisions` AS `employee_division` ON `employee_division`.`id` = `employees`.`division_id`
        LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
        WHERE `payroll`.`batch_id` = :batch_id
        ORDER BY `employees`.`last_name` ASC, `employees`.`first_name` ASC"
    );
    $statement->execute(['batch_id' => $batchId]);
    $records = $statement->fetchAll();

    if (empty($records)) {
        respond(404, ['message' => 'The selected payroll batch was not found.']);
    }

    $first = $records[0];
    $periodStart = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $first['period_start']);
    $period = [
        'end_date' => $first['period_end'],
        'month' => (int) ($periodStart ? $periodStart->format('n') : date('n')),
        'start_date' => $first['period_start'],
        'year' => (int) ($periodStart ? $periodStart->format('Y') : date('Y')),
    ];

    $rows = [];
    $sequence = 1;
    foreach ($records as $record) {
        $rows[] = buildSavedPayrollRow($conn, $record, $sequence);
        $sequence++;
    }

    return [
        'batch_id' => $batchId,
        'filters' => [
            'division_id' => (int) ($first['employee_division_id'] ?? 0) ?: null,
            'division_name' => $first['employee_division'] ?: 'No Division',
            'employee_type' => normalizeEmploymentType($first['employment_status'] ?? ''),
        ],
        'generated_at' => $first['created_at'] ?? null,
        'grand_totals' => calculateGrandTotals($rows),
        'payroll_code' => buildPayrollCode($first),
        'payroll_id' => (int) $first['payroll_id'],
        'period' => buildPeriodPayload($period),
        'preview' => false,
        'rejection_reason' => null,
        'row_count' => count($rows),
        'rows' => $rows,
        'status' => $first['status'] ?? 'Draft',
    ];
}

function updateBatchStatus(PDO $conn, string $batchId, string $newStatus): void
{
    $statement = $conn->prepare(
        "UPDATE `payroll` SET `status` = :status WHERE `batch_id` = :batch_id"
    );
    $statement->execute([
        'status' => $newStatus,
        'batch_id' => $batchId,
    ]);
}

function getPayrollIdFromQuery(): ?int
{
    $payrollId = filter_var($_GET['payroll_id'] ?? null, FILTER_VALIDATE_INT);
    return $payrollId === false ? null : $payrollId;
}

function updatePayrollStatus(PDO $conn, array $payload): array
{
    requireAnyRole(PAYROLL_MANAGE_ROLES, 'Only Admin and HR Head users can approve or release payroll records.');

    $action = strtolower(trim((string) ($payload['action'] ?? '')));
    $batchId = trim((string) ($_GET['batch_id'] ?? ''));
    $payrollId = getPayrollIdFromQuery();

    // Determine the batch_id to operate on
    if ($batchId === '' && $payrollId !== null) {
        $record = fetchPayrollRecord($conn, $payrollId, null);
        if ($record === null) {
            respond(404, ['message' => 'The selected payroll record was not found.']);
        }
        $batchId = $record['batch_id'] ?? '';
        if ($batchId === '') {
            // Legacy record without batch_id – update single record
            if ($action === 'approve') {
                if (($record['status'] ?? 'Draft') !== 'Draft') {
                    respond(409, ['message' => 'Only draft payroll records can be approved.']);
                }
                $conn->prepare("UPDATE `payroll` SET `status` = 'Approved' WHERE `payroll_id` = :id")
                     ->execute(['id' => $payrollId]);
                return array_merge(fetchPayrollDetail($conn, $payrollId, null), [
                    'message' => 'Payroll approved successfully.',
                ]);
            }
            if ($action === 'release') {
                if (($record['status'] ?? 'Draft') !== 'Approved') {
                    respond(409, ['message' => 'Only approved payroll records can be released.']);
                }
                $conn->prepare("UPDATE `payroll` SET `status` = 'Released' WHERE `payroll_id` = :id")
                     ->execute(['id' => $payrollId]);
                return array_merge(fetchPayrollDetail($conn, $payrollId, null), [
                    'message' => 'Payroll released successfully.',
                ]);
            }
            respond(422, ['message' => 'Please provide approve or release as the payroll action.']);
        }
    }

    if ($batchId === '') {
        respond(422, ['message' => 'A valid batch_id or payroll_id is required.']);
    }

    // Check the status of the first record in the batch
    $checkStmt = $conn->prepare("SELECT `status` FROM `payroll` WHERE `batch_id` = :batch_id LIMIT 1");
    $checkStmt->execute(['batch_id' => $batchId]);
    $currentStatus = $checkStmt->fetchColumn();

    if ($currentStatus === false) {
        respond(404, ['message' => 'The selected payroll batch was not found.']);
    }

    if ($action === 'approve') {
        if ($currentStatus !== 'Draft') {
            respond(409, ['message' => 'Only draft payroll records can be approved.']);
        }
        updateBatchStatus($conn, $batchId, 'Approved');
        return array_merge(fetchBatchDetail($conn, $batchId), [
            'message' => 'Payroll approved successfully.',
        ]);
    }

    if ($action === 'release') {
        if ($currentStatus !== 'Approved') {
            respond(409, ['message' => 'Only approved payroll records can be released.']);
        }
        updateBatchStatus($conn, $batchId, 'Released');
        return array_merge(fetchBatchDetail($conn, $batchId), [
            'message' => 'Payroll released successfully.',
        ]);
    }

    respond(422, ['message' => 'Please provide approve or release as the payroll action.']);
}

try {
    ensurePayrollBatchColumns($conn);
    ensureLoansTablesExist($conn);

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            if (requestWantsSelfScope()) {
                $employee = fetchSessionEmployee($conn);

                if ($employee === null) {
                    $payrollId = getPayrollIdFromQuery();

                    if ($payrollId !== null) {
                        respond(404, [
                            'message' => 'No employee record is linked to your account.',
                        ]);
                    }

                    respond(200, [
                        'history' => [],
                    ]);
                }

                $payrollId = getPayrollIdFromQuery();

                if ($payrollId !== null) {
                    respond(200, fetchPayrollDetail($conn, $payrollId, (int) $employee['id']));
                }

                respond(200, [
                    'history' => fetchPayrollHistory($conn, (int) $employee['id']),
                ]);
            }

            requireAnyRole(PAYROLL_READ_ROLES, 'You do not have permission to view payroll records.');

            if (filter_var($_GET['history'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
                $batchId = trim((string) ($_GET['batch_id'] ?? ''));

                if ($batchId !== '') {
                    respond(200, fetchBatchDetail($conn, $batchId));
                }

                $payrollId = getPayrollIdFromQuery();
                $employeeRecordId = filter_var($_GET['employee_id'] ?? null, FILTER_VALIDATE_INT);
                $employeeRecordId = $employeeRecordId === false ? null : $employeeRecordId;

                if ($payrollId !== null) {
                    respond(200, fetchPayrollDetail($conn, $payrollId, $employeeRecordId));
                }

                if ($employeeRecordId !== null) {
                    respond(200, [
                        'history' => fetchPayrollHistory($conn, $employeeRecordId),
                    ]);
                }

                respond(200, [
                    'history' => fetchPayrollHistory($conn, null),
                ]);
            }

            respond(200, buildPreviewPayload($conn, $_GET));
            break;

        case 'POST':
            respond(201, createPayroll($conn, parseJsonPayload()));
            break;

        case 'PUT':
            respond(200, updatePayrollStatus($conn, parseJsonPayload()));
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (PDOException $exception) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log('Payroll API error: ' . $exception->getMessage());
    respond(500, [
        'message' => 'Unable to process payroll right now.',
    ]);
} catch (Throwable $exception) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log('Payroll API error: ' . $exception->getMessage());
    respond(500, [
        'message' => 'Unable to process payroll right now.',
    ]);
}
