<?php
/**
 * Ensures there are 200 dummy employee login accounts.
 *
 * Run from the project root:
 * php backend/database/seed_dummy_employees.php
 *
 * Dummy accounts use password: 123
 */

require __DIR__ . '/../api/connection-pdo.php';

const DUMMY_EMPLOYEE_TARGET = 200;
const DUMMY_EMPLOYEE_PREFIX = 'DUMMY2026-';
const DUMMY_PASSWORD = '123';

function tableExists(PDO $conn, string $tableName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`TABLES`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = :table_name
         LIMIT 1'
    );
    $statement->execute(['table_name' => $tableName]);

    return (bool) $statement->fetchColumn();
}

function getLookupId(PDO $conn, string $tableName, string $name): int
{
    $statement = $conn->prepare("SELECT `id` FROM `$tableName` WHERE LOWER(`name`) = LOWER(:name) LIMIT 1");
    $statement->execute(['name' => $name]);
    $id = filter_var($statement->fetchColumn(), FILTER_VALIDATE_INT);

    if ($id === false || $id < 1) {
        throw new RuntimeException("Missing required lookup value: $tableName.$name");
    }

    return (int) $id;
}

function sanitizeSlugPart(string $value): string
{
    $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '', $value) ?? '');
    return $slug !== '' ? $slug : 'employee';
}

function reserveUniqueValue(string $base, string $suffix, array &$usedValues): string
{
    $candidate = $base . $suffix;
    $counter = 2;

    while (isset($usedValues[strtolower($candidate)])) {
        $candidate = $base . $counter . $suffix;
        $counter += 1;
    }

    $usedValues[strtolower($candidate)] = true;
    return $candidate;
}

function getUsedColumnValues(PDO $conn, string $tableName, string $columnName): array
{
    $usedValues = [];
    $rows = $conn->query("SELECT `$columnName` FROM `$tableName`")->fetchAll(PDO::FETCH_COLUMN);

    foreach ($rows as $row) {
        $value = strtolower(trim((string) $row));
        if ($value !== '') {
            $usedValues[$value] = true;
        }
    }

    return $usedValues;
}

function getNextDummyEmployeeNumber(PDO $conn): int
{
    $statement = $conn->prepare(
        'SELECT `employee_id`
         FROM `employees`
         WHERE `employee_id` LIKE :prefix'
    );
    $statement->execute(['prefix' => DUMMY_EMPLOYEE_PREFIX . '%']);

    $maxNumber = 0;
    $pattern = '/^' . preg_quote(DUMMY_EMPLOYEE_PREFIX, '/') . '(\d+)$/';

    foreach ($statement->fetchAll(PDO::FETCH_COLUMN) as $employeeId) {
        if (preg_match($pattern, (string) $employeeId, $matches) === 1) {
            $maxNumber = max($maxNumber, (int) $matches[1]);
        }
    }

    return $maxNumber + 1;
}

$firstNamesMale = [
    'Juan', 'Jose', 'Miguel', 'Carlos', 'Antonio', 'Rafael', 'Manuel', 'Roberto',
    'Fernando', 'Ricardo', 'Eduardo', 'Francisco', 'Gabriel', 'Luis', 'Ramon',
    'Andres', 'Marco', 'Diego', 'Sergio', 'Arturo', 'Enrique', 'Oscar',
    'Reynaldo', 'Rolando', 'Danilo', 'Nestor', 'Romeo', 'Renato', 'Armando',
    'Alfredo', 'Patrick', 'Vincent', 'Adrian', 'Bryan', 'Kenneth', 'Marvin',
    'Jerome', 'Jayson', 'Angelo', 'Aldrin',
];
$firstNamesFemale = [
    'Maria', 'Ana', 'Rosa', 'Carmen', 'Teresa', 'Elena', 'Lucia', 'Patricia',
    'Gloria', 'Cristina', 'Isabel', 'Pilar', 'Rosario', 'Angela', 'Beatriz',
    'Catherine', 'Diana', 'Emily', 'Fatima', 'Grace', 'Hannah', 'Irene',
    'Jennifer', 'Karen', 'Lorna', 'Michelle', 'Nina', 'Olivia', 'Paula',
    'Rachel', 'Sarah', 'Vanessa', 'Andrea', 'Bianca', 'Celeste', 'Denise',
    'Erica', 'Hazel', 'Janine', 'Katrina',
];
$lastNames = [
    'Santos', 'Reyes', 'Cruz', 'Bautista', 'Garcia', 'Torres', 'Ramos',
    'Mendoza', 'Rivera', 'Flores', 'Gonzales', 'Lopez', 'Martinez',
    'Rodriguez', 'Hernandez', 'Perez', 'Castillo', 'Morales', 'Villanueva',
    'Dela Cruz', 'Aquino', 'Santiago', 'Navarro', 'Valdez', 'Salazar',
    'Aguilar', 'Miranda', 'Pascual', 'Castro', 'Soriano', 'Dizon', 'Mercado',
    'Ignacio', 'Tolentino', 'Manalo', 'Francisco', 'De Leon', 'De Guzman',
    'Del Rosario', 'Marquez',
];
$middleInitials = range('A', 'Z');
$civilStatuses = ['Single', 'Married', 'Widowed', 'Separated'];
$employmentTypes = ['Regular', 'JO', 'Contractual'];
$provinces = [
    'Cagayan' => ['Tuguegarao', 'Gattaran', 'Aparri', 'Lal-lo', 'Enrile'],
    'Isabela' => ['Ilagan', 'Cauayan', 'Santiago', 'Roxas', 'Echague'],
    'Nueva Vizcaya' => ['Bayombong', 'Solano', 'Bambang', 'Aritao', 'Kasibu'],
    'Quirino' => ['Cabarroguis', 'Diffun', 'Saguday', 'Aglipay', 'Maddela'],
    'Batanes' => ['Basco', 'Itbayat', 'Ivana', 'Mahatao', 'Sabtang'],
];

$roleId = getLookupId($conn, 'roles', 'Employee');
$statusId = getLookupId($conn, 'status', 'Active');

$divisionRows = $conn->query(
    'SELECT `id`, `name`
     FROM `divisions`
     WHERE COALESCE(`is_archived`, 0) = 0
     ORDER BY `id` ASC'
)->fetchAll();
$designationRows = $conn->query(
    'SELECT `id`, `division_id`, `name`
     FROM `designations`
     WHERE COALESCE(`is_archived`, 0) = 0
     ORDER BY `division_id` ASC, `id` ASC'
)->fetchAll();
$designationsByDivision = [];

foreach ($designationRows as $designation) {
    $designationsByDivision[(int) $designation['division_id']][] = $designation;
}

$divisions = array_values(array_filter(
    $divisionRows,
    static fn(array $division): bool => isset($designationsByDivision[(int) $division['id']])
));

if ($divisions === []) {
    throw new RuntimeException('No active divisions with active designations were found.');
}

$countStatement = $conn->prepare('SELECT COUNT(*) FROM `employees` WHERE `employee_id` LIKE :prefix');
$countStatement->execute(['prefix' => DUMMY_EMPLOYEE_PREFIX . '%']);
$existingDummyCount = (int) $countStatement->fetchColumn();
$remaining = max(0, DUMMY_EMPLOYEE_TARGET - $existingDummyCount);

if ($remaining === 0) {
    echo "Dummy employee target already satisfied: $existingDummyCount accounts.\n";
    exit(0);
}

$usedEmails = getUsedColumnValues($conn, 'employees', 'email') + getUsedColumnValues($conn, 'users', 'email');
$usedUsernames = getUsedColumnValues($conn, 'users', 'username');
$passwordHash = password_hash(DUMMY_PASSWORD, PASSWORD_BCRYPT);
$nextDummyNumber = getNextDummyEmployeeNumber($conn);
$createdSamples = [];

$employeeInsert = $conn->prepare(
    'INSERT INTO `employees` (
        `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`,
        `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`,
        `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`,
        `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`,
        `created_at`, `updated_at`
    ) VALUES (
        :employee_id, :first_name, :middle_name, :last_name, :date_of_birth,
        :address, :city, :province, :zip_code, :gender, :email, :phone,
        :division_id, :designation_id, :basic_salary, :salary_rate, :date_hired,
        "Active", 0, :employment_status, 0, :civil_status,
        NOW(), NOW()
    )'
);
$userInsert = $conn->prepare(
    'INSERT INTO `users` (
        `username`, `email`, `password_hash`, `role_id`, `status_id`,
        `must_change_password`, `is_archived`, `created_at`
    ) VALUES (
        :username, :email, :password_hash, :role_id, :status_id,
        0, 0, NOW()
    )'
);
$passwordMetaInsert = tableExists($conn, 'user_password_metadata')
    ? $conn->prepare(
        'INSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`)
         VALUES (:user_id, NOW())'
    )
    : null;
$leaveBalanceInsert = $conn->prepare(
    'INSERT INTO `leave_balance` (
        `employee_id`, `leave_type`, `total_credits`, `used_credits`,
        `is_archived`, `created_at`, `updated_at`
    ) VALUES (
        :employee_id, :leave_type, 10.00, 0.00, 0, NOW(), NOW()
    )'
);

$conn->beginTransaction();

try {
    for ($i = 0; $i < $remaining; $i += 1) {
        $recordNumber = $existingDummyCount + $i;
        $employeeId = DUMMY_EMPLOYEE_PREFIX . str_pad((string) $nextDummyNumber, 3, '0', STR_PAD_LEFT);
        $division = $divisions[$recordNumber % count($divisions)];
        $divisionId = (int) $division['id'];
        $divisionDesignations = $designationsByDivision[$divisionId];
        $designation = $divisionDesignations[$recordNumber % count($divisionDesignations)];
        $employmentType = $employmentTypes[$recordNumber % count($employmentTypes)];
        $gender = $recordNumber % 2 === 0 ? 'Male' : 'Female';
        $firstNamePool = $gender === 'Male' ? $firstNamesMale : $firstNamesFemale;
        $firstName = $firstNamePool[$recordNumber % count($firstNamePool)];
        $lastName = $lastNames[($recordNumber * 7) % count($lastNames)];
        $middleName = $middleInitials[($recordNumber * 3) % count($middleInitials)] . '.';
        $provinceNames = array_keys($provinces);
        $province = $provinceNames[($recordNumber * 5) % count($provinceNames)];
        $cityList = $provinces[$province];
        $city = $cityList[($recordNumber * 11) % count($cityList)];
        $zipCode = str_pad((string) (3500 + ($recordNumber % 450)), 4, '0', STR_PAD_LEFT);
        $phone = '09' . str_pad((string) (100000000 + $recordNumber), 9, '0', STR_PAD_LEFT);
        $age = 23 + ($recordNumber % 38);
        $dateOfBirth = (new DateTimeImmutable('today'))
            ->modify("-$age years")
            ->modify('-' . (($recordNumber * 13) % 365) . ' days')
            ->format('Y-m-d');
        $yearsHiredAgo = $recordNumber % 12;
        $dateHired = (new DateTimeImmutable('today'))
            ->modify("-$yearsHiredAgo years")
            ->modify('-' . (($recordNumber * 17) % 365) . ' days')
            ->format('Y-m-d');
        $salaryRate = $employmentType === 'JO' ? 'Daily' : 'Monthly';
        $basicSalary = match ($employmentType) {
            'JO' => 700 + (($recordNumber * 37) % 1000),
            'Contractual' => 18000 + (($recordNumber * 900) % 27000),
            default => 26000 + (($recordNumber * 1100) % 54000),
        };
        $emailBase = sprintf(
            '%s.%s',
            sanitizeSlugPart($firstName),
            sanitizeSlugPart($lastName)
        );
        $email = reserveUniqueValue($emailBase, '@gmail.com', $usedEmails);
        $username = reserveUniqueValue(
            sprintf('dummy.%03d.%s', $nextDummyNumber, sanitizeSlugPart($lastName)),
            '',
            $usedUsernames
        );

        $employeeInsert->execute([
            'address' => 'Brgy. ' . (1 + ($recordNumber % 50)) . ', Zone ' . (1 + ($recordNumber % 10)),
            'basic_salary' => $basicSalary,
            'city' => $city,
            'civil_status' => $civilStatuses[$recordNumber % count($civilStatuses)],
            'date_hired' => $dateHired,
            'date_of_birth' => $dateOfBirth,
            'designation_id' => (int) $designation['id'],
            'division_id' => $divisionId,
            'email' => $email,
            'employee_id' => $employeeId,
            'employment_status' => $employmentType,
            'first_name' => $firstName,
            'gender' => $gender,
            'last_name' => $lastName,
            'middle_name' => $middleName,
            'phone' => $phone,
            'province' => $province,
            'salary_rate' => $salaryRate,
            'zip_code' => $zipCode,
        ]);
        $employeeRecordId = (int) $conn->lastInsertId();

        $userInsert->execute([
            'email' => $email,
            'password_hash' => $passwordHash,
            'role_id' => $roleId,
            'status_id' => $statusId,
            'username' => $username,
        ]);
        $userId = (int) $conn->lastInsertId();

        if ($passwordMetaInsert !== null) {
            $passwordMetaInsert->execute(['user_id' => $userId]);
        }

        foreach (['Vacation Leave', 'Sick Leave', 'Special Leave'] as $leaveType) {
            $leaveBalanceInsert->execute([
                'employee_id' => $employeeRecordId,
                'leave_type' => $leaveType,
            ]);
        }

        if (count($createdSamples) < 5) {
            $createdSamples[] = "$username / $email";
        }

        $nextDummyNumber += 1;
    }

    $conn->commit();
} catch (Throwable $exception) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    throw $exception;
}

echo "Created $remaining dummy employee accounts.\n";
echo 'Total dummy accounts: ' . DUMMY_EMPLOYEE_TARGET . ".\n";
echo "Password for dummy accounts: " . DUMMY_PASSWORD . "\n";

if ($createdSamples !== []) {
    echo "Sample accounts:\n";
    foreach ($createdSamples as $sample) {
        echo "- $sample\n";
    }
}
