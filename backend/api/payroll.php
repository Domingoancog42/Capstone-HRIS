<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type, X-HRIS-Actor-Id, X-HRIS-Actor-Name, X-HRIS-Actor-Role');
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
require __DIR__ . '/loan-helper.php';
require_once __DIR__ . '/session-guard.php';

const PAYROLL_ALLOWED_ROLES = ['Admin', 'HR Head'];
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

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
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
    $actorRole = getActorRole();

    if (!in_array($actorRole, PAYROLL_ALLOWED_ROLES, true)) {
        respond(403, [
            'message' => 'Only Admin and HR Head users can generate payroll.',
        ]);
    }
}

function requireSelfServiceActor(PDO $conn): array
{
    $actorUser = fetchActorUser($conn);
    $actorRole = trim((string) ($actorUser['role_name'] ?? getActorRole()));

    if ($actorUser === null || !in_array($actorRole, PAYROLL_SELF_SERVICE_ROLES, true)) {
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

function ensurePayrollTablesExist(PDO $conn): void
{
    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `payroll` (
  `payroll_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payroll_month` TINYINT UNSIGNED NOT NULL,
  `payroll_year` SMALLINT UNSIGNED NOT NULL,
  `division_id` INT UNSIGNED DEFAULT NULL,
  `period_start` DATE NOT NULL,
  `period_end` DATE NOT NULL,
  `generated_by_actor_id` INT UNSIGNED DEFAULT NULL,
  `generated_by_actor_name` VARCHAR(150) DEFAULT NULL,
  `generated_by_actor_role` VARCHAR(100) DEFAULT NULL,
  `generated_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`payroll_id`),
  UNIQUE KEY `uniq_payroll_period_division` (`payroll_year`, `payroll_month`, `division_id`),
  KEY `idx_payroll_generated_at` (`generated_at`),
  KEY `idx_payroll_division_id` (`division_id`),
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

    if (payrollIndexExists($conn, 'payroll', 'uniq_payroll_period')) {
        $conn->exec('ALTER TABLE `payroll` DROP INDEX `uniq_payroll_period`');
    }

    if (!payrollIndexExists($conn, 'payroll', 'idx_payroll_division_id')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD KEY `idx_payroll_division_id` (`division_id`)'
        );
    }

    if (!payrollIndexExists($conn, 'payroll', 'uniq_payroll_period_division')) {
        $conn->exec(
            'ALTER TABLE `payroll`
             ADD UNIQUE KEY `uniq_payroll_period_division` (`payroll_year`, `payroll_month`, `division_id`)'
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

function fetchPayrollEmployees(PDO $conn, string $periodEnd, ?int $divisionId = null): array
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
    DateTimeImmutable $generatedAt,
    array $actorContext
): int {
    $statement = $conn->prepare(
        'INSERT INTO `payroll`
            (`payroll_month`, `payroll_year`, `division_id`, `period_start`, `period_end`, `generated_by_actor_id`, `generated_by_actor_name`, `generated_by_actor_role`, `generated_at`)
         VALUES
            (:payroll_month, :payroll_year, :division_id, :period_start, :period_end, :generated_by_actor_id, :generated_by_actor_name, :generated_by_actor_role, :generated_at)
         ON DUPLICATE KEY UPDATE
            `payroll_id` = LAST_INSERT_ID(`payroll_id`),
            `division_id` = VALUES(`division_id`),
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

function fetchPayrollHistory(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `payroll`.`payroll_id`,
            `payroll`.`payroll_month`,
            `payroll`.`payroll_year`,
            `payroll`.`division_id`,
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
        $period = buildPayrollPeriod(
            (int) ($row['payroll_year'] ?? 0),
            (int) ($row['payroll_month'] ?? 0)
        );

        return [
            'division_id' => isset($row['division_id']) ? (int) $row['division_id'] : null,
            'division_name' => $row['division_name'] ?? 'All Divisions',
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

function fetchPayrollHistoryDetail(PDO $conn, int $payrollId): ?array
{
    $headerStatement = $conn->prepare(
        "SELECT
            `payroll`.`payroll_id`,
            `payroll`.`payroll_month`,
            `payroll`.`payroll_year`,
            `payroll`.`division_id`,
            `payroll`.`period_start`,
            `payroll`.`period_end`,
            `payroll`.`generated_by_actor_id`,
            `payroll`.`generated_by_actor_name`,
            `payroll`.`generated_by_actor_role`,
            `payroll`.`generated_at`,
            COALESCE(`divisions`.`name`, 'All Divisions') AS `division_name`
         FROM `payroll`
         LEFT JOIN `divisions` ON `divisions`.`id` = `payroll`.`division_id`
         WHERE `payroll`.`payroll_id` = :payroll_id
         LIMIT 1"
    );
    $headerStatement->execute([
        'payroll_id' => $payrollId,
    ]);
    $headerRow = $headerStatement->fetch();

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
        ],
        'generated_at' => formatGeneratedAtValue($headerRow['generated_at'] ?? null),
        'grand_totals' => $grandTotals,
        'payroll_id' => (int) ($headerRow['payroll_id'] ?? 0),
        'period' => buildPayrollPeriod(
            (int) ($headerRow['payroll_year'] ?? 0),
            (int) ($headerRow['payroll_month'] ?? 0)
        ),
        'preview' => false,
        'row_count' => count($rows),
        'rows' => $rows,
        'self_service' => false,
    ];
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        respond(405, [
            'message' => 'Method not allowed.',
        ]);
    }

    if (getHistoryFlag()) {
        requireAllowedRole();
        ensurePayrollTablesExist($conn);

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

        $payrollId = upsertPayrollHeader($conn, $period, $divisionId, $generatedAt, $actorContext);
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
