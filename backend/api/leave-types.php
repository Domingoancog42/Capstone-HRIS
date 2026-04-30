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
require_once __DIR__ . '/session-guard.php';

const DEFAULT_LEAVE_TYPES = [
    [
        'applicable_to' => 'All',
        'days_per_year' => '15/yr',
        'description' => 'Leave for rest, recreation, or personal reasons.',
        'entitlement_rules' => '1.25 days/month earned. Must file in advance. Can be monetized (max 10 days/yr). Unused balance accumulates.',
        'name' => 'Vacation',
        'sort_order' => 1,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All',
        'days_per_year' => '5/yr',
        'description' => 'Leave required after using the maximum number of vacation leave credits, as required by policy.',
        'entitlement_rules' => '5 mandatory days from VL balance annually. Agency-scheduled. Must be availed or it is forfeited.',
        'name' => 'Mandatory/Forced Leave',
        'sort_order' => 2,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All',
        'days_per_year' => '15/yr',
        'description' => 'Leave for illness, injury, or medical treatment of the employee.',
        'entitlement_rules' => '1.25 days/month earned. Requires medical certificate for 5+ consecutive days. 50% of SL balance monetized upon retirement.',
        'name' => 'Sick',
        'sort_order' => 3,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'Female',
        'days_per_year' => '105',
        'description' => 'Leave granted to a female employee for childbirth and recovery.',
        'entitlement_rules' => '105 days for normal delivery; +15 days for solo parents. 60 days for miscarriage/EUP. RA 11210.',
        'name' => 'Maternity',
        'sort_order' => 4,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'Male',
        'days_per_year' => '7',
        'description' => 'Leave granted to a male employee to support his spouse during childbirth.',
        'entitlement_rules' => '7 days for the first 4 deliveries of legitimate spouse. RA 8187.',
        'name' => 'Paternity',
        'sort_order' => 5,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All',
        'days_per_year' => '3/yr',
        'description' => 'Leave for personal matters or important family events.',
        'entitlement_rules' => '3 days for personal milestones (birthday, wedding anniversary, graduation). Non-cumulative, non-commutative.',
        'name' => 'Special Privilege',
        'sort_order' => 6,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'Solo parent',
        'days_per_year' => '7/yr',
        'description' => 'Leave granted to employees who are certified solo parents.',
        'entitlement_rules' => '7 days per year. Must present Solo Parent ID. RA 8972.',
        'name' => 'Solo Parent',
        'sort_order' => 7,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All',
        'days_per_year' => 'Up to 6mo',
        'description' => 'Leave granted for examination or completion of studies.',
        'entitlement_rules' => 'Max 6 months with pay for bar/board exam review. Must have 2-yr service. Requires agency approval and return-of-service.',
        'name' => 'Study',
        'sort_order' => 8,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'Female',
        'days_per_year' => '10/yr',
        'description' => 'Leave granted to victims of violence against women and their children.',
        'entitlement_rules' => '10 days for victims of violence against women and children. RA 9262. Requires Barangay Protection Order or police report.',
        'name' => '10-Day VAWC',
        'sort_order' => 9,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All',
        'days_per_year' => 'Up to 6mo',
        'description' => 'Leave for medical rehabilitation or therapy.',
        'entitlement_rules' => '6 months for injuries/illness in line of duty. Requires medical certificate. Charged against SL then VL if insufficient.',
        'name' => 'Rehabilitation Privilege',
        'sort_order' => 10,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'Female',
        'days_per_year' => 'Up to 60',
        'description' => 'Leave granted to women who undergo surgery due to gynecological disorders.',
        'entitlement_rules' => 'Up to 2 months with full pay for surgery caused by gynecological disorders. RA 9710.',
        'name' => 'Special Leave Benefits for Women',
        'sort_order' => 11,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All',
        'days_per_year' => '5 max',
        'description' => 'Leave granted during natural disasters or calamities.',
        'entitlement_rules' => 'Up to 5 days for natural/man-made calamities affecting employee or immediate family. Charged against VL. CSC MC No. 2, s. 2012.',
        'name' => 'Special Emergency(Calamity)',
        'sort_order' => 12,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => 'All adopters',
        'days_per_year' => '105/7',
        'description' => 'Leave granted to employees who legally adopt a child below seven years old.',
        'entitlement_rules' => 'Female: 105 days. Male: 7 days. For adopting a child below 7 years old. RA 8552 - Domestic Adoption Act.',
        'name' => 'Adoption',
        'sort_order' => 13,
        'with_pay' => 1,
    ],
    [
        'applicable_to' => null,
        'days_per_year' => null,
        'description' => 'Other leave type subject to internal policy review.',
        'entitlement_rules' => null,
        'name' => 'Others',
        'sort_order' => 14,
        'with_pay' => null,
    ],
];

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

function normalizeOptionalBooleanValue($value): ?bool
{
    if ($value === null || $value === '') {
        return null;
    }

    if (is_bool($value)) {
        return $value;
    }

    if ($value === 1 || $value === 0 || $value === '1' || $value === '0') {
        return (string) $value === '1';
    }

    return filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
}

function getLeaveTypeIdFromQuery(): ?int
{
    $rawId = $_GET['id'] ?? null;
    $leaveTypeId = filter_var($rawId, FILTER_VALIDATE_INT);

    return $leaveTypeId === false ? null : $leaveTypeId;
}

function leaveTypesColumnExists(PDO $conn, string $columnName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = :table_name
           AND COLUMN_NAME = :column_name
         LIMIT 1'
    );
    $statement->execute([
        'table_name' => 'leave_types',
        'column_name' => $columnName,
    ]);

    return $statement->fetchColumn() !== false;
}

function ensureLeaveTypesTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `leave_types` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `name` VARCHAR(150) NOT NULL,
            `description` VARCHAR(500) DEFAULT NULL,
            `entitlement_rules` TEXT DEFAULT NULL,
            `days_per_year` VARCHAR(50) DEFAULT NULL,
            `with_pay` TINYINT(1) DEFAULT NULL,
            `applicable_to` VARCHAR(100) DEFAULT NULL,
            `sort_order` INT UNSIGNED NOT NULL DEFAULT 1,
            `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uniq_leave_types_name` (`name`),
            KEY `idx_leave_types_sort_order` (`sort_order`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    $missingColumnStatements = [];

    if (!leaveTypesColumnExists($conn, 'entitlement_rules')) {
        $missingColumnStatements[] = 'ADD COLUMN `entitlement_rules` TEXT DEFAULT NULL AFTER `description`';
    }

    if (!leaveTypesColumnExists($conn, 'days_per_year')) {
        $missingColumnStatements[] = 'ADD COLUMN `days_per_year` VARCHAR(50) DEFAULT NULL AFTER `entitlement_rules`';
    }

    if (!leaveTypesColumnExists($conn, 'with_pay')) {
        $missingColumnStatements[] = 'ADD COLUMN `with_pay` TINYINT(1) DEFAULT NULL AFTER `days_per_year`';
    }

    if (!leaveTypesColumnExists($conn, 'applicable_to')) {
        $missingColumnStatements[] = 'ADD COLUMN `applicable_to` VARCHAR(100) DEFAULT NULL AFTER `with_pay`';
    }

    if (!leaveTypesColumnExists($conn, 'sort_order')) {
        $missingColumnStatements[] = 'ADD COLUMN `sort_order` INT UNSIGNED NOT NULL DEFAULT 1 AFTER `applicable_to`';
    }

    if (!leaveTypesColumnExists($conn, 'is_archived')) {
        $missingColumnStatements[] = 'ADD COLUMN `is_archived` TINYINT(1) NOT NULL DEFAULT 0 AFTER `sort_order`';
    }

    if ($missingColumnStatements !== []) {
        $conn->exec('ALTER TABLE `leave_types` ' . implode(', ', $missingColumnStatements));
    }
}

function seedDefaultLeaveTypesIfEmpty(PDO $conn): void
{
    $existingCount = (int) $conn->query('SELECT COUNT(*) FROM `leave_types`')->fetchColumn();

    if ($existingCount > 0) {
        return;
    }

    $statement = $conn->prepare(
        'INSERT INTO `leave_types` (
            `name`,
            `description`,
            `entitlement_rules`,
            `days_per_year`,
            `with_pay`,
            `applicable_to`,
            `sort_order`
        )
         VALUES (
            :name,
            :description,
            :entitlement_rules,
            :days_per_year,
            :with_pay,
            :applicable_to,
            :sort_order
        )'
    );

    foreach (DEFAULT_LEAVE_TYPES as $leaveType) {
        $statement->execute([
            'applicable_to' => $leaveType['applicable_to'],
            'days_per_year' => $leaveType['days_per_year'],
            'description' => $leaveType['description'],
            'entitlement_rules' => $leaveType['entitlement_rules'],
            'name' => $leaveType['name'],
            'sort_order' => $leaveType['sort_order'],
            'with_pay' => $leaveType['with_pay'],
        ]);
    }
}

function syncDefaultLeaveTypeMetadata(PDO $conn): void
{
    $statement = $conn->prepare(
        'UPDATE `leave_types`
         SET
            `description` = CASE
                WHEN (`description` IS NULL OR TRIM(`description`) = \'\') AND :description_check IS NOT NULL
                    THEN :description_value
                ELSE `description`
            END,
            `entitlement_rules` = CASE
                WHEN (`entitlement_rules` IS NULL OR TRIM(`entitlement_rules`) = \'\') AND :entitlement_rules_check IS NOT NULL
                    THEN :entitlement_rules_value
                ELSE `entitlement_rules`
            END,
            `days_per_year` = CASE
                WHEN (`days_per_year` IS NULL OR TRIM(`days_per_year`) = \'\') AND :days_per_year_check IS NOT NULL
                    THEN :days_per_year_value
                ELSE `days_per_year`
            END,
            `with_pay` = CASE
                WHEN `with_pay` IS NULL AND :with_pay_check IS NOT NULL
                    THEN :with_pay_value
                ELSE `with_pay`
            END,
            `applicable_to` = CASE
                WHEN (`applicable_to` IS NULL OR TRIM(`applicable_to`) = \'\') AND :applicable_to_check IS NOT NULL
                    THEN :applicable_to_value
                ELSE `applicable_to`
            END
         WHERE `name` = :name'
    );

    foreach (DEFAULT_LEAVE_TYPES as $leaveType) {
        $statement->execute([
            'applicable_to_check' => $leaveType['applicable_to'],
            'applicable_to_value' => $leaveType['applicable_to'],
            'days_per_year_check' => $leaveType['days_per_year'],
            'days_per_year_value' => $leaveType['days_per_year'],
            'description_check' => $leaveType['description'],
            'description_value' => $leaveType['description'],
            'entitlement_rules_check' => $leaveType['entitlement_rules'],
            'entitlement_rules_value' => $leaveType['entitlement_rules'],
            'name' => $leaveType['name'],
            'with_pay_check' => $leaveType['with_pay'],
            'with_pay_value' => $leaveType['with_pay'],
        ]);
    }
}

function fetchLeaveTypes(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `id`,
            `name`,
            `description`,
            `entitlement_rules`,
            `days_per_year`,
            `with_pay`,
            `applicable_to`,
            `sort_order`,
            `is_archived`
         FROM `leave_types`
         ORDER BY `is_archived` ASC, `sort_order` ASC, `name` ASC"
    );

    return $statement->fetchAll();
}

function fetchLeaveTypeById(PDO $conn, int $leaveTypeId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `name`,
            `description`,
            `entitlement_rules`,
            `days_per_year`,
            `with_pay`,
            `applicable_to`,
            `sort_order`,
            `is_archived`
         FROM `leave_types`
         WHERE `id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $leaveTypeId,
    ]);

    $leaveType = $statement->fetch();

    return $leaveType ?: null;
}

function getNextLeaveTypeSortOrder(PDO $conn): int
{
    return (int) $conn->query('SELECT COALESCE(MAX(`sort_order`), 0) + 1 FROM `leave_types`')
        ->fetchColumn();
}

function isDuplicateEntryError(PDOException $exception): bool
{
    return (int) ($exception->errorInfo[1] ?? 0) === 1062;
}

try {
    ensureLeaveTypesTableExists($conn);
    seedDefaultLeaveTypesIfEmpty($conn);
    syncDefaultLeaveTypeMetadata($conn);

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'leaveTypes' => fetchLeaveTypes($conn),
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $name = trim((string) ($payload['name'] ?? ''));
            $description = trim((string) ($payload['description'] ?? ''));
            $entitlementRules = trim((string) ($payload['entitlement_rules'] ?? ''));
            $daysPerYear = trim((string) ($payload['days_per_year'] ?? ''));
            $applicableTo = trim((string) ($payload['applicable_to'] ?? ''));
            $withPay = normalizeOptionalBooleanValue($payload['with_pay'] ?? null);

            if ($name === '') {
                respond(422, [
                    'message' => 'Leave type name is required.',
                ]);
            }

            if (mb_strlen($name) > 150) {
                respond(422, [
                    'message' => 'Leave type name must not exceed 150 characters.',
                ]);
            }

            if (mb_strlen($description) > 500) {
                respond(422, [
                    'message' => 'Description must not exceed 500 characters.',
                ]);
            }

            if (mb_strlen($entitlementRules) > 5000) {
                respond(422, [
                    'message' => 'Entitlement / rules must not exceed 5000 characters.',
                ]);
            }

            if (mb_strlen($daysPerYear) > 50) {
                respond(422, [
                    'message' => 'Days/Yr must not exceed 50 characters.',
                ]);
            }

            if (mb_strlen($applicableTo) > 100) {
                respond(422, [
                    'message' => 'Who must not exceed 100 characters.',
                ]);
            }

            if (
                array_key_exists('with_pay', $payload) &&
                ($payload['with_pay'] !== null && $payload['with_pay'] !== '') &&
                $withPay === null
            ) {
                respond(422, [
                    'message' => 'Please provide a valid with pay value.',
                ]);
            }

            try {
                $statement = $conn->prepare(
                    'INSERT INTO `leave_types` (
                        `name`,
                        `description`,
                        `entitlement_rules`,
                        `days_per_year`,
                        `with_pay`,
                        `applicable_to`,
                        `sort_order`
                    )
                     VALUES (
                        :name,
                        :description,
                        :entitlement_rules,
                        :days_per_year,
                        :with_pay,
                        :applicable_to,
                        :sort_order
                    )'
                );
                $statement->execute([
                    'applicable_to' => $applicableTo !== '' ? $applicableTo : null,
                    'days_per_year' => $daysPerYear !== '' ? $daysPerYear : null,
                    'description' => $description !== '' ? $description : null,
                    'entitlement_rules' => $entitlementRules !== '' ? $entitlementRules : null,
                    'name' => $name,
                    'sort_order' => getNextLeaveTypeSortOrder($conn),
                    'with_pay' => $withPay === null ? null : ($withPay ? 1 : 0),
                ]);
            } catch (PDOException $exception) {
                if (isDuplicateEntryError($exception)) {
                    respond(409, [
                        'message' => 'That leave type already exists.',
                    ]);
                }

                throw $exception;
            }

            $leaveTypeId = (int) $conn->lastInsertId();
            $createdLeaveType = fetchLeaveTypeById($conn, $leaveTypeId);
            writeAuditLog(
                $conn,
                'settings',
                'leave-type.created',
                'A leave type was added.',
                'leave_type',
                $leaveTypeId,
                [
                    'leave_type' => $createdLeaveType,
                ]
            );
            respond(201, [
                'leaveType' => $createdLeaveType,
                'message' => 'Leave type added successfully.',
            ]);
            break;

        case 'PUT':
            $leaveTypeId = getLeaveTypeIdFromQuery();

            if ($leaveTypeId === null) {
                respond(422, [
                    'message' => 'A valid leave type id is required.',
                ]);
            }

            if (fetchLeaveTypeById($conn, $leaveTypeId) === null) {
                respond(404, [
                    'message' => 'The selected leave type was not found.',
                ]);
            }

            $payload = parseJsonPayload();
            $hasName = array_key_exists('name', $payload);
            $hasDescription = array_key_exists('description', $payload);
            $hasEntitlementRules = array_key_exists('entitlement_rules', $payload);
            $hasDaysPerYear = array_key_exists('days_per_year', $payload);
            $hasWithPay = array_key_exists('with_pay', $payload);
            $hasApplicableTo = array_key_exists('applicable_to', $payload);
            $name = trim((string) ($payload['name'] ?? ''));
            $description = trim((string) ($payload['description'] ?? ''));
            $entitlementRules = trim((string) ($payload['entitlement_rules'] ?? ''));
            $daysPerYear = trim((string) ($payload['days_per_year'] ?? ''));
            $applicableTo = trim((string) ($payload['applicable_to'] ?? ''));
            $withPay = normalizeOptionalBooleanValue($payload['with_pay'] ?? null);
            $hasArchiveFlag = array_key_exists('isArchived', $payload);
            $isArchived = filter_var($payload['isArchived'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

            if (
                !$hasName &&
                !$hasDescription &&
                !$hasEntitlementRules &&
                !$hasDaysPerYear &&
                !$hasWithPay &&
                !$hasApplicableTo &&
                !$hasArchiveFlag
            ) {
                respond(422, [
                    'message' => 'Leave type details or archive state are required.',
                ]);
            }

            if ($hasName && $name === '') {
                respond(422, [
                    'message' => 'Leave type name is required.',
                ]);
            }

            if ($hasName && mb_strlen($name) > 150) {
                respond(422, [
                    'message' => 'Leave type name must not exceed 150 characters.',
                ]);
            }

            if ($hasDescription && mb_strlen($description) > 500) {
                respond(422, [
                    'message' => 'Description must not exceed 500 characters.',
                ]);
            }

            if ($hasEntitlementRules && mb_strlen($entitlementRules) > 5000) {
                respond(422, [
                    'message' => 'Entitlement / rules must not exceed 5000 characters.',
                ]);
            }

            if ($hasDaysPerYear && mb_strlen($daysPerYear) > 50) {
                respond(422, [
                    'message' => 'Days/Yr must not exceed 50 characters.',
                ]);
            }

            if ($hasApplicableTo && mb_strlen($applicableTo) > 100) {
                respond(422, [
                    'message' => 'Who must not exceed 100 characters.',
                ]);
            }

            if ($hasArchiveFlag && $isArchived === null) {
                respond(422, [
                    'message' => 'Please provide a valid archive value.',
                ]);
            }

            if (
                $hasWithPay &&
                ($payload['with_pay'] !== null && $payload['with_pay'] !== '') &&
                $withPay === null
            ) {
                respond(422, [
                    'message' => 'Please provide a valid with pay value.',
                ]);
            }

            $query = 'UPDATE `leave_types` SET';
            $updates = [];
            $params = [
                'id' => $leaveTypeId,
            ];

            if ($hasName) {
                $updates[] = ' `name` = :name';
                $params['name'] = $name;
            }

            if ($hasDescription) {
                $updates[] = ' `description` = :description';
                $params['description'] = $description !== '' ? $description : null;
            }

            if ($hasEntitlementRules) {
                $updates[] = ' `entitlement_rules` = :entitlement_rules';
                $params['entitlement_rules'] = $entitlementRules !== '' ? $entitlementRules : null;
            }

            if ($hasDaysPerYear) {
                $updates[] = ' `days_per_year` = :days_per_year';
                $params['days_per_year'] = $daysPerYear !== '' ? $daysPerYear : null;
            }

            if ($hasWithPay) {
                $updates[] = ' `with_pay` = :with_pay';
                $params['with_pay'] = $withPay === null ? null : ($withPay ? 1 : 0);
            }

            if ($hasApplicableTo) {
                $updates[] = ' `applicable_to` = :applicable_to';
                $params['applicable_to'] = $applicableTo !== '' ? $applicableTo : null;
            }

            if ($hasArchiveFlag) {
                $updates[] = ' `is_archived` = :is_archived';
                $params['is_archived'] = $isArchived ? 1 : 0;
            }

            $query .= implode(',', $updates);
            $query .= ' WHERE `id` = :id';

            try {
                $statement = $conn->prepare($query);
                $statement->execute($params);
            } catch (PDOException $exception) {
                if (isDuplicateEntryError($exception)) {
                    respond(409, [
                        'message' => 'That leave type already exists.',
                    ]);
                }

                throw $exception;
            }

            $updatedLeaveType = fetchLeaveTypeById($conn, $leaveTypeId);
            writeAuditLog(
                $conn,
                'settings',
                $hasArchiveFlag && $isArchived ? 'leave-type.archived' : 'leave-type.updated',
                $hasArchiveFlag && $isArchived ? 'A leave type was archived.' : 'A leave type was updated.',
                'leave_type',
                $leaveTypeId,
                [
                    'leave_type' => $updatedLeaveType,
                ]
            );
            respond(200, [
                'leaveType' => $updatedLeaveType,
                'message' => 'Leave type updated successfully.',
            ]);
            break;

        case 'DELETE':
            $leaveTypeId = getLeaveTypeIdFromQuery();

            if ($leaveTypeId === null) {
                respond(422, [
                    'message' => 'A valid leave type id is required.',
                ]);
            }

            if (fetchLeaveTypeById($conn, $leaveTypeId) === null) {
                respond(404, [
                    'message' => 'The selected leave type was not found.',
                ]);
            }

            $deletedLeaveType = fetchLeaveTypeById($conn, $leaveTypeId);

            $statement = $conn->prepare('DELETE FROM `leave_types` WHERE `id` = :id');
            $statement->execute([
                'id' => $leaveTypeId,
            ]);

            writeAuditLog(
                $conn,
                'settings',
                'leave-type.deleted',
                'A leave type was deleted.',
                'leave_type',
                $leaveTypeId,
                [
                    'leave_type' => $deletedLeaveType,
                ]
            );
            respond(200, [
                'message' => 'Leave type deleted successfully.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (PDOException $exception) {
    error_log('leave-types.php failed: ' . $exception->getMessage());
    respond(500, [
        'message' => 'Unable to process leave types right now.',
    ]);
}
