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
require __DIR__ . '/audit-log-helper.php';
require_once __DIR__ . '/session-guard.php';

const DASHBOARD_REQUEST_STATUS_LABELS = [
    1 => 'Pending',
    2 => 'Approved',
    3 => 'Rejected',
    4 => 'Cancelled',
];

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

function fetchCount(PDO $conn, string $query, array $params = []): int
{
    $statement = $conn->prepare($query);
    $statement->execute($params);

    return (int) $statement->fetchColumn();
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
            'date_range_sql' => "CONCAT(DATE_FORMAT(`request`.`start_date`, '%b %e, %Y'), ' - ', DATE_FORMAT(`request`.`end_date`, '%b %e, %Y'))",
            'detail_sql' => "COALESCE(NULLIF(`request`.`reason`, ''), 'Reason not provided.')",
            'subject_sql' => "COALESCE(NULLIF(`request`.`leave_type`, ''), 'Leave request')",
        ];
    }

    if (tableExists($conn, 'travel_orders')) {
        $sources[] = [
            'table' => 'travel_orders',
            'id_column' => 'to_id',
            'key' => 'travel',
            'label' => 'Travel Order',
            'date_range_sql' => "CONCAT(DATE_FORMAT(`request`.`start_date`, '%b %e, %Y'), ' - ', DATE_FORMAT(`request`.`end_date`, '%b %e, %Y'))",
            'detail_sql' => "COALESCE(NULLIF(`request`.`purpose`, ''), 'Travel purpose not provided.')",
            'subject_sql' => "COALESCE(NULLIF(`request`.`destination`, ''), 'Travel order')",
        ];
    }

    if (tableExists($conn, 'pass_slips')) {
        $sources[] = [
            'table' => 'pass_slips',
            'id_column' => 'ps_id',
            'key' => 'pass-slip',
            'label' => 'Pass Slip',
            'date_range_sql' => "DATE_FORMAT(`request`.`pass_date`, '%b %e, %Y')",
            'detail_sql' => "COALESCE(NULLIF(`request`.`purpose`, ''), 'Pass slip purpose not provided.')",
            'subject_sql' => "COALESCE(NULLIF(`request`.`destination`, ''), 'Pass slip')",
        ];
    }

    if (tableExists($conn, 'compensatory')) {
        $sources[] = [
            'table' => 'compensatory',
            'id_column' => 'cto_id',
            'key' => 'compensatory',
            'label' => 'Compensatory',
            'date_range_sql' => "CONCAT(DATE_FORMAT(`request`.`start_date`, '%b %e, %Y'), ' - ', DATE_FORMAT(`request`.`end_date`, '%b %e, %Y'))",
            'detail_sql' => "CONCAT(TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM TRIM(TRAILING '.' FROM CAST(`request`.`hours_applied` AS CHAR)))), ' hour(s) requested')",
            'subject_sql' => "'Compensatory time off'",
        ];
    }

    return $sources;
}

function formatStatusBreakdown(array $counts): array
{
    return [
        [
            'key' => 'pending',
            'label' => 'Pending',
            'count' => (int) ($counts[1] ?? 0),
            'tone' => 'pending',
        ],
        [
            'key' => 'approved',
            'label' => 'Approved',
            'count' => (int) ($counts[2] ?? 0),
            'tone' => 'approved',
        ],
        [
            'key' => 'rejected',
            'label' => 'Rejected',
            'count' => (int) ($counts[3] ?? 0),
            'tone' => 'rejected',
        ],
        [
            'key' => 'cancelled',
            'label' => 'Cancelled',
            'count' => (int) ($counts[4] ?? 0),
            'tone' => 'neutral',
        ],
    ];
}

function calculateApprovalRate(int $approvedCount, int $rejectedCount): int
{
    $decidedCount = $approvedCount + $rejectedCount;

    if ($decidedCount === 0) {
        return 0;
    }

    return (int) round(($approvedCount / $decidedCount) * 100);
}

function fetchRequestAnalytics(PDO $conn, ?string $employeeEmail = null): array
{
    $monthStart = (new DateTimeImmutable('first day of this month midnight'))->format('Y-m-d H:i:s');
    $statusCounts = [
        1 => 0,
        2 => 0,
        3 => 0,
        4 => 0,
    ];
    $moduleBreakdown = [];
    $requestsThisMonth = 0;
    $approvedThisMonth = 0;
    $totalRequests = 0;

    foreach (getRequestSources($conn) as $source) {
        $joinSql = $employeeEmail !== null ? ' INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`' : '';
        $whereSql = $employeeEmail !== null ? ' WHERE `employee`.`email` = :employee_email' : '';
        $baseParams = $employeeEmail !== null ? ['employee_email' => $employeeEmail] : [];

        $statusStatement = $conn->prepare(
            "SELECT `request`.`status`, COUNT(*) AS `total`
             FROM `{$source['table']}` AS `request`
             {$joinSql}
             {$whereSql}
             GROUP BY `request`.`status`"
        );
        $statusStatement->execute($baseParams);
        $moduleTotal = 0;

        foreach ($statusStatement->fetchAll() as $row) {
            $status = (int) ($row['status'] ?? 1);
            $total = (int) ($row['total'] ?? 0);
            $moduleTotal += $total;

            if (array_key_exists($status, $statusCounts)) {
                $statusCounts[$status] += $total;
                continue;
            }

            if ($source['key'] === 'leave' && $status === 5) {
                $statusCounts[1] += $total;
            }
        }

        $moduleBreakdown[] = [
            'count' => $moduleTotal,
            'key' => $source['key'],
            'label' => $source['label'],
        ];
        $totalRequests += $moduleTotal;

        $monthlyStatement = $conn->prepare(
            "SELECT COUNT(*)
             FROM `{$source['table']}` AS `request`
             {$joinSql}
             {$whereSql}" . ($whereSql === '' ? ' WHERE ' : ' AND ') . "`request`.`created_at` >= :month_start"
        );
        $monthlyStatement->execute(array_merge($baseParams, [
            'month_start' => $monthStart,
        ]));
        $requestsThisMonth += (int) $monthlyStatement->fetchColumn();

        $approvedStatement = $conn->prepare(
            "SELECT COUNT(*)
             FROM `{$source['table']}` AS `request`
             {$joinSql}
             {$whereSql}" . ($whereSql === '' ? ' WHERE ' : ' AND ') . "`request`.`approved_at` IS NOT NULL AND `request`.`approved_at` >= :month_start"
        );
        $approvedStatement->execute(array_merge($baseParams, [
            'month_start' => $monthStart,
        ]));
        $approvedThisMonth += (int) $approvedStatement->fetchColumn();
    }

    usort(
        $moduleBreakdown,
        static function (array $left, array $right): int {
            return $right['count'] <=> $left['count'];
        }
    );

    return [
        'metrics' => [
            'approvalRate' => calculateApprovalRate((int) $statusCounts[2], (int) $statusCounts[3]),
            'approvedCount' => (int) $statusCounts[2],
            'approvedThisMonth' => $approvedThisMonth,
            'cancelledCount' => (int) $statusCounts[4],
            'pendingCount' => (int) $statusCounts[1],
            'rejectedCount' => (int) $statusCounts[3],
            'requestsThisMonth' => $requestsThisMonth,
            'totalRequests' => $totalRequests,
        ],
        'moduleBreakdown' => $moduleBreakdown,
        'statusBreakdown' => formatStatusBreakdown($statusCounts),
    ];
}

function fetchRecentRequests(PDO $conn, ?string $employeeEmail = null, int $limit = 6): array
{
    $requestSources = getRequestSources($conn);

    if ($requestSources === []) {
        return [];
    }

    $items = [];

    foreach ($requestSources as $source) {
        $employeeFilterSql = $employeeEmail !== null
            ? ' WHERE `employee`.`email` = :employee_email'
            : '';
        $params = $employeeEmail !== null ? ['employee_email' => $employeeEmail] : [];

        $statement = $conn->prepare(
            "
            SELECT
                CONCAT('{$source['key']}-', `request`.`{$source['id_column']}`) AS `id`,
                '{$source['key']}' AS `type`,
                '{$source['label']}' AS `type_label`,
                `request`.`status` AS `status`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(`employee`.`middle_name`, ''), ' ', `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                COALESCE(`employee`.`email`, '') AS `employee_email`,
                {$source['subject_sql']} AS `subject`,
                {$source['detail_sql']} AS `detail`,
                {$source['date_range_sql']} AS `date_range`,
                `request`.`created_at` AS `created_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            {$employeeFilterSql}
            ORDER BY `request`.`created_at` DESC
            LIMIT " . max(1, min(12, $limit))
        );
        $statement->execute($params);

        foreach ($statement->fetchAll() as $row) {
            $status = (int) ($row['status'] ?? 1);
            $items[] = [
                'createdAt' => $row['created_at'] ?? null,
                'dateRange' => $row['date_range'] ?? '',
                'detail' => $row['detail'] ?? '',
                'employeeEmail' => $row['employee_email'] ?? '',
                'employeeName' => $row['employee_name'] ?? 'Unknown employee',
                'id' => $row['id'] ?? '',
                'status' => $status,
                'statusLabel' => ($row['type'] ?? '') === 'leave' && $status === 2
                    ? 'On Leave'
                    : (DASHBOARD_REQUEST_STATUS_LABELS[$status] ?? 'Pending'),
                'subject' => $row['subject'] ?? '',
                'type' => $row['type'] ?? '',
                'typeLabel' => $row['type_label'] ?? 'Request',
            ];
        }
    }

    usort(
        $items,
        static function (array $left, array $right): int {
            return strcmp((string) ($right['createdAt'] ?? ''), (string) ($left['createdAt'] ?? ''));
        }
    );

    return array_slice($items, 0, max(1, min(12, $limit)));
}

function fetchRecentRequestEvents(PDO $conn, ?string $employeeEmail = null, int $limit = 8): array
{
    $requestSources = getRequestSources($conn);

    if ($requestSources === []) {
        return [];
    }

    $queryParts = [];
    $params = [];

    foreach ($requestSources as $index => $source) {
        $employeeFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_created_{$index}"
            : '';

        if ($employeeEmail !== null) {
            $params["employee_email_created_{$index}"] = $employeeEmail;
        }

        $queryParts[] = "
            SELECT
                CONCAT('{$source['key']}-created-', `request`.`{$source['id_column']}`) AS `id`,
                'request-created' AS `event_type`,
                '{$source['label']}' AS `type_label`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(`employee`.`middle_name`, ''), ' ', `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                {$source['subject_sql']} AS `subject`,
                {$source['date_range_sql']} AS `date_range`,
                `request`.`created_at` AS `occurred_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            WHERE `request`.`created_at` IS NOT NULL{$employeeFilterSql}
        ";

        $approvalFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_approved_{$index}"
            : '';

        if ($employeeEmail !== null) {
            $params["employee_email_approved_{$index}"] = $employeeEmail;
        }

        $queryParts[] = "
            SELECT
                CONCAT('{$source['key']}-approved-', `request`.`{$source['id_column']}`) AS `id`,
                'request-approved' AS `event_type`,
                '{$source['label']}' AS `type_label`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(`employee`.`middle_name`, ''), ' ', `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                {$source['subject_sql']} AS `subject`,
                {$source['date_range_sql']} AS `date_range`,
                `request`.`approved_at` AS `occurred_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            WHERE `request`.`approved_at` IS NOT NULL{$approvalFilterSql}
        ";

        $rejectionFilterSql = $employeeEmail !== null
            ? " AND `employee`.`email` = :employee_email_rejected_{$index}"
            : '';

        if ($employeeEmail !== null) {
            $params["employee_email_rejected_{$index}"] = $employeeEmail;
        }

        $queryParts[] = "
            SELECT
                CONCAT('{$source['key']}-rejected-', `request`.`{$source['id_column']}`) AS `id`,
                'request-rejected' AS `event_type`,
                '{$source['label']}' AS `type_label`,
                COALESCE(NULLIF(TRIM(CONCAT(`employee`.`first_name`, ' ', COALESCE(`employee`.`middle_name`, ''), ' ', `employee`.`last_name`)), ''), `employee`.`email`, 'Unknown employee') AS `employee_name`,
                {$source['subject_sql']} AS `subject`,
                {$source['date_range_sql']} AS `date_range`,
                `request`.`rejected_at` AS `occurred_at`
            FROM `{$source['table']}` AS `request`
            INNER JOIN `employees` AS `employee` ON `employee`.`id` = `request`.`employee_id`
            WHERE `request`.`rejected_at` IS NOT NULL{$rejectionFilterSql}
        ";
    }

    $statement = $conn->prepare(
        implode(' UNION ALL ', $queryParts) . ' ORDER BY `occurred_at` DESC LIMIT ' . max(1, min(16, $limit))
    );
    $statement->execute($params);

    return array_map(
        static function (array $row): array {
            $eventType = $row['event_type'] ?? 'request-created';
            $tone = 'neutral';
            $title = ($row['type_label'] ?? 'Request') . ' activity';

            if ($eventType === 'request-created') {
                $tone = 'pending';
                $title = ($row['type_label'] ?? 'Request') . ' filed';
            } elseif ($eventType === 'request-approved') {
                $tone = 'approved';
                $title = ($row['type_label'] ?? 'Request') . ' approved';
            } elseif ($eventType === 'request-rejected') {
                $tone = 'rejected';
                $title = ($row['type_label'] ?? 'Request') . ' rejected';
            }

            return [
                'description' => trim(sprintf(
                    '%s · %s · %s',
                    $row['employee_name'] ?? 'Unknown employee',
                    $row['subject'] ?? ($row['type_label'] ?? 'Request'),
                    $row['date_range'] ?? 'No schedule'
                )),
                'id' => $row['id'] ?? '',
                'timestamp' => $row['occurred_at'] ?? null,
                'title' => $title,
                'tone' => $tone,
                'type' => 'request',
            ];
        },
        $statement->fetchAll()
    );
}

function fetchRecentAuditEvents(PDO $conn, ?int $actorId = null, bool $organizationScope = false, int $limit = 8): array
{
    ensureAuditLogsTableExists($conn);

    $query = "
        SELECT
            `id`,
            `actor_name`,
            `actor_role`,
            `category`,
            `action`,
            `summary`,
            `created_at`
        FROM `audit_logs`
    ";
    $params = [];

    if (!$organizationScope) {
        if ($actorId === null) {
            return [];
        }

        $query .= ' WHERE `actor_id` = :actor_id';
        $params['actor_id'] = $actorId;
    }

    $query .= ' ORDER BY `created_at` DESC, `id` DESC LIMIT ' . max(1, min(16, $limit));

    $statement = $conn->prepare($query);
    $statement->execute($params);

    return array_map(
        static function (array $row): array {
            $tone = 'neutral';

            if (($row['category'] ?? '') === 'auth') {
                $tone = str_contains((string) ($row['action'] ?? ''), 'failed')
                    || str_contains((string) ($row['action'] ?? ''), 'denied')
                    || str_contains((string) ($row['action'] ?? ''), 'lockout')
                    ? 'rejected'
                    : 'approved';
            } elseif (($row['category'] ?? '') === 'settings') {
                $tone = 'pending';
            }

            return [
                'description' => trim(implode(' · ', array_filter([
                    $row['actor_name'] ?? '',
                    $row['actor_role'] ?? '',
                    ucfirst((string) ($row['category'] ?? 'system')),
                ]))),
                'id' => 'audit-' . ($row['id'] ?? ''),
                'timestamp' => $row['created_at'] ?? null,
                'title' => $row['summary'] ?? 'System activity recorded.',
                'tone' => $tone,
                'type' => 'audit',
            ];
        },
        $statement->fetchAll()
    );
}

function fetchEmployeeProfileByEmail(PDO $conn, string $email): ?array
{
    if (!tableExists($conn, 'employees')) {
        return null;
    }

    $statement = $conn->prepare(
        "SELECT
            `employees`.`employee_id`,
            `employees`.`division_id`,
            `employees`.`email`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`,
            TRIM(CONCAT(`employees`.`first_name`, ' ', COALESCE(`employees`.`middle_name`, ''), ' ', `employees`.`last_name`)) AS `full_name`
         FROM `employees`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `employees`.`email` = :email
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
    ]);

    $profile = $statement->fetch();

    if (!$profile) {
        return null;
    }

    return [
        'designation' => $profile['designation'] ?? '',
        'division' => $profile['division'] ?? '',
        'divisionId' => (int) ($profile['division_id'] ?? 0),
        'email' => $profile['email'] ?? '',
        'employeeCode' => $profile['employee_id'] ?? '',
        'fullName' => trim((string) ($profile['full_name'] ?? '')),
    ];
}

function fetchLeaveBalanceSummaryByEmail(PDO $conn, string $email): array
{
    $summary = [
        'sick' => [
            'key' => 'sick',
            'label' => 'Sick Leave',
            'remainingCredits' => 0.0,
            'totalCredits' => 0.0,
            'usedCredits' => 0.0,
        ],
        'vacation' => [
            'key' => 'vacation',
            'label' => 'Vacation Leave',
            'remainingCredits' => 0.0,
            'totalCredits' => 0.0,
            'usedCredits' => 0.0,
        ],
    ];

    if (!tableExists($conn, 'leave_balance') || !tableExists($conn, 'employees') || $email === '') {
        return array_values($summary);
    }

    $statement = $conn->prepare(
        "SELECT
            `leave_balance`.`leave_type`,
            `leave_balance`.`total_credits`,
            `leave_balance`.`used_credits`,
            (`leave_balance`.`total_credits` - `leave_balance`.`used_credits`) AS `remaining_credits`
         FROM `leave_balance`
         INNER JOIN `employees` ON `employees`.`id` = `leave_balance`.`employee_id`
         WHERE LOWER(TRIM(`employees`.`email`)) = LOWER(TRIM(:email))
           AND COALESCE(`leave_balance`.`is_archived`, 0) = 0
           AND LOWER(`leave_balance`.`leave_type`) IN ('vacation leave', 'sick leave')
         ORDER BY `leave_balance`.`leave_type` ASC"
    );
    $statement->execute([
        'email' => $email,
    ]);

    foreach ($statement->fetchAll() as $row) {
        $leaveType = strtolower(trim((string) ($row['leave_type'] ?? '')));
        $key = $leaveType === 'sick leave' ? 'sick' : ($leaveType === 'vacation leave' ? 'vacation' : '');

        if ($key === '') {
            continue;
        }

        $summary[$key] = [
            'key' => $key,
            'label' => $key === 'sick' ? 'Sick Leave' : 'Vacation Leave',
            'remainingCredits' => (float) ($row['remaining_credits'] ?? 0),
            'totalCredits' => (float) ($row['total_credits'] ?? 0),
            'usedCredits' => (float) ($row['used_credits'] ?? 0),
        ];
    }

    return [
        $summary['vacation'],
        $summary['sick'],
    ];
}

function fetchDivisionEmployeeCount(PDO $conn, ?int $divisionId): int
{
    if ($divisionId === null || $divisionId < 1 || !tableExists($conn, 'employees')) {
        return 0;
    }

    return fetchCount(
        $conn,
        "SELECT COUNT(*)
         FROM `employees`
         WHERE `division_id` = :division_id
           AND LOWER(TRIM(`status`)) = 'active'
           AND COALESCE(`is_archived`, 0) = 0",
        [
            'division_id' => $divisionId,
        ]
    );
}

function buildOrganizationMetrics(PDO $conn, array $organizationAnalytics): array
{
    $activeEmployeeCount = tableExists($conn, 'employees')
        ? fetchCount($conn, "SELECT COUNT(*) FROM `employees` WHERE `status` = 'Active'")
        : 0;
    $totalEmployeeCount = tableExists($conn, 'employees')
        ? fetchCount($conn, 'SELECT COUNT(*) FROM `employees`')
        : 0;
    $totalUserCount = tableExists($conn, 'users')
        ? fetchCount($conn, 'SELECT COUNT(*) FROM `users`')
        : 0;
    $activeUserCount = tableExists($conn, 'users') && tableExists($conn, 'status')
        ? fetchCount(
            $conn,
            "SELECT COUNT(*)
             FROM `users`
             INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
             WHERE `status_lookup`.`name` = 'Active'"
        )
        : 0;

    ensureAuditLogsTableExists($conn);
    $successfulLoginsToday = fetchCount(
        $conn,
        "SELECT COUNT(*)
         FROM `audit_logs`
         WHERE `action` = 'login.success'
           AND DATE(`created_at`) = CURRENT_DATE()"
    );

    return [
        'activeEmployees' => $activeEmployeeCount,
        'activeUsers' => $activeUserCount,
        'approvalRate' => (int) ($organizationAnalytics['metrics']['approvalRate'] ?? 0),
        'approvedThisMonth' => (int) ($organizationAnalytics['metrics']['approvedThisMonth'] ?? 0),
        'pendingApprovals' => (int) ($organizationAnalytics['metrics']['pendingCount'] ?? 0),
        'requestsThisMonth' => (int) ($organizationAnalytics['metrics']['requestsThisMonth'] ?? 0),
        'successfulLoginsToday' => $successfulLoginsToday,
        'totalEmployees' => $totalEmployeeCount,
        'totalRequests' => (int) ($organizationAnalytics['metrics']['totalRequests'] ?? 0),
        'totalUsers' => $totalUserCount,
    ];
}

function buildActivityFeed(PDO $conn, string $roleName, ?int $userId, ?string $userEmail): array
{
    $organizationScope = in_array($roleName, ['Admin', 'HR Head', 'Regional Director'], true);
    $auditEvents = fetchRecentAuditEvents($conn, $userId, $organizationScope, 8);
    $requestEvents = fetchRecentRequestEvents($conn, $organizationScope ? null : $userEmail, 8);
    $items = array_merge($requestEvents, $auditEvents);

    usort(
        $items,
        static function (array $left, array $right): int {
            return strcmp((string) ($right['timestamp'] ?? ''), (string) ($left['timestamp'] ?? ''));
        }
    );

    return array_slice($items, 0, 10);
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        respond(405, [
            'message' => 'Method not allowed.',
        ]);
    }

    $userId = filter_var($_GET['user_id'] ?? null, FILTER_VALIDATE_INT);
    $userEmail = trim((string) ($_GET['email'] ?? ''));
    $roleName = trim((string) ($_GET['role'] ?? ''));

    $organizationAnalytics = fetchRequestAnalytics($conn);
    $personalAnalytics = $userEmail !== '' ? fetchRequestAnalytics($conn, $userEmail) : [
        'metrics' => [
            'approvalRate' => 0,
            'approvedCount' => 0,
            'approvedThisMonth' => 0,
            'cancelledCount' => 0,
            'pendingCount' => 0,
            'rejectedCount' => 0,
            'requestsThisMonth' => 0,
            'totalRequests' => 0,
        ],
        'moduleBreakdown' => [],
        'statusBreakdown' => formatStatusBreakdown([
            1 => 0,
            2 => 0,
            3 => 0,
            4 => 0,
        ]),
    ];

    $profile = $userEmail !== '' ? fetchEmployeeProfileByEmail($conn, $userEmail) : null;
    $divisionEmployeeCount = fetchDivisionEmployeeCount(
        $conn,
        $profile !== null ? (int) ($profile['divisionId'] ?? 0) : null
    );

    if ($profile !== null) {
        $profile['divisionEmployeeCount'] = $divisionEmployeeCount;
    }

    respond(200, [
        'activityFeed' => buildActivityFeed(
            $conn,
            $roleName,
            $userId === false ? null : (int) $userId,
            $userEmail !== '' ? $userEmail : null
        ),
        'generatedAt' => (new DateTimeImmutable('now'))->format(DATE_ATOM),
        'organization' => [
            'metrics' => buildOrganizationMetrics($conn, $organizationAnalytics),
            'moduleBreakdown' => $organizationAnalytics['moduleBreakdown'],
            'recentRequests' => fetchRecentRequests($conn, null, 6),
            'statusBreakdown' => $organizationAnalytics['statusBreakdown'],
        ],
        'personal' => [
            'divisionEmployeeCount' => $divisionEmployeeCount,
            'leaveBalances' => $userEmail !== '' ? fetchLeaveBalanceSummaryByEmail($conn, $userEmail) : [],
            'metrics' => $personalAnalytics['metrics'],
            'moduleBreakdown' => $personalAnalytics['moduleBreakdown'],
            'recentRequests' => $userEmail !== '' ? fetchRecentRequests($conn, $userEmail, 6) : [],
            'statusBreakdown' => $personalAnalytics['statusBreakdown'],
        ],
        'profile' => $profile,
    ]);
} catch (Throwable $throwable) {
    respond(500, [
        'message' => 'Unable to load dashboard insights right now.',
    ]);
}
