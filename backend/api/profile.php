<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type');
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
require __DIR__ . '/app-settings-store.php';
require __DIR__ . '/audit-log-helper.php';
require __DIR__ . '/auth-security-helper.php';
require_once __DIR__ . '/session-guard.php';

const ALLOWED_PROFILE_ROLES = [
    'Admin',
    'HR Head',
    'HR Staff',
    'Chief',
    'Regional Director',
    'Employee',
];
const PROFILE_IMAGE_MAX_BYTES = 5_242_880;
const PROFILE_UPLOAD_RELATIVE_DIR = 'backend/uploads/profile-images';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function usersTableHasLegacyNameColumn(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'name'");
    return (bool) $statement->fetch();
}

function getRequestedRole(): string
{
    return trim((string) ($_GET['role'] ?? $_POST['role'] ?? ''));
}

function getRequestedUserId()
{
    $rawUserId = $_GET['user_id'] ?? $_POST['user_id'] ?? null;
    return filter_var($rawUserId, FILTER_VALIDATE_INT);
}

function getRequestedSessionEmail(): string
{
    return trim((string) ($_GET['email'] ?? $_POST['session_email'] ?? ''));
}

function getCurrentUserActorContext(array $currentUser): array
{
    return [
        'actor_id' => (int) ($currentUser['id'] ?? 0),
        'actor_name' => trim((string) ($currentUser['display_name'] ?? $currentUser['username'] ?? $currentUser['email'] ?? '')),
        'actor_role' => trim((string) ($currentUser['role_name'] ?? '')),
    ];
}

function getPasswordCategoryCount(string $password): int
{
    $matches = [
        preg_match('/[a-z]/', $password) === 1,
        preg_match('/[A-Z]/', $password) === 1,
        preg_match('/\d/', $password) === 1,
        preg_match('/[^A-Za-z0-9]/', $password) === 1,
    ];

    return count(array_filter($matches));
}

function getProjectBasePath(): string
{
    $scriptDirectory = str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '')));
    $projectBasePath = preg_replace('#/backend/api$#', '', rtrim($scriptDirectory, '/'));

    if ($projectBasePath === null || $projectBasePath === '.') {
        return '';
    }

    return $projectBasePath;
}

function normalizeManagedAssetPath(string $path): string
{
    $normalizedPath = trim(str_replace('\\', '/', $path));

    if (
        $normalizedPath === ''
        || preg_match('#^https?://#i', $normalizedPath) === 1
        || str_starts_with($normalizedPath, 'data:')
    ) {
        return $normalizedPath;
    }

    $normalizedPath = '/' . ltrim($normalizedPath, '/');
    $managedDirectoryPath = '/' . PROFILE_UPLOAD_RELATIVE_DIR . '/';
    $managedDirectoryPosition = stripos($normalizedPath, $managedDirectoryPath);

    if ($managedDirectoryPosition === false) {
        return $normalizedPath;
    }

    $managedFilePath = trim(substr(
        $normalizedPath,
        $managedDirectoryPosition + strlen($managedDirectoryPath)
    ), '/');

    if ($managedFilePath === '') {
        return $normalizedPath;
    }

    $projectBasePath = getProjectBasePath();
    return ($projectBasePath !== '' ? $projectBasePath : '') . $managedDirectoryPath . $managedFilePath;
}

function buildPublicUrl(string $path): string
{
    if ($path === '') {
        return '';
    }

    $normalizedPath = normalizeManagedAssetPath($path);

    if (
        preg_match('#^https?://#i', $normalizedPath) === 1
        || str_starts_with($normalizedPath, 'data:')
    ) {
        return $normalizedPath;
    }

    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = trim((string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));

    return $scheme . '://' . $host . $normalizedPath;
}

function normalizeOptionalString(string $value): ?string
{
    $normalizedValue = trim($value);
    return $normalizedValue === '' ? null : $normalizedValue;
}

function normalizeOptionalDate(string $value, string $fieldLabel): ?string
{
    $normalizedValue = trim($value);

    if ($normalizedValue === '') {
        return null;
    }

    $date = DateTime::createFromFormat('Y-m-d', $normalizedValue);

    if (!$date || $date->format('Y-m-d') !== $normalizedValue) {
        respond(422, [
            'message' => sprintf('Please enter a valid %s.', $fieldLabel),
        ]);
    }

    return $normalizedValue;
}

function normalizePhoneNumber(string $value): ?string
{
    $normalizedValue = preg_replace('/\D/', '', trim($value));

    if ($normalizedValue === '') {
        return null;
    }

    if (strlen($normalizedValue) > 11) {
        respond(422, [
            'message' => 'Contact number must not exceed 11 digits.',
        ]);
    }

    return $normalizedValue;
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

function ensureEmployeeProfileSupplementColumns(PDO $conn): void
{
    $columnDefinitions = [
        'spouse_name' => "VARCHAR(150) NULL AFTER `civil_status`",
        'spouse_occupation' => "VARCHAR(150) NULL AFTER `spouse_name`",
        'father_name' => "VARCHAR(150) NULL AFTER `spouse_occupation`",
        'mother_name' => "VARCHAR(150) NULL AFTER `father_name`",
        'highest_education' => "VARCHAR(150) NULL AFTER `mother_name`",
        'school_name' => "VARCHAR(180) NULL AFTER `highest_education`",
        'education_course' => "VARCHAR(180) NULL AFTER `school_name`",
        'year_graduated' => "VARCHAR(20) NULL AFTER `education_course`",
        'emergency_contact_name' => "VARCHAR(150) NULL AFTER `year_graduated`",
        'emergency_contact_relationship' => "VARCHAR(100) NULL AFTER `emergency_contact_name`",
        'emergency_contact_phone' => "VARCHAR(30) NULL AFTER `emergency_contact_relationship`",
        'emergency_contact_address' => "VARCHAR(255) NULL AFTER `emergency_contact_phone`",
    ];

    foreach ($columnDefinitions as $columnName => $definition) {
        if (columnExists($conn, 'employees', $columnName)) {
            continue;
        }

        $conn->exec(sprintf(
            'ALTER TABLE `employees` ADD COLUMN `%s` %s',
            $columnName,
            $definition
        ));
    }
}

function splitFullName(string $fullName, array $fallbackNames = []): array
{
    $normalizedFullName = preg_replace('/\s+/', ' ', trim($fullName)) ?? '';

    if ($normalizedFullName === '') {
        return [
            'first_name' => (string) ($fallbackNames['first_name'] ?? ''),
            'middle_name' => normalizeOptionalString((string) ($fallbackNames['middle_name'] ?? '')),
            'last_name' => (string) ($fallbackNames['last_name'] ?? ''),
        ];
    }

    $nameParts = array_values(array_filter(explode(' ', $normalizedFullName), static fn ($part) => $part !== ''));

    if (count($nameParts) === 1) {
        $singleName = $nameParts[0];

        return [
            'first_name' => $singleName,
            'middle_name' => normalizeOptionalString((string) ($fallbackNames['middle_name'] ?? '')),
            'last_name' => (string) ($fallbackNames['last_name'] ?? $singleName),
        ];
    }

    $firstName = array_shift($nameParts);
    $lastName = array_pop($nameParts);

    return [
        'first_name' => $firstName,
        'middle_name' => normalizeOptionalString(implode(' ', $nameParts)),
        'last_name' => $lastName ?: (string) ($fallbackNames['last_name'] ?? ''),
    ];
}

function fetchCurrentUser(PDO $conn, int $userId, string $email, string $roleName, bool $hasLegacyNameColumn): ?array
{
    $displayNameSelect = $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`users`.`username`, ''), `users`.`name`, `users`.`email`) AS `display_name`"
        : "COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`) AS `display_name`";
    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            COALESCE(`users`.`username`, '') AS `username`,
            {$displayNameSelect},
            COALESCE(`users`.`email`, '') AS `email`,
            COALESCE(`users`.`created_at`, NULL) AS `created_at`,
            COALESCE(`users`.`password_hash`, '') AS `password_hash`,
            COALESCE(`roles`.`name`, '') AS `role_name`,
            COALESCE(`status_lookup`.`name`, '') AS `status_name`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`id` = :user_id
           AND `users`.`email` = :email
           AND `roles`.`name` = :role_name
         LIMIT 1"
    );
    $statement->execute([
        'email' => $email,
        'role_name' => $roleName,
        'user_id' => $userId,
    ]);

    $user = $statement->fetch();
    return $user ?: null;
}

function fetchEmployeeProfileByEmail(PDO $conn, string $email): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            `employees`.`date_of_birth`,
            `employees`.`address`,
            `employees`.`city`,
            `employees`.`province`,
            `employees`.`zip_code`,
            `employees`.`gender`,
            `employees`.`email`,
            `employees`.`phone`,
            `employees`.`profile_image`,
            `employees`.`e_signature`,
            `employees`.`civil_status`,
            `employees`.`spouse_name`,
            `employees`.`spouse_occupation`,
            `employees`.`father_name`,
            `employees`.`mother_name`,
            `employees`.`highest_education`,
            `employees`.`school_name`,
            `employees`.`education_course`,
            `employees`.`year_graduated`,
            `employees`.`emergency_contact_name`,
            `employees`.`emergency_contact_relationship`,
            `employees`.`emergency_contact_phone`,
            `employees`.`emergency_contact_address`,
            `employees`.`date_hired`,
            `employees`.`employment_status`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            `employees`.`division_id`,
            `employees`.`designation_id`,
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

function fetchEmployeeProfileById(PDO $conn, int $employeeRecordId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `employees`.`id`,
            `employees`.`employee_id`,
            `employees`.`first_name`,
            `employees`.`middle_name`,
            `employees`.`last_name`,
            TRIM(CONCAT(
                `employees`.`first_name`,
                ' ',
                COALESCE(CONCAT(`employees`.`middle_name`, ' '), ''),
                `employees`.`last_name`
            )) AS `full_name`,
            `employees`.`date_of_birth`,
            `employees`.`address`,
            `employees`.`city`,
            `employees`.`province`,
            `employees`.`zip_code`,
            `employees`.`gender`,
            `employees`.`email`,
            `employees`.`phone`,
            `employees`.`profile_image`,
            `employees`.`e_signature`,
            `employees`.`civil_status`,
            `employees`.`spouse_name`,
            `employees`.`spouse_occupation`,
            `employees`.`father_name`,
            `employees`.`mother_name`,
            `employees`.`highest_education`,
            `employees`.`school_name`,
            `employees`.`education_course`,
            `employees`.`year_graduated`,
            `employees`.`emergency_contact_name`,
            `employees`.`emergency_contact_relationship`,
            `employees`.`emergency_contact_phone`,
            `employees`.`emergency_contact_address`,
            `employees`.`date_hired`,
            `employees`.`employment_status`,
            `employees`.`salary_rate`,
            `employees`.`status`,
            `employees`.`division_id`,
            `employees`.`designation_id`,
            COALESCE(`divisions`.`name`, '') AS `division`,
            COALESCE(`designations`.`name`, '') AS `designation`
         FROM `employees`
         LEFT JOIN `divisions` ON `divisions`.`id` = `employees`.`division_id`
         LEFT JOIN `designations` ON `designations`.`id` = `employees`.`designation_id`
         WHERE `employees`.`id` = :employee_id
         LIMIT 1"
    );
    $statement->execute([
        'employee_id' => $employeeRecordId,
    ]);

    $employee = $statement->fetch();
    return $employee ?: null;
}

function ensureUniqueUserEmail(PDO $conn, string $email, int $currentUserId): void
{
    $statement = $conn->prepare(
        'SELECT `id`
         FROM `users`
         WHERE `email` = :email
           AND `id` <> :user_id
         LIMIT 1'
    );
    $statement->execute([
        'email' => $email,
        'user_id' => $currentUserId,
    ]);

    if ($statement->fetch()) {
        respond(409, [
            'message' => 'That email address is already assigned to another account.',
        ]);
    }
}

function ensureUniqueEmployeeEmail(PDO $conn, string $email, ?int $employeeRecordId): void
{
    $query = 'SELECT `id`
              FROM `employees`
              WHERE `email` = :email';
    $params = [
        'email' => $email,
    ];

    if ($employeeRecordId !== null) {
        $query .= ' AND `id` <> :employee_id';
        $params['employee_id'] = $employeeRecordId;
    }

    $query .= ' LIMIT 1';
    $statement = $conn->prepare($query);
    $statement->execute($params);

    if ($statement->fetch()) {
        respond(409, [
            'message' => 'That email address is already linked to another employee profile.',
        ]);
    }
}

function ensureUploadDirectoryExists(string $directoryPath): void
{
    if (is_dir($directoryPath)) {
        return;
    }

    if (!mkdir($directoryPath, 0777, true) && !is_dir($directoryPath)) {
        respond(500, [
            'message' => 'Unable to prepare the profile image upload directory.',
        ]);
    }
}

function deleteManagedProfileImage(string $imagePath): void
{
    $normalizedImagePath = normalizeManagedAssetPath($imagePath);

    if (
        $normalizedImagePath === ''
        || preg_match('#^https?://#i', $normalizedImagePath) === 1
        || str_starts_with($normalizedImagePath, 'data:')
    ) {
        return;
    }

    $projectBasePath = getProjectBasePath();
    $managedPrefix = ($projectBasePath !== '' ? $projectBasePath . '/' : '/') . PROFILE_UPLOAD_RELATIVE_DIR . '/';

    if (!str_starts_with($normalizedImagePath, $managedPrefix)) {
        return;
    }

    $relativePath = ltrim(substr($normalizedImagePath, strlen($projectBasePath)), '/\\');
    $absolutePath = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);

    if (is_file($absolutePath)) {
        @unlink($absolutePath);
    }
}

function storeUploadedProfileImage(array $file): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return '';
    }

    if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
        respond(422, [
            'message' => 'Unable to upload the selected profile image.',
        ]);
    }

    $fileSize = (int) ($file['size'] ?? 0);

    if ($fileSize <= 0 || $fileSize > PROFILE_IMAGE_MAX_BYTES) {
        respond(422, [
            'message' => 'Profile image must be smaller than 5 MB.',
        ]);
    }

    $temporaryPath = (string) ($file['tmp_name'] ?? '');

    if ($temporaryPath === '' || !is_uploaded_file($temporaryPath)) {
        respond(422, [
            'message' => 'The uploaded profile image is invalid.',
        ]);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = (string) $finfo->file($temporaryPath);
    $extensionByMimeType = [
        'image/gif' => 'gif',
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    if (!isset($extensionByMimeType[$mimeType])) {
        respond(422, [
            'message' => 'Please upload a JPG, PNG, GIF, or WebP profile image.',
        ]);
    }

    $uploadDirectory = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'profile-images';
    ensureUploadDirectoryExists($uploadDirectory);

    try {
        $fileName = sprintf(
            'profile-%s-%s.%s',
            gmdate('YmdHis'),
            bin2hex(random_bytes(6)),
            $extensionByMimeType[$mimeType]
        );
    } catch (Throwable $throwable) {
        $fileName = sprintf(
            'profile-%s-%s.%s',
            gmdate('YmdHis'),
            uniqid('', true),
            $extensionByMimeType[$mimeType]
        );
    }

    $destinationPath = $uploadDirectory . DIRECTORY_SEPARATOR . $fileName;

    if (!move_uploaded_file($temporaryPath, $destinationPath)) {
        respond(500, [
            'message' => 'Unable to save the uploaded profile image right now.',
        ]);
    }

    $projectBasePath = getProjectBasePath();
    return ($projectBasePath !== '' ? $projectBasePath . '/' : '/') . PROFILE_UPLOAD_RELATIVE_DIR . '/' . $fileName;
}

function buildProfilePayload(array $currentUser, ?array $employeeProfile, array $passwordExpiryState): array
{
    $fullName = trim((string) ($employeeProfile['full_name'] ?? ''));
    $displayName = trim((string) ($currentUser['display_name'] ?? $currentUser['username'] ?? $currentUser['email'] ?? ''));
    $profileImagePath = trim((string) ($employeeProfile['profile_image'] ?? ''));
    $signaturePath = trim((string) ($employeeProfile['e_signature'] ?? ''));
    $address = trim((string) ($employeeProfile['address'] ?? ''));

    if ($address === '') {
        $address = implode(', ', array_filter([
            trim((string) ($employeeProfile['city'] ?? '')),
            trim((string) ($employeeProfile['province'] ?? '')),
            trim((string) ($employeeProfile['zip_code'] ?? '')),
        ]));
    }

    return [
        'profile' => [
            'address' => $address,
            'civilStatus' => trim((string) ($employeeProfile['civil_status'] ?? '')),
            'contactNumber' => trim((string) ($employeeProfile['phone'] ?? '')),
            'dateHired' => trim((string) ($employeeProfile['date_hired'] ?? '')),
            'dateOfBirth' => trim((string) ($employeeProfile['date_of_birth'] ?? '')),
            'departmentOrDivision' => trim((string) ($employeeProfile['division'] ?? '')),
            'email' => trim((string) ($currentUser['email'] ?? '')),
            'eSignatureUrl' => buildPublicUrl($signaturePath),
            'employeeRecordId' => $employeeProfile !== null ? (int) $employeeProfile['id'] : null,
            'employeeId' => trim((string) ($employeeProfile['employee_id'] ?? '')),
            'employmentStatus' => trim((string) ($employeeProfile['employment_status'] ?? '')),
            'fullName' => $fullName !== '' ? $fullName : $displayName,
            'gender' => trim((string) ($employeeProfile['gender'] ?? '')),
            'hasEmployeeRecord' => $employeeProfile !== null,
            'highestEducation' => trim((string) ($employeeProfile['highest_education'] ?? '')),
            'schoolName' => trim((string) ($employeeProfile['school_name'] ?? '')),
            'educationCourse' => trim((string) ($employeeProfile['education_course'] ?? '')),
            'yearGraduated' => trim((string) ($employeeProfile['year_graduated'] ?? '')),
            'spouseName' => trim((string) ($employeeProfile['spouse_name'] ?? '')),
            'spouseOccupation' => trim((string) ($employeeProfile['spouse_occupation'] ?? '')),
            'fatherName' => trim((string) ($employeeProfile['father_name'] ?? '')),
            'motherName' => trim((string) ($employeeProfile['mother_name'] ?? '')),
            'emergencyContactName' => trim((string) ($employeeProfile['emergency_contact_name'] ?? '')),
            'emergencyContactRelationship' => trim((string) ($employeeProfile['emergency_contact_relationship'] ?? '')),
            'emergencyContactNumber' => trim((string) ($employeeProfile['emergency_contact_phone'] ?? '')),
            'emergencyContactAddress' => trim((string) ($employeeProfile['emergency_contact_address'] ?? '')),
            'positionOrRole' => trim((string) ($employeeProfile['designation'] ?? $currentUser['role_name'] ?? '')),
            'profileImageUrl' => buildPublicUrl($profileImagePath),
            'passwordExpiry' => $passwordExpiryState,
            'role' => trim((string) ($currentUser['role_name'] ?? '')),
            'salaryRate' => trim((string) ($employeeProfile['salary_rate'] ?? '')),
            'status' => trim((string) ($employeeProfile['status'] ?? '')),
        ],
        'sessionUser' => [
            'email' => trim((string) ($currentUser['email'] ?? '')),
            'id' => (int) ($currentUser['id'] ?? 0),
            'passwordExpiry' => $passwordExpiryState,
            'role' => trim((string) ($currentUser['role_name'] ?? '')),
            'status' => trim((string) ($currentUser['status_name'] ?? '')),
            'username' => trim((string) ($currentUser['username'] ?? '')),
        ],
    ];
}

try {
    $requestedRole = getRequestedRole();
    $requestedUserId = getRequestedUserId();
    $requestedSessionEmail = getRequestedSessionEmail();

    if (!in_array($requestedRole, ALLOWED_PROFILE_ROLES, true)) {
        respond(403, [
            'message' => 'This role is not allowed to access the self-service profile page.',
        ]);
    }

    if ($requestedUserId === false || $requestedUserId === null || $requestedUserId < 1) {
        respond(422, [
            'message' => 'A valid user id is required.',
        ]);
    }

    if ($requestedSessionEmail === '' || !filter_var($requestedSessionEmail, FILTER_VALIDATE_EMAIL)) {
        respond(422, [
            'message' => 'A valid session email is required.',
        ]);
    }

    $hasLegacyNameColumn = usersTableHasLegacyNameColumn($conn);
    $currentUser = fetchCurrentUser(
        $conn,
        (int) $requestedUserId,
        $requestedSessionEmail,
        $requestedRole,
        $hasLegacyNameColumn
    );

    if ($currentUser === null) {
        respond(403, [
            'message' => 'You are not authorized to access this profile.',
        ]);
    }

    ensureEmployeeProfileSupplementColumns($conn);
    $appSettings = fetchAppSettings($conn);
    ensureUserPasswordMetadataTableExists($conn);
    $passwordExpiryState = getUserPasswordExpiryState(
        $conn,
        (int) $currentUser['id'],
        (int) ($appSettings['password_expiry_days'] ?? 0),
        $currentUser['created_at'] ?? null
    );

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        respond(200, buildProfilePayload(
            $currentUser,
            fetchEmployeeProfileByEmail($conn, $currentUser['email']),
            $passwordExpiryState
        ));
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        respond(405, [
            'message' => 'Method not allowed.',
        ]);
    }

    migrateLegacyUserSecurityStateTable($conn);

    $employeeProfile = fetchEmployeeProfileByEmail($conn, $currentUser['email']);
    $nextEmail = trim((string) ($_POST['email'] ?? $currentUser['email']));
    $fullName = trim((string) ($_POST['full_name'] ?? ($employeeProfile['full_name'] ?? '')));
    $contactNumber = normalizePhoneNumber((string) ($_POST['contact_number'] ?? ($employeeProfile['phone'] ?? '')));
    $dateOfBirth = normalizeOptionalDate(
        (string) ($_POST['date_of_birth'] ?? ($employeeProfile['date_of_birth'] ?? '')),
        'date of birth'
    );
    $gender = normalizeOptionalString((string) ($_POST['gender'] ?? ($employeeProfile['gender'] ?? '')));
    $civilStatus = normalizeOptionalString((string) ($_POST['civil_status'] ?? ($employeeProfile['civil_status'] ?? '')));
    $address = normalizeOptionalString((string) ($_POST['address'] ?? ($employeeProfile['address'] ?? '')));
    $spouseName = normalizeOptionalString((string) ($_POST['spouse_name'] ?? ($employeeProfile['spouse_name'] ?? '')));
    $spouseOccupation = normalizeOptionalString((string) ($_POST['spouse_occupation'] ?? ($employeeProfile['spouse_occupation'] ?? '')));
    $fatherName = normalizeOptionalString((string) ($_POST['father_name'] ?? ($employeeProfile['father_name'] ?? '')));
    $motherName = normalizeOptionalString((string) ($_POST['mother_name'] ?? ($employeeProfile['mother_name'] ?? '')));
    $highestEducation = normalizeOptionalString((string) ($_POST['highest_education'] ?? ($employeeProfile['highest_education'] ?? '')));
    $schoolName = normalizeOptionalString((string) ($_POST['school_name'] ?? ($employeeProfile['school_name'] ?? '')));
    $educationCourse = normalizeOptionalString((string) ($_POST['education_course'] ?? ($employeeProfile['education_course'] ?? '')));
    $yearGraduated = normalizeOptionalString((string) ($_POST['year_graduated'] ?? ($employeeProfile['year_graduated'] ?? '')));
    $emergencyContactName = normalizeOptionalString((string) ($_POST['emergency_contact_name'] ?? ($employeeProfile['emergency_contact_name'] ?? '')));
    $emergencyContactRelationship = normalizeOptionalString((string) ($_POST['emergency_contact_relationship'] ?? ($employeeProfile['emergency_contact_relationship'] ?? '')));
    $emergencyContactPhone = normalizePhoneNumber((string) ($_POST['emergency_contact_phone'] ?? ($employeeProfile['emergency_contact_phone'] ?? '')));
    $emergencyContactAddress = normalizeOptionalString((string) ($_POST['emergency_contact_address'] ?? ($employeeProfile['emergency_contact_address'] ?? '')));
    $eSignature = normalizeOptionalString((string) ($_POST['e_signature'] ?? ($employeeProfile['e_signature'] ?? '')));
    $currentPassword = (string) ($_POST['current_password'] ?? '');
    $newPassword = (string) ($_POST['new_password'] ?? '');
    $passwordChangeRequested = $currentPassword !== '' || $newPassword !== '';
    $actorContext = getCurrentUserActorContext($currentUser);

    if (!filter_var($nextEmail, FILTER_VALIDATE_EMAIL)) {
        respond(422, [
            'message' => 'Please enter a valid email address.',
        ]);
    }

    ensureUniqueUserEmail($conn, $nextEmail, (int) $currentUser['id']);
    ensureUniqueEmployeeEmail($conn, $nextEmail, $employeeProfile ? (int) $employeeProfile['id'] : null);

    if ($passwordChangeRequested) {
        if ($currentPassword === '') {
            respond(422, [
                'message' => 'Current password is required to change your password.',
            ]);
        }

        if (!password_verify($currentPassword, (string) ($currentUser['password_hash'] ?? ''))) {
            respond(422, [
                'message' => 'Current password is incorrect.',
            ]);
        }

        if ($newPassword === '') {
            respond(422, [
                'message' => 'New password is required.',
            ]);
        }

        if (
            strlen($newPassword) < (int) $appSettings['password_min_length'] ||
            strlen($newPassword) > (int) ($appSettings['password_max_length'] ?? 64) ||
            getPasswordCategoryCount($newPassword) < (int) $appSettings['password_min_category_count']
        ) {
            respond(422, [
                'message' => 'Password does not meet the current security policy requirements.',
            ]);
        }
    }

    $uploadedImagePath = '';

    if (isset($_FILES['profile_image_file'])) {
        $uploadedImagePath = storeUploadedProfileImage($_FILES['profile_image_file']);
    }

    if ($uploadedImagePath !== '' && $employeeProfile === null) {
        deleteManagedProfileImage($uploadedImagePath);
        respond(422, [
            'message' => 'A linked employee record is required to update your profile image.',
        ]);
    }

    $conn->beginTransaction();

    try {
        $updateUserStatement = $conn->prepare(
            'UPDATE `users`
             SET `email` = :email' . ($passwordChangeRequested ? ', `password_hash` = :password_hash' : '') . '
             WHERE `id` = :user_id'
        );
        $userParams = [
            'email' => $nextEmail,
            'user_id' => (int) $currentUser['id'],
        ];

        if ($passwordChangeRequested) {
            $userParams['password_hash'] = password_hash($newPassword, PASSWORD_DEFAULT);
        }

        $updateUserStatement->execute($userParams);

        if ($passwordChangeRequested) {
            touchUserPasswordUpdatedAt($conn, (int) $currentUser['id']);
            clearUserSecurityState($conn, (int) $currentUser['id']);
        }

        if ($employeeProfile !== null) {
            $nextNames = splitFullName($fullName, $employeeProfile);
            $nextProfileImagePath = $uploadedImagePath !== ''
                ? $uploadedImagePath
                : trim((string) ($employeeProfile['profile_image'] ?? ''));
            $updateEmployeeStatement = $conn->prepare(
                'UPDATE `employees`
                 SET
                    `first_name` = :first_name,
                    `middle_name` = :middle_name,
                    `last_name` = :last_name,
                    `date_of_birth` = :date_of_birth,
                    `address` = :address,
                    `gender` = :gender,
                    `email` = :email,
                    `phone` = :phone,
                    `profile_image` = :profile_image,
                    `e_signature` = :e_signature,
                    `civil_status` = :civil_status,
                    `spouse_name` = :spouse_name,
                    `spouse_occupation` = :spouse_occupation,
                    `father_name` = :father_name,
                    `mother_name` = :mother_name,
                    `highest_education` = :highest_education,
                    `school_name` = :school_name,
                    `education_course` = :education_course,
                    `year_graduated` = :year_graduated,
                    `emergency_contact_name` = :emergency_contact_name,
                    `emergency_contact_relationship` = :emergency_contact_relationship,
                    `emergency_contact_phone` = :emergency_contact_phone,
                    `emergency_contact_address` = :emergency_contact_address
                 WHERE `id` = :employee_id'
            );
            $updateEmployeeStatement->execute([
                'address' => $address,
                'civil_status' => $civilStatus,
                'date_of_birth' => $dateOfBirth,
                'education_course' => $educationCourse,
                'email' => $nextEmail,
                'e_signature' => $eSignature,
                'emergency_contact_address' => $emergencyContactAddress,
                'emergency_contact_name' => $emergencyContactName,
                'emergency_contact_phone' => $emergencyContactPhone,
                'emergency_contact_relationship' => $emergencyContactRelationship,
                'employee_id' => (int) $employeeProfile['id'],
                'father_name' => $fatherName,
                'first_name' => $nextNames['first_name'],
                'gender' => $gender,
                'highest_education' => $highestEducation,
                'last_name' => $nextNames['last_name'],
                'middle_name' => $nextNames['middle_name'],
                'mother_name' => $motherName,
                'phone' => $contactNumber,
                'profile_image' => $nextProfileImagePath !== '' ? $nextProfileImagePath : null,
                'school_name' => $schoolName,
                'spouse_name' => $spouseName,
                'spouse_occupation' => $spouseOccupation,
                'year_graduated' => $yearGraduated,
            ]);
        }

        $conn->commit();
    } catch (Throwable $throwable) {
        if ($conn->inTransaction()) {
            $conn->rollBack();
        }

        if ($uploadedImagePath !== '') {
            deleteManagedProfileImage($uploadedImagePath);
        }

        throw $throwable;
    }

    if ($uploadedImagePath !== '' && $employeeProfile !== null) {
        deleteManagedProfileImage((string) ($employeeProfile['profile_image'] ?? ''));
    }

    writeAuditLog(
        $conn,
        'profile',
        $passwordChangeRequested ? 'profile.updated-with-password' : 'profile.updated',
        'A user updated their profile details.',
        'user',
        (int) $currentUser['id'],
        [
            'email_changed' => $nextEmail !== (string) ($currentUser['email'] ?? ''),
            'has_employee_record' => $employeeProfile !== null,
            'password_changed' => $passwordChangeRequested,
        ],
        $actorContext
    );

    $refreshedUser = fetchCurrentUser(
        $conn,
        (int) $currentUser['id'],
        $nextEmail,
        $requestedRole,
        $hasLegacyNameColumn
    );
    $refreshedEmployee = $employeeProfile !== null
        ? fetchEmployeeProfileById($conn, (int) $employeeProfile['id'])
        : fetchEmployeeProfileByEmail($conn, $nextEmail);

    if ($refreshedUser === null) {
        respond(500, [
            'message' => 'Profile updated, but the latest account details could not be reloaded.',
        ]);
    }

    respond(200, [
        ...buildProfilePayload(
            $refreshedUser,
            $refreshedEmployee,
            getUserPasswordExpiryState(
                $conn,
                (int) $refreshedUser['id'],
                (int) ($appSettings['password_expiry_days'] ?? 0),
                $refreshedUser['created_at'] ?? null
            )
        ),
        'message' => 'Profile updated successfully.',
    ]);
} catch (PDOException $exception) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    respond(500, [
        'message' => 'Unable to process your profile right now.',
    ]);
} catch (Throwable $throwable) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    respond(500, [
        'message' => 'Unable to process your profile right now.',
    ]);
}
