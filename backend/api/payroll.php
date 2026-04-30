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
require __DIR__ . '/loan-helper.php';
require_once __DIR__ . '/session-guard.php';

const PAYROLL_ALLOWED_ROLES = ['Admin', 'HR Head'];
const PAYROLL_WORKFLOW_ACCESS_ROLES = ['Admin', 'HR Head', 'Chief', 'Regional Director'];
const PAYROLL_CHIEF_REVIEW_ROLES = ['Admin', 'Chief'];
const PAYROLL_HR_HEAD_APPROVAL_ROLES = ['Admin', 'HR Head'];
const PAYROLL_REGIONAL_APPROVAL_ROLES = ['Admin', 'Regional Director'];
const PAYROLL_EMPLOYMENT_STATUS_NAMES = ['Regular', 'JO', 'Contractual'];
const PAYROLL_EMPLOYMENT_STATUS_ALIASES = [
    'contract of service' => 'JO',
    'contractual' => 'Contractual',
    'jo' => 'JO',
    'job order' => 'JO',
    'permanent' => 'Regular',
    'regular' => 'Regular',
];
const PAYROLL_EMPLOYMENT_STATUS_FILTER_ALIASES = [
    'Contractual' => ['Contractual'],
    'JO' => ['JO', 'Job Order', 'Contract of Service'],
    'Regular' => ['Regular', 'Permanent'],
];
const PAYROLL_SELF_SERVICE_ROLES = [
    'HR Head',
    'HR Staff',
    'Regional Director',
    'Chief',
    'Employee',
];
const PAYROLL_PERA_AMOUNT = 2000.00;
const PAYROLL_DAILY_RATE_DAYS = 22;
const PAYROLL_HOURLY_RATE_HOURS = 176;
const PAYROLL_SOURCE_TABLES = [
    'gsis' => [
        'id_column' => 'gsis_id',
        'amount_fields' => [
            'gsis',
            'lr',
            'emergency_loan',
            'policy_loan',
            'oul_1',
            'oul_2',
            'oul_loan_1',
            'oul_loan_2',
            'housing_loan',
            'educational_loan',
            'compute_loan',
            'gfal',
            'mpl',
            'mpl_lite',
        ],
    ],
    'phic' => [
        'id_column' => 'phic_id',
        'amount_fields' => ['premium'],
    ],
    'hdmf' => [
        'id_column' => 'hdmf_id',
        'amount_fields' => ['hdmf', 'mpl', 'housing_loan', 'mp2'],
    ],
    'tax' => [
        'id_column' => 'tax_id',
        'amount_fields' => ['wtax'],
    ],
    'other_deduction' => [
        'id_column' => 'other_deduction_id',
        'amount_fields' => [
            'lbp_salary_loan',
            'cola_disallowance',
            'praise_disallowance',
            'enp_mowel',
            'ucpb_salary_loan',
            'mgbea_10',
        ],
    ],
];
const PAYROLL_CHIEF_STATUS_PENDING = 'pending_review';
const PAYROLL_CHIEF_STATUS_REVIEWED = 'reviewed';
const PAYROLL_HR_HEAD_STATUS_AWAITING = 'awaiting_approval';
const PAYROLL_HR_HEAD_STATUS_APPROVED = 'approved';
const PAYROLL_REGIONAL_STATUS_AWAITING = 'awaiting_approval';
const PAYROLL_REGIONAL_STATUS_APPROVED = 'approved';

function normalizePayrollRole(string $role): string
{
    $normalizedRole = strtolower(preg_replace('/[^a-z0-9]+/', '', trim($role)) ?? '');

    return match ($normalizedRole) {
        'admin', 'administrator' => 'Admin',
        'hrhead', 'humanresourceshead' => 'HR Head',
        'hrstaff', 'humanresourcesstaff' => 'HR Staff',
        'chief', 'chiefdivision', 'divisionchief' => 'Chief',
        'regionaldirector', 'regionaldirectors', 'rd' => 'Regional Director',
        'employee' => 'Employee',
        default => trim($role),
    };
}

function payrollRoleIsAllowed(string $role, array $allowedRoles): bool
{
    return in_array(normalizePayrollRole($role), $allowedRoles, true);
}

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

function payrollTableExists(PDO $conn, string $tableName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`TABLES`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => $tableName,
    ]);

    return (bool) $statement->fetchColumn();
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
        'table_name' => $tableName,
        'column_name' => $columnName,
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
        'table_name' => $tableName,
        'index_name' => $indexName,
    ]);

    return (bool) $statement->fetchColumn();
}

function payrollForeignKeyExists(PDO $conn, string $tableName, string $constraintName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`TABLE_CONSTRAINTS`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
           AND `CONSTRAINT_TYPE` = \'FOREIGN KEY\'
           AND `CONSTRAINT_NAME` = :constraint_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => $tableName,
        'constraint_name' => $constraintName,
    ]);

    return (bool) $statement->fetchColumn();
}

function ensurePayrollColumns(PDO $conn, string $tableName, array $columnDefinitions): void
{
    foreach ($columnDefinitions as $columnName => $definition) {
        if (payrollColumnExists($conn, $tableName, $columnName)) {
            continue;
        }

        $conn->exec(
            sprintf(
                'ALTER TABLE `%s` ADD COLUMN `%s` %s',
                $tableName,
                $columnName,
                $definition
            )
        );
    }
}

function roundCurrency(float $value): float
{
    return round($value, 2);
}

function getActorId(): ?int
{
    $actorId = filter_input(INPUT_SERVER, 'HTTP_X_HRIS_ACTOR_ID', FILTER_VALIDATE_INT);

    return $actorId === false ? null : $actorId;
}

function getActorName(): ?string
{
    $actorName = trim((string) ($_SERVER['HTTP_X_HRIS_ACTOR_NAME'] ?? ''));

    return $actorName !== '' ? $actorName : null;
}

function getActorRole(): string
{
    return trim((string) ($_SERVER['HTTP_X_HRIS_ACTOR_ROLE'] ?? ''));
}

function getActorContext(): array
{
    return [
        'actor_id' => getActorId(),
        'actor_name' => getActorName(),
        'actor_role' => getActorRole(),
    ];
}

function getCurrentActorContext(): array
{
    $sessionUser = getSessionUser() ?? [];
    $actorContext = getActorContext();

    return [
        'actor_id' => $actorContext['actor_id'] ?? (($sessionUser['id'] ?? null) !== null ? (int) $sessionUser['id'] : null),
        'actor_name' => $actorContext['actor_name'] ?? ($sessionUser['username'] ?? $sessionUser['email'] ?? null),
        'actor_role' => ($actorContext['actor_role'] ?? '') !== ''
            ? $actorContext['actor_role']
            : (string) ($sessionUser['role'] ?? ''),
    ];
}

function fetchActorUser(PDO $conn): ?array
{
    $actorId = getActorId();

    if ($actorId === null || $actorId < 1) {
        return null;
    }

    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            `users`.`email`,
            `roles`.`name` AS `role_name`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         WHERE `users`.`id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $actorId,
    ]);

    $user = $statement->fetch();

    return $user ?: null;
}

function requireAllowedRole(): void
{
    $actorRole = normalizePayrollRole(getActorRole());

    if (!payrollRoleIsAllowed($actorRole, PAYROLL_ALLOWED_ROLES)) {
        respond(403, [
            'message' => 'Only Admin and HR Head users can generate payroll.',
        ]);
    }
}

function requirePayrollWorkflowAccess(): array
{
    $sessionUser = getSessionUser() ?? [];
    $role = normalizePayrollRole((string) ($sessionUser['role'] ?? getActorRole()));

    if (!payrollRoleIsAllowed($role, PAYROLL_WORKFLOW_ACCESS_ROLES)) {
        respond(403, [
            'message' => 'You do not have permission to access the payroll approval workflow.',
        ]);
    }

    return [
        'id' => isset($sessionUser['id']) ? (int) $sessionUser['id'] : null,
        'role' => $role,
        'username' => $sessionUser['username'] ?? '',
    ];
}

function requireSelfServiceActor(PDO $conn): array
{
    $actorUser = fetchActorUser($conn);
    $actorRole = normalizePayrollRole((string) ($actorUser['role_name'] ?? getActorRole()));

    if ($actorUser === null || !payrollRoleIsAllowed($actorRole, PAYROLL_SELF_SERVICE_ROLES)) {
        respond(403, [
            'message' => 'This account is not allowed to access self-service payslips.',
        ]);
    }

    $actorEmail = trim((string) ($actorUser['email'] ?? ''));

    if ($actorEmail === '') {
        respond(422, [
            'message' => 'Unable to identify the account linked to this payslip request.',
        ]);
    }

    return [
        'email' => $actorEmail,
        'id' => (int) ($actorUser['id'] ?? 0),
        'role' => $actorRole,
    ];
}

function getValidatedMonth(): int
{
    $rawMonth = $_GET['month'] ?? (new DateTimeImmutable('now'))->format('n');
    $month = filter_var($rawMonth, FILTER_VALIDATE_INT);

    if ($month === false || $month < 1 || $month > 12) {
        respond(422, [
            'message' => 'Please provide a valid payroll month.',
        ]);
    }

    return $month;
}

function getValidatedYear(): int
{
    $rawYear = $_GET['year'] ?? (new DateTimeImmutable('now'))->format('Y');
    $year = filter_var($rawYear, FILTER_VALIDATE_INT);

    if ($year === false || $year < 2000 || $year > 2100) {
        respond(422, [
            'message' => 'Please provide a valid payroll year.',
        ]);
    }

    return $year;
}

function fetchDivisionById(PDO $conn, int $divisionId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `name`,
            `is_archived`
         FROM `divisions`
         WHERE `id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $divisionId,
    ]);

    $division = $statement->fetch();

    return $division ?: null;
}

function getValidatedDivisionId(PDO $conn, bool $required = false): ?int
{
    $rawDivisionId = $_GET['division_id'] ?? null;

    if ($rawDivisionId === null || trim((string) $rawDivisionId) === '') {
        if ($required) {
            respond(422, [
                'message' => 'Please provide a valid division.',
            ]);
        }

        return null;
    }

    $divisionId = filter_var($rawDivisionId, FILTER_VALIDATE_INT);

    if ($divisionId === false || $divisionId <= 0) {
        respond(422, [
            'message' => 'Please provide a valid division.',
        ]);
    }

    if (fetchDivisionById($conn, $divisionId) === null) {
        respond(404, [
            'message' => 'The selected division was not found.',
        ]);
    }

    return $divisionId;
}

function getPreviewFlag(): bool
{
    if (!array_key_exists('preview', $_GET)) {
        return false;
    }

    $preview = filter_var($_GET['preview'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

    return $preview === true;
}

function getHistoryFlag(): bool
{
    if (!array_key_exists('history', $_GET)) {
        return false;
    }

    $history = filter_var($_GET['history'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

    return $history === true;
}

function getSelfServiceFlag(): bool
{
    if (!array_key_exists('self', $_GET)) {
        return false;
    }

    $selfService = filter_var($_GET['self'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

    return $selfService === true;
}

function getPayrollIdFromQuery(): ?int
{
    if (!array_key_exists('payroll_id', $_GET)) {
        return null;
    }

    $rawPayrollId = trim((string) ($_GET['payroll_id'] ?? ''));

    if ($rawPayrollId === '') {
        return null;
    }

    $payrollId = filter_var($rawPayrollId, FILTER_VALIDATE_INT);

    if ($payrollId === false || $payrollId <= 0) {
        respond(422, [
            'message' => 'Please provide a valid payroll id.',
        ]);
    }

    return $payrollId;
}

function getValidatedWorkflowActionFromPayload(array $payload): string
{
    $action = trim((string) ($payload['action'] ?? ''));

    if (!in_array($action, ['chief_review', 'hr_head_approve', 'regional_approve'], true)) {
        respond(422, [
            'message' => 'Please provide a valid payroll workflow action.',
        ]);
    }

    return $action;
}

function isPayrollChiefReviewed(array $row): bool
{
    return trim((string) ($row['chief_division_status'] ?? '')) === PAYROLL_CHIEF_STATUS_REVIEWED
        || trim((string) ($row['chief_reviewed_at'] ?? '')) !== '';
}

function isPayrollRegionallyApproved(array $row): bool
{
    return trim((string) ($row['regional_director_status'] ?? '')) === PAYROLL_REGIONAL_STATUS_APPROVED
        || trim((string) ($row['regional_approved_at'] ?? '')) !== '';
}

function isPayrollHrHeadApproved(array $row): bool
{
    return trim((string) ($row['hr_head_status'] ?? '')) === PAYROLL_HR_HEAD_STATUS_APPROVED
        || trim((string) ($row['hr_head_approved_at'] ?? '')) !== ''
        || isPayrollRegionallyApproved($row);
}

function buildPayrollWorkflow(array $row, string $currentUserRole = ''): array
{
    $chiefReviewed = isPayrollChiefReviewed($row);
    $hrHeadApproved = isPayrollHrHeadApproved($row);
    $regionalApproved = isPayrollRegionallyApproved($row);
    $normalizedRole = normalizePayrollRole($currentUserRole);
    $isAdmin = payrollRoleIsAllowed($normalizedRole, ['Admin']);
    $canReview = !$chiefReviewed
        && !$hrHeadApproved
        && !$regionalApproved
        && payrollRoleIsAllowed($normalizedRole, PAYROLL_CHIEF_REVIEW_ROLES);
    $canHrHeadApprove = !$hrHeadApproved
        && !$regionalApproved
        && payrollRoleIsAllowed($normalizedRole, PAYROLL_HR_HEAD_APPROVAL_ROLES)
        && ($chiefReviewed || $isAdmin);
    $canRegionalApprove = !$regionalApproved
        && payrollRoleIsAllowed($normalizedRole, PAYROLL_REGIONAL_APPROVAL_ROLES)
        && (($chiefReviewed && $hrHeadApproved) || $isAdmin);

    return [
        'chief_division' => [
            'status' => $chiefReviewed ? PAYROLL_CHIEF_STATUS_REVIEWED : PAYROLL_CHIEF_STATUS_PENDING,
            'status_label' => $chiefReviewed ? 'Reviewed' : 'Pending Review',
            'acted_at' => formatGeneratedAtValue($row['chief_reviewed_at'] ?? null),
            'acted_by_name' => $row['chief_reviewed_by_actor_name'] ?? '',
            'acted_by_role' => $row['chief_reviewed_by_actor_role'] ?? '',
            'can_review' => $canReview,
            'is_complete' => $chiefReviewed,
        ],
        'hr_head' => [
            'status' => $hrHeadApproved ? PAYROLL_HR_HEAD_STATUS_APPROVED : PAYROLL_HR_HEAD_STATUS_AWAITING,
            'status_label' => $hrHeadApproved ? 'Approved' : 'Awaiting Approval',
            'acted_at' => formatGeneratedAtValue($row['hr_head_approved_at'] ?? null),
            'acted_by_name' => $row['hr_head_approved_by_actor_name'] ?? '',
            'acted_by_role' => $row['hr_head_approved_by_actor_role'] ?? '',
            'blocked_by_previous_stage' => !$isAdmin && !$chiefReviewed,
            'can_approve' => $canHrHeadApprove,
            'is_complete' => $hrHeadApproved,
        ],
        'regional_director' => [
            'status' => $regionalApproved ? PAYROLL_REGIONAL_STATUS_APPROVED : PAYROLL_REGIONAL_STATUS_AWAITING,
            'status_label' => $regionalApproved ? 'Approved' : 'Awaiting Approval',
            'acted_at' => formatGeneratedAtValue($row['regional_approved_at'] ?? null),
            'acted_by_name' => $row['regional_approved_by_actor_name'] ?? '',
            'acted_by_role' => $row['regional_approved_by_actor_role'] ?? '',
            'blocked_by_previous_stage' => !$isAdmin && (!$chiefReviewed || !$hrHeadApproved),
            'can_approve' => $canRegionalApprove,
            'is_complete' => $regionalApproved,
        ],
        'current_stage' => $regionalApproved
            ? 'completed'
            : ($hrHeadApproved
                ? 'regional_director_approval'
                : ($chiefReviewed ? 'hr_head_approval' : 'chief_division_review')),
        'current_stage_label' => $regionalApproved
            ? 'Approved'
            : ($hrHeadApproved
                ? 'Awaiting Regional Director Approval'
                : ($chiefReviewed ? 'Awaiting HR Head Approval' : 'Awaiting Chief Division Review')),
        'is_fully_approved' => $regionalApproved,
    ];
}

function buildPayrollPeriod(int $year, int $month): array
{
    $periodStart = DateTimeImmutable::createFromFormat('!Y-n-j', sprintf('%04d-%d-1', $year, $month));

    if (!$periodStart) {
        respond(422, [
            'message' => 'Unable to build the selected payroll period.',
        ]);
    }

    $periodEnd = $periodStart->modify('last day of this month');

    return [
        'month' => $month,
        'month_label' => $periodStart->format('F'),
        'year' => $year,
        'label' => $periodStart->format('F Y'),
        'start_date' => $periodStart->format('Y-m-d'),
        'end_date' => $periodEnd->format('Y-m-d'),
    ];
}

function formatPayrollPeriodLabel(DateTimeImmutable $periodStart, DateTimeImmutable $periodEnd): string
{
    $sameYear = $periodStart->format('Y') === $periodEnd->format('Y');
    $sameMonth = $sameYear && $periodStart->format('m') === $periodEnd->format('m');

    if ($sameMonth) {
        return sprintf(
            '%s %d - %d, %s',
            $periodStart->format('F'),
            (int) $periodStart->format('j'),
            (int) $periodEnd->format('j'),
            $periodStart->format('Y')
        );
    }

    if ($sameYear) {
        return sprintf(
            '%s %d - %s %d, %s',
            $periodStart->format('F'),
            (int) $periodStart->format('j'),
            $periodEnd->format('F'),
            (int) $periodEnd->format('j'),
            $periodStart->format('Y')
        );
    }

    return sprintf(
        '%s %d, %s - %s %d, %s',
        $periodStart->format('F'),
        (int) $periodStart->format('j'),
        $periodStart->format('Y'),
        $periodEnd->format('F'),
        (int) $periodEnd->format('j'),
        $periodEnd->format('Y')
    );
}

function buildPayrollPeriodFromRange(string $startDate, string $endDate): array
{
    $periodStart = DateTimeImmutable::createFromFormat('!Y-m-d', $startDate);
    $periodEnd = DateTimeImmutable::createFromFormat('!Y-m-d', $endDate);

    if (!$periodStart || !$periodEnd) {
        respond(422, [
            'message' => 'Please provide valid payroll period dates.',
        ]);
    }

    if ($periodEnd <= $periodStart) {
        respond(422, [
            'message' => 'Period end must be after period start.',
        ]);
    }

    return [
        'month' => (int) $periodEnd->format('n'),
        'month_label' => $periodEnd->format('F'),
        'year' => (int) $periodEnd->format('Y'),
        'label' => formatPayrollPeriodLabel($periodStart, $periodEnd),
        'start_date' => $periodStart->format('Y-m-d'),
        'end_date' => $periodEnd->format('Y-m-d'),
    ];
}

function buildPayrollPeriodFromStoredDates(?string $startDate, ?string $endDate, int $year, int $month): array
{
    if ($startDate !== null && $endDate !== null && trim($startDate) !== '' && trim($endDate) !== '') {
        $periodStart = DateTimeImmutable::createFromFormat('!Y-m-d', $startDate);
        $periodEnd = DateTimeImmutable::createFromFormat('!Y-m-d', $endDate);

        if ($periodStart && $periodEnd) {
            return [
                'month' => (int) $periodEnd->format('n'),
                'month_label' => $periodEnd->format('F'),
                'year' => (int) $periodEnd->format('Y'),
                'label' => formatPayrollPeriodLabel($periodStart, $periodEnd),
                'start_date' => $periodStart->format('Y-m-d'),
                'end_date' => $periodEnd->format('Y-m-d'),
            ];
        }
    }

    return buildPayrollPeriod($year, $month);
}

function normalizePayrollEmploymentStatus(?string $value): ?string
{
    $normalizedValue = trim((string) $value);

    if ($normalizedValue === '') {
        return null;
    }

    $aliasedValue = PAYROLL_EMPLOYMENT_STATUS_ALIASES[strtolower($normalizedValue)] ?? null;

    if ($aliasedValue !== null) {
        return $aliasedValue;
    }

    foreach (PAYROLL_EMPLOYMENT_STATUS_NAMES as $employmentStatus) {
        if (strcasecmp($employmentStatus, $normalizedValue) === 0) {
            return $employmentStatus;
        }
    }

    return null;
}

function getPayrollEmploymentStatusFilterValues(string $employmentStatus): array
{
    return PAYROLL_EMPLOYMENT_STATUS_FILTER_ALIASES[$employmentStatus] ?? [$employmentStatus];
}

function getValidatedEmployeeTypeFromPayload(array $payload): string
{
    $employeeType = normalizePayrollEmploymentStatus($payload['employee_type'] ?? null);

    if ($employeeType === null) {
        respond(422, [
            'message' => 'Please select a valid employee type.',
        ]);
    }

    return $employeeType;
}

function getValidatedDivisionIdFromPayload(PDO $conn, array $payload): int
{
    $rawDivisionId = $payload['division_id'] ?? null;

    if ($rawDivisionId === null || trim((string) $rawDivisionId) === '') {
        respond(422, [
            'message' => 'Please select a division.',
        ]);
    }

    $divisionId = filter_var($rawDivisionId, FILTER_VALIDATE_INT);

    if ($divisionId === false || $divisionId <= 0) {
        respond(422, [
            'message' => 'Please select a valid division.',
        ]);
    }

    $division = fetchDivisionById($conn, $divisionId);

    if ($division === null) {
        respond(404, [
            'message' => 'The selected division was not found.',
        ]);
    }

    if ((int) ($division['is_archived'] ?? 0) === 1) {
        respond(422, [
            'message' => 'Please select an active division.',
        ]);
    }

    return $divisionId;
}

function ensurePayrollTablesExist(PDO $conn): void
{
    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `payroll` (
  `payroll_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payroll_month` TINYINT UNSIGNED NOT NULL,
  `payroll_year` SMALLINT UNSIGNED NOT NULL,
  `division_id` INT UNSIGNED DEFAULT NULL,
  `employee_type` VARCHAR(50) DEFAULT NULL,
  `period_start` DATE NOT NULL,
  `period_end` DATE NOT NULL,
  `generated_by_actor_id` INT UNSIGNED DEFAULT NULL,
  `generated_by_actor_name` VARCHAR(150) DEFAULT NULL,
  `generated_by_actor_role` VARCHAR(100) DEFAULT NULL,
  `generated_at` DATETIME NOT NULL,
  `chief_division_status` VARCHAR(30) NOT NULL DEFAULT 'pending_review',
  `chief_reviewed_at` DATETIME DEFAULT NULL,
  `chief_reviewed_by_actor_id` INT UNSIGNED DEFAULT NULL,
  `chief_reviewed_by_actor_name` VARCHAR(150) DEFAULT NULL,
  `chief_reviewed_by_actor_role` VARCHAR(100) DEFAULT NULL,
  `hr_head_status` VARCHAR(30) NOT NULL DEFAULT 'awaiting_approval',
  `hr_head_approved_at` DATETIME DEFAULT NULL,
  `hr_head_approved_by_actor_id` INT UNSIGNED DEFAULT NULL,
  `hr_head_approved_by_actor_name` VARCHAR(150) DEFAULT NULL,
  `hr_head_approved_by_actor_role` VARCHAR(100) DEFAULT NULL,
  `regional_director_status` VARCHAR(30) NOT NULL DEFAULT 'awaiting_approval',
  `regional_approved_at` DATETIME DEFAULT NULL,
  `regional_approved_by_actor_id` INT UNSIGNED DEFAULT NULL,
  `regional_approved_by_actor_name` VARCHAR(150) DEFAULT NULL,
  `regional_approved_by_actor_role` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`payroll_id`),
  UNIQUE KEY `uniq_payroll_period_scope` (`period_start`, `period_end`, `division_id`, `employee_type`),
  KEY `idx_payroll_generated_at` (`generated_at`),
  KEY `idx_payroll_division_id` (`division_id`),
  KEY `idx_payroll_employee_type` (`employee_type`),
  KEY `idx_payroll_generated_by_actor_id` (`generated_by_actor_id`),
  CONSTRAINT `fk_payroll_division_id` FOREIGN KEY (`division_id`) REFERENCES `divisions` (`id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT `fk_payroll_generated_by_actor_id` FOREIGN KEY (`generated_by_actor_id`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    if (!payrollColumnExists($conn, 'payroll', 'division_id')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD COLUMN `division_id` INT UNSIGNED DEFAULT NULL AFTER `payroll_year`'
        );
    }

    if (!payrollColumnExists($conn, 'payroll', 'employee_type')) {
        $conn->exec(
            "ALTER TABLE `payroll`
             ADD COLUMN `employee_type` VARCHAR(50) DEFAULT NULL AFTER `division_id`"
        );
    }

    ensurePayrollColumns($conn, 'payroll', [
        'chief_division_status' => "VARCHAR(30) NOT NULL DEFAULT 'pending_review' AFTER `generated_at`",
        'chief_reviewed_at' => 'DATETIME DEFAULT NULL AFTER `chief_division_status`',
        'chief_reviewed_by_actor_id' => 'INT UNSIGNED DEFAULT NULL AFTER `chief_reviewed_at`',
        'chief_reviewed_by_actor_name' => 'VARCHAR(150) DEFAULT NULL AFTER `chief_reviewed_by_actor_id`',
        'chief_reviewed_by_actor_role' => 'VARCHAR(100) DEFAULT NULL AFTER `chief_reviewed_by_actor_name`',
        'hr_head_status' => "VARCHAR(30) NOT NULL DEFAULT 'awaiting_approval' AFTER `chief_reviewed_by_actor_role`",
        'hr_head_approved_at' => 'DATETIME DEFAULT NULL AFTER `hr_head_status`',
        'hr_head_approved_by_actor_id' => 'INT UNSIGNED DEFAULT NULL AFTER `hr_head_approved_at`',
        'hr_head_approved_by_actor_name' => 'VARCHAR(150) DEFAULT NULL AFTER `hr_head_approved_by_actor_id`',
        'hr_head_approved_by_actor_role' => 'VARCHAR(100) DEFAULT NULL AFTER `hr_head_approved_by_actor_name`',
        'regional_director_status' => "VARCHAR(30) NOT NULL DEFAULT 'awaiting_approval' AFTER `hr_head_approved_by_actor_role`",
        'regional_approved_at' => 'DATETIME DEFAULT NULL AFTER `regional_director_status`',
        'regional_approved_by_actor_id' => 'INT UNSIGNED DEFAULT NULL AFTER `regional_approved_at`',
        'regional_approved_by_actor_name' => 'VARCHAR(150) DEFAULT NULL AFTER `regional_approved_by_actor_id`',
        'regional_approved_by_actor_role' => 'VARCHAR(100) DEFAULT NULL AFTER `regional_approved_by_actor_name`',
    ]);

    if (payrollIndexExists($conn, 'payroll', 'uniq_payroll_period')) {
        $conn->exec('ALTER TABLE `payroll` DROP INDEX `uniq_payroll_period`');
    }

    if (!payrollIndexExists($conn, 'payroll', 'idx_payroll_division_id')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD KEY `idx_payroll_division_id` (`division_id`)'
        );
    }

    if (!payrollIndexExists($conn, 'payroll', 'idx_payroll_employee_type')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD KEY `idx_payroll_employee_type` (`employee_type`)'
        );
    }

    if (payrollIndexExists($conn, 'payroll', 'uniq_payroll_period_division')) {
        $conn->exec('ALTER TABLE `payroll` DROP INDEX `uniq_payroll_period_division`');
    }

    if (payrollIndexExists($conn, 'payroll', 'uniq_payroll_period_employee_type')) {
        $conn->exec('ALTER TABLE `payroll` DROP INDEX `uniq_payroll_period_employee_type`');
    }

    if (!payrollIndexExists($conn, 'payroll', 'uniq_payroll_period_scope')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD UNIQUE KEY `uniq_payroll_period_scope` (`period_start`, `period_end`, `division_id`, `employee_type`)'
        );
    }

    if (!payrollForeignKeyExists($conn, 'payroll', 'fk_payroll_division_id')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD CONSTRAINT `fk_payroll_division_id`
             FOREIGN KEY (`division_id`) REFERENCES `divisions` (`id`)
             ON UPDATE CASCADE
             ON DELETE SET NULL'
        );
    }

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `gsis` (
  `gsis_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `deduction_month` TINYINT UNSIGNED NOT NULL,
  `deduction_year` SMALLINT UNSIGNED NOT NULL,
  `gsis` DOUBLE NOT NULL DEFAULT 0,
  `lr` DOUBLE NOT NULL DEFAULT 0,
  `emergency_loan` DOUBLE NOT NULL DEFAULT 0,
  `policy_loan` DOUBLE NOT NULL DEFAULT 0,
  `oul_1` DOUBLE NOT NULL DEFAULT 0,
  `oul_2` DOUBLE NOT NULL DEFAULT 0,
  `oul_loan_1` DOUBLE NOT NULL DEFAULT 0,
  `oul_loan_2` DOUBLE NOT NULL DEFAULT 0,
  `housing_loan` DOUBLE NOT NULL DEFAULT 0,
  `educational_loan` DOUBLE NOT NULL DEFAULT 0,
  `compute_loan` DOUBLE NOT NULL DEFAULT 0,
  `gfal` DOUBLE NOT NULL DEFAULT 0,
  `mpl` DOUBLE NOT NULL DEFAULT 0,
  `mpl_lite` DOUBLE NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`gsis_id`),
  UNIQUE KEY `uniq_gsis_employee_period` (`employee_id`, `deduction_year`, `deduction_month`),
  KEY `idx_gsis_deduction_period` (`deduction_year`, `deduction_month`),
  CONSTRAINT `fk_gsis_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    ensurePayrollColumns($conn, 'gsis', [
        'oul_1' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `policy_loan`',
        'oul_2' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_1`',
        'oul_loan_1' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_2`',
        'oul_loan_2' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_loan_1`',
        'housing_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_loan_2`',
        'educational_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `housing_loan`',
        'compute_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `educational_loan`',
    ]);

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `phic` (
  `phic_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `deduction_month` TINYINT UNSIGNED NOT NULL,
  `deduction_year` SMALLINT UNSIGNED NOT NULL,
  `premium` DOUBLE NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`phic_id`),
  UNIQUE KEY `uniq_phic_employee_period` (`employee_id`, `deduction_year`, `deduction_month`),
  KEY `idx_phic_deduction_period` (`deduction_year`, `deduction_month`),
  CONSTRAINT `fk_phic_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `hdmf` (
  `hdmf_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `deduction_month` TINYINT UNSIGNED NOT NULL,
  `deduction_year` SMALLINT UNSIGNED NOT NULL,
  `hdmf` DOUBLE NOT NULL DEFAULT 0,
  `mpl` DOUBLE NOT NULL DEFAULT 0,
  `housing_loan` DOUBLE NOT NULL DEFAULT 0,
  `mp2` DOUBLE NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`hdmf_id`),
  UNIQUE KEY `uniq_hdmf_employee_period` (`employee_id`, `deduction_year`, `deduction_month`),
  KEY `idx_hdmf_deduction_period` (`deduction_year`, `deduction_month`),
  CONSTRAINT `fk_hdmf_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    ensurePayrollColumns($conn, 'hdmf', [
        'housing_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `mpl`',
        'mp2' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `housing_loan`',
    ]);

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `tax` (
  `tax_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `deduction_month` TINYINT UNSIGNED NOT NULL,
  `deduction_year` SMALLINT UNSIGNED NOT NULL,
  `wtax` DOUBLE NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`tax_id`),
  UNIQUE KEY `uniq_tax_employee_period` (`employee_id`, `deduction_year`, `deduction_month`),
  KEY `idx_tax_deduction_period` (`deduction_year`, `deduction_month`),
  CONSTRAINT `fk_tax_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `other_deduction` (
  `other_deduction_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `deduction_month` TINYINT UNSIGNED NOT NULL,
  `deduction_year` SMALLINT UNSIGNED NOT NULL,
  `lbp_salary_loan` DOUBLE NOT NULL DEFAULT 0,
  `cola_disallowance` DOUBLE NOT NULL DEFAULT 0,
  `praise_disallowance` DOUBLE NOT NULL DEFAULT 0,
  `enp_mowel` DOUBLE NOT NULL DEFAULT 0,
  `ucpb_salary_loan` DOUBLE NOT NULL DEFAULT 0,
  `mgbea_10` DOUBLE NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`other_deduction_id`),
  UNIQUE KEY `uniq_other_deduction_employee_period` (`employee_id`, `deduction_year`, `deduction_month`),
  KEY `idx_other_deduction_period` (`deduction_year`, `deduction_month`),
  CONSTRAINT `fk_other_deduction_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    ensurePayrollColumns($conn, 'other_deduction', [
        'lbp_salary_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `deduction_year`',
        'cola_disallowance' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `lbp_salary_loan`',
        'praise_disallowance' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `cola_disallowance`',
        'enp_mowel' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `praise_disallowance`',
        'ucpb_salary_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `enp_mowel`',
        'mgbea_10' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `ucpb_salary_loan`',
    ]);

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `payroll_deduction` (
  `payroll_deduction_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payroll_id` INT UNSIGNED NOT NULL,
  `employee_id` INT UNSIGNED NOT NULL,
  `gsis_id` INT UNSIGNED DEFAULT NULL,
  `phic_id` INT UNSIGNED DEFAULT NULL,
  `hdmf_id` INT UNSIGNED DEFAULT NULL,
  `other_deduction_id` INT UNSIGNED DEFAULT NULL,
  `tax_id` INT UNSIGNED DEFAULT NULL,
  `basic_salary` DOUBLE NOT NULL DEFAULT 0,
  `pera` DOUBLE NOT NULL DEFAULT 0,
  `gsis` DOUBLE NOT NULL DEFAULT 0,
  `lr` DOUBLE NOT NULL DEFAULT 0,
  `emergency_loan` DOUBLE NOT NULL DEFAULT 0,
  `policy_loan` DOUBLE NOT NULL DEFAULT 0,
  `oul_1` DOUBLE NOT NULL DEFAULT 0,
  `oul_2` DOUBLE NOT NULL DEFAULT 0,
  `oul_loan_1` DOUBLE NOT NULL DEFAULT 0,
  `oul_loan_2` DOUBLE NOT NULL DEFAULT 0,
  `gsis_housing_loan` DOUBLE NOT NULL DEFAULT 0,
  `educational_loan` DOUBLE NOT NULL DEFAULT 0,
  `compute_loan` DOUBLE NOT NULL DEFAULT 0,
  `gfal` DOUBLE NOT NULL DEFAULT 0,
  `gsis_mpl` DOUBLE NOT NULL DEFAULT 0,
  `phic_premium` DOUBLE NOT NULL DEFAULT 0,
  `hdmf` DOUBLE NOT NULL DEFAULT 0,
  `hdmf_mpl` DOUBLE NOT NULL DEFAULT 0,
  `housing_loan` DOUBLE NOT NULL DEFAULT 0,
  `mp2` DOUBLE NOT NULL DEFAULT 0,
  `lbp_salary_loan` DOUBLE NOT NULL DEFAULT 0,
  `cola_disallowance` DOUBLE NOT NULL DEFAULT 0,
  `praise_disallowance` DOUBLE NOT NULL DEFAULT 0,
  `enp_mowel` DOUBLE NOT NULL DEFAULT 0,
  `ucpb_salary_loan` DOUBLE NOT NULL DEFAULT 0,
  `mgbea_10` DOUBLE NOT NULL DEFAULT 0,
  `wtax` DOUBLE NOT NULL DEFAULT 0,
  `total_compensation` DOUBLE NOT NULL DEFAULT 0,
  `total_deductions` DOUBLE NOT NULL DEFAULT 0,
  `net_pay` DOUBLE NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`payroll_deduction_id`),
  UNIQUE KEY `uniq_payroll_deduction_payroll_employee` (`payroll_id`, `employee_id`),
  KEY `idx_payroll_deduction_employee_id` (`employee_id`),
  KEY `idx_payroll_deduction_gsis_id` (`gsis_id`),
  KEY `idx_payroll_deduction_phic_id` (`phic_id`),
  KEY `idx_payroll_deduction_hdmf_id` (`hdmf_id`),
  KEY `idx_payroll_deduction_other_deduction_id` (`other_deduction_id`),
  KEY `idx_payroll_deduction_tax_id` (`tax_id`),
  CONSTRAINT `fk_payroll_deduction_payroll_id` FOREIGN KEY (`payroll_id`) REFERENCES `payroll` (`payroll_id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_payroll_deduction_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_payroll_deduction_gsis_id` FOREIGN KEY (`gsis_id`) REFERENCES `gsis` (`gsis_id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT `fk_payroll_deduction_phic_id` FOREIGN KEY (`phic_id`) REFERENCES `phic` (`phic_id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT `fk_payroll_deduction_hdmf_id` FOREIGN KEY (`hdmf_id`) REFERENCES `hdmf` (`hdmf_id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT `fk_payroll_deduction_other_deduction_id` FOREIGN KEY (`other_deduction_id`) REFERENCES `other_deduction` (`other_deduction_id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT `fk_payroll_deduction_tax_id` FOREIGN KEY (`tax_id`) REFERENCES `tax` (`tax_id`)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    ensurePayrollColumns($conn, 'payroll_deduction', [
        'other_deduction_id' => 'INT UNSIGNED DEFAULT NULL AFTER `hdmf_id`',
        'oul_1' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `policy_loan`',
        'oul_2' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_1`',
        'oul_loan_1' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_2`',
        'oul_loan_2' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_loan_1`',
        'gsis_housing_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `oul_loan_2`',
        'educational_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `gsis_housing_loan`',
        'compute_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `educational_loan`',
        'lbp_salary_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `mp2`',
        'cola_disallowance' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `lbp_salary_loan`',
        'praise_disallowance' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `cola_disallowance`',
        'enp_mowel' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `praise_disallowance`',
        'ucpb_salary_loan' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `enp_mowel`',
        'mgbea_10' => 'DOUBLE NOT NULL DEFAULT 0 AFTER `ucpb_salary_loan`',
    ]);

    if (!payrollIndexExists($conn, 'payroll_deduction', 'idx_payroll_deduction_other_deduction_id')) {
        $conn->exec(
            'ALTER TABLE `payroll_deduction`
             ADD KEY `idx_payroll_deduction_other_deduction_id` (`other_deduction_id`)'
        );
    }

    if (!payrollForeignKeyExists($conn, 'payroll_deduction', 'fk_payroll_deduction_other_deduction_id')) {
        $conn->exec(
            'ALTER TABLE `payroll_deduction`
             ADD CONSTRAINT `fk_payroll_deduction_other_deduction_id`
             FOREIGN KEY (`other_deduction_id`) REFERENCES `other_deduction` (`other_deduction_id`)
             ON UPDATE CASCADE
             ON DELETE SET NULL'
        );
    }

}

function fetchPayrollEmployees(
    PDO $conn,
    string $periodEnd,
    ?int $divisionId = null,
    ?string $employmentStatus = null
): array
{
    $query = "SELECT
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
            `employees`.`basic_salary`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            `employees`.`employment_status`,
            `employees`.`date_hired`,
            `employees`.`division_id`,
            `employees`.`e_signature`,
            `employees`.`emp_gsis_id_no`,
            `employees`.`emp_pagibig_id_no`,
            `employees`.`emp_philhealth_id_no`,
            `employees`.`tin_no`,
            `designations`.`name` AS `designation`,
            `divisions`.`name` AS `division`
         FROM `employees`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE `employees`.`status` = 'Active'
           AND (`employees`.`date_hired` IS NULL OR `employees`.`date_hired` <= :period_end)";
    $params = [
        'period_end' => $periodEnd,
    ];

    if ($divisionId !== null) {
        $query .= ' AND `employees`.`division_id` = :division_id';
        $params['division_id'] = $divisionId;
    }

    if ($employmentStatus !== null) {
        $employmentStatusPlaceholders = [];

        foreach (getPayrollEmploymentStatusFilterValues($employmentStatus) as $index => $statusValue) {
            $placeholder = 'employment_status_' . $index;
            $employmentStatusPlaceholders[] = ':' . $placeholder;
            $params[$placeholder] = $statusValue;
        }

        $query .= ' AND `employees`.`employment_status` IN (' . implode(', ', $employmentStatusPlaceholders) . ')';
    }

    $query .= ' ORDER BY `employees`.`last_name` ASC, `employees`.`first_name` ASC, `employees`.`id` ASC';

    $statement = $conn->prepare($query);
    $statement->execute($params);

    return $statement->fetchAll();
}

function fetchPayrollEmployeeByEmail(PDO $conn, string $periodEnd, string $email): ?array
{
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
            `employees`.`basic_salary`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            `employees`.`employment_status`,
            `employees`.`date_hired`,
            `employees`.`division_id`,
            `employees`.`e_signature`,
            `employees`.`emp_gsis_id_no`,
            `employees`.`emp_pagibig_id_no`,
            `employees`.`emp_philhealth_id_no`,
            `employees`.`tin_no`,
            `designations`.`name` AS `designation`,
            `divisions`.`name` AS `division`
         FROM `employees`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE `employees`.`status` = 'Active'
           AND `employees`.`email` = :email
           AND (`employees`.`date_hired` IS NULL OR `employees`.`date_hired` <= :period_end)
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
        'period_end' => $periodEnd,
    ]);

    $employee = $statement->fetch();

    return $employee ?: null;
}

function hasValue(?string $value): bool
{
    return trim((string) $value) !== '';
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
            return roundCurrency($basicSalary * PAYROLL_DAILY_RATE_DAYS);
        case 'hourly':
            return roundCurrency($basicSalary * PAYROLL_HOURLY_RATE_HOURS);
        case 'monthly':
        default:
            return roundCurrency($basicSalary);
    }
}

function computeGsis(float $monthlyBasic, bool $hasGsisId): float
{
    if (!$hasGsisId || $monthlyBasic <= 0) {
        return 0.0;
    }

    return roundCurrency($monthlyBasic * 0.09);
}

function computePhilHealth(float $monthlyBasic, bool $hasPhilHealthId): float
{
    if (!$hasPhilHealthId || $monthlyBasic <= 0) {
        return 0.0;
    }

    $premiumBase = min(max($monthlyBasic, 10000.00), 100000.00);

    return roundCurrency($premiumBase * 0.025);
}

function computePagIbig(float $monthlyBasic, bool $hasPagIbigId): float
{
    if (!$hasPagIbigId || $monthlyBasic <= 0) {
        return 0.0;
    }

    return roundCurrency(min($monthlyBasic * 0.02, 100.00));
}

function computeMonthlyWithholdingTax(float $monthlyTaxablePay, bool $hasTin): float
{
    if (!$hasTin || $monthlyTaxablePay <= 0) {
        return 0.0;
    }

    $annualTaxablePay = $monthlyTaxablePay * 12;
    $annualTax = 0.0;

    if ($annualTaxablePay <= 250000) {
        $annualTax = 0.0;
    } elseif ($annualTaxablePay <= 400000) {
        $annualTax = ($annualTaxablePay - 250000) * 0.15;
    } elseif ($annualTaxablePay <= 800000) {
        $annualTax = 22500 + (($annualTaxablePay - 400000) * 0.20);
    } elseif ($annualTaxablePay <= 2000000) {
        $annualTax = 102500 + (($annualTaxablePay - 800000) * 0.25);
    } elseif ($annualTaxablePay <= 8000000) {
        $annualTax = 402500 + (($annualTaxablePay - 2000000) * 0.30);
    } else {
        $annualTax = 2202500 + (($annualTaxablePay - 8000000) * 0.35);
    }

    return roundCurrency($annualTax / 12);
}

function getPayrollColumns(): array
{
    return [
        'basic_information' => [
            ['key' => 'sequence', 'label' => 'No.'],
            ['key' => 'employee_name', 'label' => 'Employee Name'],
            ['key' => 'designation', 'label' => 'Designation'],
        ],
        'compensation' => [
            ['key' => 'bscr', 'label' => 'BSCR (Basic Salary)'],
            ['key' => 'pera', 'label' => 'PERA'],
        ],
        'deductions' => [
            [
                'group_key' => 'statutory',
                'label' => 'STATUTORY',
                'columns' => [
                    ['key' => 'gsis', 'label' => 'GSIS'],
                    ['key' => 'hdmf', 'label' => 'PAG-IBIG'],
                    ['key' => 'mp2', 'label' => 'PAG-IBIG MP2'],
                    ['key' => 'phic_premium', 'label' => 'PHILHEALTH'],
                    ['key' => 'wtax', 'label' => 'W-TAX'],
                ],
            ],
            [
                'group_key' => 'gsis_loans',
                'label' => 'GSIS LOANS',
                'columns' => [
                    ['key' => 'lr', 'label' => 'GSIS CONSO LOAN'],
                    ['key' => 'policy_loan', 'label' => 'GSIS POLICY LOAN'],
                    ['key' => 'emergency_loan', 'label' => 'GSIS EMERGENCY LOAN'],
                    ['key' => 'oul_1', 'label' => 'GSIS OUL (1)'],
                    ['key' => 'oul_2', 'label' => 'GSIS OUL (2)'],
                    ['key' => 'oul_loan_1', 'label' => 'GSIS OUL LOAN (1)'],
                    ['key' => 'oul_loan_2', 'label' => 'GSIS OUL LOAN (2)'],
                    ['key' => 'gsis_housing_loan', 'label' => 'GSIS HOUSING LOAN'],
                    ['key' => 'educational_loan', 'label' => 'GSIS EDUCATIONAL LOAN'],
                    ['key' => 'compute_loan', 'label' => 'GSIS COMPUTE LOAN'],
                    ['key' => 'gsis_mpl', 'label' => 'GSIS MPL'],
                    ['key' => 'gfal', 'label' => 'GSIS GFAL'],
                ],
            ],
            [
                'group_key' => 'pagibig_loans',
                'label' => 'PAG-IBIG LOANS',
                'columns' => [
                    ['key' => 'housing_loan', 'label' => 'PAG-IBIG HOUSING LOAN'],
                    ['key' => 'hdmf_mpl', 'label' => 'PAG-IBIG MPL'],
                ],
            ],
            [
                'group_key' => 'other',
                'label' => 'OTHER',
                'columns' => [
                    ['key' => 'lbp_salary_loan', 'label' => 'LBP Salary Loan'],
                    ['key' => 'cola_disallowance', 'label' => 'COLA DISALLOWANCE'],
                    ['key' => 'praise_disallowance', 'label' => 'PRAISE DISALLOWANCE'],
                    ['key' => 'enp_mowel', 'label' => 'ENP MOWEL'],
                    ['key' => 'ucpb_salary_loan', 'label' => 'UCPB SALARY LOAN'],
                    ['key' => 'mgbea_10', 'label' => 'MGBEA - 10'],
                ],
            ],
        ],
        'net_pay' => ['key' => 'net_pay', 'label' => 'Net Pay'],
        'signature' => ['key' => 'signature', 'label' => 'Signature'],
    ];
}

function getEmptyDeductionBreakdown(): array
{
    return [
        'gsis' => 0.0,
        'lr' => 0.0,
        'policy_loan' => 0.0,
        'emergency_loan' => 0.0,
        'oul_1' => 0.0,
        'oul_2' => 0.0,
        'oul_loan_1' => 0.0,
        'oul_loan_2' => 0.0,
        'gsis_housing_loan' => 0.0,
        'educational_loan' => 0.0,
        'compute_loan' => 0.0,
        'gsis_mpl' => 0.0,
        'gfal' => 0.0,
        'phic_premium' => 0.0,
        'hdmf' => 0.0,
        'hdmf_mpl' => 0.0,
        'housing_loan' => 0.0,
        'mp2' => 0.0,
        'lbp_salary_loan' => 0.0,
        'cola_disallowance' => 0.0,
        'praise_disallowance' => 0.0,
        'enp_mowel' => 0.0,
        'ucpb_salary_loan' => 0.0,
        'mgbea_10' => 0.0,
        'wtax' => 0.0,
    ];
}

function getEmptyGrandTotals(): array
{
    return [
        'compensation' => [
            'bscr' => 0.0,
            'pera' => 0.0,
            'total' => 0.0,
        ],
        'deductions' => array_merge(getEmptyDeductionBreakdown(), [
            'total' => 0.0,
        ]),
        'net_pay' => 0.0,
    ];
}

function getPayrollSourceTableConfig(string $table): array
{
    if (!array_key_exists($table, PAYROLL_SOURCE_TABLES)) {
        throw new InvalidArgumentException('Unsupported payroll source table.');
    }

    return PAYROLL_SOURCE_TABLES[$table];
}

function normalizeSourceRecord(string $table, array $row): array
{
    $config = getPayrollSourceTableConfig($table);
    $normalized = $row;
    $idColumn = $config['id_column'];

    $normalized[$idColumn] = (int) ($row[$idColumn] ?? 0);
    $normalized['employee_id'] = (int) ($row['employee_id'] ?? 0);
    $normalized['deduction_month'] = (int) ($row['deduction_month'] ?? 0);
    $normalized['deduction_year'] = (int) ($row['deduction_year'] ?? 0);

    foreach ($config['amount_fields'] as $field) {
        $normalized[$field] = roundCurrency((float) ($row[$field] ?? 0));
    }

    return $normalized;
}

function fetchSourceRecord(PDO $conn, string $table, int $employeeId, int $month, int $year): ?array
{
    if (!payrollTableExists($conn, $table)) {
        return null;
    }

    $statement = $conn->prepare(
        sprintf(
            'SELECT * FROM `%s` WHERE `employee_id` = :employee_id AND `deduction_year` = :deduction_year AND `deduction_month` = :deduction_month LIMIT 1',
            $table
        )
    );
    $statement->execute([
        'employee_id' => $employeeId,
        'deduction_month' => $month,
        'deduction_year' => $year,
    ]);
    $record = $statement->fetch();

    return $record ? normalizeSourceRecord($table, $record) : null;
}

function insertSourceRecord(PDO $conn, string $table, array $data): array
{
    $columns = array_keys($data);
    $statement = $conn->prepare(
        sprintf(
            'INSERT INTO `%s` (%s) VALUES (%s)',
            $table,
            implode(', ', array_map(static fn(string $column): string => sprintf('`%s`', $column), $columns)),
            implode(', ', array_map(static fn(string $column): string => sprintf(':%s', $column), $columns))
        )
    );
    $statement->execute($data);

    $config = getPayrollSourceTableConfig($table);
    $data[$config['id_column']] = (int) $conn->lastInsertId();

    return normalizeSourceRecord($table, $data);
}

function ensureSourceRecord(PDO $conn, string $table, array $defaultData): array
{
    $employeeId = (int) ($defaultData['employee_id'] ?? 0);
    $month = (int) ($defaultData['deduction_month'] ?? 0);
    $year = (int) ($defaultData['deduction_year'] ?? 0);
    $existingRecord = fetchSourceRecord($conn, $table, $employeeId, $month, $year);

    if ($existingRecord !== null) {
        return $existingRecord;
    }

    return insertSourceRecord($conn, $table, $defaultData);
}

function buildDefaultGsisSourceData(array $employee, int $month, int $year, float $monthlyBasic): array
{
    return [
        'employee_id' => (int) ($employee['id'] ?? 0),
        'deduction_month' => $month,
        'deduction_year' => $year,
        'gsis' => computeGsis($monthlyBasic, hasValue($employee['emp_gsis_id_no'] ?? null)),
        'lr' => 0.0,
        'emergency_loan' => 0.0,
        'policy_loan' => 0.0,
        'oul_1' => 0.0,
        'oul_2' => 0.0,
        'oul_loan_1' => 0.0,
        'oul_loan_2' => 0.0,
        'housing_loan' => 0.0,
        'educational_loan' => 0.0,
        'compute_loan' => 0.0,
        'gfal' => 0.0,
        'mpl' => 0.0,
        'mpl_lite' => 0.0,
    ];
}

function buildDefaultPhicSourceData(array $employee, int $month, int $year, float $monthlyBasic): array
{
    return [
        'employee_id' => (int) ($employee['id'] ?? 0),
        'deduction_month' => $month,
        'deduction_year' => $year,
        'premium' => computePhilHealth($monthlyBasic, hasValue($employee['emp_philhealth_id_no'] ?? null)),
    ];
}

function buildDefaultHdmfSourceData(array $employee, int $month, int $year, float $monthlyBasic): array
{
    return [
        'employee_id' => (int) ($employee['id'] ?? 0),
        'deduction_month' => $month,
        'deduction_year' => $year,
        'hdmf' => computePagIbig($monthlyBasic, hasValue($employee['emp_pagibig_id_no'] ?? null)),
        'mpl' => 0.0,
        'housing_loan' => 0.0,
        'mp2' => 0.0,
    ];
}

function buildDefaultTaxSourceData(array $employee, int $month, int $year, float $monthlyTaxablePay): array
{
    return [
        'employee_id' => (int) ($employee['id'] ?? 0),
        'deduction_month' => $month,
        'deduction_year' => $year,
        'wtax' => computeMonthlyWithholdingTax($monthlyTaxablePay, hasValue($employee['tin_no'] ?? null)),
    ];
}

function buildDefaultOtherDeductionSourceData(array $employee, int $month, int $year): array
{
    return [
        'employee_id' => (int) ($employee['id'] ?? 0),
        'deduction_month' => $month,
        'deduction_year' => $year,
        'lbp_salary_loan' => 0.0,
        'cola_disallowance' => 0.0,
        'praise_disallowance' => 0.0,
        'enp_mowel' => 0.0,
        'ucpb_salary_loan' => 0.0,
        'mgbea_10' => 0.0,
    ];
}

function resolveEmployeeDeductionSources(
    PDO $conn,
    array $employee,
    array $period,
    float $monthlyBasic,
    array $loanDeductionsByEmployee = [],
    bool $persistSourceRecords = true
): array
{
    $defaultGsisData = buildDefaultGsisSourceData(
        $employee,
        (int) $period['month'],
        (int) $period['year'],
        $monthlyBasic
    );
    $defaultPhicData = buildDefaultPhicSourceData(
        $employee,
        (int) $period['month'],
        (int) $period['year'],
        $monthlyBasic
    );
    $defaultHdmfData = buildDefaultHdmfSourceData(
        $employee,
        (int) $period['month'],
        (int) $period['year'],
        $monthlyBasic
    );
    $defaultOtherDeductionData = buildDefaultOtherDeductionSourceData(
        $employee,
        (int) $period['month'],
        (int) $period['year']
    );

    if ($persistSourceRecords) {
        $gsisRecord = ensureSourceRecord($conn, 'gsis', $defaultGsisData);
        $phicRecord = ensureSourceRecord($conn, 'phic', $defaultPhicData);
        $hdmfRecord = ensureSourceRecord($conn, 'hdmf', $defaultHdmfData);
        $otherDeductionRecord = ensureSourceRecord($conn, 'other_deduction', $defaultOtherDeductionData);
    } else {
        $gsisRecord = fetchSourceRecord(
            $conn,
            'gsis',
            (int) ($employee['id'] ?? 0),
            (int) $period['month'],
            (int) $period['year']
        ) ?? normalizeSourceRecord('gsis', $defaultGsisData);
        $phicRecord = fetchSourceRecord(
            $conn,
            'phic',
            (int) ($employee['id'] ?? 0),
            (int) $period['month'],
            (int) $period['year']
        ) ?? normalizeSourceRecord('phic', $defaultPhicData);
        $hdmfRecord = fetchSourceRecord(
            $conn,
            'hdmf',
            (int) ($employee['id'] ?? 0),
            (int) $period['month'],
            (int) $period['year']
        ) ?? normalizeSourceRecord('hdmf', $defaultHdmfData);
        $otherDeductionRecord = fetchSourceRecord(
            $conn,
            'other_deduction',
            (int) ($employee['id'] ?? 0),
            (int) $period['month'],
            (int) $period['year']
        ) ?? normalizeSourceRecord('other_deduction', $defaultOtherDeductionData);
    }

    $monthlyTaxablePay = max(
        $monthlyBasic - $gsisRecord['gsis'] - $phicRecord['premium'] - $hdmfRecord['hdmf'],
        0.0
    );
    $defaultTaxData = buildDefaultTaxSourceData(
        $employee,
        (int) $period['month'],
        (int) $period['year'],
        $monthlyTaxablePay
    );
    $taxRecord = $persistSourceRecords
        ? ensureSourceRecord($conn, 'tax', $defaultTaxData)
        : (
            fetchSourceRecord(
                $conn,
                'tax',
                (int) ($employee['id'] ?? 0),
                (int) $period['month'],
                (int) $period['year']
            ) ?? normalizeSourceRecord('tax', $defaultTaxData)
        );

    $deductions = getEmptyDeductionBreakdown();
    $deductions['gsis'] = $gsisRecord['gsis'];
    $deductions['lr'] = $gsisRecord['lr'];
    $deductions['policy_loan'] = $gsisRecord['policy_loan'];
    $deductions['emergency_loan'] = $gsisRecord['emergency_loan'];
    $deductions['oul_1'] = $gsisRecord['oul_1'];
    $deductions['oul_2'] = $gsisRecord['oul_2'];
    $deductions['oul_loan_1'] = $gsisRecord['oul_loan_1'];
    $deductions['oul_loan_2'] = $gsisRecord['oul_loan_2'];
    $deductions['gsis_housing_loan'] = $gsisRecord['housing_loan'];
    $deductions['educational_loan'] = $gsisRecord['educational_loan'];
    $deductions['compute_loan'] = $gsisRecord['compute_loan'];
    $deductions['gfal'] = $gsisRecord['gfal'];
    $deductions['gsis_mpl'] = $gsisRecord['mpl'];
    $deductions['phic_premium'] = $phicRecord['premium'];
    $deductions['hdmf'] = $hdmfRecord['hdmf'];
    $deductions['hdmf_mpl'] = $hdmfRecord['mpl'];
    $deductions['housing_loan'] = $hdmfRecord['housing_loan'];
    $deductions['mp2'] = $hdmfRecord['mp2'];
    $deductions['lbp_salary_loan'] = $otherDeductionRecord['lbp_salary_loan'];
    $deductions['cola_disallowance'] = $otherDeductionRecord['cola_disallowance'];
    $deductions['praise_disallowance'] = $otherDeductionRecord['praise_disallowance'];
    $deductions['enp_mowel'] = $otherDeductionRecord['enp_mowel'];
    $deductions['ucpb_salary_loan'] = $otherDeductionRecord['ucpb_salary_loan'];
    $deductions['mgbea_10'] = $otherDeductionRecord['mgbea_10'];
    $deductions['wtax'] = $taxRecord['wtax'];

    $employeeLoanDeductions = $loanDeductionsByEmployee[(int) ($employee['id'] ?? 0)] ?? [];

    foreach ($employeeLoanDeductions as $deductionKey => $amount) {
        if (!array_key_exists($deductionKey, $deductions)) {
            continue;
        }

        $deductions[$deductionKey] = roundCurrency(
            $deductions[$deductionKey] + (float) $amount
        );
    }

    return [
        'deductions' => $deductions,
        'source_ids' => [
            'gsis_id' => $gsisRecord['gsis_id'],
            'phic_id' => $phicRecord['phic_id'],
            'hdmf_id' => $hdmfRecord['hdmf_id'],
            'other_deduction_id' => $otherDeductionRecord['other_deduction_id'],
            'tax_id' => $taxRecord['tax_id'],
        ],
    ];
}

function upsertPayrollHeader(
    PDO $conn,
    array $period,
    ?int $divisionId,
    ?string $employeeType,
    DateTimeImmutable $generatedAt,
    array $actorContext
): int {
    $statement = $conn->prepare(
        'INSERT INTO `payroll`
            (`payroll_month`, `payroll_year`, `division_id`, `employee_type`, `period_start`, `period_end`, `generated_by_actor_id`, `generated_by_actor_name`, `generated_by_actor_role`, `generated_at`)
         VALUES
            (:payroll_month, :payroll_year, :division_id, :employee_type, :period_start, :period_end, :generated_by_actor_id, :generated_by_actor_name, :generated_by_actor_role, :generated_at)
         ON DUPLICATE KEY UPDATE
            `payroll_id` = LAST_INSERT_ID(`payroll_id`),
            `division_id` = VALUES(`division_id`),
            `employee_type` = VALUES(`employee_type`),
            `period_start` = VALUES(`period_start`),
            `period_end` = VALUES(`period_end`),
            `generated_by_actor_id` = VALUES(`generated_by_actor_id`),
            `generated_by_actor_name` = VALUES(`generated_by_actor_name`),
            `generated_by_actor_role` = VALUES(`generated_by_actor_role`),
            `generated_at` = VALUES(`generated_at`)'
    );
    $statement->execute([
        'payroll_month' => (int) $period['month'],
        'payroll_year' => (int) $period['year'],
        'division_id' => $divisionId,
        'employee_type' => $employeeType,
        'period_start' => $period['start_date'],
        'period_end' => $period['end_date'],
        'generated_by_actor_id' => $actorContext['actor_id'] ?? null,
        'generated_by_actor_name' => $actorContext['actor_name'] ?? null,
        'generated_by_actor_role' => $actorContext['actor_role'] ?? null,
        'generated_at' => $generatedAt->format('Y-m-d H:i:s'),
    ]);

    return (int) $conn->lastInsertId();
}

function replacePayrollDeductionRows(PDO $conn, int $payrollId, array $detailRows): void
{
    $deleteStatement = $conn->prepare('DELETE FROM `payroll_deduction` WHERE `payroll_id` = :payroll_id');
    $deleteStatement->execute([
        'payroll_id' => $payrollId,
    ]);

    if ($detailRows === []) {
        return;
    }

    $insertStatement = $conn->prepare(
        'INSERT INTO `payroll_deduction` (
            `payroll_id`,
            `employee_id`,
            `gsis_id`,
            `phic_id`,
            `hdmf_id`,
            `other_deduction_id`,
            `tax_id`,
            `basic_salary`,
            `pera`,
            `gsis`,
            `lr`,
            `emergency_loan`,
            `policy_loan`,
            `oul_1`,
            `oul_2`,
            `oul_loan_1`,
            `oul_loan_2`,
            `gsis_housing_loan`,
            `educational_loan`,
            `compute_loan`,
            `gfal`,
            `gsis_mpl`,
            `phic_premium`,
            `hdmf`,
            `hdmf_mpl`,
            `housing_loan`,
            `mp2`,
            `lbp_salary_loan`,
            `cola_disallowance`,
            `praise_disallowance`,
            `enp_mowel`,
            `ucpb_salary_loan`,
            `mgbea_10`,
            `wtax`,
            `total_compensation`,
            `total_deductions`,
            `net_pay`
        ) VALUES (
            :payroll_id,
            :employee_id,
            :gsis_id,
            :phic_id,
            :hdmf_id,
            :other_deduction_id,
            :tax_id,
            :basic_salary,
            :pera,
            :gsis,
            :lr,
            :emergency_loan,
            :policy_loan,
            :oul_1,
            :oul_2,
            :oul_loan_1,
            :oul_loan_2,
            :gsis_housing_loan,
            :educational_loan,
            :compute_loan,
            :gfal,
            :gsis_mpl,
            :phic_premium,
            :hdmf,
            :hdmf_mpl,
            :housing_loan,
            :mp2,
            :lbp_salary_loan,
            :cola_disallowance,
            :praise_disallowance,
            :enp_mowel,
            :ucpb_salary_loan,
            :mgbea_10,
            :wtax,
            :total_compensation,
            :total_deductions,
            :net_pay
        )'
    );

    foreach ($detailRows as $detailRow) {
        $insertStatement->execute([
            'payroll_id' => $payrollId,
            'employee_id' => $detailRow['employee_id'],
            'gsis_id' => $detailRow['gsis_id'],
            'phic_id' => $detailRow['phic_id'],
            'hdmf_id' => $detailRow['hdmf_id'],
            'other_deduction_id' => $detailRow['other_deduction_id'],
            'tax_id' => $detailRow['tax_id'],
            'basic_salary' => $detailRow['basic_salary'],
            'pera' => $detailRow['pera'],
            'gsis' => $detailRow['gsis'],
            'lr' => $detailRow['lr'],
            'emergency_loan' => $detailRow['emergency_loan'],
            'policy_loan' => $detailRow['policy_loan'],
            'oul_1' => $detailRow['oul_1'],
            'oul_2' => $detailRow['oul_2'],
            'oul_loan_1' => $detailRow['oul_loan_1'],
            'oul_loan_2' => $detailRow['oul_loan_2'],
            'gsis_housing_loan' => $detailRow['gsis_housing_loan'],
            'educational_loan' => $detailRow['educational_loan'],
            'compute_loan' => $detailRow['compute_loan'],
            'gfal' => $detailRow['gfal'],
            'gsis_mpl' => $detailRow['gsis_mpl'],
            'phic_premium' => $detailRow['phic_premium'],
            'hdmf' => $detailRow['hdmf'],
            'hdmf_mpl' => $detailRow['hdmf_mpl'],
            'housing_loan' => $detailRow['housing_loan'],
            'mp2' => $detailRow['mp2'],
            'lbp_salary_loan' => $detailRow['lbp_salary_loan'],
            'cola_disallowance' => $detailRow['cola_disallowance'],
            'praise_disallowance' => $detailRow['praise_disallowance'],
            'enp_mowel' => $detailRow['enp_mowel'],
            'ucpb_salary_loan' => $detailRow['ucpb_salary_loan'],
            'mgbea_10' => $detailRow['mgbea_10'],
            'wtax' => $detailRow['wtax'],
            'total_compensation' => $detailRow['total_compensation'],
            'total_deductions' => $detailRow['total_deductions'],
            'net_pay' => $detailRow['net_pay'],
        ]);
    }
}

function buildPayrollRows(
    PDO $conn,
    array $employees,
    array $period,
    array $loanDeductionsByEmployee = [],
    bool $persistSourceRecords = true
): array
{
    $rows = [];
    $grandTotals = getEmptyGrandTotals();
    $detailRows = [];

    foreach ($employees as $index => $employee) {
        $monthlyBasic = normalizeMonthlyBasicSalary(
            $employee['basic_salary'] ?? 0,
            $employee['salary_rate'] ?? null
        );
        $pera = $monthlyBasic > 0 ? PAYROLL_PERA_AMOUNT : 0.0;
        $deductionPayload = resolveEmployeeDeductionSources(
            $conn,
            $employee,
            $period,
            $monthlyBasic,
            $loanDeductionsByEmployee,
            $persistSourceRecords
        );
        $deductions = $deductionPayload['deductions'];
        $sourceIds = $deductionPayload['source_ids'];

        $totalCompensation = roundCurrency($monthlyBasic + $pera);
        $totalDeductions = roundCurrency(array_sum($deductions));
        $netPay = roundCurrency($totalCompensation - $totalDeductions);
        $signature = trim((string) ($employee['e_signature'] ?? ''));

        $rows[] = [
            'sequence' => $index + 1,
            'employee_name' => $employee['full_name'] ?? '',
            'designation' => $employee['designation'] ?? '',
            'compensation' => [
                'bscr' => $monthlyBasic,
                'pera' => $pera,
                'total' => $totalCompensation,
            ],
            'deductions' => array_merge($deductions, [
                'total' => $totalDeductions,
            ]),
            'net_pay' => $netPay,
            'signature' => [
                'data_url' => $signature !== '' ? $signature : null,
                'has_signature' => $signature !== '',
                'label' => $employee['full_name'] ?? '',
            ],
            'meta' => [
                'employee_id' => $employee['employee_id'] ?? '',
                'division' => $employee['division'] ?? '',
                'employment_status' => $employee['employment_status'] ?? '',
                'salary_rate' => $employee['salary_rate'] ?? 'Monthly',
                'status' => $employee['status'] ?? 'Active',
                'date_hired' => $employee['date_hired'] ?? null,
            ],
        ];

        $detailRows[] = [
            'employee_id' => (int) ($employee['id'] ?? 0),
            'gsis_id' => $sourceIds['gsis_id'] ?? null,
            'phic_id' => $sourceIds['phic_id'] ?? null,
            'hdmf_id' => $sourceIds['hdmf_id'] ?? null,
            'other_deduction_id' => $sourceIds['other_deduction_id'] ?? null,
            'tax_id' => $sourceIds['tax_id'] ?? null,
            'basic_salary' => $monthlyBasic,
            'pera' => $pera,
            'gsis' => $deductions['gsis'],
            'lr' => $deductions['lr'],
            'policy_loan' => $deductions['policy_loan'],
            'emergency_loan' => $deductions['emergency_loan'],
            'oul_1' => $deductions['oul_1'],
            'oul_2' => $deductions['oul_2'],
            'oul_loan_1' => $deductions['oul_loan_1'],
            'oul_loan_2' => $deductions['oul_loan_2'],
            'gsis_housing_loan' => $deductions['gsis_housing_loan'],
            'educational_loan' => $deductions['educational_loan'],
            'compute_loan' => $deductions['compute_loan'],
            'gfal' => $deductions['gfal'],
            'gsis_mpl' => $deductions['gsis_mpl'],
            'phic_premium' => $deductions['phic_premium'],
            'hdmf' => $deductions['hdmf'],
            'hdmf_mpl' => $deductions['hdmf_mpl'],
            'housing_loan' => $deductions['housing_loan'],
            'mp2' => $deductions['mp2'],
            'lbp_salary_loan' => $deductions['lbp_salary_loan'],
            'cola_disallowance' => $deductions['cola_disallowance'],
            'praise_disallowance' => $deductions['praise_disallowance'],
            'enp_mowel' => $deductions['enp_mowel'],
            'ucpb_salary_loan' => $deductions['ucpb_salary_loan'],
            'mgbea_10' => $deductions['mgbea_10'],
            'wtax' => $deductions['wtax'],
            'total_compensation' => $totalCompensation,
            'total_deductions' => $totalDeductions,
            'net_pay' => $netPay,
        ];

        $grandTotals['compensation']['bscr'] = roundCurrency(
            $grandTotals['compensation']['bscr'] + $monthlyBasic
        );
        $grandTotals['compensation']['pera'] = roundCurrency(
            $grandTotals['compensation']['pera'] + $pera
        );
        $grandTotals['compensation']['total'] = roundCurrency(
            $grandTotals['compensation']['total'] + $totalCompensation
        );

        foreach (array_merge($deductions, ['total' => $totalDeductions]) as $key => $amount) {
            if (!array_key_exists($key, $grandTotals['deductions'])) {
                continue;
            }

            $grandTotals['deductions'][$key] = roundCurrency($grandTotals['deductions'][$key] + $amount);
        }

        $grandTotals['net_pay'] = roundCurrency($grandTotals['net_pay'] + $netPay);
    }

    return [
        'rows' => $rows,
        'grand_totals' => $grandTotals,
        'detail_rows' => $detailRows,
    ];
}

function formatGeneratedAtValue(?string $value): ?string
{
    if ($value === null || trim($value) === '') {
        return null;
    }

    try {
        return (new DateTimeImmutable($value, new DateTimeZone('UTC')))->format(DATE_ATOM);
    } catch (Throwable $exception) {
        return $value;
    }
}

function fetchPayrollHeaderRow(PDO $conn, int $payrollId, bool $forUpdate = false): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `payroll`.`payroll_id`,
            `payroll`.`payroll_month`,
            `payroll`.`payroll_year`,
            `payroll`.`division_id`,
            `payroll`.`employee_type`,
            `payroll`.`period_start`,
            `payroll`.`period_end`,
            `payroll`.`generated_by_actor_id`,
            `payroll`.`generated_by_actor_name`,
            `payroll`.`generated_by_actor_role`,
            `payroll`.`generated_at`,
            `payroll`.`chief_division_status`,
            `payroll`.`chief_reviewed_at`,
            `payroll`.`chief_reviewed_by_actor_id`,
            `payroll`.`chief_reviewed_by_actor_name`,
            `payroll`.`chief_reviewed_by_actor_role`,
            `payroll`.`hr_head_status`,
            `payroll`.`hr_head_approved_at`,
            `payroll`.`hr_head_approved_by_actor_id`,
            `payroll`.`hr_head_approved_by_actor_name`,
            `payroll`.`hr_head_approved_by_actor_role`,
            `payroll`.`regional_director_status`,
            `payroll`.`regional_approved_at`,
            `payroll`.`regional_approved_by_actor_id`,
            `payroll`.`regional_approved_by_actor_name`,
            `payroll`.`regional_approved_by_actor_role`,
            COALESCE(`divisions`.`name`, 'All Divisions') AS `division_name`
         FROM `payroll`
         LEFT JOIN `divisions` ON `divisions`.`id` = `payroll`.`division_id`
         WHERE `payroll`.`payroll_id` = :payroll_id
         LIMIT 1" . ($forUpdate ? ' FOR UPDATE' : '')
    );
    $statement->execute([
        'payroll_id' => $payrollId,
    ]);

    $headerRow = $statement->fetch();

    return $headerRow ?: null;
}

function fetchPayrollHistory(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `payroll`.`payroll_id`,
            `payroll`.`payroll_month`,
            `payroll`.`payroll_year`,
            `payroll`.`division_id`,
            `payroll`.`employee_type`,
            `payroll`.`period_start`,
            `payroll`.`period_end`,
            `payroll`.`generated_by_actor_id`,
            `payroll`.`generated_by_actor_name`,
            `payroll`.`generated_by_actor_role`,
            `payroll`.`generated_at`,
            COALESCE(`divisions`.`name`, 'All Divisions') AS `division_name`,
            COUNT(`payroll_deduction`.`payroll_deduction_id`) AS `row_count`,
            COALESCE(SUM(`payroll_deduction`.`total_compensation`), 0) AS `total_compensation`,
            COALESCE(SUM(`payroll_deduction`.`total_deductions`), 0) AS `total_deductions`,
            COALESCE(SUM(`payroll_deduction`.`net_pay`), 0) AS `net_pay`
         FROM `payroll`
         LEFT JOIN `divisions` ON `divisions`.`id` = `payroll`.`division_id`
         LEFT JOIN `payroll_deduction` ON `payroll_deduction`.`payroll_id` = `payroll`.`payroll_id`
         GROUP BY
            `payroll`.`payroll_id`,
            `payroll`.`payroll_month`,
            `payroll`.`payroll_year`,
            `payroll`.`division_id`,
            `payroll`.`employee_type`,
            `payroll`.`period_start`,
            `payroll`.`period_end`,
            `payroll`.`generated_by_actor_id`,
            `payroll`.`generated_by_actor_name`,
            `payroll`.`generated_by_actor_role`,
            `payroll`.`generated_at`,
            `divisions`.`name`
         ORDER BY
            `payroll`.`payroll_year` DESC,
            `payroll`.`payroll_month` DESC,
            `payroll`.`generated_at` DESC,
            `payroll`.`payroll_id` DESC"
    );
    $historyRows = $statement->fetchAll();

    return array_map(static function (array $row): array {
        $period = buildPayrollPeriodFromStoredDates(
            $row['period_start'] ?? null,
            $row['period_end'] ?? null,
            (int) ($row['payroll_year'] ?? 0),
            (int) ($row['payroll_month'] ?? 0)
        );

        return [
            'division_id' => isset($row['division_id']) ? (int) $row['division_id'] : null,
            'division_name' => $row['division_name'] ?? 'All Divisions',
            'employee_type' => $row['employee_type'] ?? null,
            'generated_at' => formatGeneratedAtValue($row['generated_at'] ?? null),
            'generated_by_actor_id' => isset($row['generated_by_actor_id'])
                ? (int) $row['generated_by_actor_id']
                : null,
            'generated_by_actor_name' => $row['generated_by_actor_name'] ?? '',
            'generated_by_actor_role' => $row['generated_by_actor_role'] ?? '',
            'grand_totals' => [
                'compensation' => [
                    'total' => roundCurrency((float) ($row['total_compensation'] ?? 0)),
                ],
                'deductions' => [
                    'total' => roundCurrency((float) ($row['total_deductions'] ?? 0)),
                ],
                'net_pay' => roundCurrency((float) ($row['net_pay'] ?? 0)),
            ],
            'payroll_id' => (int) ($row['payroll_id'] ?? 0),
            'period' => $period,
            'row_count' => (int) ($row['row_count'] ?? 0),
        ];
    }, $historyRows);
}

function fetchSelfServicePayslipHistory(PDO $conn, string $email): array
{
    $statement = $conn->prepare(
        "SELECT
            `payroll`.`payroll_id`,
            `payroll`.`payroll_month`,
            `payroll`.`payroll_year`,
            `payroll`.`period_start`,
            `payroll`.`period_end`,
            `payroll`.`generated_at`,
            COALESCE(`payroll_divisions`.`name`, `employee_divisions`.`name`, 'All Divisions') AS `division_name`,
            `payroll_deduction`.`net_pay`,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`
         FROM `payroll_deduction`
         INNER JOIN `payroll` ON `payroll`.`payroll_id` = `payroll_deduction`.`payroll_id`
         INNER JOIN `employees` ON `employees`.`id` = `payroll_deduction`.`employee_id`
         LEFT JOIN `divisions` AS `payroll_divisions` ON `payroll_divisions`.`id` = `payroll`.`division_id`
         LEFT JOIN `divisions` AS `employee_divisions` ON `employee_divisions`.`id` = `employees`.`division_id`
         WHERE `employees`.`email` = :email
           AND (
                `payroll`.`regional_director_status` = :regional_status_approved
                OR `payroll`.`regional_approved_at` IS NOT NULL
           )
         ORDER BY
            `payroll`.`payroll_year` DESC,
            `payroll`.`payroll_month` DESC,
            `payroll`.`generated_at` DESC,
            `payroll`.`payroll_id` DESC"
    );
    $statement->execute([
        'email' => $email,
        'regional_status_approved' => PAYROLL_REGIONAL_STATUS_APPROVED,
    ]);
    $historyRows = $statement->fetchAll();

    return array_map(static function (array $row): array {
        $employeeName = trim(implode(' ', array_filter([
            $row['first_name'] ?? '',
            $row['middle_name'] ?? '',
            $row['last_name'] ?? '',
        ])));

        return [
            'division_name' => $row['division_name'] ?? 'All Divisions',
            'employee_id' => $row['employee_id'] ?? '',
            'full_name' => $employeeName,
            'generated_at' => formatGeneratedAtValue($row['generated_at'] ?? null),
            'net_pay' => roundCurrency((float) ($row['net_pay'] ?? 0)),
            'payroll_id' => (int) ($row['payroll_id'] ?? 0),
            'period' => buildPayrollPeriodFromStoredDates(
                $row['period_start'] ?? null,
                $row['period_end'] ?? null,
                (int) ($row['payroll_year'] ?? 0),
                (int) ($row['payroll_month'] ?? 0)
            ),
        ];
    }, $historyRows);
}

function fetchPayrollHistoryDetail(PDO $conn, int $payrollId): ?array
{
    $sessionUser = getSessionUser() ?? [];
    $currentUserRole = trim((string) ($sessionUser['role'] ?? getActorRole()));
    $headerRow = fetchPayrollHeaderRow($conn, $payrollId);

    if (!$headerRow) {
        return null;
    }

    $detailStatement = $conn->prepare(
        "SELECT
            `payroll_deduction`.*,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            `employees`.`employment_status`,
            `employees`.`date_hired`,
            `employees`.`e_signature`,
            `designations`.`name` AS `designation`,
            `divisions`.`name` AS `division_name`
         FROM `payroll_deduction`
         INNER JOIN `employees` ON `employees`.`id` = `payroll_deduction`.`employee_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE `payroll_deduction`.`payroll_id` = :payroll_id
         ORDER BY `employees`.`last_name` ASC, `employees`.`first_name` ASC, `employees`.`id` ASC"
    );
    $detailStatement->execute([
        'payroll_id' => $payrollId,
    ]);
    $detailRows = $detailStatement->fetchAll();

    $rows = [];
    $grandTotals = getEmptyGrandTotals();

    foreach ($detailRows as $index => $detailRow) {
        $deductions = getEmptyDeductionBreakdown();

        foreach (array_keys($deductions) as $deductionKey) {
            $deductions[$deductionKey] = roundCurrency((float) ($detailRow[$deductionKey] ?? 0));
        }

        $employeeName = trim(implode(' ', array_filter([
            $detailRow['first_name'] ?? '',
            $detailRow['middle_name'] ?? '',
            $detailRow['last_name'] ?? '',
        ])));
        $basicSalary = roundCurrency((float) ($detailRow['basic_salary'] ?? 0));
        $pera = roundCurrency((float) ($detailRow['pera'] ?? 0));
        $totalCompensation = roundCurrency((float) ($detailRow['total_compensation'] ?? 0));
        $totalDeductions = roundCurrency((float) ($detailRow['total_deductions'] ?? 0));
        $netPay = roundCurrency((float) ($detailRow['net_pay'] ?? 0));
        $signature = trim((string) ($detailRow['e_signature'] ?? ''));

        $rows[] = [
            'sequence' => $index + 1,
            'employee_name' => $employeeName,
            'designation' => $detailRow['designation'] ?? '',
            'compensation' => [
                'bscr' => $basicSalary,
                'pera' => $pera,
                'total' => $totalCompensation,
            ],
            'deductions' => array_merge($deductions, [
                'total' => $totalDeductions,
            ]),
            'net_pay' => $netPay,
            'signature' => [
                'data_url' => $signature !== '' ? $signature : null,
                'has_signature' => $signature !== '',
                'label' => $employeeName,
            ],
            'meta' => [
                'employee_id' => $detailRow['employee_id'] ?? '',
                'division' => $detailRow['division_name'] ?? '',
                'employment_status' => $detailRow['employment_status'] ?? '',
                'salary_rate' => $detailRow['salary_rate'] ?? 'Monthly',
                'status' => $detailRow['status'] ?? 'Active',
                'date_hired' => $detailRow['date_hired'] ?? null,
            ],
        ];

        $grandTotals['compensation']['bscr'] = roundCurrency(
            $grandTotals['compensation']['bscr'] + $basicSalary
        );
        $grandTotals['compensation']['pera'] = roundCurrency(
            $grandTotals['compensation']['pera'] + $pera
        );
        $grandTotals['compensation']['total'] = roundCurrency(
            $grandTotals['compensation']['total'] + $totalCompensation
        );

        foreach (array_merge($deductions, ['total' => $totalDeductions]) as $deductionKey => $amount) {
            if (!array_key_exists($deductionKey, $grandTotals['deductions'])) {
                continue;
            }

            $grandTotals['deductions'][$deductionKey] = roundCurrency(
                $grandTotals['deductions'][$deductionKey] + $amount
            );
        }

        $grandTotals['net_pay'] = roundCurrency($grandTotals['net_pay'] + $netPay);
    }

    return [
        'columns' => getPayrollColumns(),
        'filters' => [
            'division_id' => isset($headerRow['division_id']) ? (int) $headerRow['division_id'] : null,
            'division_name' => $headerRow['division_name'] ?? 'All Divisions',
            'employee_type' => $headerRow['employee_type'] ?? null,
        ],
        'generated_at' => formatGeneratedAtValue($headerRow['generated_at'] ?? null),
        'generated_by_actor_id' => isset($headerRow['generated_by_actor_id'])
            ? (int) $headerRow['generated_by_actor_id']
            : null,
        'generated_by_actor_name' => $headerRow['generated_by_actor_name'] ?? '',
        'generated_by_actor_role' => $headerRow['generated_by_actor_role'] ?? '',
        'grand_totals' => $grandTotals,
        'payroll_id' => (int) ($headerRow['payroll_id'] ?? 0),
        'period' => buildPayrollPeriodFromStoredDates(
            $headerRow['period_start'] ?? null,
            $headerRow['period_end'] ?? null,
            (int) ($headerRow['payroll_year'] ?? 0),
            (int) ($headerRow['payroll_month'] ?? 0)
        ),
        'preview' => false,
        'row_count' => count($rows),
        'rows' => $rows,
        'workflow' => buildPayrollWorkflow($headerRow, $currentUserRole),
        'self_service' => false,
    ];
}

function fetchSelfServicePayslipDetail(PDO $conn, int $payrollId, string $email): ?array
{
    $headerRow = fetchPayrollHeaderRow($conn, $payrollId);

    if (!$headerRow || !isPayrollRegionallyApproved($headerRow)) {
        return null;
    }

    $detailStatement = $conn->prepare(
        "SELECT
            `payroll_deduction`.*,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            `employees`.`employment_status`,
            `employees`.`date_hired`,
            `employees`.`e_signature`,
            `designations`.`name` AS `designation`,
            `divisions`.`name` AS `division_name`
         FROM `payroll_deduction`
         INNER JOIN `employees` ON `employees`.`id` = `payroll_deduction`.`employee_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE `payroll_deduction`.`payroll_id` = :payroll_id
           AND `employees`.`email` = :email
         LIMIT 1"
    );
    $detailStatement->execute([
        'email' => $email,
        'payroll_id' => $payrollId,
    ]);
    $detailRow = $detailStatement->fetch();

    if (!$detailRow) {
        return null;
    }

    $deductions = getEmptyDeductionBreakdown();

    foreach (array_keys($deductions) as $deductionKey) {
        $deductions[$deductionKey] = roundCurrency((float) ($detailRow[$deductionKey] ?? 0));
    }

    $employeeName = trim(implode(' ', array_filter([
        $detailRow['first_name'] ?? '',
        $detailRow['middle_name'] ?? '',
        $detailRow['last_name'] ?? '',
    ])));
    $basicSalary = roundCurrency((float) ($detailRow['basic_salary'] ?? 0));
    $pera = roundCurrency((float) ($detailRow['pera'] ?? 0));
    $totalCompensation = roundCurrency((float) ($detailRow['total_compensation'] ?? 0));
    $totalDeductions = roundCurrency((float) ($detailRow['total_deductions'] ?? 0));
    $netPay = roundCurrency((float) ($detailRow['net_pay'] ?? 0));
    $signature = trim((string) ($detailRow['e_signature'] ?? ''));

    $row = [
        'sequence' => 1,
        'employee_name' => $employeeName,
        'designation' => $detailRow['designation'] ?? '',
        'compensation' => [
            'bscr' => $basicSalary,
            'pera' => $pera,
            'total' => $totalCompensation,
        ],
        'deductions' => array_merge($deductions, [
            'total' => $totalDeductions,
        ]),
        'net_pay' => $netPay,
        'signature' => [
            'data_url' => $signature !== '' ? $signature : null,
            'has_signature' => $signature !== '',
            'label' => $employeeName,
        ],
        'meta' => [
            'employee_id' => $detailRow['employee_id'] ?? '',
            'division' => $detailRow['division_name'] ?? ($headerRow['division_name'] ?? ''),
            'employment_status' => $detailRow['employment_status'] ?? '',
            'salary_rate' => $detailRow['salary_rate'] ?? 'Monthly',
            'status' => $detailRow['status'] ?? 'Active',
            'date_hired' => $detailRow['date_hired'] ?? null,
        ],
    ];

    $grandTotals = getEmptyGrandTotals();
    $grandTotals['compensation']['bscr'] = $basicSalary;
    $grandTotals['compensation']['pera'] = $pera;
    $grandTotals['compensation']['total'] = $totalCompensation;

    foreach (array_merge($deductions, ['total' => $totalDeductions]) as $deductionKey => $amount) {
        if (!array_key_exists($deductionKey, $grandTotals['deductions'])) {
            continue;
        }

        $grandTotals['deductions'][$deductionKey] = roundCurrency((float) $amount);
    }

    $grandTotals['net_pay'] = $netPay;

    return [
        'columns' => getPayrollColumns(),
        'filters' => [
            'division_id' => isset($headerRow['division_id']) ? (int) $headerRow['division_id'] : null,
            'division_name' => $detailRow['division_name'] ?? ($headerRow['division_name'] ?? 'All Divisions'),
            'employee_type' => $headerRow['employee_type'] ?? null,
        ],
        'generated_at' => formatGeneratedAtValue($headerRow['generated_at'] ?? null),
        'generated_by_actor_id' => isset($headerRow['generated_by_actor_id'])
            ? (int) $headerRow['generated_by_actor_id']
            : null,
        'generated_by_actor_name' => $headerRow['generated_by_actor_name'] ?? '',
        'generated_by_actor_role' => $headerRow['generated_by_actor_role'] ?? '',
        'grand_totals' => $grandTotals,
        'payroll_id' => (int) ($headerRow['payroll_id'] ?? 0),
        'period' => buildPayrollPeriodFromStoredDates(
            $headerRow['period_start'] ?? null,
            $headerRow['period_end'] ?? null,
            (int) ($headerRow['payroll_year'] ?? 0),
            (int) ($headerRow['payroll_month'] ?? 0)
        ),
        'preview' => false,
        'row_count' => 1,
        'rows' => [$row],
        'self_service' => true,
    ];
}

function applyPayrollWorkflowAction(
    PDO $conn,
    int $payrollId,
    string $action,
    array $actorContext,
    string $currentUserRole
): array {
    $normalizedUserRole = normalizePayrollRole($currentUserRole);
    $isAdmin = payrollRoleIsAllowed($normalizedUserRole, ['Admin']);

    if ($action === 'chief_review' && !payrollRoleIsAllowed($normalizedUserRole, PAYROLL_CHIEF_REVIEW_ROLES)) {
        respond(403, [
            'message' => 'Only the Chief Division reviewer or Admin can review this payroll.',
        ]);
    }

    if ($action === 'hr_head_approve' && !payrollRoleIsAllowed($normalizedUserRole, PAYROLL_HR_HEAD_APPROVAL_ROLES)) {
        respond(403, [
            'message' => 'Only the HR Head approver or Admin can approve this payroll.',
        ]);
    }

    if ($action === 'regional_approve' && !payrollRoleIsAllowed($normalizedUserRole, PAYROLL_REGIONAL_APPROVAL_ROLES)) {
        respond(403, [
            'message' => 'Only the Regional Director approver or Admin can approve this payroll.',
        ]);
    }

    $conn->beginTransaction();

    try {
        $headerRow = fetchPayrollHeaderRow($conn, $payrollId, true);

        if ($headerRow === null) {
            $conn->rollBack();
            respond(404, [
                'message' => 'The selected payroll history record was not found.',
            ]);
        }

        $chiefReviewed = isPayrollChiefReviewed($headerRow);
        $hrHeadApproved = isPayrollHrHeadApproved($headerRow);
        $regionalApproved = isPayrollRegionallyApproved($headerRow);
        $actorId = $actorContext['actor_id'] ?? null;
        $actorName = trim((string) ($actorContext['actor_name'] ?? ''));
        $actorRole = normalizePayrollRole((string) ($actorContext['actor_role'] ?? $normalizedUserRole));
        $actorDisplayName = $actorName !== '' ? $actorName : 'Unknown User';

        if ($isAdmin && $action !== 'chief_review' && !$chiefReviewed) {
            $statement = $conn->prepare(
                "UPDATE `payroll`
                 SET
                    `chief_division_status` = :chief_division_status,
                    `chief_reviewed_at` = :chief_reviewed_at,
                    `chief_reviewed_by_actor_id` = :chief_reviewed_by_actor_id,
                    `chief_reviewed_by_actor_name` = :chief_reviewed_by_actor_name,
                    `chief_reviewed_by_actor_role` = :chief_reviewed_by_actor_role,
                    `hr_head_status` = CASE
                        WHEN `hr_head_status` = :hr_head_status_approved
                            THEN `hr_head_status`
                        ELSE :hr_head_status_awaiting
                    END,
                    `regional_director_status` = CASE
                        WHEN `regional_director_status` = :regional_status_approved
                            THEN `regional_director_status`
                        ELSE :regional_status_awaiting
                    END
                 WHERE `payroll_id` = :payroll_id"
            );
            $statement->execute([
                'chief_division_status' => PAYROLL_CHIEF_STATUS_REVIEWED,
                'chief_reviewed_at' => (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s'),
                'chief_reviewed_by_actor_id' => $actorId,
                'chief_reviewed_by_actor_name' => $actorDisplayName,
                'chief_reviewed_by_actor_role' => $actorRole,
                'hr_head_status_approved' => PAYROLL_HR_HEAD_STATUS_APPROVED,
                'hr_head_status_awaiting' => PAYROLL_HR_HEAD_STATUS_AWAITING,
                'regional_status_approved' => PAYROLL_REGIONAL_STATUS_APPROVED,
                'regional_status_awaiting' => PAYROLL_REGIONAL_STATUS_AWAITING,
                'payroll_id' => $payrollId,
            ]);
            $chiefReviewed = true;
        }

        if ($isAdmin && $action === 'regional_approve' && !$hrHeadApproved) {
            $statement = $conn->prepare(
                "UPDATE `payroll`
                 SET
                    `hr_head_status` = :hr_head_status,
                    `hr_head_approved_at` = :hr_head_approved_at,
                    `hr_head_approved_by_actor_id` = :hr_head_approved_by_actor_id,
                    `hr_head_approved_by_actor_name` = :hr_head_approved_by_actor_name,
                    `hr_head_approved_by_actor_role` = :hr_head_approved_by_actor_role,
                    `regional_director_status` = CASE
                        WHEN `regional_director_status` = :regional_status_approved
                            THEN `regional_director_status`
                        ELSE :regional_status_awaiting
                    END
                 WHERE `payroll_id` = :payroll_id"
            );
            $statement->execute([
                'hr_head_status' => PAYROLL_HR_HEAD_STATUS_APPROVED,
                'hr_head_approved_at' => (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s'),
                'hr_head_approved_by_actor_id' => $actorId,
                'hr_head_approved_by_actor_name' => $actorDisplayName,
                'hr_head_approved_by_actor_role' => $actorRole,
                'regional_status_approved' => PAYROLL_REGIONAL_STATUS_APPROVED,
                'regional_status_awaiting' => PAYROLL_REGIONAL_STATUS_AWAITING,
                'payroll_id' => $payrollId,
            ]);
            $hrHeadApproved = true;
        }

        if ($action === 'chief_review') {
            if ($chiefReviewed) {
                $conn->rollBack();
                return [
                    'changed' => false,
                    'message' => 'This payroll has already been reviewed by the Chief Division stage.',
                ];
            }

            $statement = $conn->prepare(
                "UPDATE `payroll`
                 SET
                    `chief_division_status` = :chief_division_status,
                    `chief_reviewed_at` = :chief_reviewed_at,
                    `chief_reviewed_by_actor_id` = :chief_reviewed_by_actor_id,
                    `chief_reviewed_by_actor_name` = :chief_reviewed_by_actor_name,
                    `chief_reviewed_by_actor_role` = :chief_reviewed_by_actor_role,
                    `hr_head_status` = CASE
                        WHEN `hr_head_status` = :hr_head_status_approved
                            THEN `hr_head_status`
                        ELSE :hr_head_status_awaiting
                    END,
                    `regional_director_status` = CASE
                        WHEN `regional_director_status` = :regional_status_approved
                            THEN `regional_director_status`
                        ELSE :regional_status_awaiting
                    END
                 WHERE `payroll_id` = :payroll_id"
            );
            $statement->execute([
                'chief_division_status' => PAYROLL_CHIEF_STATUS_REVIEWED,
                'chief_reviewed_at' => (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s'),
                'chief_reviewed_by_actor_id' => $actorId,
                'chief_reviewed_by_actor_name' => $actorDisplayName,
                'chief_reviewed_by_actor_role' => $actorRole,
                'hr_head_status_approved' => PAYROLL_HR_HEAD_STATUS_APPROVED,
                'hr_head_status_awaiting' => PAYROLL_HR_HEAD_STATUS_AWAITING,
                'regional_status_approved' => PAYROLL_REGIONAL_STATUS_APPROVED,
                'regional_status_awaiting' => PAYROLL_REGIONAL_STATUS_AWAITING,
                'payroll_id' => $payrollId,
            ]);

            $conn->commit();

            return [
                'changed' => true,
                'message' => 'Payroll reviewed successfully. It is now awaiting HR Head approval.',
            ];
        }

        if (!$chiefReviewed) {
            $conn->rollBack();
            respond(409, [
                'message' => 'Chief Division review must be completed before continuing.',
            ]);
        }

        if ($action === 'hr_head_approve') {
            if ($regionalApproved) {
                $conn->rollBack();
                return [
                    'changed' => false,
                    'message' => 'This payroll has already been approved by the Regional Director stage.',
                ];
            }

            if ($hrHeadApproved) {
                $conn->rollBack();
                return [
                    'changed' => false,
                    'message' => 'This payroll has already been approved by the HR Head stage.',
                ];
            }

            $statement = $conn->prepare(
                "UPDATE `payroll`
                 SET
                    `hr_head_status` = :hr_head_status,
                    `hr_head_approved_at` = :hr_head_approved_at,
                    `hr_head_approved_by_actor_id` = :hr_head_approved_by_actor_id,
                    `hr_head_approved_by_actor_name` = :hr_head_approved_by_actor_name,
                    `hr_head_approved_by_actor_role` = :hr_head_approved_by_actor_role,
                    `regional_director_status` = CASE
                        WHEN `regional_director_status` = :regional_status_approved
                            THEN `regional_director_status`
                        ELSE :regional_status_awaiting
                    END
                 WHERE `payroll_id` = :payroll_id"
            );
            $statement->execute([
                'hr_head_status' => PAYROLL_HR_HEAD_STATUS_APPROVED,
                'hr_head_approved_at' => (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s'),
                'hr_head_approved_by_actor_id' => $actorId,
                'hr_head_approved_by_actor_name' => $actorDisplayName,
                'hr_head_approved_by_actor_role' => $actorRole,
                'regional_status_approved' => PAYROLL_REGIONAL_STATUS_APPROVED,
                'regional_status_awaiting' => PAYROLL_REGIONAL_STATUS_AWAITING,
                'payroll_id' => $payrollId,
            ]);

            $conn->commit();

            return [
                'changed' => true,
                'message' => 'Payroll approved successfully by the HR Head stage. It is now awaiting Regional Director approval.',
            ];
        }

        if (!$hrHeadApproved) {
            $conn->rollBack();
            respond(409, [
                'message' => 'HR Head approval must be completed before Regional Director approval.',
            ]);
        }

        if ($regionalApproved) {
            $conn->rollBack();
            return [
                'changed' => false,
                'message' => 'This payroll has already been approved by the Regional Director stage.',
            ];
        }

        $statement = $conn->prepare(
            "UPDATE `payroll`
             SET
                `regional_director_status` = :regional_director_status,
                `regional_approved_at` = :regional_approved_at,
                `regional_approved_by_actor_id` = :regional_approved_by_actor_id,
                `regional_approved_by_actor_name` = :regional_approved_by_actor_name,
                `regional_approved_by_actor_role` = :regional_approved_by_actor_role
             WHERE `payroll_id` = :payroll_id"
        );
        $statement->execute([
            'regional_director_status' => PAYROLL_REGIONAL_STATUS_APPROVED,
            'regional_approved_at' => (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s'),
            'regional_approved_by_actor_id' => $actorId,
            'regional_approved_by_actor_name' => $actorDisplayName,
            'regional_approved_by_actor_role' => $actorRole,
            'payroll_id' => $payrollId,
        ]);

        $conn->commit();

        return [
            'changed' => true,
            'message' => 'Payroll approved successfully by the Regional Director stage. The payroll is now finalized and available in payslips.',
        ];
    } catch (Throwable $exception) {
        if ($conn->inTransaction()) {
            $conn->rollBack();
        }

        throw $exception;
    }
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAllowedRole();
        ensurePayrollTablesExist($conn);
        ensureLoansTablesExist($conn);

        $payload = parseJsonPayload();
        $divisionId = getValidatedDivisionIdFromPayload($conn, $payload);
        $selectedDivision = fetchDivisionById($conn, $divisionId);
        $employeeType = getValidatedEmployeeTypeFromPayload($payload);
        $period = buildPayrollPeriodFromRange(
            trim((string) ($payload['period_start'] ?? '')),
            trim((string) ($payload['period_end'] ?? ''))
        );
        $employees = fetchPayrollEmployees($conn, $period['end_date'], $divisionId, $employeeType);

        if ($employees === []) {
            respond(404, [
                'message' => sprintf(
                    'No active %s employees matched the selected payroll period in %s.',
                    $employeeType,
                    $selectedDivision['name'] ?? 'the selected division'
                ),
            ]);
        }

        $employeeIds = array_values(array_filter(array_map(
            static fn(array $employee): int => (int) ($employee['id'] ?? 0),
            $employees
        )));
        $generatedAt = new DateTimeImmutable('now', new DateTimeZone('UTC'));
        $actorContext = getActorContext();

        $conn->beginTransaction();

        $payrollId = upsertPayrollHeader(
            $conn,
            $period,
            $divisionId,
            $employeeType,
            $generatedAt,
            $actorContext
        );
        $loanDeductionsByEmployee = applyLoansForPayroll($conn, $payrollId, $period, $employeeIds);
        $payrollData = buildPayrollRows($conn, $employees, $period, $loanDeductionsByEmployee);
        replacePayrollDeductionRows($conn, $payrollId, $payrollData['detail_rows']);

        $conn->commit();

        respond(201, [
            'columns' => getPayrollColumns(),
            'filters' => [
                'division_id' => $divisionId,
                'division_name' => $selectedDivision['name'] ?? 'All Divisions',
                'employee_type' => $employeeType,
            ],
            'generated_at' => $generatedAt->format(DATE_ATOM),
            'grand_totals' => $payrollData['grand_totals'],
            'payroll_id' => $payrollId,
            'period' => $period,
            'preview' => false,
            'rows' => $payrollData['rows'],
            'row_count' => count($payrollData['rows']),
            'workflow' => buildPayrollWorkflow([
                'chief_division_status' => PAYROLL_CHIEF_STATUS_PENDING,
                'chief_reviewed_at' => null,
                'chief_reviewed_by_actor_name' => '',
                'chief_reviewed_by_actor_role' => '',
                'hr_head_status' => PAYROLL_HR_HEAD_STATUS_AWAITING,
                'hr_head_approved_at' => null,
                'hr_head_approved_by_actor_name' => '',
                'hr_head_approved_by_actor_role' => '',
                'regional_director_status' => PAYROLL_REGIONAL_STATUS_AWAITING,
                'regional_approved_at' => null,
                'regional_approved_by_actor_name' => '',
                'regional_approved_by_actor_role' => '',
            ], trim((string) (getSessionUser()['role'] ?? getActorRole()))),
            'self_service' => false,
        ]);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        ensurePayrollTablesExist($conn);

        $workflowUser = requirePayrollWorkflowAccess();
        $payrollId = getPayrollIdFromQuery();

        if ($payrollId === null) {
            respond(422, [
                'message' => 'Please provide a payroll id before updating the workflow.',
            ]);
        }

        $payload = parseJsonPayload();
        $action = getValidatedWorkflowActionFromPayload($payload);
        $actionResult = applyPayrollWorkflowAction(
            $conn,
            $payrollId,
            $action,
            getCurrentActorContext(),
            trim((string) ($workflowUser['role'] ?? ''))
        );
        $historyDetail = fetchPayrollHistoryDetail($conn, $payrollId);

        if ($historyDetail === null) {
            respond(404, [
                'message' => 'The selected payroll history record was not found.',
            ]);
        }

        respond(200, array_merge($historyDetail, [
            'message' => $actionResult['message'],
        ]));
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        respond(405, [
            'message' => 'Method not allowed.',
        ]);
    }

    if (getHistoryFlag()) {
        ensurePayrollTablesExist($conn);

        if (getSelfServiceFlag()) {
            $selfServiceActor = requireSelfServiceActor($conn);
            $selfServiceEmail = trim((string) ($selfServiceActor['email'] ?? ''));
            $historyPayrollId = getPayrollIdFromQuery();

            if ($historyPayrollId !== null) {
                $historyDetail = fetchSelfServicePayslipDetail($conn, $historyPayrollId, $selfServiceEmail);

                if ($historyDetail === null) {
                    respond(404, [
                        'message' => 'The selected payslip record was not found for this account.',
                    ]);
                }

                respond(200, $historyDetail);
            }

            respond(200, [
                'history' => fetchSelfServicePayslipHistory($conn, $selfServiceEmail),
                'self_service' => true,
            ]);
        }

        requirePayrollWorkflowAccess();

        $historyPayrollId = getPayrollIdFromQuery();

        if ($historyPayrollId !== null) {
            $historyDetail = fetchPayrollHistoryDetail($conn, $historyPayrollId);

            if ($historyDetail === null) {
                respond(404, [
                    'message' => 'The selected payroll history record was not found.',
                ]);
            }

            respond(200, $historyDetail);
        }

        respond(200, [
            'history' => fetchPayrollHistory($conn),
        ]);
    }

    $selfServiceMode = getSelfServiceFlag();

    if ($selfServiceMode) {
        $selfServiceActor = requireSelfServiceActor($conn);
    } else {
        requireAllowedRole();
        $selfServiceActor = null;
    }

    $month = getValidatedMonth();
    $year = getValidatedYear();
    $period = buildPayrollPeriod($year, $month);
    $previewOnly = $selfServiceMode ? true : getPreviewFlag();
    $divisionId = null;
    $selectedDivision = null;
    $employeeType = null;

    if ($selfServiceMode) {
        $selfEmployee = fetchPayrollEmployeeByEmail(
            $conn,
            $period['end_date'],
            (string) ($selfServiceActor['email'] ?? '')
        );

        if ($selfEmployee === null) {
            respond(404, [
                'message' => 'No active employee record is linked to this account.',
            ]);
        }

        $divisionId = (int) ($selfEmployee['division_id'] ?? 0);
        $selectedDivision = [
            'id' => $divisionId,
            'name' => $selfEmployee['division'] ?? '',
        ];
        $employees = [$selfEmployee];
    } else {
        $divisionId = getValidatedDivisionId($conn, !$previewOnly);
        $selectedDivision = $divisionId !== null ? fetchDivisionById($conn, $divisionId) : null;
        $employees = fetchPayrollEmployees($conn, $period['end_date'], $divisionId);
    }

    $employeeIds = array_values(array_filter(array_map(
        static fn(array $employee): int => (int) ($employee['id'] ?? 0),
        $employees
    )));
    $generatedAt = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $payrollId = null;

    if ($previewOnly) {
        $loanDeductionsByEmployee = previewLoansForPayroll($conn, $period, $employeeIds);
        $payrollData = buildPayrollRows(
            $conn,
            $employees,
            $period,
            $loanDeductionsByEmployee,
            false
        );
    } else {
        ensurePayrollTablesExist($conn);
        ensureLoansTablesExist($conn);

        $actorContext = getActorContext();

        $conn->beginTransaction();

        $payrollId = upsertPayrollHeader($conn, $period, $divisionId, $employeeType, $generatedAt, $actorContext);
        $loanDeductionsByEmployee = applyLoansForPayroll($conn, $payrollId, $period, $employeeIds);
        $payrollData = buildPayrollRows($conn, $employees, $period, $loanDeductionsByEmployee);
        replacePayrollDeductionRows($conn, $payrollId, $payrollData['detail_rows']);

        $conn->commit();
    }

    respond(200, [
        'columns' => getPayrollColumns(),
        'filters' => [
            'division_id' => $divisionId,
            'division_name' => $selectedDivision['name'] ?? '',
            'employee_type' => $employeeType,
        ],
        'generated_at' => $generatedAt->format(DATE_ATOM),
        'grand_totals' => $payrollData['grand_totals'],
        'payroll_id' => $payrollId,
        'period' => $period,
        'preview' => $previewOnly,
        'rows' => $payrollData['rows'],
        'row_count' => count($payrollData['rows']),
        'self_service' => $selfServiceMode,
    ]);
} catch (Throwable $exception) {
    if (isset($conn) && $conn instanceof PDO && $conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log(sprintf(
        'payroll.php failed: %s in %s:%d',
        $exception->getMessage(),
        $exception->getFile(),
        $exception->getLine()
    ));

    respond(500, [
        'message' => 'Unable to generate payroll right now.',
    ]);
}
