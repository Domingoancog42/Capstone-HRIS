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

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        'message' => 'Method not allowed.',
    ]);
    exit;
}

require __DIR__ . '/connection-pdo.php';
require_once __DIR__ . '/session-guard.php';
require_once __DIR__ . '/request-approval-guard.php';

const DEFAULT_NOTIFICATION_LIMIT = 18;
const MAX_NOTIFICATION_LIMIT = 50;
const ORGANIZATION_NOTIFICATION_ROLES = ['Admin', 'HR Head', 'Regional Director'];
const REQUEST_STATUS_PENDING = 1;
const REQUEST_STATUS_HR_HEAD_APPROVED = 5;

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function tableExists(PDO $conn, string $tableName): bool
{
    $statement = $conn->query('SHOW TABLES LIKE ' . $conn->quote($tableName));

    return (bool) $statement->fetchColumn();
}

function getRequestedUserId(): ?int
{
    $rawUserId = $_GET['user_id'] ?? null;
    $userId = filter_var($rawUserId, FILTER_VALIDATE_INT);

    return $userId === false ? null : $userId;
}

function getNotificationLimit(): int
{
    $rawLimit = $_GET['limit'] ?? DEFAULT_NOTIFICATION_LIMIT;
    $limit = filter_var($rawLimit, FILTER_VALIDATE_INT);

    if ($limit === false || $limit === null) {
        return DEFAULT_NOTIFICATION_LIMIT;
    }

    return max(1, min(MAX_NOTIFICATION_LIMIT, $limit));
}

function fetchNotificationUserContext(PDO $conn, int $userId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            COALESCE(`users`.`email`, '') AS `email`,
            `roles`.`name` AS `role`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         WHERE `users`.`id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $userId,
    ]);

    $user = $statement->fetch();

    if (!$user) {
        return null;
    }

    return [
        'email' => normalizeEmailValue($user['email'] ?? ''),
        'id' => (int) ($user['id'] ?? 0),
        'role' => trim((string) ($user['role'] ?? '')),
    ];
}

function userHasOrganizationNotificationScope(string $role): bool
{
    return in_array($role, ORGANIZATION_NOTIFICATION_ROLES, true);
}

function getRequestSources(PDO $conn): array
{
    $sources = [];

    if (tableExists($conn, 'leave_request')) {
        $sources[] = [
            'table' => 'leave_request',
            'id_column' => 'leave_id',
            'key' => 'leave',
            'label' => 'Leave',
            'request_code_sql' => "CONCAT('LR-', LPAD(`request`.`leave_id`, 3, '0'))",
            'schedule_sql' => "CONCAT(DATE_FORMAT(`request`.`start_date`, '%b %e, %Y'), ' - ', DATE_FORMAT(`request`.`end_date`, '%b %e, %Y'))",
            'subject_sql' => "COALESCE(NULLIF(`request`.`leave_type`, ''), 'Leave request')",
        ];
    }

    if (tableExists($conn, 'travel_orders')) {
        $sources[] = [
            'table' => 'travel_orders',
            'id_column' => 'to_id',
            'key' => 'travel',
            'label' => 'Travel Order',
            'request_code_sql' => "CONCAT('TO-', LPAD(`request`.`to_id`, 3, '0'))",
            'schedule_sql' => "CONCAT(DATE_FORMAT(`request`.`start_date`, '%b %e, %Y'), ' - ', DATE_FORMAT(`request`.`end_date`, '%b %e, %Y'))",
            'subject_sql' => "COALESCE(NULLIF(`request`.`destination`, ''), 'Travel order')",
        ];
    }

    if (tableExists($conn, 'pass_slips')) {
        $sources[] = [
            'table' => 'pass_slips',
            'id_column' => 'ps_id',
            'key' => 'pass-slip',
            'label' => 'Pass Slip',
            'request_code_sql' => "CONCAT('PS-', LPAD(`request`.`ps_id`, 3, '0'))",
            'schedule_sql' => "DATE_FORMAT(`request`.`pass_date`, '%b %e, %Y')",
            'subject_sql' => "COALESCE(NULLIF(`request`.`destination`, ''), 'Pass slip')",
        ];
    }

    if (tableExists($conn, 'compensatory')) {
        $sources[] = [
            'table' => 'compensatory',
            'id_column' => 'cto_id',
            'key' => 'compensatory',
            'label' => 'Compensatory',
            'request_code_sql' => "CONCAT('CTO-', LPAD(`request`.`cto_id`, 3, '0'))",
            'schedule_sql' => "CONCAT(DATE_FORMAT(`request`.`start_date`, '%b %e, %Y'), ' - ', DATE_FORMAT(`request`.`end_date`, '%b %e, %Y'))",
            'subject_sql' => "'Compensatory time off'",
        ];
    }

    return $sources;
}

function getPendingStatusCondition(string $tableName, string $userRole): string
{
    if ($tableName !== 'leave_request') {
        return '`request`.`status` = ' . REQUEST_STATUS_PENDING;
    }

    if ($userRole === 'Regional Director') {
        return '`request`.`status` = ' . REQUEST_STATUS_HR_HEAD_APPROVED;
    }

    if ($userRole === 'Admin') {
        return '`request`.`status` IN (' . REQUEST_STATUS_PENDING . ', ' . REQUEST_STATUS_HR_HEAD_APPROVED . ')';
    }

    return '`request`.`status` = ' . REQUEST_STATUS_PENDING;
}

function fetchPendingRequestCount(PDO $conn, ?string $employeeEmail = null, string $userRole = ''): int
{
    $pendingCount = 0;

    foreach (getRequestSources($conn) as $index => $source) {
        $employeeFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_{$index}"
            : '';
        $statement = $conn->prepare(
            "SELECT COUNT(*)
             FROM `{$source['table']}` AS `request`
             INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
             WHERE " . getPendingStatusCondition($source['table'], $userRole) . "{$employeeFilterSql}"
        );
        $params = [];

        if ($employeeEmail !== null) {
            $params["employee_email_{$index}"] = $employeeEmail;
        }

        $statement->execute($params);
        $pendingCount += (int) $statement->fetchColumn();
    }

    return $pendingCount;
}

function fetchRequestNotifications(PDO $conn, ?string $employeeEmail = null, int $limit = DEFAULT_NOTIFICATION_LIMIT): array
{
    $sources = getRequestSources($conn);

    if ($sources === []) {
        return [];
    }

    $queryParts = [];
    $params = [];

    foreach ($sources as $index => $source) {
        $createdFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_created_{$index}"
            : '';
        $approvedFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_approved_{$index}"
            : '';
        $rejectedFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_rejected_{$index}"
            : '';

        if ($employeeEmail !== null) {
            $params["employee_email_created_{$index}"] = $employeeEmail;
            $params["employee_email_approved_{$index}"] = $employeeEmail;
            $params["employee_email_rejected_{$index}"] = $employeeEmail;
        }

        $queryParts[] = "
            SELECT
                CONCAT('{$source['key']}-created-', `request`.`{$source['id_column']}`) AS `notification_id`,
                'request-created' AS `event_type`,
                '{$source['key']}' AS `request_type`,
                '{$source['label']}' AS `request_type_label`,
                {$source['request_code_sql']} AS `request_code`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(CONCAT(`employee`.`middle_name`, ' '), ''), `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                COALESCE(`employee`.`email`, '') AS `employee_email`,
                {$source['subject_sql']} AS `subject`,
                {$source['schedule_sql']} AS `schedule`,
                `request`.`created_at` AS `occurred_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            WHERE `request`.`created_at` IS NOT NULL{$createdFilterSql}
        ";

        $queryParts[] = "
            SELECT
                CONCAT('{$source['key']}-approved-', `request`.`{$source['id_column']}`) AS `notification_id`,
                'request-approved' AS `event_type`,
                '{$source['key']}' AS `request_type`,
                '{$source['label']}' AS `request_type_label`,
                {$source['request_code_sql']} AS `request_code`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(CONCAT(`employee`.`middle_name`, ' '), ''), `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                COALESCE(`employee`.`email`, '') AS `employee_email`,
                {$source['subject_sql']} AS `subject`,
                {$source['schedule_sql']} AS `schedule`,
                `request`.`approved_at` AS `occurred_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            WHERE `request`.`approved_at` IS NOT NULL{$approvedFilterSql}
        ";

        $queryParts[] = "
            SELECT
                CONCAT('{$source['key']}-rejected-', `request`.`{$source['id_column']}`) AS `notification_id`,
                'request-rejected' AS `event_type`,
                '{$source['key']}' AS `request_type`,
                '{$source['label']}' AS `request_type_label`,
                {$source['request_code_sql']} AS `request_code`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(CONCAT(`employee`.`middle_name`, ' '), ''), `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                COALESCE(`employee`.`email`, '') AS `employee_email`,
                {$source['subject_sql']} AS `subject`,
                {$source['schedule_sql']} AS `schedule`,
                `request`.`rejected_at` AS `occurred_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            WHERE `request`.`rejected_at` IS NOT NULL{$rejectedFilterSql}
        ";
    }

    $statement = $conn->prepare(
        implode(' UNION ALL ', $queryParts) . ' ORDER BY `occurred_at` DESC LIMIT ' . max(1, min(MAX_NOTIFICATION_LIMIT, $limit))
    );
    $statement->execute($params);

    return array_map(
        static function (array $row): array {
            $eventType = $row['event_type'] ?? 'request-created';
            $tone = 'pending';
            $title = ($row['request_type_label'] ?? 'Request') . ' filed';
            $statusLabel = 'Pending';

            if ($eventType === 'request-approved') {
                $tone = 'approved';
                $title = ($row['request_type_label'] ?? 'Request') . ' approved';
                $statusLabel = ($row['request_type'] ?? '') === 'leave'
                    ? 'On Leave'
                    : 'Approved';
            } elseif ($eventType === 'request-rejected') {
                $tone = 'rejected';
                $title = ($row['request_type_label'] ?? 'Request') . ' rejected';
                $statusLabel = 'Rejected';
            }

            return [
                'description' => trim(implode(' - ', array_filter([
                    $row['employee_name'] ?? 'Unknown employee',
                    $row['request_code'] ?? '',
                    $row['subject'] ?? '',
                    $row['schedule'] ?? '',
                ]))),
                'employeeEmail' => $row['employee_email'] ?? '',
                'employeeName' => $row['employee_name'] ?? 'Unknown employee',
                'eventType' => $eventType,
                'id' => $row['notification_id'] ?? '',
                'requestCode' => $row['request_code'] ?? '',
                'requestType' => $row['request_type'] ?? '',
                'requestTypeLabel' => $row['request_type_label'] ?? 'Request',
                'schedule' => $row['schedule'] ?? '',
                'statusLabel' => $statusLabel,
                'subject' => $row['subject'] ?? '',
                'timestamp' => $row['occurred_at'] ?? null,
                'title' => $title,
                'tone' => $tone,
            ];
        },
        $statement->fetchAll()
    );
}

try {
    $userId = getRequestedUserId();

    if ($userId === null) {
        respond(422, [
            'message' => 'A valid user id is required.',
        ]);
    }

    $userContext = fetchNotificationUserContext($conn, $userId);

    if ($userContext === null) {
        respond(404, [
            'message' => 'The selected user was not found.',
        ]);
    }

    $organizationScope = userHasOrganizationNotificationScope($userContext['role']);
    $employeeEmail = !$organizationScope && $userContext['email'] !== ''
        ? $userContext['email']
        : null;
    $notifications = fetchRequestNotifications($conn, $employeeEmail, getNotificationLimit());

    respond(200, [
        'notifications' => $notifications,
        'pendingCount' => fetchPendingRequestCount($conn, $employeeEmail, $userContext['role']),
        'scope' => $organizationScope ? 'organization' : 'self',
        'total' => count($notifications),
    ]);
} catch (PDOException $exception) {
    respond(500, [
        'message' => 'Unable to load notifications right now.',
    ]);
}
