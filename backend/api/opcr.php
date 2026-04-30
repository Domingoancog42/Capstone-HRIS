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

$sessionUser = requireRole(['Admin', 'HR Head', 'Chief', 'Regional Director']);

const OPCR_STATUS_DRAFT = 'draft';
const OPCR_STATUS_SUBMITTED = 'submitted';
const OPCR_STATUS_REVIEWED = 'reviewed';
const OPCR_STATUS_APPROVED = 'approved';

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

function normalizeFiscalYear(array $payload): int
{
    $fiscalYear = filter_var($payload['fiscal_year'] ?? null, FILTER_VALIDATE_INT);

    if ($fiscalYear === false || $fiscalYear === null || $fiscalYear < 2000 || $fiscalYear > 2100) {
        respond(422, [
            'message' => 'A valid fiscal year is required.',
        ]);
    }

    return (int) $fiscalYear;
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

function normalizeOptionalBudget(array $payload, string $key, string $label): ?float
{
    $rawValue = trim((string) ($payload[$key] ?? ''));

    if ($rawValue === '') {
        return null;
    }

    if (!is_numeric($rawValue)) {
        respond(422, [
            'message' => sprintf('%s must be a valid number.', $label),
        ]);
    }

    $budget = (float) $rawValue;

    if ($budget < 0) {
        respond(422, [
            'message' => sprintf('%s must not be negative.', $label),
        ]);
    }

    return round($budget, 2);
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

function calculateRowAverage(array $item): ?float
{
    $requiredKeys = ['q1', 'q2', 'q3', 'q4'];

    foreach ($requiredKeys as $key) {
        if (!isset($item[$key]) || $item[$key] === null || $item[$key] === '') {
            return null;
        }
    }

    return round((
        (float) $item['q1']
        + (float) $item['q2']
        + (float) $item['q3']
        + (float) $item['q4']
    ) / 4, 2);
}

function ensureOpcrTablesExist(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `opcr_records` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `owner_user_id` INT UNSIGNED NOT NULL,
            `owner_employee_id` INT UNSIGNED DEFAULT NULL,
            `office_name` VARCHAR(255) NOT NULL,
            `fiscal_year` SMALLINT UNSIGNED NOT NULL,
            `period_label` VARCHAR(150) NOT NULL,
            `status` VARCHAR(30) NOT NULL DEFAULT 'draft',
            `prepared_by_name` VARCHAR(150) DEFAULT NULL,
            `prepared_by_title` VARCHAR(150) DEFAULT NULL,
            `reviewed_by_name` VARCHAR(150) DEFAULT NULL,
            `reviewed_by_title` VARCHAR(150) DEFAULT NULL,
            `approved_by_name` VARCHAR(150) DEFAULT NULL,
            `approved_by_title` VARCHAR(150) DEFAULT NULL,
            `submitted_at` DATETIME DEFAULT NULL,
            `reviewed_at` DATETIME DEFAULT NULL,
            `approved_at` DATETIME DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_opcr_records_owner_user_id` (`owner_user_id`),
            KEY `idx_opcr_records_owner_employee_id` (`owner_employee_id`),
            KEY `idx_opcr_records_status` (`status`),
            KEY `idx_opcr_records_fiscal_year` (`fiscal_year`),
            CONSTRAINT `fk_opcr_records_owner_user_id` FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE,
            CONSTRAINT `fk_opcr_records_owner_employee_id` FOREIGN KEY (`owner_employee_id`) REFERENCES `employees` (`id`)
                ON UPDATE CASCADE
                ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `opcr_items` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `opcr_record_id` INT UNSIGNED NOT NULL,
            `sort_order` INT UNSIGNED NOT NULL DEFAULT 1,
            `program_title` VARCHAR(255) NOT NULL,
            `success_indicator` TEXT NOT NULL,
            `target_label` VARCHAR(255) NOT NULL,
            `allotted_budget` DECIMAL(12,2) DEFAULT NULL,
            `actual_accomplishment` TEXT NOT NULL,
            `accountable_person` VARCHAR(255) NOT NULL,
            `q1` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
            `q2` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
            `q3` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
            `q4` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
            `remarks` TEXT DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_opcr_items_record_id` (`opcr_record_id`),
            KEY `idx_opcr_items_sort_order` (`sort_order`),
            CONSTRAINT `fk_opcr_items_record_id` FOREIGN KEY (`opcr_record_id`) REFERENCES `opcr_records` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $statement = $conn->query("SHOW COLUMNS FROM `opcr_items` LIKE 'allotted_budget'");

    if (!$statement->fetch()) {
        $conn->exec(
            "ALTER TABLE `opcr_items`
             ADD COLUMN `allotted_budget` DECIMAL(12,2) DEFAULT NULL AFTER `target_label`"
        );
    }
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

function getDefaultPreparedByName(array $sessionUser, ?array $currentProfile): string
{
    $profileName = trim((string) ($currentProfile['full_name'] ?? ''));

    if ($profileName !== '') {
        return $profileName;
    }

    return trim((string) ($sessionUser['username'] ?? $sessionUser['email'] ?? ''));
}

function getDefaultPreparedByTitle(array $sessionUser, ?array $currentProfile): string
{
    $designation = trim((string) ($currentProfile['designation'] ?? ''));

    if ($designation !== '') {
        return $designation;
    }

    return trim((string) ($sessionUser['role'] ?? ''));
}

function validateRecordPayload(array $payload, array $sessionUser, ?array $currentProfile): array
{
    return [
        'approved_by_name' => normalizeOptionalString($payload, 'approved_by_name', 150),
        'approved_by_title' => normalizeOptionalString($payload, 'approved_by_title', 150),
        'fiscal_year' => normalizeFiscalYear($payload),
        'office_name' => normalizeRequiredString($payload, 'office_name', 'Office name', 255),
        'period_label' => normalizeRequiredString($payload, 'period_label', 'Period label', 150),
        'prepared_by_name' => normalizeOptionalString($payload, 'prepared_by_name', 150)
            ?? getDefaultPreparedByName($sessionUser, $currentProfile),
        'prepared_by_title' => normalizeOptionalString($payload, 'prepared_by_title', 150)
            ?? getDefaultPreparedByTitle($sessionUser, $currentProfile),
        'reviewed_by_name' => normalizeOptionalString($payload, 'reviewed_by_name', 150),
        'reviewed_by_title' => normalizeOptionalString($payload, 'reviewed_by_title', 150),
    ];
}

function validateItemPayload(array $payload): array
{
    return [
        'accountable_person' => normalizeRequiredString(
            $payload,
            'accountable_person',
            'Division / accountable person',
            255
        ),
        'actual_accomplishment' => normalizeOptionalString($payload, 'actual_accomplishment', 5000) ?? '',
        'allotted_budget' => normalizeOptionalBudget(
            $payload,
            'allotted_budget',
            'Allotted budget'
        ),
        'program_title' => normalizeRequiredString($payload, 'program_title', 'Program title', 255),
        'q1' => normalizeRating($payload, 'q1', 'Q1'),
        'q2' => normalizeRating($payload, 'q2', 'Q2'),
        'q3' => normalizeRating($payload, 'q3', 'Q3'),
        'q4' => normalizeRating($payload, 'q4', 'Q4'),
        'remarks' => normalizeOptionalString($payload, 'remarks', 5000),
        'success_indicator' => normalizeRequiredString(
            $payload,
            'success_indicator',
            'Success indicator',
            5000
        ),
        'target' => normalizeRequiredString($payload, 'target', 'Target', 255),
    ];
}

function fetchOpcrRecordRowById(PDO $conn, int $recordId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `opcr_records`.`id`,
            `opcr_records`.`owner_user_id`,
            `opcr_records`.`owner_employee_id`,
            `opcr_records`.`office_name`,
            `opcr_records`.`fiscal_year`,
            `opcr_records`.`period_label`,
            `opcr_records`.`status`,
            `opcr_records`.`prepared_by_name`,
            `opcr_records`.`prepared_by_title`,
            `opcr_records`.`reviewed_by_name`,
            `opcr_records`.`reviewed_by_title`,
            `opcr_records`.`approved_by_name`,
            `opcr_records`.`approved_by_title`,
            `opcr_records`.`submitted_at`,
            `opcr_records`.`reviewed_at`,
            `opcr_records`.`approved_at`,
            `opcr_records`.`created_at`,
            `opcr_records`.`updated_at`,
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
         FROM `opcr_records`
         LEFT JOIN `users` ON `users`.`id` = `opcr_records`.`owner_user_id`
         LEFT JOIN `employees` ON `employees`.`id` = `opcr_records`.`owner_employee_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `opcr_records`.`id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $recordId,
    ]);

    $record = $statement->fetch();

    return $record ?: null;
}

function fetchOpcrItemRowsByRecordId(PDO $conn, int $recordId): array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `opcr_record_id`,
            `sort_order`,
            `program_title`,
            `success_indicator`,
            `target_label` AS `target`,
            `allotted_budget`,
            `actual_accomplishment`,
            `accountable_person`,
            `q1`,
            `q2`,
            `q3`,
            `q4`,
            `remarks`,
            `created_at`,
            `updated_at`
         FROM `opcr_items`
         WHERE `opcr_record_id` = :record_id
         ORDER BY `sort_order` ASC, `id` ASC"
    );
    $statement->execute([
        'record_id' => $recordId,
    ]);

    $items = $statement->fetchAll() ?: [];

    foreach ($items as &$item) {
        $item['id'] = (int) $item['id'];
        $item['opcr_record_id'] = (int) $item['opcr_record_id'];
        $item['sort_order'] = (int) $item['sort_order'];
        $item['allotted_budget'] = $item['allotted_budget'] !== null ? (float) $item['allotted_budget'] : null;
        $item['q1'] = (float) $item['q1'];
        $item['q2'] = (float) $item['q2'];
        $item['q3'] = (float) $item['q3'];
        $item['q4'] = (float) $item['q4'];
        $item['row_average'] = calculateRowAverage($item);
        $item['adjectival_rating'] = getAdjectivalRating($item['row_average']);
    }
    unset($item);

    return $items;
}

function fetchOpcrItemRowById(PDO $conn, int $itemId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `opcr_record_id`,
            `sort_order`,
            `program_title`,
            `success_indicator`,
            `target_label` AS `target`,
            `allotted_budget`,
            `actual_accomplishment`,
            `accountable_person`,
            `q1`,
            `q2`,
            `q3`,
            `q4`,
            `remarks`,
            `created_at`,
            `updated_at`
         FROM `opcr_items`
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
    $status = (string) ($recordRow['status'] ?? OPCR_STATUS_DRAFT);
    $canManageDraft = $status === OPCR_STATUS_DRAFT && ($isOwner || $isAdmin);
    $canReviewDraft = $isAdmin && in_array($status, [OPCR_STATUS_DRAFT, OPCR_STATUS_SUBMITTED], true);

    return [
        'can_approve' => $isAdmin && $status === OPCR_STATUS_REVIEWED,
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
    $items = fetchOpcrItemRowsByRecordId($conn, (int) $recordRow['id']);
    $metrics = buildMetrics($items);

    return [
        'approved_at' => $recordRow['approved_at'],
        'created_at' => $recordRow['created_at'],
        'fiscal_year' => (int) $recordRow['fiscal_year'],
        'id' => (int) $recordRow['id'],
        'items' => $items,
        'metrics' => $metrics,
        'office_name' => $recordRow['office_name'],
        'owner' => [
            'designation' => (string) ($recordRow['owner_designation'] ?? ''),
            'division' => (string) ($recordRow['owner_division'] ?? ''),
            'email' => (string) ($recordRow['owner_email'] ?? ''),
            'full_name' => trim((string) ($recordRow['owner_full_name'] ?? '')),
            'name' => (string) ($recordRow['owner_name'] ?? ''),
            'user_id' => (int) $recordRow['owner_user_id'],
        ],
        'period_label' => $recordRow['period_label'],
        'permissions' => getRecordPermissions($recordRow, $sessionUser),
        'reviewed_at' => $recordRow['reviewed_at'],
        'signatories' => [
            'approved_by' => [
                'name' => (string) ($recordRow['approved_by_name'] ?? ''),
                'title' => (string) ($recordRow['approved_by_title'] ?? ''),
            ],
            'prepared_by' => [
                'name' => (string) ($recordRow['prepared_by_name'] ?? ''),
                'title' => (string) ($recordRow['prepared_by_title'] ?? ''),
            ],
            'reviewed_by' => [
                'name' => (string) ($recordRow['reviewed_by_name'] ?? ''),
                'title' => (string) ($recordRow['reviewed_by_title'] ?? ''),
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
            `opcr_records`.`id`,
            `opcr_records`.`owner_user_id`,
            `opcr_records`.`owner_employee_id`,
            `opcr_records`.`office_name`,
            `opcr_records`.`fiscal_year`,
            `opcr_records`.`period_label`,
            `opcr_records`.`status`,
            `opcr_records`.`prepared_by_name`,
            `opcr_records`.`prepared_by_title`,
            `opcr_records`.`reviewed_by_name`,
            `opcr_records`.`reviewed_by_title`,
            `opcr_records`.`approved_by_name`,
            `opcr_records`.`approved_by_title`,
            `opcr_records`.`submitted_at`,
            `opcr_records`.`reviewed_at`,
            `opcr_records`.`approved_at`,
            `opcr_records`.`created_at`,
            `opcr_records`.`updated_at`,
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
         FROM `opcr_records`
         LEFT JOIN `users` ON `users`.`id` = `opcr_records`.`owner_user_id`
         LEFT JOIN `employees` ON `employees`.`id` = `opcr_records`.`owner_employee_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`";
    $params = [];

    if (!isAdminSessionUser($sessionUser)) {
        $query .= ' WHERE `opcr_records`.`owner_user_id` = :owner_user_id';
        $params['owner_user_id'] = (int) ($sessionUser['id'] ?? 0);
    }

    $query .= ' ORDER BY `opcr_records`.`created_at` DESC, `opcr_records`.`id` DESC';
    $statement = $conn->prepare($query);
    $statement->execute($params);
    $records = $statement->fetchAll() ?: [];

    return array_map(static function (array $recordRow) use ($conn, $sessionUser): array {
        return buildRecordResponse($recordRow, $sessionUser, $conn);
    }, $records);
}

function requireAccessibleRecord(PDO $conn, array $sessionUser, int $recordId): array
{
    $recordRow = fetchOpcrRecordRowById($conn, $recordId);

    if ($recordRow === null) {
        respond(404, [
            'message' => 'The selected OPCR record was not found.',
        ]);
    }

    if (!canViewRecord($recordRow, $sessionUser)) {
        respond(403, [
            'message' => 'You do not have access to this OPCR record.',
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
            'message' => 'Only draft OPCR records can be edited.',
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
        'SELECT COALESCE(MAX(`sort_order`), 0) + 1 FROM `opcr_items` WHERE `opcr_record_id` = :record_id'
    );
    $statement->execute([
        'record_id' => $recordId,
    ]);

    return (int) $statement->fetchColumn();
}

function getItemCountForRecord(PDO $conn, int $recordId): int
{
    $statement = $conn->prepare(
        'SELECT COUNT(*) FROM `opcr_items` WHERE `opcr_record_id` = :record_id'
    );
    $statement->execute([
        'record_id' => $recordId,
    ]);

    return (int) $statement->fetchColumn();
}

try {
    ensureOpcrTablesExist($conn);
    $currentProfile = fetchEmployeeProfileByEmail($conn, (string) ($sessionUser['email'] ?? ''));

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'current_profile' => $currentProfile,
                'records' => fetchAccessibleRecords($conn, $sessionUser),
                'status_flow' => [
                    OPCR_STATUS_DRAFT,
                    OPCR_STATUS_SUBMITTED,
                    OPCR_STATUS_REVIEWED,
                    OPCR_STATUS_APPROVED,
                ],
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $mode = trim((string) ($payload['mode'] ?? ''));

            if ($mode === 'record') {
                $recordPayload = validateRecordPayload($payload, $sessionUser, $currentProfile);
                $statement = $conn->prepare(
                    'INSERT INTO `opcr_records` (
                        `owner_user_id`,
                        `owner_employee_id`,
                        `office_name`,
                        `fiscal_year`,
                        `period_label`,
                        `status`,
                        `prepared_by_name`,
                        `prepared_by_title`,
                        `reviewed_by_name`,
                        `reviewed_by_title`,
                        `approved_by_name`,
                        `approved_by_title`
                    ) VALUES (
                        :owner_user_id,
                        :owner_employee_id,
                        :office_name,
                        :fiscal_year,
                        :period_label,
                        :status,
                        :prepared_by_name,
                        :prepared_by_title,
                        :reviewed_by_name,
                        :reviewed_by_title,
                        :approved_by_name,
                        :approved_by_title
                    )'
                );
                $statement->execute([
                    'approved_by_name' => $recordPayload['approved_by_name'],
                    'approved_by_title' => $recordPayload['approved_by_title'],
                    'fiscal_year' => $recordPayload['fiscal_year'],
                    'office_name' => $recordPayload['office_name'],
                    'owner_employee_id' => $currentProfile['id'] ?? null,
                    'owner_user_id' => (int) ($sessionUser['id'] ?? 0),
                    'period_label' => $recordPayload['period_label'],
                    'prepared_by_name' => $recordPayload['prepared_by_name'],
                    'prepared_by_title' => $recordPayload['prepared_by_title'],
                    'reviewed_by_name' => $recordPayload['reviewed_by_name'],
                    'reviewed_by_title' => $recordPayload['reviewed_by_title'],
                    'status' => OPCR_STATUS_DRAFT,
                ]);

                $recordId = (int) $conn->lastInsertId();
                $recordRow = requireAccessibleRecord($conn, $sessionUser, $recordId);

                writeAuditLog(
                    $conn,
                    'performance',
                    'opcr.record.created',
                    'An OPCR record was created.',
                    'opcr_record',
                    $recordId,
                    [
                        'office_name' => $recordPayload['office_name'],
                        'period_label' => $recordPayload['period_label'],
                        'status' => OPCR_STATUS_DRAFT,
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(201, [
                    'message' => 'OPCR record created successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($mode === 'item') {
                $recordId = filter_var($payload['record_id'] ?? null, FILTER_VALIDATE_INT);

                if ($recordId === false || $recordId === null) {
                    respond(422, [
                        'message' => 'A valid OPCR record is required.',
                    ]);
                }

                $recordRow = requireDraftRecord($conn, $sessionUser, (int) $recordId);
                $itemPayload = validateItemPayload($payload);
                $statement = $conn->prepare(
                    'INSERT INTO `opcr_items` (
                        `opcr_record_id`,
                        `sort_order`,
                        `program_title`,
                        `success_indicator`,
                        `target_label`,
                        `allotted_budget`,
                        `actual_accomplishment`,
                        `accountable_person`,
                        `q1`,
                        `q2`,
                        `q3`,
                        `q4`,
                        `remarks`
                    ) VALUES (
                        :opcr_record_id,
                        :sort_order,
                        :program_title,
                        :success_indicator,
                        :target_label,
                        :allotted_budget,
                        :actual_accomplishment,
                        :accountable_person,
                        :q1,
                        :q2,
                        :q3,
                        :q4,
                        :remarks
                    )'
                );
                $statement->execute([
                    'accountable_person' => $itemPayload['accountable_person'],
                    'actual_accomplishment' => $itemPayload['actual_accomplishment'],
                    'allotted_budget' => $itemPayload['allotted_budget'],
                    'opcr_record_id' => (int) $recordId,
                    'program_title' => $itemPayload['program_title'],
                    'q1' => $itemPayload['q1'],
                    'q2' => $itemPayload['q2'],
                    'q3' => $itemPayload['q3'],
                    'q4' => $itemPayload['q4'],
                    'remarks' => $itemPayload['remarks'],
                    'sort_order' => getNextSortOrder($conn, (int) $recordId),
                    'success_indicator' => $itemPayload['success_indicator'],
                    'target_label' => $itemPayload['target'],
                ]);

                $itemId = (int) $conn->lastInsertId();

                writeAuditLog(
                    $conn,
                    'performance',
                    'opcr.item.created',
                    'An OPCR line item was created.',
                    'opcr_item',
                    $itemId,
                    [
                        'opcr_record_id' => (int) $recordId,
                        'program_title' => $itemPayload['program_title'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(201, [
                    'message' => 'OPCR item added successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            respond(422, [
                'message' => 'A valid OPCR create mode is required.',
            ]);
            break;

        case 'PUT':
            $payload = parseJsonPayload();
            $mode = trim((string) ($payload['mode'] ?? ''));

            if ($mode === 'record') {
                $recordId = filter_var($payload['record_id'] ?? null, FILTER_VALIDATE_INT);

                if ($recordId === false || $recordId === null) {
                    respond(422, [
                        'message' => 'A valid OPCR record is required.',
                    ]);
                }

                requireDraftRecord($conn, $sessionUser, (int) $recordId);
                $recordPayload = validateRecordPayload($payload, $sessionUser, $currentProfile);
                $statement = $conn->prepare(
                    'UPDATE `opcr_records`
                     SET
                        `office_name` = :office_name,
                        `fiscal_year` = :fiscal_year,
                        `period_label` = :period_label,
                        `prepared_by_name` = :prepared_by_name,
                        `prepared_by_title` = :prepared_by_title,
                        `reviewed_by_name` = :reviewed_by_name,
                        `reviewed_by_title` = :reviewed_by_title,
                        `approved_by_name` = :approved_by_name,
                        `approved_by_title` = :approved_by_title
                     WHERE `id` = :id'
                );
                $statement->execute([
                    'approved_by_name' => $recordPayload['approved_by_name'],
                    'approved_by_title' => $recordPayload['approved_by_title'],
                    'fiscal_year' => $recordPayload['fiscal_year'],
                    'id' => (int) $recordId,
                    'office_name' => $recordPayload['office_name'],
                    'period_label' => $recordPayload['period_label'],
                    'prepared_by_name' => $recordPayload['prepared_by_name'],
                    'prepared_by_title' => $recordPayload['prepared_by_title'],
                    'reviewed_by_name' => $recordPayload['reviewed_by_name'],
                    'reviewed_by_title' => $recordPayload['reviewed_by_title'],
                ]);

                $recordRow = requireAccessibleRecord($conn, $sessionUser, (int) $recordId);

                writeAuditLog(
                    $conn,
                    'performance',
                    'opcr.record.updated',
                    'An OPCR record was updated.',
                    'opcr_record',
                    (int) $recordId,
                    [
                        'office_name' => $recordPayload['office_name'],
                        'period_label' => $recordPayload['period_label'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'OPCR record updated successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($mode === 'item') {
                $itemId = filter_var($payload['item_id'] ?? null, FILTER_VALIDATE_INT);

                if ($itemId === false || $itemId === null) {
                    respond(422, [
                        'message' => 'A valid OPCR item is required.',
                    ]);
                }

                $existingItem = fetchOpcrItemRowById($conn, (int) $itemId);

                if ($existingItem === null) {
                    respond(404, [
                        'message' => 'The selected OPCR item was not found.',
                    ]);
                }

                $recordRow = requireDraftRecord($conn, $sessionUser, (int) $existingItem['opcr_record_id']);
                $itemPayload = validateItemPayload($payload);
                $statement = $conn->prepare(
                    'UPDATE `opcr_items`
                     SET
                        `program_title` = :program_title,
                        `success_indicator` = :success_indicator,
                        `target_label` = :target_label,
                        `allotted_budget` = :allotted_budget,
                        `actual_accomplishment` = :actual_accomplishment,
                        `accountable_person` = :accountable_person,
                        `q1` = :q1,
                        `q2` = :q2,
                        `q3` = :q3,
                        `q4` = :q4,
                        `remarks` = :remarks
                     WHERE `id` = :id'
                );
                $statement->execute([
                    'accountable_person' => $itemPayload['accountable_person'],
                    'actual_accomplishment' => $itemPayload['actual_accomplishment'],
                    'allotted_budget' => $itemPayload['allotted_budget'],
                    'id' => (int) $itemId,
                    'program_title' => $itemPayload['program_title'],
                    'q1' => $itemPayload['q1'],
                    'q2' => $itemPayload['q2'],
                    'q3' => $itemPayload['q3'],
                    'q4' => $itemPayload['q4'],
                    'remarks' => $itemPayload['remarks'],
                    'success_indicator' => $itemPayload['success_indicator'],
                    'target_label' => $itemPayload['target'],
                ]);

                writeAuditLog(
                    $conn,
                    'performance',
                    'opcr.item.updated',
                    'An OPCR line item was updated.',
                    'opcr_item',
                    (int) $itemId,
                    [
                        'opcr_record_id' => (int) $existingItem['opcr_record_id'],
                        'program_title' => $itemPayload['program_title'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'OPCR item updated successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($mode === 'status') {
                $recordId = filter_var($payload['record_id'] ?? null, FILTER_VALIDATE_INT);
                $status = trim((string) ($payload['status'] ?? ''));

                if ($recordId === false || $recordId === null) {
                    respond(422, [
                        'message' => 'A valid OPCR record is required.',
                    ]);
                }

                $recordRow = requireAccessibleRecord($conn, $sessionUser, (int) $recordId);
                $permissions = getRecordPermissions($recordRow, $sessionUser);
                $nextStatus = '';
                $fieldUpdates = [];
                $auditAction = '';
                $auditSummary = '';

                if ($status === OPCR_STATUS_SUBMITTED) {
                    requireActionPermission(
                        $permissions['can_submit'],
                        'This OPCR record can no longer be submitted.'
                    );

                    if (getItemCountForRecord($conn, (int) $recordId) < 1) {
                        respond(422, [
                            'message' => 'Add at least one OPCR item before submitting the record.',
                        ]);
                    }

                    $nextStatus = OPCR_STATUS_SUBMITTED;
                    $fieldUpdates = [
                        'submitted_at' => (new DateTimeImmutable())->format('Y-m-d H:i:s'),
                    ];
                    $auditAction = 'opcr.record.submitted';
                    $auditSummary = 'An OPCR record was submitted.';
                } elseif ($status === OPCR_STATUS_REVIEWED) {
                    requireActionPermission(
                        $permissions['can_review'],
                        'Only an admin can review a draft or submitted OPCR record.'
                    );

                    if (getItemCountForRecord($conn, (int) $recordId) < 1) {
                        respond(422, [
                            'message' => 'Add at least one OPCR item before reviewing the record.',
                        ]);
                    }

                    $nextStatus = OPCR_STATUS_REVIEWED;
                    $fieldUpdates = [
                        'reviewed_by_name' => getDefaultPreparedByName($sessionUser, $currentProfile),
                        'reviewed_by_title' => getDefaultPreparedByTitle($sessionUser, $currentProfile),
                        'reviewed_at' => (new DateTimeImmutable())->format('Y-m-d H:i:s'),
                    ];
                    $auditAction = 'opcr.record.reviewed';
                    $auditSummary = 'An OPCR record was reviewed.';
                } elseif ($status === OPCR_STATUS_APPROVED) {
                    requireActionPermission(
                        $permissions['can_approve'],
                        'Only a reviewed OPCR record can be approved by an admin.'
                    );
                    $nextStatus = OPCR_STATUS_APPROVED;
                    $fieldUpdates = [
                        'approved_by_name' => getDefaultPreparedByName($sessionUser, $currentProfile),
                        'approved_by_title' => getDefaultPreparedByTitle($sessionUser, $currentProfile),
                        'approved_at' => (new DateTimeImmutable())->format('Y-m-d H:i:s'),
                    ];
                    $auditAction = 'opcr.record.approved';
                    $auditSummary = 'An OPCR record was approved.';
                } else {
                    respond(422, [
                        'message' => 'A valid OPCR status action is required.',
                    ]);
                }

                $query = 'UPDATE `opcr_records` SET `status` = :status';
                $params = [
                    'id' => (int) $recordId,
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
                    'opcr_record',
                    (int) $recordId,
                    [
                        'status' => $nextStatus,
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'OPCR status updated successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            respond(422, [
                'message' => 'A valid OPCR update mode is required.',
            ]);
            break;

        case 'DELETE':
            $recordId = getQueryInt('record_id');
            $itemId = getQueryInt('item_id');

            if ($itemId !== null) {
                $existingItem = fetchOpcrItemRowById($conn, $itemId);

                if ($existingItem === null) {
                    respond(404, [
                        'message' => 'The selected OPCR item was not found.',
                    ]);
                }

                $recordRow = requireDraftRecord($conn, $sessionUser, (int) $existingItem['opcr_record_id']);
                $statement = $conn->prepare('DELETE FROM `opcr_items` WHERE `id` = :id');
                $statement->execute([
                    'id' => $itemId,
                ]);

                writeAuditLog(
                    $conn,
                    'performance',
                    'opcr.item.deleted',
                    'An OPCR line item was deleted.',
                    'opcr_item',
                    $itemId,
                    [
                        'opcr_record_id' => (int) $existingItem['opcr_record_id'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'OPCR item deleted successfully.',
                    'record' => buildRecordResponse($recordRow, $sessionUser, $conn),
                ]);
            }

            if ($recordId !== null) {
                $recordRow = requireDraftRecord($conn, $sessionUser, $recordId);
                $permissions = getRecordPermissions($recordRow, $sessionUser);
                requireActionPermission(
                    $permissions['can_delete'],
                    'Only draft OPCR records can be deleted.'
                );
                $statement = $conn->prepare('DELETE FROM `opcr_records` WHERE `id` = :id');
                $statement->execute([
                    'id' => $recordId,
                ]);

                writeAuditLog(
                    $conn,
                    'performance',
                    'opcr.record.deleted',
                    'An OPCR record was deleted.',
                    'opcr_record',
                    $recordId,
                    [
                        'office_name' => $recordRow['office_name'],
                        'period_label' => $recordRow['period_label'],
                    ],
                    getAuditActorOverride($sessionUser)
                );

                respond(200, [
                    'message' => 'OPCR record deleted successfully.',
                ]);
            }

            respond(422, [
                'message' => 'A valid OPCR record or item id is required.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $throwable) {
    respond(500, [
        'message' => 'Unable to process OPCR data right now.',
    ]);
}
