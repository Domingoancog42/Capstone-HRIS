<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type, X-HRIS-Actor-Id, X-HRIS-Actor-Name, X-HRIS-Actor-Role');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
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
require __DIR__ . '/loan-helper.php';
require_once __DIR__ . '/session-guard.php';

const LOAN_ALLOWED_READ_ROLES = ['Admin', 'HR Head'];
const LOAN_ALLOWED_MANAGE_ROLES = ['Admin'];
const LOAN_ALLOWED_STATUSES = ['Active', 'Completed', 'Cancelled'];
const LOAN_EDITABLE_STATUSES = ['Active', 'Cancelled'];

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

function requireReadAccess(): void
{
    if (!in_array(getActorRole(), LOAN_ALLOWED_READ_ROLES, true)) {
        respond(403, [
            'message' => 'Only Admin and HR Head users can view loan records.',
        ]);
    }
}

function requireManageAccess(): void
{
    if (!in_array(getActorRole(), LOAN_ALLOWED_MANAGE_ROLES, true)) {
        respond(403, [
            'message' => 'Only Admin users can manage loans.',
        ]);
    }
}

function getLoanIdFromQuery(): ?int
{
    $rawId = $_GET['id'] ?? null;
    $loanId = filter_var($rawId, FILTER_VALIDATE_INT);

    return $loanId === false ? null : $loanId;
}

function validateDate(string $value, string $label): string
{
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);

    if (!$date || $date->format('Y-m-d') !== $value) {
        respond(422, [
            'message' => sprintf('Please provide a valid %s.', $label),
        ]);
    }

    return $value;
}

function employeeExists(PDO $conn, int $employeeId): bool
{
    $statement = $conn->prepare('SELECT `id` FROM `employees` WHERE `id` = :id LIMIT 1');
    $statement->execute([
        'id' => $employeeId,
    ]);

    return (bool) $statement->fetch();
}

function countLoanPayments(PDO $conn, int $loanId): int
{
    $statement = $conn->prepare(
        'SELECT COUNT(*) FROM `loan_payments` WHERE `loan_id` = :loan_id'
    );
    $statement->execute([
        'loan_id' => $loanId,
    ]);

    return (int) $statement->fetchColumn();
}

function validateLoanPayload(PDO $conn, array $payload, bool $isUpdate = false): array
{
    $employeeId = filter_var($payload['employee_id'] ?? null, FILTER_VALIDATE_INT);
    $loanType = trim((string) ($payload['loan_type'] ?? ''));
    $principal = filter_var($payload['principal'] ?? null, FILTER_VALIDATE_FLOAT);
    $interestRateValue = trim((string) ($payload['interest_rate'] ?? '0'));
    $interestRate = $interestRateValue === ''
        ? 0.0
        : filter_var($interestRateValue, FILTER_VALIDATE_FLOAT);
    $numberOfMonths = filter_var($payload['number_of_months'] ?? null, FILTER_VALIDATE_INT);
    $startDate = trim((string) ($payload['start_date'] ?? ''));
    $remarks = trim((string) ($payload['remarks'] ?? ''));
    $status = trim((string) ($payload['status'] ?? ''));

    if (
        $employeeId === false
        || $loanType === ''
        || $principal === false
        || $interestRate === false
        || $numberOfMonths === false
        || $startDate === ''
    ) {
        respond(422, [
            'message' => 'Employee, loan type, principal amount, number of months, and start date are required.',
        ]);
    }

    if (!employeeExists($conn, (int) $employeeId)) {
        respond(422, [
            'message' => 'The selected employee was not found.',
        ]);
    }

    try {
        $loanTypeDefinition = getLoanTypeDefinition($loanType);
    } catch (InvalidArgumentException $exception) {
        respond(422, [
            'message' => 'Please select a valid loan type.',
        ]);
    }

    if ((float) $principal <= 0) {
        respond(422, [
            'message' => 'Principal amount must be greater than zero.',
        ]);
    }

    if ((float) $interestRate < 0) {
        respond(422, [
            'message' => 'Interest rate cannot be negative.',
        ]);
    }

    if ((int) $numberOfMonths <= 0) {
        respond(422, [
            'message' => 'Number of months must be at least 1.',
        ]);
    }

    if (mb_strlen($remarks) > 500) {
        respond(422, [
            'message' => 'Remarks must not exceed 500 characters.',
        ]);
    }

    $validatedStartDate = validateDate($startDate, 'start date');
    $amounts = calculateLoanAmounts((float) $principal, (float) $interestRate, (int) $numberOfMonths);
    $nextStatus = 'Active';

    if ($isUpdate && $status !== '') {
        if (!in_array($status, LOAN_EDITABLE_STATUSES, true)) {
            respond(422, [
                'message' => 'Loan status can only be set to Active or Cancelled during edits.',
            ]);
        }

        $nextStatus = $status;
    }

    return [
        'employee_id' => (int) $employeeId,
        'loan_type' => $loanType,
        'category' => $loanTypeDefinition['category'],
        'principal' => loanRoundCurrency((float) $principal),
        'interest_rate' => loanRoundCurrency((float) $interestRate),
        'total_amount' => $amounts['total_amount'],
        'monthly_deduction' => $amounts['monthly_deduction'],
        'remaining_balance' => $amounts['total_amount'],
        'number_of_months' => (int) $numberOfMonths,
        'start_date' => $validatedStartDate,
        'end_date' => calculateLoanEndDate($validatedStartDate, (int) $numberOfMonths),
        'remarks' => $remarks !== '' ? $remarks : null,
        'status' => $nextStatus,
    ];
}

try {
    ensureLoansTablesExist($conn);
    $actorContext = getActorContext();

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            requireReadAccess();

            $loanId = getLoanIdFromQuery();
            $statusFilter = trim((string) ($_GET['status'] ?? ''));

            if ($loanId !== null) {
                $loan = fetchLoanById($conn, $loanId);

                if ($loan === null) {
                    respond(404, [
                        'message' => 'The selected loan was not found.',
                    ]);
                }

                respond(200, [
                    'loan' => $loan,
                    'loanTypes' => getLoanTypeCatalog(),
                ]);
            }

            if ($statusFilter !== '') {
                $resolvedStatusFilter = null;

                foreach (LOAN_ALLOWED_STATUSES as $allowedStatus) {
                    if (strcasecmp($allowedStatus, $statusFilter) === 0) {
                        $resolvedStatusFilter = $allowedStatus;
                        break;
                    }
                }

                if ($resolvedStatusFilter === null) {
                    respond(422, [
                        'message' => 'Please provide a valid loan status filter.',
                    ]);
                }

                $statusFilter = $resolvedStatusFilter;
            }

            respond(200, [
                'loans' => fetchLoans(
                    $conn,
                    $statusFilter !== ''
                        ? ['status' => $statusFilter]
                        : []
                ),
                'loanTypes' => getLoanTypeCatalog(),
            ]);
            break;

        case 'POST':
            requireManageAccess();

            $payload = validateLoanPayload($conn, parseJsonPayload(), false);
            $statement = $conn->prepare(
                'INSERT INTO `loans` (
                    `employee_id`,
                    `loan_type`,
                    `category`,
                    `principal`,
                    `interest_rate`,
                    `total_amount`,
                    `monthly_deduction`,
                    `remaining_balance`,
                    `number_of_months`,
                    `start_date`,
                    `end_date`,
                    `remarks`,
                    `status`
                ) VALUES (
                    :employee_id,
                    :loan_type,
                    :category,
                    :principal,
                    :interest_rate,
                    :total_amount,
                    :monthly_deduction,
                    :remaining_balance,
                    :number_of_months,
                    :start_date,
                    :end_date,
                    :remarks,
                    :status
                )'
            );
            $statement->execute($payload);

            $loanId = (int) $conn->lastInsertId();
            $createdLoan = recalculateLoanSchedule($conn, $loanId);

            writeAuditLog(
                $conn,
                'payroll',
                'loan.created',
                'A payroll loan was created.',
                'loan',
                $loanId,
                [
                    'loan' => $createdLoan,
                ],
                $actorContext
            );

            respond(201, [
                'loan' => $createdLoan,
                'message' => 'Loan added successfully.',
            ]);
            break;

        case 'PUT':
            requireManageAccess();

            $loanId = getLoanIdFromQuery();

            if ($loanId === null) {
                respond(422, [
                    'message' => 'A valid loan id is required.',
                ]);
            }

            $existingLoan = fetchLoanById($conn, $loanId);

            if ($existingLoan === null) {
                respond(404, [
                    'message' => 'The selected loan was not found.',
                ]);
            }

            $rawPayload = parseJsonPayload();

            if (array_key_exists('isArchived', $rawPayload)) {
                $statement = $conn->prepare(
                    'UPDATE `loans`
                     SET `is_archived` = :is_archived
                     WHERE `id` = :id'
                );
                $statement->execute([
                    'id' => $loanId,
                    'is_archived' => (int) ((bool) $rawPayload['isArchived']),
                ]);

                $updatedLoan = fetchLoanById($conn, $loanId);

                writeAuditLog(
                    $conn,
                    'payroll',
                    (bool) $rawPayload['isArchived'] ? 'loan.archived' : 'loan.restored',
                    (bool) $rawPayload['isArchived']
                        ? 'A payroll loan was archived.'
                        : 'A payroll loan was restored.',
                    'loan',
                    $loanId,
                    [
                        'before' => $existingLoan,
                        'after' => $updatedLoan,
                    ],
                    $actorContext
                );

                respond(200, [
                    'loan' => $updatedLoan,
                    'message' => (bool) $rawPayload['isArchived']
                        ? 'Loan archived successfully.'
                        : 'Loan restored successfully.',
                ]);
            }

            $payload = validateLoanPayload($conn, $rawPayload, true);
            $statement = $conn->prepare(
                'UPDATE `loans`
                 SET
                    `employee_id` = :employee_id,
                    `loan_type` = :loan_type,
                    `category` = :category,
                    `principal` = :principal,
                    `interest_rate` = :interest_rate,
                    `total_amount` = :total_amount,
                    `monthly_deduction` = :monthly_deduction,
                    `remaining_balance` = :remaining_balance,
                    `number_of_months` = :number_of_months,
                    `start_date` = :start_date,
                    `end_date` = :end_date,
                    `remarks` = :remarks,
                    `status` = :status
                 WHERE `id` = :id'
            );
            $statement->execute(array_merge($payload, [
                'id' => $loanId,
            ]));

            $updatedLoan = recalculateLoanSchedule($conn, $loanId);

            writeAuditLog(
                $conn,
                'payroll',
                'loan.updated',
                'A payroll loan was updated.',
                'loan',
                $loanId,
                [
                    'before' => $existingLoan,
                    'after' => $updatedLoan,
                ],
                $actorContext
            );

            respond(200, [
                'loan' => $updatedLoan,
                'message' => 'Loan updated successfully.',
            ]);
            break;

        case 'DELETE':
            requireManageAccess();

            $loanId = getLoanIdFromQuery();

            if ($loanId === null) {
                respond(422, [
                    'message' => 'A valid loan id is required.',
                ]);
            }

            $loan = fetchLoanById($conn, $loanId);

            if ($loan === null) {
                respond(404, [
                    'message' => 'The selected loan was not found.',
                ]);
            }

            $statement = $conn->prepare(
                'UPDATE `loans`
                 SET `is_archived` = 1
                 WHERE `id` = :id'
            );
            $statement->execute([
                'id' => $loanId,
            ]);

            writeAuditLog(
                $conn,
                'payroll',
                'loan.archived',
                'A payroll loan was archived.',
                'loan',
                $loanId,
                [
                    'loan' => $loan,
                ],
                $actorContext
            );

            respond(200, [
                'loan' => fetchLoanById($conn, $loanId),
                'message' => 'Loan archived successfully.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (PDOException $exception) {
    respond(500, [
        'message' => 'Unable to process loans right now.',
    ]);
} catch (InvalidArgumentException $exception) {
    respond(422, [
        'message' => $exception->getMessage(),
    ]);
}
