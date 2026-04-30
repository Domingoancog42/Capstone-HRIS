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
require __DIR__ . '/audit-log-helper.php';
require_once __DIR__ . '/session-guard.php';

$sessionUser = requireRole(['Admin', 'HR Head', 'HR Staff', 'Chief', 'Regional Director', 'Employee']);

const IPCR_STATUS_DRAFT = 'draft';
const IPCR_STATUS_SUBMITTED = 'submitted';
const IPCR_STATUS_REVIEWED = 'reviewed';
const IPCR_STATUS_APPROVED = 'approved';
const IPCR_DEFAULT_OFFICE = 'MINES AND GEOSCIENCES BUREAU REGIONAL OFFICE NO. X';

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

function getQueryInt(string $key): ?int
{
    $rawValue = $_GET[$key] ?? null;
    $validatedValue = filter_var($rawValue, FILTER_VALIDATE_INT);

    return $validatedValue === false ? null : $validatedValue;
}

function getAuditActorOverride(array $sessionUser): array
{
    return [
        'actor_id' => (int) ($sessionUser['id'] ?? 0),
        'actor_name' => (string) ($sessionUser['username'] ?? $sessionUser['email'] ?? 'Unknown User'),
        'actor_role' => (string) ($sessionUser['role'] ?? ''),
    ];
}

function isAdminSessionUser(array $sessionUser): bool
{
    return (string) ($sessionUser['role'] ?? '') === 'Admin';
}

function getTodayInputValue(): string
{
    return (new DateTimeImmutable())->format('Y-m-d');
}

function getDefaultPeriodCovered(): string
{
    return sprintf('JANUARY TO DECEMBER %s', (new DateTimeImmutable())->format('Y'));
}

function normalizeRequiredString(array $payload, string $key, string $label, int $maxLength): string
{
    $value = trim((string) ($payload[$key] ?? ''));

    if ($value === '') {
        respond(422, [
            'message' => sprintf('%s is required.', $label),
        ]);
    }

    if (mb_strlen($value) > $maxLength) {
        respond(422, [
            'message' => sprintf('%s must not exceed %d characters.', $label, $maxLength),
        ]);
    }

    return $value;
}

function normalizeOptionalString(array $payload, string $key, int $maxLength): ?string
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

function normalizeOptionalDate(array $payload, string $key): ?string
{
    $value = trim((string) ($payload[$key] ?? ''));

    if ($value === '') {
        return null;
    }

    $date = DateTimeImmutable::createFromFormat('Y-m-d', $value);
    $errors = DateTimeImmutable::getLastErrors() ?: [
        'error_count' => 0,
        'warning_count' => 0,
    ];

    if (!$date || (($errors['warning_count'] ?? 0) > 0) || (($errors['error_count'] ?? 0) > 0)) {
        respond(422, [
            'message' => sprintf('%s must be a valid date.', str_replace('_', ' ', $key)),
        ]);
    }

    return $date->format('Y-m-d');
}

function normalizeRating(array $payload, string $key, string $label): float
{
    $rawValue = $payload[$key] ?? null;

    if ($rawValue === null || trim((string) $rawValue) === '') {
        respond(422, [
            'message' => sprintf('%s is required.', $label),
        ]);
    }

    if (!is_numeric($rawValue)) {
        respond(422, [
            'message' => sprintf('%s must be a valid number.', $label),
        ]);
    }

    $rating = (float) $rawValue;

    if ($rating < 0 || $rating > 5) {
        respond(422, [
            'message' => sprintf('%s must be between 0 and 5.', $label),
        ]);
    }

    return round($rating, 2);
}

function getAdjectivalRating(?float $rating): string
{
    if ($rating === null) {
        return 'Not Yet Rated';
    }

    if ($rating >= 4.5) {
        return 'Outstanding';
    }

    if ($rating >= 3.5) {
        return 'Very Satisfactory';
    }

    if ($rating >= 2.5) {
        return 'Satisfactory';
    }

    if ($rating >= 1.5) {
        return 'Unsatisfactory';
    }

    return 'Poor';
}

function getStatusLabel(string $status): string
{
    return ucwords(str_replace('_', ' ', $status));
}

function encodeJsonData(array $data): string
{
    return json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function decodeJsonData(?string $json, array $defaults): array
{
    if ($json === null || trim($json) === '') {
        return $defaults;
    }

    $decoded = json_decode($json, true);

    if (!is_array($decoded)) {
        return $defaults;
    }

    return array_merge($defaults, $decoded);
}

function ensureIpcrTablesExist(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `ipcr_records` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `owner_user_id` INT UNSIGNED NOT NULL,
            `owner_employee_id` INT UNSIGNED DEFAULT NULL,
            `status` VARCHAR(30) NOT NULL DEFAULT 'draft',
            `record_data` LONGTEXT NOT NULL,
            `submitted_at` DATETIME DEFAULT NULL,
            `reviewed_at` DATETIME DEFAULT NULL,
            `approved_at` DATETIME DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_ipcr_records_owner_user_id` (`owner_user_id`),
            KEY `idx_ipcr_records_owner_employee_id` (`owner_employee_id`),
            KEY `idx_ipcr_records_status` (`status`),
            CONSTRAINT `fk_ipcr_records_owner_user_id` FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE,
            CONSTRAINT `fk_ipcr_records_owner_employee_id` FOREIGN KEY (`owner_employee_id`) REFERENCES `employees` (`id`)
                ON UPDATE CASCADE
                ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `ipcr_items` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `ipcr_record_id` INT UNSIGNED NOT NULL,
            `sort_order` INT UNSIGNED NOT NULL DEFAULT 1,
            `item_data` LONGTEXT NOT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_ipcr_items_record_id` (`ipcr_record_id`),
            KEY `idx_ipcr_items_sort_order` (`sort_order`),
            CONSTRAINT `fk_ipcr_items_record_id` FOREIGN KEY (`ipcr_record_id`) REFERENCES `ipcr_records` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function fetchEmployeeProfileByEmail(PDO $conn, string $email): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            COALESCE(`divisions`.`name`, '') AS `division`,
            COALESCE(`designations`.`name`, '') AS `designation`
         FROM `employees`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `employees`.`email` = :email
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
    ]);

    $employee = $statement->fetch();

    return $employee ?: null;
}

function getProfileName(array $sessionUser, ?array $currentProfile): string
{
    $profileName = trim((string) ($currentProfile['full_name'] ?? ''));

    if ($profileName !== '') {
        return $profileName;
    }

    return trim((string) ($sessionUser['username'] ?? $sessionUser['email'] ?? ''));
}

function getProfileTitle(array $sessionUser, ?array $currentProfile): string
{
    $designation = trim((string) ($currentProfile['designation'] ?? ''));

    if ($designation !== '') {
        return $designation;
    }

    return trim((string) ($sessionUser['role'] ?? 'Employee'));
}

function getDefaultRecordData(array $sessionUser, ?array $currentProfile): array
{
    $employeeName = getProfileName($sessionUser, $currentProfile);
    $employeeTitle = getProfileTitle($sessionUser, $currentProfile);
    $division = trim((string) ($currentProfile['division'] ?? ''));

    return [
        'approved_by_name' => '',
        'approved_by_title' => '',
        'approved_date' => '',
        'assessed_by_name' => '',
        'assessed_by_title' => '',
        'assessed_date' => '',
        'comments_and_recommendations' => '',
        'discussed_with_date' => '',
        'discussed_with_name' => $employeeName,
        'discussed_with_title' => $employeeTitle,
        'division' => $division !== '' ? $division : 'Unassigned Division',
        'employee_name' => $employeeName,
        'employee_position' => $employeeTitle,
        'final_rating_by_date' => '',
        'final_rating_by_name' => '',
        'final_rating_by_title' => '',
        'office' => IPCR_DEFAULT_OFFICE,
        'period_covered' => getDefaultPeriodCovered(),
        'ratee_date' => getTodayInputValue(),
        'reviewed_by_name' => '',
        'reviewed_by_title' => '',
        'reviewed_date' => '',
    ];
}

function validateRecordPayload(array $payload, array $sessionUser, ?array $currentProfile): array
{
    $defaults = getDefaultRecordData($sessionUser, $currentProfile);

    return [
        'approved_by_name' => normalizeOptionalString($payload, 'approved_by_name', 150) ?? '',
        'approved_by_title' => normalizeOptionalString($payload, 'approved_by_title', 150) ?? '',
        'approved_date' => normalizeOptionalDate($payload, 'approved_date') ?? '',
        'assessed_by_name' => normalizeOptionalString($payload, 'assessed_by_name', 150) ?? '',
        'assessed_by_title' => normalizeOptionalString($payload, 'assessed_by_title', 150) ?? '',
        'assessed_date' => normalizeOptionalDate($payload, 'assessed_date') ?? '',
        'comments_and_recommendations' => normalizeOptionalString(
            $payload,
            'comments_and_recommendations',
            8000
        ) ?? '',
        'discussed_with_date' => normalizeOptionalDate($payload, 'discussed_with_date') ?? '',
        'discussed_with_name' => normalizeOptionalString($payload, 'discussed_with_name', 150)
            ?? $defaults['discussed_with_name'],
        'discussed_with_title' => normalizeOptionalString($payload, 'discussed_with_title', 150)
            ?? $defaults['discussed_with_title'],
        'division' => normalizeOptionalString($payload, 'division', 150) ?? $defaults['division'],
        'employee_name' => normalizeOptionalString($payload, 'employee_name', 150) ?? $defaults['employee_name'],
        'employee_position' => normalizeOptionalString($payload, 'employee_position', 150)
            ?? $defaults['employee_position'],
        'final_rating_by_date' => normalizeOptionalDate($payload, 'final_rating_by_date') ?? '',
        'final_rating_by_name' => normalizeOptionalString($payload, 'final_rating_by_name', 150) ?? '',
        'final_rating_by_title' => normalizeOptionalString($payload, 'final_rating_by_title', 150) ?? '',
        'office' => normalizeOptionalString($payload, 'office', 255) ?? $defaults['office'],
        'period_covered' => normalizeOptionalString($payload, 'period_covered', 150)
            ?? $defaults['period_covered'],
        'ratee_date' => normalizeOptionalDate($payload, 'ratee_date') ?? $defaults['ratee_date'],
        'reviewed_by_name' => normalizeOptionalString($payload, 'reviewed_by_name', 150) ?? '',
        'reviewed_by_title' => normalizeOptionalString($payload, 'reviewed_by_title', 150) ?? '',
        'reviewed_date' => normalizeOptionalDate($payload, 'reviewed_date') ?? '',
    ];
}

function validateItemPayload(array $payload): array
{
    return [
        'accomplishment' => normalizeOptionalString($payload, 'accomplishment', 5000) ?? '',
        'e2' => normalizeRating($payload, 'e2', 'E2'),
        'group_label' => normalizeOptionalString($payload, 'group_label', 255) ?? '',
        'output' => normalizeRequiredString($payload, 'output', 'Output', 5000),
        'program_title' => normalizeOptionalString($payload, 'program_title', 255) ?? '',
        'q1' => normalizeRating($payload, 'q1', 'Q1'),
        'remarks' => normalizeOptionalString($payload, 'remarks', 5000) ?? '',
        'section_title' => normalizeOptionalString($payload, 'section_title', 255) ?? '',
        'success_indicator' => normalizeRequiredString(
            $payload,
            'success_indicator',
            'Success indicator',
            5000
        ),
        't3' => normalizeRating($payload, 't3', 'T3'),
    ];
}

function getDefaultItemData(): array
{
    return [
        'accomplishment' => '',
        'e2' => '',
        'group_label' => '',
        'output' => '',
        'program_title' => '',
        'q1' => '',
        'remarks' => '',
        'section_title' => '',
        'success_indicator' => '',
        't3' => '',
    ];
}

function calculateRowAverage(array $item): ?float
{
    $requiredKeys = ['q1', 'e2', 't3'];

    foreach ($requiredKeys as $key) {
        if (!isset($item[$key]) || $item[$key] === null || $item[$key] === '') {
            return null;
        }
    }

    return round((
        (float) $item['q1']
        + (float) $item['e2']
        + (float) $item['t3']
    ) / 3, 2);
}

function fetchIpcrRecordRowById(PDO $conn, int $recordId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `ipcr_records`.`id`,
            `ipcr_records`.`owner_user_id`,
            `ipcr_records`.`owner_employee_id`,
            `ipcr_records`.`status`,
            `ipcr_records`.`record_data`,
            `ipcr_records`.`submitted_at`,
            `ipcr_records`.`reviewed_at`,
            `ipcr_records`.`approved_at`,
            `ipcr_records`.`created_at`,
            `ipcr_records`.`updated_at`,
            COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`, '') AS `owner_name`,
            COALESCE(`users`.`email`, '') AS `owner_email`,
            TRIM(CONCAT(
                COALESCE(`employees`.`first_name`, ''),
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                COALESCE(`employees`.`last_name`, '')
            )) AS `owner_full_name`,
            COALESCE(`divisions`.`name`, '') AS `owner_division`,
            COALESCE(`designations`.`name`, '') AS `owner_designation`
         FROM `ipcr_records`
         LEFT JOIN `users` ON `users`.`id` = `ipcr_records`.`owner_user_id`
         LEFT JOIN `employees` ON `employees`.`id` = `ipcr_records`.`owner_employee_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `ipcr_records`.`id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $recordId,
    ]);

    $record = $statement->fetch();

    return $record ?: null;
}

function fetchIpcrItemRowsByRecordId(PDO $conn, int $recordId): array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `ipcr_record_id`,
            `sort_order`,
            `item_data`,
            `created_at`,
            `updated_at`
         FROM `ipcr_items`
         WHERE `ipcr_record_id` = :record_id
         ORDER BY `sort_order` ASC, `id` ASC"
    );
    $statement->execute([
        'record_id' => $recordId,
    ]);

    $items = $statement->fetchAll() ?: [];

    return array_map(static function (array $itemRow): array {
        $itemData = decodeJsonData((string) ($itemRow['item_data'] ?? ''), getDefaultItemData());
        $rowAverage = calculateRowAverage($itemData);

        return [
            'accomplishment' => (string) ($itemData['accomplishment'] ?? ''),
            'adjectival_rating' => getAdjectivalRating($rowAverage),
            'created_at' => $itemRow['created_at'],
            'e2' => is_numeric($itemData['e2'] ?? null) ? (float) $itemData['e2'] : null,
            'group_label' => (string) ($itemData['group_label'] ?? ''),
            'id' => (int) $itemRow['id'],
            'ipcr_record_id' => (int) $itemRow['ipcr_record_id'],
            'output' => (string) ($itemData['output'] ?? ''),
            'program_title' => (string) ($itemData['program_title'] ?? ''),
            'q1' => is_numeric($itemData['q1'] ?? null) ? (float) $itemData['q1'] : null,
            'remarks' => (string) ($itemData['remarks'] ?? ''),
            'row_average' => $rowAverage,
            'section_title' => (string) ($itemData['section_title'] ?? ''),
            'sort_order' => (int) $itemRow['sort_order'],
            'success_indicator' => (string) ($itemData['success_indicator'] ?? ''),
            't3' => is_numeric($itemData['t3'] ?? null) ? (float) $itemData['t3'] : null,
            'updated_at' => $itemRow['updated_at'],
        ];
    }, $items);
}

function fetchIpcrItemRowById(PDO $conn, int $itemId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `ipcr_record_id`,
            `sort_order`,
            `item_data`,
            `created_at`,
            `updated_at`
         FROM `ipcr_items`
         WHERE `id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $itemId,
    ]);

    $item = $statement->fetch();

    return $item ?: null;
}

function getRecordPermissions(array $recordRow, array $sessionUser): array
{
    $isAdmin = isAdminSessionUser($sessionUser);
    $isOwner = (int) $recordRow['owner_user_id'] === (int) ($sessionUser['id'] ?? 0);
    $status = (string) ($recordRow['status'] ?? IPCR_STATUS_DRAFT);
    $canManageDraft = $status === IPCR_STATUS_DRAFT && ($isOwner || $isAdmin);
    $canReviewDraft = $isAdmin && in_array($status, [IPCR_STATUS_DRAFT, IPCR_STATUS_SUBMITTED], true);

    return [
        'can_approve' => $isAdmin && $status === IPCR_STATUS_REVIEWED,
        'can_delete' => $canManageDraft,
        'can_edit' => $canManageDraft,
        'can_review' => $canReviewDraft,
        'can_submit' => $canManageDraft,
        'is_owner' => $isOwner,
    ];
}

function canViewRecord(array $recordRow, array $sessionUser): bool
{
    return isAdminSessionUser($sessionUser)
        || (int) $recordRow['owner_user_id'] === (int) ($sessionUser['id'] ?? 0);
}

function buildMetrics(array $items): array
{
    $ratedRows = array_values(array_filter($items, static function (array $item): bool {
        return $item['row_average'] !== null;
    }));
    $finalAverage = null;

    if ($ratedRows !== []) {
        $finalAverage = round(array_sum(array_column($ratedRows, 'row_average')) / count($ratedRows), 2);
    }

    return [
        'adjectival_rating' => getAdjectivalRating($finalAverage),
        'final_average_rating' => $finalAverage,
        'item_count' => count($items),
        'rated_item_count' => count($ratedRows),
    ];
}

function buildRecordResponse(array $recordRow, array $sessionUser, PDO $conn): array
{
    $recordData = decodeJsonData((string) ($recordRow['record_data'] ?? ''), getDefaultRecordData($sessionUser, null));
    $items = fetchIpcrItemRowsByRecordId($conn, (int) $recordRow['id']);
    $metrics = buildMetrics($items);

    return [
        'approved_at' => $recordRow['approved_at'],
        'comments_and_recommendations' => (string) ($recordData['comments_and_recommendations'] ?? ''),
        'created_at' => $recordRow['created_at'],
        'division' => (string) ($recordData['division'] ?? ''),
        'employee_name' => (string) ($recordData['employee_name'] ?? ''),
        'employee_position' => (string) ($recordData['employee_position'] ?? ''),
        'id' => (int) $recordRow['id'],
        'items' => $items,
        'metrics' => $metrics,
        'office' => (string) ($recordData['office'] ?? IPCR_DEFAULT_OFFICE),
        'owner' => [
            'designation' => (string) ($recordRow['owner_designation'] ?? ''),
            'division' => (string) ($recordRow['owner_division'] ?? ''),
            'email' => (string) ($recordRow['owner_email'] ?? ''),
            'full_name' => trim((string) ($recordRow['owner_full_name'] ?? '')),
            'name' => (string) ($recordRow['owner_name'] ?? ''),
            'user_id' => (int) $recordRow['owner_user_id'],
        ],
        'period_covered' => (string) ($recordData['period_covered'] ?? ''),
        'permissions' => getRecordPermissions($recordRow, $sessionUser),
        'ratee_date' => (string) ($recordData['ratee_date'] ?? ''),
        'reviewed_at' => $recordRow['reviewed_at'],
        'signatories' => [
            'approved_by' => [
                'date' => (string) ($recordData['approved_date'] ?? ''),
                'name' => (string) ($recordData['approved_by_name'] ?? ''),
                'title' => (string) ($recordData['approved_by_title'] ?? ''),
            ],
            'assessed_by' => [
                'date' => (string) ($recordData['assessed_date'] ?? ''),
                'name' => (string) ($recordData['assessed_by_name'] ?? ''),
                'title' => (string) ($recordData['assessed_by_title'] ?? ''),
            ],
            'discussed_with' => [
                'date' => (string) ($recordData['discussed_with_date'] ?? ''),
                'name' => (string) ($recordData['discussed_with_name'] ?? ''),
                'title' => (string) ($recordData['discussed_with_title'] ?? ''),
            ],
            'final_rating_by' => [
                'date' => (string) ($recordData['final_rating_by_date'] ?? ''),
                'name' => (string) ($recordData['final_rating_by_name'] ?? ''),
                'title' => (string) ($recordData['final_rating_by_title'] ?? ''),
            ],
            'reviewed_by' => [
                'date' => (string) ($recordData['reviewed_date'] ?? ''),
                'name' => (string) ($recordData['reviewed_by_name'] ?? ''),
                'title' => (string) ($recordData['reviewed_by_title'] ?? ''),
            ],
        ],
        'status' => $recordRow['status'],
        'status_label' => getStatusLabel((string) $recordRow['status']),
        'submitted_at' => $recordRow['submitted_at'],
        'updated_at' => $recordRow['updated_at'],
    ];
}

function fetchAccessibleRecords(PDO $conn, array $sessionUser): array
{
    $query = "SELECT
            `ipcr_records`.`id`,
            `ipcr_records`.`owner_user_id`,
            `ipcr_records`.`owner_employee_id`,
            `ipcr_records`.`status`,
            `ipcr_records`.`record_data`,
            `ipcr_records`.`submitted_at`,
            `ipcr_records`.`reviewed_at`,
            `ipcr_records`.`approved_at`,
            `ipcr_records`.`created_at`,
            `ipcr_records`.`updated_at`,
            COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`, '') AS `owner_name`,
            COALESCE(`users`.`email`, '') AS `owner_email`,
            TRIM(CONCAT(
                COALESCE(`employees`.`first_name`, ''),
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                COALESCE(`employees`.`last_name`, '')
            )) AS `owner_full_name`,
            COALESCE(`divisions`.`name`, '') AS `owner_division`,
            COALESCE(`designations`.`name`, '') AS `owner_designation`
         FROM `ipcr_records`
         LEFT JOIN `users` ON `users`.`id` = `ipcr_records`.`owner_user_id`
         LEFT JOIN `employees` ON `employees`.`id` = `ipcr_records`.`owner_employee_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`";
    $params = [];

    if (!isAdminSessionUser($sessionUser)) {
        $query .= ' WHERE `ipcr_records`.`owner_user_id` = :owner_user_id';
        $params['owner_user_id'] = (int) ($sessionUser['id'] ?? 0);
    }

    $query .= ' ORDER BY `ipcr_records`.`created_at` DESC, `ipcr_records`.`id` DESC';
    $statement = $conn->prepare($query);
    $statement->execute($params);
    $records = $statement->fetchAll() ?: [];

    return array_map(static function (array $recordRow) use ($conn, $sessionUser): array {
        return buildRecordResponse($recordRow, $sessionUser, $conn);
    }, $records);
}

function requireAccessibleRecord(PDO $conn, array $sessionUser, int $recordId): array
{
    $recordRow = fetchIpcrRecordRowById($conn, $recordId);

    if ($recordRow === null) {
        respond(404, [
            'message' => 'The selected IPCR record was not found.',
        ]);
    }

    if (!canViewRecord($recordRow, $sessionUser)) {
        respond(403, [
            'message' => 'You do not have access to this IPCR record.',
        ]);
    }

    return $recordRow;
}

function requireDraftRecord(PDO $conn, array $sessionUser, int $recordId): array
{
    $recordRow = requireAccessibleRecord($conn, $sessionUser, $recordId);
    $permissions = getRecordPermissions($recordRow, $sessionUser);

    if (!$permissions['can_edit']) {
        respond(422, [
            'message' => 'Only draft IPCR records can be edited.',
        ]);
    }

    return $recordRow;
}

function requireActionPermission(bool $isAllowed, string $message): void
{
    if (!$isAllowed) {
        respond(403, [
            'message' => $message,
        ]);
    }
}

function getNextSortOrder(PDO $conn, int $recordId): int
{
    $statement = $conn->prepare(
        'SELECT COALESCE(MAX(`sort_order`), 0) + 1 FROM `ipcr_items` WHERE `ipcr_record_id` = :record_id'
    );
    $statement->execute([
        'record_id' => $recordId,
    ]);

    return (int) $statement->fetchColumn();
}

function getItemCountForRecord(PDO $conn, int $recordId): int
{
    $statement = $conn->prepare(
        'SELECT COUNT(*) FROM `ipcr_items` WHERE `ipcr_record_id` = :record_id'
    );
    $statement->execute([
        'record_id' => $recordId,
    ]);

    return (int) $statement->fetchColumn();
}

try {
    ensureIpcrTablesExist($conn);
    $currentProfile = fetchEmployeeProfileByEmail($conn, (string) ($sessionUser['email'] ?? ''));

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'current_profile' => $currentProfile,
                'records' => fetchAccessibleRecords($conn, $sessionUser),
                'status_flow' => [
                    IPCR_STATUS_DRAFT,
                    IPCR_STATUS_SUBMITTED,
                    IPCR_STATUS_REVIEWED,
                    IPCR_STATUS_APPROVED,
                ],
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $mode = trim((string) ($payload['mode'] ?? ''));

            if ($mode === 'record') {
                $recordPayload = validateRecordPayload($payload, $sessionUser, $currentProfile);
                $statement = $conn->prepare(
                    'INSERT INTO `ipcr_records` (
                        `owner_user_id`,
                        `owner_employee_id`,
                        `status`,
                        `record_data`
                    ) VALUES (
                        :owner_user_id,
                        :owner_employee_id,
                        :status,
                        :record_data
                    )'
                );
                $statement->execute([
                    'owner_employee_id' => $currentProfile['id'] ?? null,
                    'owner_user_id' => (int) ($sessionUser['id'] ?? 0),
                    'record_data' => encodeJsonData($recordPayload),
                    'status' => IPCR_STATUS_DRAFT,
                ]);

                $recordId = (int) $conn->lastInsertId();
                $recordRow = requireAccessibleRecord($conn, $sessionUser, $recordId);

                writeAuditLog(
                    $conn,
                    'performance',
                    'ipcr.record.created',
                    'An IPCR record was created.',
                    'ipcr_record',
                    $recordId,
                    [
                        'employee_name' => $recordPayload['employee_name'],
                        'period_covered' => $recordPayload['period_covered'],
                        'status' => IPCR_STATUS_DRAFT,
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(201, [
                    'message' => 'IPCR record created successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($mode === 'item') {
                $recordId = filter_var($payload['record_id'] ?? null, FILTER_VALIDATE_INT);

                if ($recordId === false || $recordId === null) {
                    respond(422, [
                        'message' => 'A valid IPCR record is required.',
                    ]);
                }

                $recordRow = requireDraftRecord($conn, $sessionUser, (int) $recordId);
                $itemPayload = validateItemPayload($payload);
                $statement = $conn->prepare(
                    'INSERT INTO `ipcr_items` (
                        `ipcr_record_id`,
                        `sort_order`,
                        `item_data`
                    ) VALUES (
                        :ipcr_record_id,
                        :sort_order,
                        :item_data
                    )'
                );
                $statement->execute([
                    'ipcr_record_id' => (int) $recordId,
                    'item_data' => encodeJsonData($itemPayload),
                    'sort_order' => getNextSortOrder($conn, (int) $recordId),
                ]);

                $itemId = (int) $conn->lastInsertId();

                writeAuditLog(
                    $conn,
                    'performance',
                    'ipcr.item.created',
                    'An IPCR line item was created.',
                    'ipcr_item',
                    $itemId,
                    [
                        'ipcr_record_id' => (int) $recordId,
                        'output' => $itemPayload['output'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(201, [
                    'message' => 'IPCR item added successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            respond(422, [
                'message' => 'A valid IPCR create mode is required.',
            ]);
            break;

        case 'PUT':
            $payload = parseJsonPayload();
            $mode = trim((string) ($payload['mode'] ?? ''));

            if ($mode === 'record') {
                $recordId = filter_var($payload['record_id'] ?? null, FILTER_VALIDATE_INT);

                if ($recordId === false || $recordId === null) {
                    respond(422, [
                        'message' => 'A valid IPCR record is required.',
                    ]);
                }

                requireDraftRecord($conn, $sessionUser, (int) $recordId);
                $recordPayload = validateRecordPayload($payload, $sessionUser, $currentProfile);
                $statement = $conn->prepare(
                    'UPDATE `ipcr_records`
                     SET `record_data` = :record_data
                     WHERE `id` = :id'
                );
                $statement->execute([
                    'id' => (int) $recordId,
                    'record_data' => encodeJsonData($recordPayload),
                ]);

                $recordRow = requireAccessibleRecord($conn, $sessionUser, (int) $recordId);

                writeAuditLog(
                    $conn,
                    'performance',
                    'ipcr.record.updated',
                    'An IPCR record was updated.',
                    'ipcr_record',
                    (int) $recordId,
                    [
                        'employee_name' => $recordPayload['employee_name'],
                        'period_covered' => $recordPayload['period_covered'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'IPCR record updated successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($mode === 'item') {
                $itemId = filter_var($payload['item_id'] ?? null, FILTER_VALIDATE_INT);

                if ($itemId === false || $itemId === null) {
                    respond(422, [
                        'message' => 'A valid IPCR item is required.',
                    ]);
                }

                $existingItem = fetchIpcrItemRowById($conn, (int) $itemId);

                if ($existingItem === null) {
                    respond(404, [
                        'message' => 'The selected IPCR item was not found.',
                    ]);
                }

                $recordRow = requireDraftRecord($conn, $sessionUser, (int) $existingItem['ipcr_record_id']);
                $itemPayload = validateItemPayload($payload);
                $statement = $conn->prepare(
                    'UPDATE `ipcr_items`
                     SET `item_data` = :item_data
                     WHERE `id` = :id'
                );
                $statement->execute([
                    'id' => (int) $itemId,
                    'item_data' => encodeJsonData($itemPayload),
                ]);

                writeAuditLog(
                    $conn,
                    'performance',
                    'ipcr.item.updated',
                    'An IPCR line item was updated.',
                    'ipcr_item',
                    (int) $itemId,
                    [
                        'ipcr_record_id' => (int) $existingItem['ipcr_record_id'],
                        'output' => $itemPayload['output'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'IPCR item updated successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($mode === 'status') {
                $recordId = filter_var($payload['record_id'] ?? null, FILTER_VALIDATE_INT);
                $status = trim((string) ($payload['status'] ?? ''));

                if ($recordId === false || $recordId === null) {
                    respond(422, [
                        'message' => 'A valid IPCR record is required.',
                    ]);
                }

                $recordRow = requireAccessibleRecord($conn, $sessionUser, (int) $recordId);
                $permissions = getRecordPermissions($recordRow, $sessionUser);
                $recordData = decodeJsonData(
                    (string) ($recordRow['record_data'] ?? ''),
                    getDefaultRecordData($sessionUser, $currentProfile)
                );
                $nextStatus = '';
                $fieldUpdates = [];
                $auditAction = '';
                $auditSummary = '';

                if ($status === IPCR_STATUS_SUBMITTED) {
                    requireActionPermission(
                        $permissions['can_submit'],
                        'This IPCR record can no longer be submitted.'
                    );

                    if (getItemCountForRecord($conn, (int) $recordId) < 1) {
                        respond(422, [
                            'message' => 'Add at least one IPCR item before submitting the record.',
                        ]);
                    }

                    $nextStatus = IPCR_STATUS_SUBMITTED;
                    $fieldUpdates = [
                        'submitted_at' => (new DateTimeImmutable())->format('Y-m-d H:i:s'),
                    ];
                    $auditAction = 'ipcr.record.submitted';
                    $auditSummary = 'An IPCR record was submitted.';
                } elseif ($status === IPCR_STATUS_REVIEWED) {
                    requireActionPermission(
                        $permissions['can_review'],
                        'Only an admin can review a draft or submitted IPCR record.'
                    );

                    if (getItemCountForRecord($conn, (int) $recordId) < 1) {
                        respond(422, [
                            'message' => 'Add at least one IPCR item before reviewing the record.',
                        ]);
                    }

                    $recordData['reviewed_by_name'] = getProfileName($sessionUser, $currentProfile);
                    $recordData['reviewed_by_title'] = getProfileTitle($sessionUser, $currentProfile);
                    $recordData['reviewed_date'] = getTodayInputValue();
                    $nextStatus = IPCR_STATUS_REVIEWED;
                    $fieldUpdates = [
                        'reviewed_at' => (new DateTimeImmutable())->format('Y-m-d H:i:s'),
                    ];
                    $auditAction = 'ipcr.record.reviewed';
                    $auditSummary = 'An IPCR record was reviewed.';
                } elseif ($status === IPCR_STATUS_APPROVED) {
                    requireActionPermission(
                        $permissions['can_approve'],
                        'Only a reviewed IPCR record can be approved by an admin.'
                    );

                    $recordData['approved_by_name'] = getProfileName($sessionUser, $currentProfile);
                    $recordData['approved_by_title'] = getProfileTitle($sessionUser, $currentProfile);
                    $recordData['approved_date'] = getTodayInputValue();
                    $nextStatus = IPCR_STATUS_APPROVED;
                    $fieldUpdates = [
                        'approved_at' => (new DateTimeImmutable())->format('Y-m-d H:i:s'),
                    ];
                    $auditAction = 'ipcr.record.approved';
                    $auditSummary = 'An IPCR record was approved.';
                } else {
                    respond(422, [
                        'message' => 'A valid IPCR status action is required.',
                    ]);
                }

                $query = 'UPDATE `ipcr_records` SET `status` = :status, `record_data` = :record_data';
                $params = [
                    'id' => (int) $recordId,
                    'record_data' => encodeJsonData($recordData),
                    'status' => $nextStatus,
                ];

                foreach ($fieldUpdates as $field => $value) {
                    $query .= sprintf(', `%s` = :%s', $field, $field);
                    $params[$field] = $value;
                }

                $query .= ' WHERE `id` = :id';
                $statement = $conn->prepare($query);
                $statement->execute($params);

                $recordRow = requireAccessibleRecord($conn, $sessionUser, (int) $recordId);

                writeAuditLog(
                    $conn,
                    'performance',
                    $auditAction,
                    $auditSummary,
                    'ipcr_record',
                    (int) $recordId,
                    [
                        'status' => $nextStatus,
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'IPCR status updated successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            respond(422, [
                'message' => 'A valid IPCR update mode is required.',
            ]);
            break;

        case 'DELETE':
            $recordId = getQueryInt('record_id');
            $itemId = getQueryInt('item_id');

            if ($itemId !== null) {
                $existingItem = fetchIpcrItemRowById($conn, $itemId);

                if ($existingItem === null) {
                    respond(404, [
                        'message' => 'The selected IPCR item was not found.',
                    ]);
                }

                $recordRow = requireDraftRecord($conn, $sessionUser, (int) $existingItem['ipcr_record_id']);
                $statement = $conn->prepare('DELETE FROM `ipcr_items` WHERE `id` = :id');
                $statement->execute([
                    'id' => $itemId,
                ]);

                writeAuditLog(
                    $conn,
                    'performance',
                    'ipcr.item.deleted',
                    'An IPCR line item was deleted.',
                    'ipcr_item',
                    $itemId,
                    [
                        'ipcr_record_id' => (int) $existingItem['ipcr_record_id'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'IPCR item deleted successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($recordId !== null) {
                $recordRow = requireDraftRecord($conn, $sessionUser, $recordId);
                $permissions = getRecordPermissions($recordRow, $sessionUser);
                requireActionPermission(
                    $permissions['can_delete'],
                    'Only draft IPCR records can be deleted.'
                );
                $recordData = decodeJsonData(
                    (string) ($recordRow['record_data'] ?? ''),
                    getDefaultRecordData($sessionUser, $currentProfile)
                );
                $statement = $conn->prepare('DELETE FROM `ipcr_records` WHERE `id` = :id');
                $statement->execute([
                    'id' => $recordId,
                ]);

                writeAuditLog(
                    $conn,
                    'performance',
                    'ipcr.record.deleted',
                    'An IPCR record was deleted.',
                    'ipcr_record',
                    $recordId,
                    [
                        'employee_name' => $recordData['employee_name'],
                        'period_covered' => $recordData['period_covered'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'IPCR record deleted successfully.',
                ]);
            }

            respond(422, [
                'message' => 'A valid IPCR record or item id is required.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $throwable) {
    respond(500, [
        'message' => 'Unable to process IPCR data right now.',
    ]);
}
