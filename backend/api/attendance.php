<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type, X-HRIS-Actor-Id, X-HRIS-Actor-Name, X-HRIS-Actor-Role');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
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
require_once __DIR__ . '/session-guard.php';

const ATTENDANCE_IMPORT_HEADERS = [
    'employee_number',
    'date',
    'time_in_1',
    'time_out_1',
    'time_in_2',
    'time_out_2',
];
const ATTENDANCE_IMPORT_HEADERS_DATETIME = [
    'employee_number',
    'date_time',
    'time_in_1',
    'time_out_1',
    'time_in_2',
    'time_out_2',
];
const ATTENDANCE_SELF_SERVICE_ROLES = [
    'Admin',
    'HR Head',
    'HR Staff',
    'Regional Director',
    'Chief',
    'Employee',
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

function columnExists(PDO $conn, string $tableName, string $columnName): bool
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
        'column_name' => $columnName,
        'table_name' => $tableName,
    ]);

    return (bool) $statement->fetchColumn();
}

function ensureDtrTableExists(PDO $conn): void
{
    $conn->exec(
        "CREATE TABLE IF NOT EXISTS `dtr` (
            `attendance_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `employee_id` VARCHAR(50) NOT NULL,
            `attendance_date` DATE NOT NULL,
            `time_in` TIME DEFAULT NULL,
            `time_out` TIME DEFAULT NULL,
            `time_in_1` TINYINT(1) DEFAULT NULL,
            `time_out_1` TINYINT(1) DEFAULT NULL,
            `time_in_2` TINYINT(1) DEFAULT NULL,
            `time_out_2` TINYINT(1) DEFAULT NULL,
            `time_in_1_value` TIME DEFAULT NULL,
            `time_out_1_value` TIME DEFAULT NULL,
            `time_in_2_value` TIME DEFAULT NULL,
            `time_out_2_value` TIME DEFAULT NULL,
            `status` VARCHAR(50) NOT NULL DEFAULT 'Present',
            `remarks` VARCHAR(255) DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`attendance_id`),
            UNIQUE KEY `uniq_dtr_employee_date` (`employee_id`, `attendance_date`),
            KEY `idx_dtr_attendance_date` (`attendance_date`),
            CONSTRAINT `fk_dtr_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    $biometricColumns = [
        'time_in_1' => 'ALTER TABLE `dtr` ADD COLUMN `time_in_1` TINYINT(1) DEFAULT NULL AFTER `time_out`',
        'time_out_1' => 'ALTER TABLE `dtr` ADD COLUMN `time_out_1` TINYINT(1) DEFAULT NULL AFTER `time_in_1`',
        'time_in_2' => 'ALTER TABLE `dtr` ADD COLUMN `time_in_2` TINYINT(1) DEFAULT NULL AFTER `time_out_1`',
        'time_out_2' => 'ALTER TABLE `dtr` ADD COLUMN `time_out_2` TINYINT(1) DEFAULT NULL AFTER `time_in_2`',
        'time_in_1_value' => 'ALTER TABLE `dtr` ADD COLUMN `time_in_1_value` TIME DEFAULT NULL AFTER `time_out_2`',
        'time_out_1_value' => 'ALTER TABLE `dtr` ADD COLUMN `time_out_1_value` TIME DEFAULT NULL AFTER `time_in_1_value`',
        'time_in_2_value' => 'ALTER TABLE `dtr` ADD COLUMN `time_in_2_value` TIME DEFAULT NULL AFTER `time_out_1_value`',
        'time_out_2_value' => 'ALTER TABLE `dtr` ADD COLUMN `time_out_2_value` TIME DEFAULT NULL AFTER `time_in_2_value`',
    ];

    foreach ($biometricColumns as $columnName => $alterSql) {
        if (!columnExists($conn, 'dtr', $columnName)) {
            $conn->exec($alterSql);
        }
    }
}

function getActorId(): ?int
{
    $actorId = filter_input(INPUT_SERVER, 'HTTP_X_HRIS_ACTOR_ID', FILTER_VALIDATE_INT);

    return $actorId === false ? null : $actorId;
}

function getActorRole(): string
{
    return trim((string) ($_SERVER['HTTP_X_HRIS_ACTOR_ROLE'] ?? ''));
}

function getSelfServiceFlag(): bool
{
    if (!array_key_exists('self', $_GET)) {
        return false;
    }

    $selfService = filter_var($_GET['self'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

    return $selfService === true;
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

function requireSelfServiceActor(PDO $conn): array
{
    $actorUser = fetchActorUser($conn);
    $actorRole = trim((string) ($actorUser['role_name'] ?? getActorRole()));

    if ($actorUser === null || !in_array($actorRole, ATTENDANCE_SELF_SERVICE_ROLES, true)) {
        respond(403, [
            'message' => 'This account is not allowed to access self-service DTR.',
        ]);
    }

    $actorEmail = trim((string) ($actorUser['email'] ?? ''));

    if ($actorEmail === '') {
        respond(422, [
            'message' => 'Unable to identify the employee linked to this account.',
        ]);
    }

    return [
        'email' => $actorEmail,
        'id' => (int) ($actorUser['id'] ?? 0),
        'role' => $actorRole,
    ];
}

function migrateLegacyAttendanceRecords(PDO $conn): void
{
    if (!tableExists($conn, 'attendance_records')) {
        return;
    }

    $conn->exec(
        "INSERT IGNORE INTO `dtr` (
            `employee_id`,
            `attendance_date`,
            `time_in`,
            `time_out`,
            `status`,
            `remarks`,
            `created_at`
        )
        SELECT
            `employees`.`employee_id`,
            `attendance_records`.`attendance_date`,
            `attendance_records`.`time_in`,
            `attendance_records`.`time_out`,
            `attendance_records`.`status`,
            `attendance_records`.`remarks`,
            `attendance_records`.`created_at`
        FROM `attendance_records`
        INNER JOIN `employees` ON `employees`.`id` = `attendance_records`.`employee_record_id`"
    );
}

function fetchAttendance(PDO $conn, ?string $employeeEmail = null): array
{
    $query = "SELECT
            `dtr`.`attendance_id` AS `id`,
            `dtr`.`attendance_id`,
            `dtr`.`employee_id`,
            `dtr`.`employee_id` AS `employee_number`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            `divisions`.`name` AS `division`,
            `designations`.`name` AS `designation`,
            `dtr`.`attendance_date`,
            `dtr`.`time_in`,
            `dtr`.`time_out`,
            CASE
                WHEN `dtr`.`time_in_1` IS NULL THEN IF(`dtr`.`time_in` IS NULL, 0, 1)
                ELSE `dtr`.`time_in_1`
            END AS `time_in_1`,
            CASE
                WHEN `dtr`.`time_out_1` IS NULL THEN IF(`dtr`.`time_out` IS NULL, 0, 1)
                ELSE `dtr`.`time_out_1`
            END AS `time_out_1`,
            COALESCE(`dtr`.`time_in_2`, 0) AS `time_in_2`,
            COALESCE(`dtr`.`time_out_2`, 0) AS `time_out_2`,
            `dtr`.`time_in_1_value`,
            `dtr`.`time_out_1_value`,
            `dtr`.`time_in_2_value`,
            `dtr`.`time_out_2_value`,
            (`dtr`.`time_in_1` IS NOT NULL
                OR `dtr`.`time_out_1` IS NOT NULL
                OR `dtr`.`time_in_2` IS NOT NULL
                OR `dtr`.`time_out_2` IS NOT NULL
                OR `dtr`.`time_in_1_value` IS NOT NULL
                OR `dtr`.`time_out_1_value` IS NOT NULL
                OR `dtr`.`time_in_2_value` IS NOT NULL
                OR `dtr`.`time_out_2_value` IS NOT NULL) AS `biometric_imported`,
            `dtr`.`status`,
            `dtr`.`remarks`,
            `dtr`.`created_at`
         FROM `dtr`
         INNER JOIN `employees` ON `employees`.`employee_id` = `dtr`.`employee_id`
         INNER JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         INNER JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`";
    $params = [];

    if ($employeeEmail !== null && $employeeEmail !== '') {
        $query .= ' WHERE `employees`.`email` = :employee_email';
        $params['employee_email'] = $employeeEmail;
    }

    $query .= ' ORDER BY `dtr`.`attendance_date` DESC, `dtr`.`employee_id` ASC, `dtr`.`attendance_id` DESC';

    $statement = $conn->prepare($query);
    $statement->execute($params);

    return $statement->fetchAll();
}

function normalizeCsvHeader(string $value): string
{
    $value = preg_replace('/^\xEF\xBB\xBF/', '', $value);
    $value = strtolower(trim($value));
    $value = preg_replace('/[^a-z0-9]+/', '_', $value);

    return trim($value, '_');
}

function rowHasData(array $row): bool
{
    foreach ($row as $value) {
        if (trim((string) $value) !== '') {
            return true;
        }
    }

    return false;
}

function normalizeUploadedDate(string $value, int $rowNumber, string $fieldName = 'date'): string
{
    $trimmedValue = trim($value);

    // Strip any time portion from combined datetime values (e.g. "08/01/2024 3:00")
    // by taking only the date part before the first space that is followed by digits
    if (preg_match('/^(\d{1,2}\/\d{1,2}\/\d{4})\s+\d/', $trimmedValue, $matches)) {
        $trimmedValue = $matches[1];
    } elseif (preg_match('/^(\d{4}-\d{2}-\d{2})[\sT]/', $trimmedValue, $matches)) {
        $trimmedValue = $matches[1];
    }

    $formats = ['Y-m-d', 'm/d/Y', 'n/j/Y'];

    foreach ($formats as $format) {
        $date = DateTime::createFromFormat($format, $trimmedValue);

        if ($date && $date->format($format) === $trimmedValue) {
            return $date->format('Y-m-d');
        }
    }

    throw new RuntimeException(sprintf('Row %d: %s must use a valid date format.', $rowNumber, $fieldName));
}

function normalizeUploadedTime(?string $value, int $rowNumber, string $fieldName): ?string
{
    $trimmedValue = trim((string) $value);

    if ($trimmedValue === '') {
        return null;
    }

    $normalizedValue = preg_replace('/\s+/', ' ', $trimmedValue);
    $formats = [
        'H:i:s',
        'H:i',
        'G:i:s',
        'G:i',
        'h:i A',
        'h:i a',
        'h:i:s A',
        'h:i:s a',
        'g:i A',
        'g:i a',
        'g:iA',
        'g:ia',
        'g:i:s A',
        'g:i:s a',
        'g:i:sA',
        'g:i:sa',
    ];

    foreach ($formats as $format) {
        $time = DateTime::createFromFormat($format, $normalizedValue);

        if ($time && $time->format($format) === $normalizedValue) {
            return $time->format('H:i:s');
        }
    }

    $timestamp = strtotime('1970-01-01 ' . $normalizedValue);

    if ($timestamp !== false) {
        return date('H:i:s', $timestamp);
    }

    throw new RuntimeException(sprintf('Row %d: %s must use a valid time format.', $rowNumber, $fieldName));
}

function getUploadedFile(): array
{
    $file = $_FILES['file'] ?? null;

    if (!is_array($file)) {
        respond(422, [
            'message' => 'Please upload a CSV file.',
        ]);
    }

    $uploadError = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);

    if ($uploadError === UPLOAD_ERR_NO_FILE) {
        respond(422, [
            'message' => 'Please choose a CSV file to import.',
        ]);
    }

    if ($uploadError !== UPLOAD_ERR_OK) {
        respond(422, [
            'message' => 'The attendance file could not be uploaded.',
        ]);
    }

    $extension = strtolower((string) pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));

    if ($extension !== 'csv') {
        respond(422, [
            'message' => 'Please upload a .csv file.',
        ]);
    }

    return $file;
}

function employeeExistsByEmployeeId(PDOStatement $statement, string $employeeId): bool
{
    $statement->execute([
        'employee_id' => $employeeId,
    ]);

    return (bool) $statement->fetch();
}

function getExistingAttendanceRecordId(PDOStatement $statement, string $employeeId, string $attendanceDate): ?int
{
    $statement->execute([
        'attendance_date' => $attendanceDate,
        'employee_id' => $employeeId,
    ]);

    $record = $statement->fetch();

    return $record ? (int) $record['attendance_id'] : null;
}

function requireExactCsvHeaders(array $headerRow): array
{
    $normalizedHeaders = array_map(
        static fn($header) => normalizeCsvHeader((string) $header),
        $headerRow
    );

    // Accept both 'date' and 'date_time' column names
    if ($normalizedHeaders === ATTENDANCE_IMPORT_HEADERS) {
        return array_flip($normalizedHeaders);
    }

    if ($normalizedHeaders === ATTENDANCE_IMPORT_HEADERS_DATETIME) {
        // Map 'date_time' to 'date' so the rest of the parser works uniformly
        $flipped = array_flip($normalizedHeaders);
        $flipped['date'] = $flipped['date_time'];
        unset($flipped['date_time']);
        return $flipped;
    }

    throw new RuntimeException(
        'The uploaded file must use exactly these columns in order: '
        . implode(', ', ATTENDANCE_IMPORT_HEADERS)
        . ' (or use date_time instead of date).'
    );
}

function normalizeBiometricFlag(string $value, int $rowNumber, string $fieldName): int
{
    $trimmedValue = trim($value);

    if ($trimmedValue !== '0' && $trimmedValue !== '1') {
        throw new RuntimeException(sprintf('Row %d: %s must be 1 or 0 only.', $rowNumber, $fieldName));
    }

    return (int) $trimmedValue;
}

function normalizeBiometricLogEntry(string $value, int $rowNumber, string $fieldName): array
{
    $trimmedValue = trim($value);

    if ($trimmedValue === '' || $trimmedValue === '0') {
        return [
            'flag' => 0,
            'time' => null,
        ];
    }

    if ($trimmedValue === '1') {
        return [
            'flag' => 1,
            'time' => null,
        ];
    }

    return [
        'flag' => 1,
        'time' => normalizeUploadedTime($trimmedValue, $rowNumber, $fieldName),
    ];
}

function getFirstAvailableTime(?string ...$values): ?string
{
    foreach ($values as $value) {
        $normalizedValue = trim((string) $value);

        if ($normalizedValue !== '') {
            return $normalizedValue;
        }
    }

    return null;
}

function resolveBiometricAttendanceStatus(int $timeIn1, int $timeOut1, int $timeIn2, int $timeOut2): string
{
    if ($timeIn1 === 0 && $timeIn2 === 0) {
        return 'Absent';
    }

    if (($timeIn1 === 1 && $timeOut1 === 0) || ($timeIn2 === 1 && $timeOut2 === 0)) {
        return 'Incomplete';
    }

    return 'Present';
}

function buildImportRowResult(
    int $rowNumber,
    string $status,
    string $message,
    string $employeeNumber = '',
    string $date = '',
    array $flags = []
): array {
    return array_merge([
        'date' => $date,
        'employee_number' => $employeeNumber,
        'message' => $message,
        'row' => $rowNumber,
        'status' => $status,
    ], $flags);
}

function summarizeAttendanceImport(array $results, int $importedCount, int $updatedCount, int $skippedCount, int $errorCount): array
{
    return [
        'errorCount' => $errorCount,
        'errors' => array_values(array_map(
            static fn(array $result) => $result['message'],
            array_filter($results, static fn(array $result) => $result['status'] === 'error')
        )),
        'importedCount' => $importedCount,
        'results' => $results,
        'row_results' => $results,
        'skippedCount' => $skippedCount,
        'updatedCount' => $updatedCount,
        'validCount' => count(array_filter(
            $results,
            static fn(array $result) => in_array($result['status'], ['valid', 'imported', 'updated'], true)
        )),
    ];
}

function parseBiometricAttendanceFile(PDO $conn, array $file): array
{
    $handle = fopen($file['tmp_name'], 'rb');

    if ($handle === false) {
        respond(422, [
            'message' => 'The uploaded attendance file could not be opened.',
        ]);
    }

    $headerRow = fgetcsv($handle);

    if ($headerRow === false) {
        fclose($handle);
        respond(422, [
            'message' => 'The attendance file is empty.',
        ]);
    }

    try {
        $headerIndex = requireExactCsvHeaders($headerRow);
    } catch (RuntimeException $exception) {
        fclose($handle);
        respond(422, [
            'errors' => [$exception->getMessage()],
            'message' => 'The attendance CSV headers are invalid.',
            'row_results' => [],
        ]);
    }

    $employeeLookupStatement = $conn->prepare(
        'SELECT `employee_id` FROM `employees` WHERE `employee_id` = :employee_id LIMIT 1'
    );
    $attendanceLookupStatement = $conn->prepare(
        'SELECT `attendance_id` FROM `dtr` WHERE `employee_id` = :employee_id AND `attendance_date` = :attendance_date LIMIT 1'
    );

    $employeeIdCache = [];
    $records = [];
    $results = [];
    $seenEmployeeDates = [];
    $errorCount = 0;
    $skippedCount = 0;
    $rowNumber = 1;

    try {
        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;

            if (!rowHasData($row)) {
                $skippedCount++;
                $results[] = buildImportRowResult($rowNumber, 'skipped', 'Blank row skipped.');
                continue;
            }

            $rowData = [];

            foreach (ATTENDANCE_IMPORT_HEADERS as $header) {
                $rowData[$header] = trim((string) ($row[$headerIndex[$header]] ?? ''));
            }

            try {
                $employeeNumber = $rowData['employee_number'];

                if ($employeeNumber === '') {
                    throw new RuntimeException(sprintf('Row %d: employee_number is required.', $rowNumber));
                }

                if ($rowData['date'] === '') {
                    throw new RuntimeException(sprintf('Row %d: date is required.', $rowNumber));
                }

                $timeIn1Entry = normalizeBiometricLogEntry($rowData['time_in_1'], $rowNumber, 'time_in_1');
                $timeOut1Entry = normalizeBiometricLogEntry($rowData['time_out_1'], $rowNumber, 'time_out_1');
                $timeIn2Entry = normalizeBiometricLogEntry($rowData['time_in_2'], $rowNumber, 'time_in_2');
                $timeOut2Entry = normalizeBiometricLogEntry($rowData['time_out_2'], $rowNumber, 'time_out_2');
                $timeIn1 = $timeIn1Entry['flag'];
                $timeOut1 = $timeOut1Entry['flag'];
                $timeIn2 = $timeIn2Entry['flag'];
                $timeOut2 = $timeOut2Entry['flag'];

                if ($timeIn1 === 0 && $timeOut1 === 1) {
                    throw new RuntimeException(sprintf('Row %d: time_out_1 cannot be 1 when time_in_1 is 0.', $rowNumber));
                }

                if ($timeIn2 === 0 && $timeOut2 === 1) {
                    throw new RuntimeException(sprintf('Row %d: time_out_2 cannot be 1 when time_in_2 is 0.', $rowNumber));
                }

                if (!array_key_exists($employeeNumber, $employeeIdCache)) {
                    $employeeIdCache[$employeeNumber] = employeeExistsByEmployeeId(
                        $employeeLookupStatement,
                        $employeeNumber
                    );
                }

                if (!$employeeIdCache[$employeeNumber]) {
                    throw new RuntimeException(
                        sprintf('Row %d: employee_number "%s" was not found.', $rowNumber, $employeeNumber)
                    );
                }

                $attendanceDate = normalizeUploadedDate($rowData['date'], $rowNumber, 'date');
                $employeeDateKey = strtoupper($employeeNumber) . '|' . $attendanceDate;

                if (isset($seenEmployeeDates[$employeeDateKey])) {
                    throw new RuntimeException(
                        sprintf(
                            'Row %d: duplicate employee_number/date pair already appears on row %d.',
                            $rowNumber,
                            $seenEmployeeDates[$employeeDateKey]
                        )
                    );
                }

                $seenEmployeeDates[$employeeDateKey] = $rowNumber;
                $existingRecordId = getExistingAttendanceRecordId(
                    $attendanceLookupStatement,
                    $employeeNumber,
                    $attendanceDate
                );
                $flags = [
                    'time_in_1' => $timeIn1,
                    'time_in_1_value' => $timeIn1Entry['time'],
                    'time_in_2' => $timeIn2,
                    'time_in_2_value' => $timeIn2Entry['time'],
                    'time_out_1' => $timeOut1,
                    'time_out_1_value' => $timeOut1Entry['time'],
                    'time_out_2' => $timeOut2,
                    'time_out_2_value' => $timeOut2Entry['time'],
                ];
                $status = resolveBiometricAttendanceStatus($timeIn1, $timeOut1, $timeIn2, $timeOut2);
                $action = $existingRecordId !== null ? 'updated' : 'imported';

                $records[] = array_merge($flags, [
                    'attendance_date' => $attendanceDate,
                    'employee_id' => $employeeNumber,
                    'existing_record_id' => $existingRecordId,
                    'remarks' => 'Imported from biometric CSV.',
                    'result_index' => count($results),
                    'row' => $rowNumber,
                    'status' => $status,
                ]);
                $results[] = buildImportRowResult(
                    $rowNumber,
                    'valid',
                    $existingRecordId !== null
                        ? 'Valid row. Existing attendance record will be updated.'
                        : 'Valid row. New attendance record will be imported.',
                    $employeeNumber,
                    $attendanceDate,
                    array_merge($flags, [
                        'action' => $action,
                        'attendance_status' => $status,
                    ])
                );
            } catch (RuntimeException $exception) {
                $errorCount++;
                $results[] = buildImportRowResult(
                    $rowNumber,
                    'error',
                    $exception->getMessage(),
                    $rowData['employee_number'] ?? '',
                    $rowData['date'] ?? ''
                );
            }
        }

        if (is_resource($handle)) {
            fclose($handle);
        }

        return [
            'errorCount' => $errorCount,
            'records' => $records,
            'results' => $results,
            'skippedCount' => $skippedCount,
        ];
    } catch (Throwable $exception) {
        if (is_resource($handle)) {
            fclose($handle);
        }

        throw $exception;
    }
}

function validateAttendanceFile(PDO $conn, array $file): array
{
    $parsedFile = parseBiometricAttendanceFile($conn, $file);

    return summarizeAttendanceImport(
        $parsedFile['results'],
        count(array_filter($parsedFile['records'], static fn(array $record) => $record['existing_record_id'] === null)),
        count(array_filter($parsedFile['records'], static fn(array $record) => $record['existing_record_id'] !== null)),
        $parsedFile['skippedCount'],
        $parsedFile['errorCount']
    );
}

function importAttendanceFile(PDO $conn, array $file): array
{
    $parsedFile = parseBiometricAttendanceFile($conn, $file);
    $results = $parsedFile['results'];
    $errorCount = $parsedFile['errorCount'];

    if ($errorCount > 0) {
        return summarizeAttendanceImport($results, 0, 0, $parsedFile['skippedCount'], $errorCount);
    }

    if ($parsedFile['records'] === []) {
        return summarizeAttendanceImport($results, 0, 0, $parsedFile['skippedCount'], $errorCount);
    }

    $insertStatement = $conn->prepare(
        'INSERT INTO `dtr` (
            `employee_id`,
            `attendance_date`,
            `time_in`,
            `time_out`,
            `time_in_1`,
            `time_out_1`,
            `time_in_2`,
            `time_out_2`,
            `time_in_1_value`,
            `time_out_1_value`,
            `time_in_2_value`,
            `time_out_2_value`,
            `status`,
            `remarks`
        ) VALUES (
            :employee_id,
            :attendance_date,
            :time_in,
            :time_out,
            :time_in_1,
            :time_out_1,
            :time_in_2,
            :time_out_2,
            :time_in_1_value,
            :time_out_1_value,
            :time_in_2_value,
            :time_out_2_value,
            :status,
            :remarks
        )'
    );
    $updateStatement = $conn->prepare(
        'UPDATE `dtr`
         SET
            `time_in` = :time_in,
            `time_out` = :time_out,
            `time_in_1` = :time_in_1,
            `time_out_1` = :time_out_1,
            `time_in_2` = :time_in_2,
            `time_out_2` = :time_out_2,
            `time_in_1_value` = :time_in_1_value,
            `time_out_1_value` = :time_out_1_value,
            `time_in_2_value` = :time_in_2_value,
            `time_out_2_value` = :time_out_2_value,
            `status` = :status,
            `remarks` = :remarks
         WHERE `attendance_id` = :attendance_id'
    );

    $importedCount = 0;
    $updatedCount = 0;

    $conn->beginTransaction();

    try {
        foreach ($parsedFile['records'] as $record) {
            $params = [
                'remarks' => $record['remarks'],
                'status' => $record['status'],
                'time_in' => getFirstAvailableTime($record['time_in_1_value'], $record['time_in_2_value']),
                'time_in_1' => $record['time_in_1'],
                'time_in_1_value' => $record['time_in_1_value'],
                'time_in_2' => $record['time_in_2'],
                'time_in_2_value' => $record['time_in_2_value'],
                'time_out' => getFirstAvailableTime($record['time_out_2_value'], $record['time_out_1_value']),
                'time_out_1' => $record['time_out_1'],
                'time_out_1_value' => $record['time_out_1_value'],
                'time_out_2' => $record['time_out_2'],
                'time_out_2_value' => $record['time_out_2_value'],
            ];

            if ($record['existing_record_id'] !== null) {
                $updateStatement->execute(array_merge($params, [
                    'attendance_id' => $record['existing_record_id'],
                ]));
                $updatedCount++;
                $results[$record['result_index']]['status'] = 'updated';
                $results[$record['result_index']]['message'] = 'Existing attendance record updated.';
            } else {
                $insertStatement->execute(array_merge($params, [
                    'attendance_date' => $record['attendance_date'],
                    'employee_id' => $record['employee_id'],
                ]));
                $importedCount++;
                $results[$record['result_index']]['status'] = 'imported';
                $results[$record['result_index']]['message'] = 'Attendance record imported.';
            }
        }

        $conn->commit();
    } catch (Throwable $exception) {
        if ($conn->inTransaction()) {
            $conn->rollBack();
        }

        throw $exception;
    }

    return summarizeAttendanceImport(
        $results,
        $importedCount,
        $updatedCount,
        $parsedFile['skippedCount'],
        $errorCount
    );
}

try {
    ensureDtrTableExists($conn);
    migrateLegacyAttendanceRecords($conn);
    $selfServiceMode = getSelfServiceFlag();

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            $selfServiceActor = $selfServiceMode ? requireSelfServiceActor($conn) : null;

            respond(200, [
                'attendance' => fetchAttendance($conn, $selfServiceActor['email'] ?? null),
                'self_service' => $selfServiceMode,
            ]);
            break;

        case 'POST':
            requireRole(['Admin']);

            $action = strtolower(trim((string) ($_POST['action'] ?? $_GET['action'] ?? 'import')));

            if (!in_array($action, ['validate', 'import'], true)) {
                respond(422, [
                    'message' => 'Invalid attendance import action.',
                ]);
            }

            $file = getUploadedFile();
            $importSummary = $action === 'validate'
                ? validateAttendanceFile($conn, $file)
                : importAttendanceFile($conn, $file);

            $hasValidationErrors = $importSummary['errorCount'] > 0;
            $hasImportableRows = ($importSummary['importedCount'] + $importSummary['updatedCount']) > 0;

            if ($hasValidationErrors || !$hasImportableRows) {
                respond(422, [
                    'error_count' => $importSummary['errorCount'],
                    'errors' => array_slice($importSummary['errors'], 0, 25),
                    'imported' => $importSummary['importedCount'],
                    'message' => $hasValidationErrors
                        ? 'Biometric attendance validation failed. Please review the row errors before importing.'
                        : 'No biometric attendance records were found in the uploaded file.',
                    'row_results' => $importSummary['row_results'],
                    'skipped' => $importSummary['skippedCount'],
                    'updated' => $importSummary['updatedCount'],
                    'valid' => $importSummary['validCount'],
                ]);
            }

            respond(200, [
                'attendance' => $action === 'import' ? fetchAttendance($conn) : [],
                'error_count' => $importSummary['errorCount'],
                'errors' => [],
                'imported' => $importSummary['importedCount'],
                'message' => $action === 'validate'
                    ? sprintf(
                        'CSV validated successfully. %d new record%s and %d existing record%s are ready for import.',
                        $importSummary['importedCount'],
                        $importSummary['importedCount'] === 1 ? '' : 's',
                        $importSummary['updatedCount'],
                        $importSummary['updatedCount'] === 1 ? '' : 's'
                    )
                    : sprintf(
                        'Biometric attendance imported successfully. Imported %d new record%s, updated %d existing record%s, and skipped %d blank row%s.',
                        $importSummary['importedCount'],
                        $importSummary['importedCount'] === 1 ? '' : 's',
                        $importSummary['updatedCount'],
                        $importSummary['updatedCount'] === 1 ? '' : 's',
                        $importSummary['skippedCount'],
                        $importSummary['skippedCount'] === 1 ? '' : 's'
                    ),
                'row_results' => $importSummary['row_results'],
                'skipped' => $importSummary['skippedCount'],
                'updated' => $importSummary['updatedCount'],
                'valid' => $importSummary['validCount'],
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $exception) {
    respond(500, [
        'message' => 'Unable to process attendance right now.',
    ]);
}
