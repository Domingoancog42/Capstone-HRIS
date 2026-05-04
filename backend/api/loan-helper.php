<?php

const LOAN_TYPE_DEFINITIONS = [
    'GSIS CONSO LOAN' => [
        'category' => 'GSIS',
        'payroll_key' => 'lr',
    ],
    'GSIS POLICY LOAN' => [
        'category' => 'GSIS',
        'payroll_key' => 'policy_loan',
    ],
    'GSIS EMERGENCY LOAN' => [
        'category' => 'GSIS',
        'payroll_key' => 'emergency_loan',
    ],
    'GSIS OUL (1)' => [
        'category' => 'GSIS',
        'payroll_key' => 'oul_1',
    ],
    'GSIS OUL (2)' => [
        'category' => 'GSIS',
        'payroll_key' => 'oul_2',
    ],
    'GSIS OUL LOAN (1)' => [
        'category' => 'GSIS',
        'payroll_key' => 'oul_loan_1',
    ],
    'GSIS OUL LOAN (2)' => [
        'category' => 'GSIS',
        'payroll_key' => 'oul_loan_2',
    ],
    'GSIS HOUSING LOAN' => [
        'category' => 'GSIS',
        'payroll_key' => 'gsis_housing_loan',
    ],
    'GSIS EDUCATIONAL LOAN' => [
        'category' => 'GSIS',
        'payroll_key' => 'educational_loan',
    ],
    'GSIS COMPUTE LOAN' => [
        'category' => 'GSIS',
        'payroll_key' => 'compute_loan',
    ],
    'GSIS MPL' => [
        'category' => 'GSIS',
        'payroll_key' => 'gsis_mpl',
    ],
    'GSIS GFAL' => [
        'category' => 'GSIS',
        'payroll_key' => 'gfal',
    ],
    'PAG-IBIG HOUSING LOAN' => [
        'category' => 'PAG-IBIG',
        'payroll_key' => 'housing_loan',
    ],
    'PAG-IBIG MPL' => [
        'category' => 'PAG-IBIG',
        'payroll_key' => 'hdmf_mpl',
    ],
    'LBP Salary Loan' => [
        'category' => 'Other',
        'payroll_key' => 'lbp_salary_loan',
    ],
    'UCPB Salary Loan' => [
        'category' => 'Other',
        'payroll_key' => 'ucpb_salary_loan',
    ],
    'GSIS - MPL' => [
        'category' => 'GSIS',
        'payroll_key' => 'gsis_mpl',
        'show_in_catalog' => false,
    ],
    'GSIS - GFAL' => [
        'category' => 'GSIS',
        'payroll_key' => 'gfal',
        'show_in_catalog' => false,
    ],
    'GSIS - Emergency Loan' => [
        'category' => 'GSIS',
        'payroll_key' => 'emergency_loan',
        'show_in_catalog' => false,
    ],
    'HDMF - MPL' => [
        'category' => 'PAG-IBIG',
        'payroll_key' => 'hdmf_mpl',
        'show_in_catalog' => false,
    ],
    'HDMF - Calamity Loan' => [
        'category' => 'PAG-IBIG',
        'payroll_key' => 'calamity_loan',
        'show_in_catalog' => false,
    ],
    'HDMF - Housing Loan' => [
        'category' => 'PAG-IBIG',
        'payroll_key' => 'housing_loan',
        'show_in_catalog' => false,
    ],
    'HDMF - MP2' => [
        'category' => 'PAG-IBIG',
        'payroll_key' => 'mp2',
        'show_in_catalog' => false,
    ],
    'Company Loan' => [
        'category' => 'Other',
        'payroll_key' => 'company_loan',
        'show_in_catalog' => false,
    ],
];

function loanRoundCurrency(float $value): float
{
    return round($value, 2);
}

function loanTableExists(PDO $conn, string $table): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`TABLES`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => $table,
    ]);

    return (bool) $statement->fetchColumn();
}

function loanColumnExists(PDO $conn, string $table, string $column): bool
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
        'table_name' => $table,
        'column_name' => $column,
    ]);

    return (bool) $statement->fetchColumn();
}

function loanEnsurePayrollDeductionColumns(PDO $conn): void
{
    if (!loanTableExists($conn, 'payroll_deduction')) {
        return;
    }

    $columnDefinitions = [
        'lr' => 'DOUBLE NOT NULL DEFAULT 0',
        'emergency_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'policy_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'oul_1' => 'DOUBLE NOT NULL DEFAULT 0',
        'oul_2' => 'DOUBLE NOT NULL DEFAULT 0',
        'oul_loan_1' => 'DOUBLE NOT NULL DEFAULT 0',
        'oul_loan_2' => 'DOUBLE NOT NULL DEFAULT 0',
        'gsis_housing_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'educational_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'compute_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'gfal' => 'DOUBLE NOT NULL DEFAULT 0',
        'gsis_mpl' => 'DOUBLE NOT NULL DEFAULT 0',
        'gsis_mpl_lite' => 'DOUBLE NOT NULL DEFAULT 0',
        'cpl' => 'DOUBLE NOT NULL DEFAULT 0',
        'hdmf_mpl' => 'DOUBLE NOT NULL DEFAULT 0',
        'hdmf_calamity_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'housing_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'mp2' => 'DOUBLE NOT NULL DEFAULT 0',
        'lbp_salary_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'cola_disallowance' => 'DOUBLE NOT NULL DEFAULT 0',
        'praise_disallowance' => 'DOUBLE NOT NULL DEFAULT 0',
        'enp_mowel' => 'DOUBLE NOT NULL DEFAULT 0',
        'ucpb_salary_loan' => 'DOUBLE NOT NULL DEFAULT 0',
        'mgbea_10' => 'DOUBLE NOT NULL DEFAULT 0',
    ];

    foreach ($columnDefinitions as $columnName => $definition) {
        if (loanColumnExists($conn, 'payroll_deduction', $columnName)) {
            continue;
        }

        $conn->exec(
            sprintf(
                'ALTER TABLE `payroll_deduction` ADD COLUMN `%s` %s',
                $columnName,
                $definition
            )
        );
    }
}

function ensureLoansTablesExist(PDO $conn): void
{
    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `loans` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `loan_type` VARCHAR(150) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `principal` DOUBLE NOT NULL DEFAULT 0,
  `interest_rate` DOUBLE NOT NULL DEFAULT 0,
  `total_amount` DOUBLE NOT NULL DEFAULT 0,
  `monthly_deduction` DOUBLE NOT NULL DEFAULT 0,
  `remaining_balance` DOUBLE NOT NULL DEFAULT 0,
  `number_of_months` INT UNSIGNED NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `remarks` VARCHAR(500) DEFAULT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_loans_employee_id` (`employee_id`),
  KEY `idx_loans_status` (`status`),
  KEY `idx_loans_period` (`start_date`, `end_date`),
  CONSTRAINT `fk_loans_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    if (!loanColumnExists($conn, 'loans', 'is_archived')) {
        $conn->exec(
            "ALTER TABLE `loans` ADD COLUMN `is_archived` TINYINT(1) NOT NULL DEFAULT 0 AFTER `status`"
        );
    }

    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `loan_payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `loan_id` INT UNSIGNED NOT NULL,
  `employee_id` INT UNSIGNED NOT NULL,
  `payroll_id` INT UNSIGNED DEFAULT NULL,
  `payroll_month` TINYINT UNSIGNED NOT NULL,
  `payroll_year` SMALLINT UNSIGNED NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `payroll_key` VARCHAR(50) NOT NULL,
  `deduction_amount` DOUBLE NOT NULL DEFAULT 0,
  `balance_before` DOUBLE NOT NULL DEFAULT 0,
  `balance_after` DOUBLE NOT NULL DEFAULT 0,
  `status_after` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `applied_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_loan_payments_period` (`loan_id`, `payroll_year`, `payroll_month`),
  KEY `idx_loan_payments_employee_id` (`employee_id`),
  KEY `idx_loan_payments_payroll_period` (`payroll_year`, `payroll_month`),
  CONSTRAINT `fk_loan_payments_loan_id` FOREIGN KEY (`loan_id`) REFERENCES `loans` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT `fk_loan_payments_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON UPDATE CASCADE
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    loanEnsurePayrollDeductionColumns($conn);
}

function getLoanTypeCatalog(): array
{
    $catalog = [];

    foreach (LOAN_TYPE_DEFINITIONS as $loanType => $definition) {
        if (($definition['show_in_catalog'] ?? true) !== true) {
            continue;
        }

        $catalog[] = [
            'label' => $loanType,
            'value' => $loanType,
            'category' => $definition['category'],
            'payroll_key' => $definition['payroll_key'],
        ];
    }

    return $catalog;
}

function getLoanTypeDefinition(string $loanType): array
{
    if (!array_key_exists($loanType, LOAN_TYPE_DEFINITIONS)) {
        throw new InvalidArgumentException('Unsupported loan type.');
    }

    return LOAN_TYPE_DEFINITIONS[$loanType];
}

function calculateLoanAmounts(float $principal, float $interestRate, int $numberOfMonths): array
{
    $interestAmount = loanRoundCurrency($principal * ($interestRate / 100));
    $totalAmount = loanRoundCurrency($principal + $interestAmount);
    $monthlyDeduction = loanRoundCurrency($totalAmount / $numberOfMonths);

    return [
        'interest_amount' => $interestAmount,
        'monthly_deduction' => $monthlyDeduction,
        'total_amount' => $totalAmount,
    ];
}

function calculateLoanEndDate(string $startDate, int $numberOfMonths): string
{
    $startDateValue = DateTimeImmutable::createFromFormat('!Y-m-d', $startDate);

    if (!$startDateValue) {
        throw new InvalidArgumentException('Invalid loan start date.');
    }

    $monthOffset = max($numberOfMonths - 1, 0);
    return $startDateValue->modify(sprintf('+%d month', $monthOffset))->format('Y-m-d');
}

function normalizeLoanRow(array $row): array
{
    $loanTypeDefinition = null;

    try {
        $loanTypeDefinition = getLoanTypeDefinition((string) ($row['loan_type'] ?? ''));
    } catch (Throwable $exception) {
        $loanTypeDefinition = [
            'category' => (string) ($row['category'] ?? ''),
            'payroll_key' => null,
        ];
    }

    return [
        'id' => (int) ($row['id'] ?? 0),
        'employee_id' => (int) ($row['employee_id'] ?? 0),
        'employee_code' => $row['employee_code'] ?? '',
        'employee_name' => $row['employee_name'] ?? '',
        'designation' => $row['designation'] ?? '',
        'loan_type' => $row['loan_type'] ?? '',
        'category' => $row['category'] ?? $loanTypeDefinition['category'],
        'deduction_key' => $loanTypeDefinition['payroll_key'],
        'principal' => loanRoundCurrency((float) ($row['principal'] ?? 0)),
        'interest_rate' => loanRoundCurrency((float) ($row['interest_rate'] ?? 0)),
        'total_amount' => loanRoundCurrency((float) ($row['total_amount'] ?? 0)),
        'monthly_deduction' => loanRoundCurrency((float) ($row['monthly_deduction'] ?? 0)),
        'remaining_balance' => loanRoundCurrency((float) ($row['remaining_balance'] ?? 0)),
        'number_of_months' => (int) ($row['number_of_months'] ?? 0),
        'start_date' => $row['start_date'] ?? null,
        'end_date' => $row['end_date'] ?? null,
        'remarks' => $row['remarks'] ?? null,
        'status' => $row['status'] ?? 'Active',
        'is_archived' => (int) ($row['is_archived'] ?? 0),
        'created_at' => $row['created_at'] ?? null,
        'updated_at' => $row['updated_at'] ?? null,
    ];
}

function fetchLoans(PDO $conn, array $filters = []): array
{
    $query = "SELECT
            `loans`.`id`,
            `loans`.`employee_id`,
            `loans`.`loan_type`,
            `loans`.`category`,
            `loans`.`principal`,
            `loans`.`interest_rate`,
            `loans`.`total_amount`,
            `loans`.`monthly_deduction`,
            `loans`.`remaining_balance`,
            `loans`.`number_of_months`,
            `loans`.`start_date`,
            `loans`.`end_date`,
            `loans`.`remarks`,
            `loans`.`status`,
            COALESCE(`loans`.`is_archived`, 0) AS `is_archived`,
            `loans`.`created_at`,
            `loans`.`updated_at`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `employee_name`,
            `employees`.`employee_id` AS `employee_code`,
            `designations`.`name` AS `designation`
        FROM `loans`
        INNER JOIN `employees` ON `employees`.`id` = `loans`.`employee_id`
        LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`";
    $conditions = [];
    $params = [];

    if (array_key_exists('id', $filters)) {
        $conditions[] = '`loans`.`id` = :loan_id';
        $params['loan_id'] = (int) $filters['id'];
    }

    if (array_key_exists('employee_id', $filters)) {
        $conditions[] = '`loans`.`employee_id` = :employee_id';
        $params['employee_id'] = (int) $filters['employee_id'];
    }

    if (array_key_exists('status', $filters)) {
        $conditions[] = '`loans`.`status` = :status';
        $params['status'] = (string) $filters['status'];
    }

    if ($conditions !== []) {
        $query .= ' WHERE ' . implode(' AND ', $conditions);
    }

    $query .= ' ORDER BY `loans`.`created_at` DESC, `loans`.`id` DESC';
    $statement = $conn->prepare($query);
    $statement->execute($params);

    return array_map('normalizeLoanRow', $statement->fetchAll());
}

function fetchLoanById(PDO $conn, int $loanId): ?array
{
    $loans = fetchLoans($conn, [
        'id' => $loanId,
    ]);

    return $loans[0] ?? null;
}

function loanScheduleOverlapsPeriod(array $loan, array $period): bool
{
    $loanStartDate = (string) ($loan['start_date'] ?? '');
    $loanEndDate = (string) ($loan['end_date'] ?? '');
    $periodStartDate = (string) ($period['start_date'] ?? '');
    $periodEndDate = (string) ($period['end_date'] ?? '');

    if ($loanStartDate === '' || $loanEndDate === '' || $periodStartDate === '' || $periodEndDate === '') {
        return false;
    }

    return $loanStartDate <= $periodEndDate && $loanEndDate >= $periodStartDate;
}

function loanFetchCurrentPayment(PDO $conn, int $loanId, int $month, int $year): ?array
{
    $statement = $conn->prepare(
        'SELECT * FROM `loan_payments`
         WHERE `loan_id` = :loan_id
           AND `payroll_month` = :payroll_month
           AND `payroll_year` = :payroll_year
         LIMIT 1'
    );
    $statement->execute([
        'loan_id' => $loanId,
        'payroll_month' => $month,
        'payroll_year' => $year,
    ]);

    $payment = $statement->fetch();
    return $payment ?: null;
}

function loanEnsurePaymentForPeriod(PDO $conn, array $loan, int $payrollId, array $period): void
{
    $loanTypeDefinition = getLoanTypeDefinition((string) $loan['loan_type']);
    $statement = $conn->prepare(
        'INSERT INTO `loan_payments` (
            `loan_id`,
            `employee_id`,
            `payroll_id`,
            `payroll_month`,
            `payroll_year`,
            `category`,
            `payroll_key`,
            `applied_at`
        ) VALUES (
            :loan_id,
            :employee_id,
            :payroll_id,
            :payroll_month,
            :payroll_year,
            :category,
            :payroll_key,
            :applied_at
        )
        ON DUPLICATE KEY UPDATE
            `employee_id` = VALUES(`employee_id`),
            `payroll_id` = VALUES(`payroll_id`),
            `category` = VALUES(`category`),
            `payroll_key` = VALUES(`payroll_key`),
            `applied_at` = VALUES(`applied_at`)'
    );
    $statement->execute([
        'loan_id' => (int) $loan['id'],
        'employee_id' => (int) $loan['employee_id'],
        'payroll_id' => $payrollId,
        'payroll_month' => (int) $period['month'],
        'payroll_year' => (int) $period['year'],
        'category' => $loanTypeDefinition['category'],
        'payroll_key' => $loanTypeDefinition['payroll_key'],
        'applied_at' => (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s'),
    ]);
}

function recalculateLoanSchedule(PDO $conn, int $loanId): ?array
{
    $loan = fetchLoanById($conn, $loanId);

    if ($loan === null) {
        return null;
    }

    $paymentsStatement = $conn->prepare(
        'SELECT `id`
         FROM `loan_payments`
         WHERE `loan_id` = :loan_id
         ORDER BY `payroll_year` ASC, `payroll_month` ASC, `id` ASC'
    );
    $paymentsStatement->execute([
        'loan_id' => $loanId,
    ]);
    $payments = $paymentsStatement->fetchAll();
    $remainingBalance = loanRoundCurrency((float) $loan['total_amount']);

    if ($payments !== []) {
        $updatePaymentStatement = $conn->prepare(
            'UPDATE `loan_payments`
             SET
                `deduction_amount` = :deduction_amount,
                `balance_before` = :balance_before,
                `balance_after` = :balance_after,
                `status_after` = :status_after
             WHERE `id` = :id'
        );

        foreach ($payments as $payment) {
            $balanceBefore = $remainingBalance;
            $deductionAmount = loanRoundCurrency(
                min((float) $loan['monthly_deduction'], $balanceBefore)
            );
            $remainingBalance = loanRoundCurrency(max($balanceBefore - $deductionAmount, 0));
            $statusAfter = $remainingBalance <= 0 ? 'Completed' : 'Active';

            $updatePaymentStatement->execute([
                'id' => (int) $payment['id'],
                'deduction_amount' => $deductionAmount,
                'balance_before' => $balanceBefore,
                'balance_after' => $remainingBalance,
                'status_after' => $statusAfter,
            ]);
        }
    }

    $nextStatus = $loan['status'] === 'Cancelled'
        ? 'Cancelled'
        : ($payments !== [] && $remainingBalance <= 0 ? 'Completed' : 'Active');

    $updateLoanStatement = $conn->prepare(
        'UPDATE `loans`
         SET
            `remaining_balance` = :remaining_balance,
            `status` = :status
         WHERE `id` = :id'
    );
    $updateLoanStatement->execute([
        'id' => $loanId,
        'remaining_balance' => $remainingBalance,
        'status' => $nextStatus,
    ]);

    return fetchLoanById($conn, $loanId);
}

function fetchLoansEligibleForPayroll(PDO $conn, array $period, array $employeeIds = []): array
{
    $normalizedEmployeeIds = array_values(array_filter(array_map(
        static fn($employeeId): int => (int) $employeeId,
        $employeeIds
    )));

    if ($normalizedEmployeeIds === []) {
        return [];
    }

    $employeePlaceholders = [];
    $params = [
        'period_end' => $period['end_date'],
        'period_start' => $period['start_date'],
        'payroll_month' => (int) $period['month'],
        'payroll_year' => (int) $period['year'],
    ];

    foreach ($normalizedEmployeeIds as $index => $employeeId) {
        $parameterName = sprintf('employee_id_%d', $index);
        $employeePlaceholders[] = ':' . $parameterName;
        $params[$parameterName] = $employeeId;
    }

    $statement = $conn->prepare(
        "SELECT
            `loans`.`id`
         FROM `loans`
         WHERE `loans`.`employee_id` IN (" . implode(', ', $employeePlaceholders) . ")
           AND COALESCE(`loans`.`is_archived`, 0) = 0
           AND ((
                `loans`.`status` <> 'Cancelled'
             AND `loans`.`start_date` <= :period_end
            AND `loans`.`end_date` >= :period_start
         ) OR EXISTS (
            SELECT 1
            FROM `loan_payments`
            WHERE `loan_payments`.`loan_id` = `loans`.`id`
              AND `loan_payments`.`payroll_year` = :payroll_year
              AND `loan_payments`.`payroll_month` = :payroll_month
         ))
         ORDER BY `loans`.`start_date` ASC, `loans`.`id` ASC"
    );
    $statement->execute($params);

    $loanIds = array_map(
        static fn(array $row): int => (int) ($row['id'] ?? 0),
        $statement->fetchAll()
    );
    $loans = [];

    foreach ($loanIds as $loanId) {
        $loan = fetchLoanById($conn, $loanId);

        if ($loan !== null) {
            $loans[] = $loan;
        }
    }

    return $loans;
}

function fetchLoanDeductionBreakdownForPeriod(PDO $conn, int $month, int $year, array $employeeIds = []): array
{
    $normalizedEmployeeIds = array_values(array_filter(array_map(
        static fn($employeeId): int => (int) $employeeId,
        $employeeIds
    )));

    if ($normalizedEmployeeIds === []) {
        return [];
    }

    $employeePlaceholders = [];
    $params = [
        'payroll_month' => $month,
        'payroll_year' => $year,
    ];

    foreach ($normalizedEmployeeIds as $index => $employeeId) {
        $parameterName = sprintf('employee_id_%d', $index);
        $employeePlaceholders[] = ':' . $parameterName;
        $params[$parameterName] = $employeeId;
    }

    $statement = $conn->prepare(
        'SELECT `employee_id`, `payroll_key`, `deduction_amount`
         FROM `loan_payments`
         WHERE `payroll_month` = :payroll_month
           AND `payroll_year` = :payroll_year
           AND `employee_id` IN (' . implode(', ', $employeePlaceholders) . ')'
    );
    $statement->execute($params);

    $breakdown = [];

    foreach ($statement->fetchAll() as $row) {
        $employeeId = (int) ($row['employee_id'] ?? 0);
        $payrollKey = (string) ($row['payroll_key'] ?? '');

        if ($employeeId <= 0 || $payrollKey === '') {
            continue;
        }

        if (!isset($breakdown[$employeeId])) {
            $breakdown[$employeeId] = [];
        }

        $currentAmount = (float) ($breakdown[$employeeId][$payrollKey] ?? 0);
        $breakdown[$employeeId][$payrollKey] = loanRoundCurrency(
            $currentAmount + (float) ($row['deduction_amount'] ?? 0)
        );
    }

    return $breakdown;
}

function previewLoansForPayroll(PDO $conn, array $period, array $employeeIds = []): array
{
    if (!loanTableExists($conn, 'loans') || !loanTableExists($conn, 'loan_payments')) {
        return [];
    }

    $loans = fetchLoansEligibleForPayroll($conn, $period, $employeeIds);
    $breakdown = [];

    foreach ($loans as $loan) {
        $employeeId = (int) ($loan['employee_id'] ?? 0);

        if ($employeeId <= 0) {
            continue;
        }

        try {
            $loanTypeDefinition = getLoanTypeDefinition((string) ($loan['loan_type'] ?? ''));
        } catch (Throwable $exception) {
            continue;
        }

        $payrollKey = (string) ($loanTypeDefinition['payroll_key'] ?? '');

        if ($payrollKey === '') {
            continue;
        }

        $existingPayment = loanFetchCurrentPayment(
            $conn,
            (int) ($loan['id'] ?? 0),
            (int) $period['month'],
            (int) $period['year']
        );

        if ($existingPayment !== null) {
            $deductionAmount = loanRoundCurrency((float) ($existingPayment['deduction_amount'] ?? 0));
        } else {
            $isEligibleForPreview =
                ($loan['status'] ?? 'Active') === 'Active'
                && (float) ($loan['remaining_balance'] ?? 0) > 0
                && loanScheduleOverlapsPeriod($loan, $period);

            if (!$isEligibleForPreview) {
                continue;
            }

            $deductionAmount = loanRoundCurrency(
                min(
                    (float) ($loan['monthly_deduction'] ?? 0),
                    (float) ($loan['remaining_balance'] ?? 0)
                )
            );
        }

        if ($deductionAmount <= 0) {
            continue;
        }

        if (!isset($breakdown[$employeeId])) {
            $breakdown[$employeeId] = [];
        }

        $currentAmount = (float) ($breakdown[$employeeId][$payrollKey] ?? 0);
        $breakdown[$employeeId][$payrollKey] = loanRoundCurrency($currentAmount + $deductionAmount);
    }

    return $breakdown;
}

function applyLoansForPayroll(PDO $conn, int $payrollId, array $period, array $employeeIds = []): array
{
    $loans = fetchLoansEligibleForPayroll($conn, $period, $employeeIds);

    foreach ($loans as $loan) {
        $existingPayment = loanFetchCurrentPayment(
            $conn,
            (int) $loan['id'],
            (int) $period['month'],
            (int) $period['year']
        );
        $shouldCreatePayment =
            $existingPayment === null
            && $loan['status'] === 'Active'
            && (float) $loan['remaining_balance'] > 0
            && loanScheduleOverlapsPeriod($loan, $period);

        if ($shouldCreatePayment) {
            loanEnsurePaymentForPeriod($conn, $loan, $payrollId, $period);
        } elseif ($existingPayment !== null) {
            loanEnsurePaymentForPeriod($conn, $loan, $payrollId, $period);
        }

        recalculateLoanSchedule($conn, (int) $loan['id']);
    }

    return fetchLoanDeductionBreakdownForPeriod(
        $conn,
        (int) $period['month'],
        (int) $period['year'],
        $employeeIds
    );
}
