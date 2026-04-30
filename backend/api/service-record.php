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

const SERVICE_RECORD_DEPARTMENT_NAME = 'Department of Environment and Natural Resources';
const SERVICE_RECORD_AGENCY_NAME = 'Mines and Geosciences Bureau';
const SERVICE_RECORD_AGENCY_ADDRESS = 'North Avenue, Diliman, Quezon City';
const SERVICE_RECORD_EMPLOYEE_SELECTOR_ROLES = ['Admin', 'HR Head', 'HR Staff'];
const SERVICE_RECORD_EMPLOYMENT_STATUS_ALIASES = [
    'contract of service' => 'JO',
    'contractual' => 'Contractual',
    'jo' => 'JO',
    'job order' => 'JO',
    'permanent' => 'Regular',
    'regular' => 'Regular',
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

function columnExists(PDO $conn, string $tableName, string $columnName): bool
{
    $statement = $conn->prepare(
        'SELECT COUNT(*)
         FROM `information_schema`.`COLUMNS`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
           AND `COLUMN_NAME` = :column_name'
    );
    $statement->execute([
        'column_name' => $columnName,
        'table_name' => $tableName,
    ]);

    return (int) $statement->fetchColumn() > 0;
}

function ensureEmployeeServiceRecordsTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `employee_service_records` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` INT NOT NULL,
            `date_from` DATE NOT NULL,
            `date_to` DATE NULL,
            `designation` VARCHAR(180) DEFAULT NULL,
            `employment_status` VARCHAR(100) DEFAULT NULL,
            `salary` DECIMAL(12,2) DEFAULT NULL,
            `salary_grade` VARCHAR(50) DEFAULT NULL,
            `salary_type` VARCHAR(50) DEFAULT NULL,
            `station_place` VARCHAR(180) DEFAULT NULL,
            `branch` VARCHAR(120) DEFAULT NULL,
            `leave_without_pay` TINYINT(1) NOT NULL DEFAULT 0,
            `leave_without_pay_details` VARCHAR(180) DEFAULT NULL,
            `separation_date` DATE NULL,
            `separation_cause` VARCHAR(180) DEFAULT NULL,
            `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_employee_service_records_employee_id` (`employee_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $columnDefinitions = [
        'salary_grade' => "VARCHAR(50) NULL AFTER `salary`",
        'station_place' => "VARCHAR(180) NULL AFTER `salary_type`",
        'branch' => "VARCHAR(120) NULL AFTER `station_place`",
        'leave_without_pay_details' => "VARCHAR(180) NULL AFTER `leave_without_pay`",
        'separation_date' => "DATE NULL AFTER `leave_without_pay_details`",
    ];

    foreach ($columnDefinitions as $columnName => $definition) {
        if (columnExists($conn, 'employee_service_records', $columnName)) {
            continue;
        }

        $conn->exec(sprintf(
            'ALTER TABLE `employee_service_records` ADD COLUMN `%s` %s',
            $columnName,
            $definition
        ));
    }
}

function buildEmployeeRecordSelectSql(string $whereClause): string
{
    return "SELECT
            `employees`.`id`,
            COALESCE(`employees`.`employee_id`, '') AS `employee_id`,
            COALESCE(`employees`.`first_name`, '') AS `first_name`,
            COALESCE(`employees`.`middle_name`, '') AS `middle_name`,
            COALESCE(`employees`.`last_name`, '') AS `last_name`,
            TRIM(CONCAT(
                COALESCE(`employees`.`first_name`, ''),
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                COALESCE(`employees`.`last_name`, '')
            )) AS `full_name`,
            `employees`.`date_of_birth`,
            `employees`.`date_hired`,
            `employees`.`employment_status`,
            `employees`.`basic_salary`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            COALESCE(`employees`.`address`, '') AS `address`,
            COALESCE(`employees`.`city`, '') AS `city`,
            COALESCE(`employees`.`province`, '') AS `province`,
            COALESCE(`employees`.`zip_code`, '') AS `zip_code`,
            COALESCE(`designations`.`name`, '') AS `designation`,
            COALESCE(`divisions`.`name`, '') AS `division`
         FROM `employees`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         WHERE {$whereClause}
         LIMIT 1";
}

function fetchEmployeeRecordByEmail(PDO $conn, string $email): ?array
{
    $statement = $conn->prepare(buildEmployeeRecordSelectSql('`employees`.`email` = :email'));
    $statement->execute([
        'email' => $email,
    ]);

    $employeeRecord = $statement->fetch();
    return is_array($employeeRecord) ? $employeeRecord : null;
}

function fetchEmployeeRecordById(PDO $conn, int $employeeRecordId): ?array
{
    $statement = $conn->prepare(buildEmployeeRecordSelectSql('`employees`.`id` = :id'));
    $statement->execute([
        'id' => $employeeRecordId,
    ]);

    $employeeRecord = $statement->fetch();
    return is_array($employeeRecord) ? $employeeRecord : null;
}

function fetchEmployeeServiceRecords(PDO $conn, int $employeeRecordId): array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `date_from`,
            `date_to`,
            COALESCE(`designation`, '') AS `designation`,
            COALESCE(`employment_status`, '') AS `employment_status`,
            `salary`,
            COALESCE(`salary_grade`, '') AS `salary_grade`,
            COALESCE(`salary_type`, '') AS `salary_type`,
            COALESCE(`station_place`, '') AS `station_place`,
            COALESCE(`branch`, '') AS `branch`,
            `leave_without_pay`,
            COALESCE(`leave_without_pay_details`, '') AS `leave_without_pay_details`,
            `separation_date`,
            COALESCE(`separation_cause`, '') AS `separation_cause`
         FROM `employee_service_records`
         WHERE `employee_id` = :employee_id
         ORDER BY `date_from` ASC, `date_to` ASC, `id` ASC"
    );
    $statement->execute([
        'employee_id' => $employeeRecordId,
    ]);

    return $statement->fetchAll() ?: [];
}

function fetchServiceRecordById(PDO $conn, int $recordId, int $employeeRecordId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `date_from`,
            `date_to`,
            COALESCE(`designation`, '') AS `designation`,
            COALESCE(`employment_status`, '') AS `employment_status`,
            `salary`,
            COALESCE(`salary_grade`, '') AS `salary_grade`,
            COALESCE(`salary_type`, '') AS `salary_type`,
            COALESCE(`station_place`, '') AS `station_place`,
            COALESCE(`branch`, '') AS `branch`,
            `leave_without_pay`,
            COALESCE(`leave_without_pay_details`, '') AS `leave_without_pay_details`,
            `separation_date`,
            COALESCE(`separation_cause`, '') AS `separation_cause`
         FROM `employee_service_records`
         WHERE `id` = :id
           AND `employee_id` = :employee_id
         LIMIT 1"
    );
    $statement->execute([
        'employee_id' => $employeeRecordId,
        'id' => $recordId,
    ]);

    $record = $statement->fetch();
    return is_array($record) ? $record : null;
}

function formatNullableDate($value): ?string
{
    $normalizedValue = trim((string) $value);
    return $normalizedValue === '' ? null : $normalizedValue;
}

function normalizeRecordRow(array $row): array
{
    return [
        'id' => isset($row['id']) ? (int) $row['id'] : null,
        'dateFrom' => formatNullableDate($row['date_from'] ?? null),
        'dateTo' => formatNullableDate($row['date_to'] ?? null),
        'designation' => trim((string) ($row['designation'] ?? '')),
        'status' => trim((string) ($row['employment_status'] ?? '')),
        'salary' => isset($row['salary']) ? (float) $row['salary'] : null,
        'salaryGrade' => trim((string) ($row['salary_grade'] ?? '')),
        'salaryType' => trim((string) ($row['salary_type'] ?? '')),
        'stationOffice' => trim((string) ($row['station_place'] ?? '')),
        'branch' => trim((string) ($row['branch'] ?? '')),
        'leaveWithoutPay' => ((int) ($row['leave_without_pay'] ?? 0)) === 1,
        'leaveWithoutPayDetails' => trim((string) ($row['leave_without_pay_details'] ?? '')),
        'separationDate' => formatNullableDate($row['separation_date'] ?? null),
        'separationCause' => trim((string) ($row['separation_cause'] ?? '')),
    ];
}

function buildFallbackServiceRecord(array $employeeRecord): array
{
    return [
        'id' => null,
        'dateFrom' => formatNullableDate($employeeRecord['date_hired'] ?? null),
        'dateTo' => null,
        'designation' => trim((string) ($employeeRecord['designation'] ?? '')),
        'status' => trim((string) ($employeeRecord['employment_status'] ?? '')),
        'salary' => isset($employeeRecord['basic_salary']) ? (float) $employeeRecord['basic_salary'] : null,
        'salaryGrade' => '',
        'salaryType' => trim((string) ($employeeRecord['salary_rate'] ?? '')),
        'stationOffice' => trim((string) ($employeeRecord['division'] ?? SERVICE_RECORD_AGENCY_NAME)),
        'branch' => '',
        'leaveWithoutPay' => false,
        'leaveWithoutPayDetails' => '',
        'separationDate' => null,
        'separationCause' => '',
    ];
}

function buildEmployeePayload(array $employeeRecord): array
{
    return [
        'agencyAddress' => SERVICE_RECORD_AGENCY_ADDRESS,
        'agencyName' => SERVICE_RECORD_AGENCY_NAME,
        'dateOfBirth' => formatNullableDate($employeeRecord['date_of_birth'] ?? null),
        'departmentName' => SERVICE_RECORD_DEPARTMENT_NAME,
        'division' => trim((string) ($employeeRecord['division'] ?? '')),
        'employeeId' => trim((string) ($employeeRecord['employee_id'] ?? '')),
        'fullName' => trim((string) ($employeeRecord['full_name'] ?? '')),
        'hasEmployeeRecord' => true,
        'recordId' => (int) ($employeeRecord['id'] ?? 0),
    ];
}

function buildServiceRecordResponse(PDO $conn, array $employeeRecord): array
{
    $records = array_map(
        'normalizeRecordRow',
        fetchEmployeeServiceRecords($conn, (int) $employeeRecord['id'])
    );

    $source = 'table';

    if ($records === []) {
        $records = [buildFallbackServiceRecord($employeeRecord)];
        $source = 'profile-fallback';
    }

    return [
        'employee' => buildEmployeePayload($employeeRecord),
        'records' => $records,
        'source' => $source,
    ];
}

function normalizeOptionalString($value): ?string
{
    $normalizedValue = trim((string) $value);
    return $normalizedValue === '' ? null : $normalizedValue;
}

function normalizeRequiredString(array $payload, string $key, string $fieldLabel): string
{
    $value = normalizeOptionalString($payload[$key] ?? '');

    if ($value === null) {
        respond(422, [
            'message' => sprintf('%s is required.', $fieldLabel),
        ]);
    }

    return $value;
}

function normalizeOptionalDateFromPayload(array $payload, string $key, string $fieldLabel): ?string
{
    $value = normalizeOptionalString($payload[$key] ?? '');

    if ($value === null) {
        return null;
    }

    $date = DateTime::createFromFormat('Y-m-d', $value);

    if (!$date || $date->format('Y-m-d') !== $value) {
        respond(422, [
            'message' => sprintf('Please enter a valid %s.', $fieldLabel),
        ]);
    }

    return $value;
}

function normalizeRequiredDateFromPayload(array $payload, string $key, string $fieldLabel): string
{
    $value = normalizeOptionalDateFromPayload($payload, $key, $fieldLabel);

    if ($value === null) {
        respond(422, [
            'message' => sprintf('%s is required.', $fieldLabel),
        ]);
    }

    return $value;
}

function normalizeSalary($value): ?float
{
    $normalizedValue = trim((string) $value);

    if ($normalizedValue === '') {
        return null;
    }

    if (!is_numeric($normalizedValue)) {
        respond(422, [
            'message' => 'Salary must be a valid number.',
        ]);
    }

    $salary = (float) $normalizedValue;

    if ($salary < 0) {
        respond(422, [
            'message' => 'Salary must not be negative.',
        ]);
    }

    return $salary;
}

function normalizeBoolean($value): bool
{
    $normalizedValue = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    return $normalizedValue === null ? false : (bool) $normalizedValue;
}

function normalizeEmploymentStatusValue(string $value): string
{
    $normalizedValue = trim($value);
    $aliasKey = strtolower($normalizedValue);

    return SERVICE_RECORD_EMPLOYMENT_STATUS_ALIASES[$aliasKey] ?? $normalizedValue;
}

function normalizeServiceRecordPayload(array $payload): array
{
    $dateFrom = normalizeRequiredDateFromPayload($payload, 'dateFrom', 'From date');
    $dateTo = normalizeOptionalDateFromPayload($payload, 'dateTo', 'To date');

    if ($dateTo !== null && strcmp($dateFrom, $dateTo) >= 0) {
        respond(422, [
            'message' => 'To date must be later than From date.',
        ]);
    }

    $designation = normalizeRequiredString($payload, 'designation', 'Designation / Position Title');
    $status = normalizeEmploymentStatusValue(
        normalizeRequiredString($payload, 'status', 'Employment Status')
    );
    $salary = normalizeSalary($payload['salary'] ?? '');
    $salaryGrade = normalizeOptionalString($payload['salaryGrade'] ?? '');

    if ($salary === null && $salaryGrade === null) {
        respond(422, [
            'message' => 'Salary or salary grade is required.',
        ]);
    }

    $stationPlace = normalizeRequiredString($payload, 'stationOffice', 'Station / Office');
    $branch = normalizeOptionalString($payload['branch'] ?? '');
    $salaryType = normalizeOptionalString($payload['salaryType'] ?? '');
    $leaveWithoutPayDetails = normalizeOptionalString($payload['leaveWithoutPayDetails'] ?? '');
    $leaveWithoutPay = normalizeBoolean($payload['leaveWithoutPay'] ?? false) || $leaveWithoutPayDetails !== null;
    $separationDate = normalizeOptionalDateFromPayload($payload, 'separationDate', 'separation date');
    $separationCause = normalizeOptionalString($payload['separationCause'] ?? '');

    if (($separationDate === null && $separationCause !== null) || ($separationDate !== null && $separationCause === null)) {
        respond(422, [
            'message' => 'Separation date and cause must be provided together.',
        ]);
    }

    return [
        'branch' => $branch,
        'date_from' => $dateFrom,
        'date_to' => $dateTo,
        'designation' => $designation,
        'employment_status' => $status,
        'leave_without_pay' => $leaveWithoutPay ? 1 : 0,
        'leave_without_pay_details' => $leaveWithoutPayDetails,
        'salary' => $salary,
        'salary_grade' => $salaryGrade,
        'salary_type' => $salaryType,
        'separation_cause' => $separationCause,
        'separation_date' => $separationDate,
        'station_place' => $stationPlace,
    ];
}

function getServiceRecordIdFromQuery(): ?int
{
    $rawId = $_GET['id'] ?? null;
    $recordId = filter_var($rawId, FILTER_VALIDATE_INT);
    return $recordId === false ? null : $recordId;
}

function getEmployeeRecordIdFromQuery(): ?int
{
    if (!array_key_exists('employee_record_id', $_GET) || trim((string) $_GET['employee_record_id']) === '') {
        return null;
    }

    $employeeRecordId = filter_var($_GET['employee_record_id'], FILTER_VALIDATE_INT);

    if ($employeeRecordId === false || (int) $employeeRecordId <= 0) {
        respond(422, [
            'message' => 'A valid employee is required.',
        ]);
    }

    return (int) $employeeRecordId;
}

function canManageEmployeeServiceRecords(array $sessionUser): bool
{
    return in_array(trim((string) ($sessionUser['role'] ?? '')), SERVICE_RECORD_EMPLOYEE_SELECTOR_ROLES, true);
}

function getServiceRecordActorContext(array $sessionUser): array
{
    return [
        'actor_id' => (int) ($sessionUser['id'] ?? 0),
        'actor_name' => trim((string) ($sessionUser['username'] ?? $sessionUser['email'] ?? '')),
        'actor_role' => trim((string) ($sessionUser['role'] ?? '')),
    ];
}

try {
    $sessionUser = getSessionUser();
    $sessionEmail = trim((string) ($sessionUser['email'] ?? ''));

    if ($sessionEmail === '' || !filter_var($sessionEmail, FILTER_VALIDATE_EMAIL)) {
        respond(401, [
            'message' => 'Authentication required. Please sign in again.',
        ]);
    }

    ensureEmployeeServiceRecordsTableExists($conn);

    $requestedEmployeeRecordId = getEmployeeRecordIdFromQuery();
    $canManageEmployeeServiceRecords = canManageEmployeeServiceRecords($sessionUser ?? []);

    if ($requestedEmployeeRecordId !== null && !$canManageEmployeeServiceRecords) {
        respond(403, [
            'message' => 'You are not allowed to manage another employee service record.',
        ]);
    }

    $employeeRecord = $requestedEmployeeRecordId !== null
        ? fetchEmployeeRecordById($conn, $requestedEmployeeRecordId)
        : fetchEmployeeRecordByEmail($conn, $sessionEmail);

    if ($requestedEmployeeRecordId !== null && $employeeRecord === null) {
        respond(404, [
            'message' => 'The selected employee record was not found.',
        ]);
    }

    if ($employeeRecord === null) {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            respond(200, [
                'employee' => [
                    'agencyAddress' => SERVICE_RECORD_AGENCY_ADDRESS,
                    'agencyName' => SERVICE_RECORD_AGENCY_NAME,
                    'dateOfBirth' => null,
                    'departmentName' => SERVICE_RECORD_DEPARTMENT_NAME,
                    'division' => '',
                    'employeeId' => '',
                    'fullName' => trim((string) ($sessionUser['username'] ?? $sessionEmail)),
                    'hasEmployeeRecord' => false,
                    'recordId' => '',
                ],
                'records' => [],
                'source' => 'empty',
            ]);
        }

        respond(422, [
            'message' => 'A linked employee record is required before service records can be changed.',
        ]);
    }

    $employeeRecordId = (int) $employeeRecord['id'];
    $actorContext = getServiceRecordActorContext($sessionUser ?? []);

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, buildServiceRecordResponse($conn, $employeeRecord));
            break;

        case 'POST':
            $recordPayload = normalizeServiceRecordPayload(parseJsonPayload());
            $statement = $conn->prepare(
                'INSERT INTO `employee_service_records`
                    (`employee_id`, `date_from`, `date_to`, `designation`, `employment_status`,
                     `salary`, `salary_grade`, `salary_type`, `station_place`, `branch`,
                     `leave_without_pay`, `leave_without_pay_details`, `separation_date`, `separation_cause`)
                 VALUES
                    (:employee_id, :date_from, :date_to, :designation, :employment_status,
                     :salary, :salary_grade, :salary_type, :station_place, :branch,
                     :leave_without_pay, :leave_without_pay_details, :separation_date, :separation_cause)'
            );
            $statement->execute([
                ...$recordPayload,
                'employee_id' => $employeeRecordId,
            ]);

            $recordId = (int) $conn->lastInsertId();
            $createdRecord = normalizeRecordRow(fetchServiceRecordById($conn, $recordId, $employeeRecordId) ?? []);

            writeAuditLog(
                $conn,
                'service-record',
                'service-record.created',
                'A service record entry was added.',
                'employee_service_record',
                $recordId,
                [
                    'employee_id' => $employeeRecordId,
                    'record' => $createdRecord,
                ],
                $actorContext
            );

            $response = buildServiceRecordResponse($conn, $employeeRecord);
            $response['message'] = 'Service record entry added successfully.';
            $response['record'] = $createdRecord;
            respond(201, $response);
            break;

        case 'PUT':
            $recordId = getServiceRecordIdFromQuery();

            if ($recordId === null) {
                respond(422, [
                    'message' => 'A valid service record id is required.',
                ]);
            }

            $existingRecord = fetchServiceRecordById($conn, $recordId, $employeeRecordId);

            if ($existingRecord === null) {
                respond(404, [
                    'message' => 'The selected service record entry was not found.',
                ]);
            }

            $recordPayload = normalizeServiceRecordPayload(parseJsonPayload());
            $statement = $conn->prepare(
                'UPDATE `employee_service_records`
                 SET
                    `date_from` = :date_from,
                    `date_to` = :date_to,
                    `designation` = :designation,
                    `employment_status` = :employment_status,
                    `salary` = :salary,
                    `salary_grade` = :salary_grade,
                    `salary_type` = :salary_type,
                    `station_place` = :station_place,
                    `branch` = :branch,
                    `leave_without_pay` = :leave_without_pay,
                    `leave_without_pay_details` = :leave_without_pay_details,
                    `separation_date` = :separation_date,
                    `separation_cause` = :separation_cause
                 WHERE `id` = :id
                   AND `employee_id` = :employee_id'
            );
            $statement->execute([
                ...$recordPayload,
                'employee_id' => $employeeRecordId,
                'id' => $recordId,
            ]);

            $updatedRecord = normalizeRecordRow(fetchServiceRecordById($conn, $recordId, $employeeRecordId) ?? []);
            writeAuditLog(
                $conn,
                'service-record',
                'service-record.updated',
                'A service record entry was updated.',
                'employee_service_record',
                $recordId,
                [
                    'employee_id' => $employeeRecordId,
                    'record' => $updatedRecord,
                ],
                $actorContext
            );

            $response = buildServiceRecordResponse($conn, $employeeRecord);
            $response['message'] = 'Service record entry updated successfully.';
            $response['record'] = $updatedRecord;
            respond(200, $response);
            break;

        case 'DELETE':
            $recordId = getServiceRecordIdFromQuery();

            if ($recordId === null) {
                respond(422, [
                    'message' => 'A valid service record id is required.',
                ]);
            }

            $existingRecord = fetchServiceRecordById($conn, $recordId, $employeeRecordId);

            if ($existingRecord === null) {
                respond(404, [
                    'message' => 'The selected service record entry was not found.',
                ]);
            }

            $statement = $conn->prepare(
                'DELETE FROM `employee_service_records`
                 WHERE `id` = :id
                   AND `employee_id` = :employee_id'
            );
            $statement->execute([
                'employee_id' => $employeeRecordId,
                'id' => $recordId,
            ]);

            writeAuditLog(
                $conn,
                'service-record',
                'service-record.deleted',
                'A service record entry was deleted.',
                'employee_service_record',
                $recordId,
                [
                    'employee_id' => $employeeRecordId,
                    'record' => normalizeRecordRow($existingRecord),
                ],
                $actorContext
            );

            $response = buildServiceRecordResponse($conn, $employeeRecord);
            $response['message'] = 'Service record entry deleted successfully.';
            respond(200, $response);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $throwable) {
    error_log('Service record API error: ' . $throwable->getMessage());

    respond(500, [
        'message' => 'Unable to process the service record right now.',
    ]);
}
