<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type');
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
require_once __DIR__ . '/leave-policy-helper.php';
require_once __DIR__ . '/session-guard.php';

const LEAVE_BALANCE_TYPES = [
    'Vacation Leave',
    'Mandatory/Forced Leave',
    'Sick Leave',
    'Maternity Leave',
    'Paternity Leave',
    'Special Leave',
    'Solo Parent Leave',
    '10-Day VAWC Leave',
    'Others',
];

const AUTO_PROVISION_LEAVE_BALANCE_DEFAULTS = [
    'Vacation Leave' => 10.00,
    'Sick Leave' => 10.00,
    'Special Leave' => 10.00,
];

function normalizeLeaveBalanceType(string $leaveType): ?string
{
    $trimmedLeaveType = trim($leaveType);

    if ($trimmedLeaveType === '') {
        return null;
    }

    if (in_array($trimmedLeaveType, LEAVE_BALANCE_TYPES, true)) {
        return $trimmedLeaveType;
    }

    $officialLeaveType = resolveOfficialLeaveTypeName($trimmedLeaveType);

    if ($officialLeaveType === 'Special Privilege Leave') {
        return 'Special Leave';
    }

    if ($officialLeaveType !== null && in_array($officialLeaveType, LEAVE_BALANCE_TYPES, true)) {
        return $officialLeaveType;
    }

    return null;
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

function ensureLeaveBalanceArchiveColumn(PDO $conn): void
{
    $statement = $conn->query("SHOW COLUMNS FROM `leave_balance` LIKE 'is_archived'");

    if (!$statement->fetch()) {
        $conn->exec(
            "ALTER TABLE `leave_balance` ADD COLUMN `is_archived` TINYINT(1) NOT NULL DEFAULT 0 AFTER `used_credits`"
        );
    }
}

function fetchAllBalances(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            lb.id,
            lb.employee_id,
            lb.leave_type,
            lb.total_credits,
            lb.used_credits,
            COALESCE(lb.is_archived, 0) AS is_archived,
            (lb.total_credits - lb.used_credits) AS remaining_credits,
            lb.created_at,
            lb.updated_at,
            e.employee_id AS employee_code,
            TRIM(CONCAT(
                e.first_name,
                ' ',
                COALESCE(CONCAT(e.middle_name, ' '), ''),
                e.last_name
            )) AS employee_name,
            e.email AS employee_email,
            d.name AS division,
            des.name AS designation
         FROM leave_balance lb
         INNER JOIN employees e ON e.id = lb.employee_id
         INNER JOIN divisions d ON d.id = e.division_id
         INNER JOIN designations des ON des.id = e.designation_id
         ORDER BY e.last_name ASC, e.first_name ASC, lb.leave_type ASC"
    );

    return $statement->fetchAll(PDO::FETCH_ASSOC);
}

function fetchBalancesByEmployee(PDO $conn, int $employeeId): array
{
    $statement = $conn->prepare(
        "SELECT
            lb.id,
            lb.employee_id,
            lb.leave_type,
            lb.total_credits,
            lb.used_credits,
            COALESCE(lb.is_archived, 0) AS is_archived,
            (lb.total_credits - lb.used_credits) AS remaining_credits,
            lb.created_at,
            lb.updated_at
         FROM leave_balance lb
         WHERE lb.employee_id = :employee_id
           AND COALESCE(lb.is_archived, 0) = 0
         ORDER BY lb.leave_type ASC"
    );
    $statement->execute(['employee_id' => $employeeId]);

    return $statement->fetchAll(PDO::FETCH_ASSOC);
}

function fetchBalancesByEmail(PDO $conn, string $email): array
{
    $statement = $conn->prepare(
        "SELECT
            lb.id,
            lb.employee_id,
            lb.leave_type,
            lb.total_credits,
            lb.used_credits,
            COALESCE(lb.is_archived, 0) AS is_archived,
            (lb.total_credits - lb.used_credits) AS remaining_credits,
            lb.created_at,
            lb.updated_at,
            e.employee_id AS employee_code,
            TRIM(CONCAT(
                e.first_name,
                ' ',
                COALESCE(CONCAT(e.middle_name, ' '), ''),
                e.last_name
            )) AS employee_name,
            d.name AS division,
            des.name AS designation
         FROM leave_balance lb
         INNER JOIN employees e ON e.id = lb.employee_id
         INNER JOIN divisions d ON d.id = e.division_id
         INNER JOIN designations des ON des.id = e.designation_id
         WHERE e.email = :email
           AND COALESCE(lb.is_archived, 0) = 0
         ORDER BY lb.leave_type ASC"
    );
    $statement->execute(['email' => $email]);

    return $statement->fetchAll(PDO::FETCH_ASSOC);
}

function fetchLeaveHistoryByEmail(PDO $conn, string $email): array
{
    $statement = $conn->prepare(
        "SELECT
            lr.leave_id,
            lr.leave_type,
            lr.start_date,
            lr.end_date,
            DATEDIFF(lr.end_date, lr.start_date) + 1 AS requested_days,
            lr.reason,
            lr.status,
            CASE lr.status
                WHEN 1 THEN 'Pending'
                WHEN 5 THEN 'Awaiting Regional Director Approval'
                WHEN 2 THEN 'On Leave'
                WHEN 3 THEN 'Rejected'
                WHEN 4 THEN 'Cancelled'
                ELSE 'Unknown'
            END AS status_label,
            lr.created_at
         FROM leave_request lr
         INNER JOIN employees e ON e.id = lr.employee_id
         WHERE e.email = :email
         ORDER BY lr.created_at DESC"
    );
    $statement->execute(['email' => $email]);

    return $statement->fetchAll(PDO::FETCH_ASSOC);
}

function fetchActiveEmployees(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            e.id,
            e.employee_id AS employee_code,
            TRIM(CONCAT(
                e.first_name,
                ' ',
                COALESCE(CONCAT(e.middle_name, ' '), ''),
                e.last_name
            )) AS full_name,
            e.email,
            d.name AS division,
            des.name AS designation
         FROM employees e
         INNER JOIN divisions d ON d.id = e.division_id
         INNER JOIN designations des ON des.id = e.designation_id
         WHERE e.status = 'Active'
         ORDER BY e.last_name ASC, e.first_name ASC"
    );

    return $statement->fetchAll(PDO::FETCH_ASSOC);
}

try {
    ensureLeaveBalanceTableExists($conn);
    ensureLeaveBalanceArchiveColumn($conn);

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            $employeeEmail = isset($_GET['employee_email'])
                ? trim((string) $_GET['employee_email'])
                : null;

            if ($employeeEmail !== null && $employeeEmail !== '' && filter_var($employeeEmail, FILTER_VALIDATE_EMAIL)) {
                $balances = fetchBalancesByEmail($conn, $employeeEmail);

                // Auto-provision default 10-credit balances if the employee has none yet
                if (count($balances) === 0) {
                    $empStmt = $conn->prepare("SELECT id FROM employees WHERE email = :email LIMIT 1");
                    $empStmt->execute(['email' => $employeeEmail]);
                    $empRow = $empStmt->fetch(PDO::FETCH_ASSOC);

                    if ($empRow) {
                        $empId = (int) $empRow['id'];
                        $insertStmt = $conn->prepare(
                            "INSERT IGNORE INTO leave_balance (employee_id, leave_type, total_credits, used_credits)
                             VALUES (:eid, :lt, :total_credits, 0.00)"
                        );

                        foreach (AUTO_PROVISION_LEAVE_BALANCE_DEFAULTS as $type => $defaultCredits) {
                            $insertStmt->execute([
                                'eid' => $empId,
                                'lt' => $type,
                                'total_credits' => number_format((float) $defaultCredits, 2, '.', ''),
                            ]);
                        }

                        $balances = fetchBalancesByEmail($conn, $employeeEmail);
                    }
                }

                respond(200, [
                    'balances' => $balances,
                    'leave_history' => fetchLeaveHistoryByEmail($conn, $employeeEmail),
                ]);
            }

            $employeeId = isset($_GET['employee_id'])
                ? filter_var($_GET['employee_id'], FILTER_VALIDATE_INT)
                : null;

            if ($employeeId !== null && $employeeId !== false) {
                respond(200, [
                    'balances' => fetchBalancesByEmployee($conn, $employeeId),
                ]);
            }

            respond(200, [
                'balances' => fetchAllBalances($conn),
                'employees' => fetchActiveEmployees($conn),
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $employeeId = filter_var($payload['employee_id'] ?? null, FILTER_VALIDATE_INT);
            $leaveType = normalizeLeaveBalanceType((string) ($payload['leave_type'] ?? ''));
            $totalCredits = filter_var($payload['total_credits'] ?? null, FILTER_VALIDATE_FLOAT);
            $usedCredits = filter_var($payload['used_credits'] ?? 0, FILTER_VALIDATE_FLOAT);

            if ($employeeId === false || $employeeId === null) {
                respond(422, ['message' => 'A valid employee is required.']);
            }

            if ($leaveType === null) {
                respond(422, ['message' => 'A valid leave type is required.']);
            }

            if ($totalCredits === false || $totalCredits < 0) {
                respond(422, ['message' => 'Total credits must be a non-negative number.']);
            }

            if ($usedCredits === false || $usedCredits < 0) {
                $usedCredits = 0;
            }

            if ($usedCredits > $totalCredits) {
                respond(422, ['message' => 'Used credits cannot exceed total credits.']);
            }

            // Upsert: insert or update on duplicate key
            $statement = $conn->prepare(
                "INSERT INTO leave_balance (employee_id, leave_type, total_credits, used_credits, is_archived)
                 VALUES (:employee_id, :leave_type, :total_credits, :used_credits, 0)
                 ON DUPLICATE KEY UPDATE
                     total_credits = VALUES(total_credits),
                     used_credits = VALUES(used_credits),
                     is_archived = 0"
            );
            $statement->execute([
                'employee_id' => (int) $employeeId,
                'leave_type' => $leaveType,
                'total_credits' => number_format((float) $totalCredits, 2, '.', ''),
                'used_credits' => number_format((float) $usedCredits, 2, '.', ''),
            ]);

            respond(200, [
                'message' => 'Leave balance saved successfully.',
                'balances' => fetchAllBalances($conn),
            ]);
            break;

        case 'PUT':
            $balanceId = isset($_GET['id'])
                ? filter_var($_GET['id'], FILTER_VALIDATE_INT)
                : null;

            if ($balanceId === false || $balanceId === null) {
                respond(422, ['message' => 'A valid balance ID is required.']);
            }

            $payload = parseJsonPayload();

            if (array_key_exists('isArchived', $payload)) {
                $statement = $conn->prepare(
                    "UPDATE leave_balance
                     SET is_archived = :is_archived
                     WHERE id = :id"
                );
                $statement->execute([
                    'id' => (int) $balanceId,
                    'is_archived' => (int) ((bool) $payload['isArchived']),
                ]);

                if ($statement->rowCount() === 0) {
                    respond(404, ['message' => 'Leave balance record not found.']);
                }

                respond(200, [
                    'message' => (bool) $payload['isArchived']
                        ? 'Leave balance archived successfully.'
                        : 'Leave balance restored successfully.',
                    'balances' => fetchAllBalances($conn),
                ]);
            }

            $totalCredits = filter_var($payload['total_credits'] ?? null, FILTER_VALIDATE_FLOAT);
            $usedCredits = filter_var($payload['used_credits'] ?? null, FILTER_VALIDATE_FLOAT);

            if ($totalCredits === false || $totalCredits === null || $totalCredits < 0) {
                respond(422, ['message' => 'Total credits must be a non-negative number.']);
            }

            if ($usedCredits === false || $usedCredits === null || $usedCredits < 0) {
                respond(422, ['message' => 'Used credits must be a non-negative number.']);
            }

            if ($usedCredits > $totalCredits) {
                respond(422, ['message' => 'Used credits cannot exceed total credits.']);
            }

            $statement = $conn->prepare(
                "UPDATE leave_balance
                 SET total_credits = :total_credits,
                     used_credits = :used_credits
                 WHERE id = :id"
            );
            $statement->execute([
                'id' => (int) $balanceId,
                'total_credits' => number_format((float) $totalCredits, 2, '.', ''),
                'used_credits' => number_format((float) $usedCredits, 2, '.', ''),
            ]);

            if ($statement->rowCount() === 0) {
                respond(404, ['message' => 'Leave balance record not found.']);
            }

            respond(200, [
                'message' => 'Leave balance updated successfully.',
                'balances' => fetchAllBalances($conn),
            ]);
            break;

        case 'DELETE':
            $balanceId = isset($_GET['id'])
                ? filter_var($_GET['id'], FILTER_VALIDATE_INT)
                : null;

            if ($balanceId === false || $balanceId === null) {
                respond(422, ['message' => 'A valid balance ID is required.']);
            }

            $statement = $conn->prepare(
                "UPDATE leave_balance
                 SET is_archived = 1
                 WHERE id = :id"
            );
            $statement->execute(['id' => (int) $balanceId]);

            if ($statement->rowCount() === 0) {
                respond(404, ['message' => 'Leave balance record not found.']);
            }

            respond(200, [
                'message' => 'Leave balance archived successfully.',
                'balances' => fetchAllBalances($conn),
            ]);
            break;

        default:
            respond(405, ['message' => 'Method not allowed.']);
    }
} catch (PDOException $exception) {
    respond(500, [
        'message' => 'Unable to process leave balance request.',
    ]);
}
