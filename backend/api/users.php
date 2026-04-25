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
require_once __DIR__ . '/session-guard.php';
requireRole(['Admin']);
require __DIR__ . '/app-settings-store.php';
require __DIR__ . '/auth-security-helper.php';
require __DIR__ . '/smtp-config.php';
require dirname(__DIR__, 2) . '/PHPMailer-master/src/Exception.php';
require dirname(__DIR__, 2) . '/PHPMailer-master/src/PHPMailer.php';
require dirname(__DIR__, 2) . '/PHPMailer-master/src/SMTP.php';

const ACCOUNT_STATUS_NAMES = ['Active', 'Inactive'];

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

function getUserIdFromQuery(): ?int
{
    $rawId = $_GET['id'] ?? null;
    $userId = filter_var($rawId, FILTER_VALIDATE_INT);
    return $userId === false ? null : $userId;
}

function usersTableHasLegacyNameColumn(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'name'");
    return (bool) $statement->fetch();
}

function ensureUsersArchiveColumn(PDO $conn): void
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'is_archived'");

    if (!$statement->fetch()) {
        $conn->exec(
            "ALTER TABLE `users` ADD COLUMN `is_archived` TINYINT(1) NOT NULL DEFAULT 0 AFTER `status_id`"
        );
    }
}

function getRoleIdByName(PDO $conn, string $roleName): ?int
{
    $statement = $conn->prepare('SELECT `id` FROM `roles` WHERE `name` = :name LIMIT 1');
    $statement->execute([
        'name' => $roleName,
    ]);

    $role = $statement->fetch();
    return $role ? (int) $role['id'] : null;
}

function getStatusIdByName(PDO $conn, string $statusName): ?int
{
    $statement = $conn->prepare('SELECT `id` FROM `status` WHERE `name` = :name LIMIT 1');
    $statement->execute([
        'name' => $statusName,
    ]);

    $status = $statement->fetch();
    return $status ? (int) $status['id'] : null;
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

function validateUserPayload(PDO $conn, array $payload, array $appSettings, bool $requirePassword = false): array
{
    $username = trim((string) ($payload['username'] ?? ''));
    $email = trim((string) ($payload['email'] ?? ''));
    $password = (string) ($payload['password'] ?? '');
    $roleName = trim((string) ($payload['role'] ?? ''));
    $status = trim((string) ($payload['status'] ?? ''));

    if ($username === '' || $email === '' || $roleName === '' || $status === '') {
        respond(422, [
            'message' => 'Username, role, email, and status are required.',
        ]);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(422, [
            'message' => 'Please enter a valid email address.',
        ]);
    }

    if (!in_array($status, ACCOUNT_STATUS_NAMES, true)) {
        respond(422, [
            'message' => 'Please select a valid user status.',
        ]);
    }

    if ($requirePassword && $password === '') {
        respond(422, [
            'message' => 'Password is required when creating a user.',
        ]);
    }

    if ($password !== '' && strlen($password) < (int) $appSettings['password_min_length']) {
        respond(422, [
            'message' => 'Password does not meet the current security policy requirements.',
        ]);
    }

    if ($password !== '' && strlen($password) > (int) ($appSettings['password_max_length'] ?? 64)) {
        respond(422, [
            'message' => 'Password does not meet the current security policy requirements.',
        ]);
    }

    if (
        $password !== '' &&
        getPasswordCategoryCount($password) < (int) $appSettings['password_min_category_count']
    ) {
        respond(422, [
            'message' => 'Password does not meet the current security policy requirements.',
        ]);
    }

    $roleId = getRoleIdByName($conn, $roleName);

    if ($roleId === null) {
        respond(422, [
            'message' => 'The selected role was not found in the database.',
        ]);
    }

    $statusId = getStatusIdByName($conn, $status);

    if ($statusId === null) {
        respond(422, [
            'message' => 'The selected status was not found in the database.',
        ]);
    }

    return [
        'email' => $email,
        'password_hash' => $password !== '' ? password_hash($password, PASSWORD_DEFAULT) : null,
        'role_id' => $roleId,
        'role_name' => $roleName,
        'status_id' => $statusId,
        'status' => $status,
        'username' => $username,
    ];
}

function fetchManagedUsers(PDO $conn, bool $hasLegacyNameColumn): array
{
    $usernameSelect = $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`users`.`username`, ''), `users`.`name`, '') AS `username`"
        : "COALESCE(`users`.`username`, '') AS `username`";
    $statement = $conn->query(
        "SELECT
            `users`.`id`,
            {$usernameSelect},
            `roles`.`name` AS `role`,
            COALESCE(`users`.`email`, '') AS `email`,
            `status_lookup`.`name` AS `status`,
            COALESCE(`users`.`is_archived`, 0) AS `is_archived`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`username` IS NULL OR `users`.`username` <> 'admin'
         ORDER BY `users`.`id` DESC"
    );

    return $statement->fetchAll();
}

function fetchManagedUserById(PDO $conn, int $userId, bool $hasLegacyNameColumn): ?array
{
    $usernameSelect = $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`users`.`username`, ''), `users`.`name`, '') AS `username`"
        : "COALESCE(`users`.`username`, '') AS `username`";
    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            {$usernameSelect},
            `roles`.`name` AS `role`,
            COALESCE(`users`.`email`, '') AS `email`,
            `status_lookup`.`name` AS `status`,
            COALESCE(`users`.`is_archived`, 0) AS `is_archived`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`id` = :id
           AND (`users`.`username` IS NULL OR `users`.`username` <> 'admin')
         LIMIT 1"
    );
    $statement->execute([
        'id' => $userId,
    ]);

    $user = $statement->fetch();
    return $user ?: null;
}

function isDuplicateEntryError(PDOException $exception): bool
{
    return (int) ($exception->errorInfo[1] ?? 0) === 1062;
}

function sendAccountCreatedEmail(
    string $recipientEmail,
    string $username,
    string $role,
    string $temporaryPassword
): void
{
    $safeUsername = htmlspecialchars($username, ENT_QUOTES, 'UTF-8');
    $safeRole = htmlspecialchars($role, ENT_QUOTES, 'UTF-8');
    $safePassword = htmlspecialchars($temporaryPassword, ENT_QUOTES, 'UTF-8');

    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);

    $mail->isSMTP();
    $mail->Host = SMTP_HOST;
    $mail->SMTPAuth = true;
    $mail->Username = SMTP_USERNAME;
    $mail->Password = SMTP_PASSWORD;
    $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = SMTP_PORT;
    $mail->CharSet = 'UTF-8';

    $mail->setFrom(SMTP_FROM_EMAIL, SMTP_FROM_NAME);
    $mail->addAddress($recipientEmail);
    $mail->isHTML(true);
    $mail->Subject = 'Your HRIS Account Has Been Created';
    $mail->Body =
        '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">' .
        '<div style="background: linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%); padding: 32px; border-radius: 12px 12px 0 0; text-align: center;">' .
        '<h1 style="color: #ffffff; margin: 0; font-size: 24px;">Welcome to HRIS</h1>' .
        '<p style="color: #bfdbfe; margin: 8px 0 0;">Your account has been created</p>' .
        '</div>' .
        '<div style="background: #ffffff; padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">' .
        '<p style="color: #374151; font-size: 15px; line-height: 1.6;">Hello <strong>' . $safeUsername . '</strong>,</p>' .
        '<p style="color: #374151; font-size: 15px; line-height: 1.6;">An HRIS account has been created for you. Below are your login credentials:</p>' .
        '<div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0;">' .
        '<table style="width: 100%; border-collapse: collapse;">' .
        '<tr><td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">Username:</td><td style="padding: 8px 0; color: #1e293b; font-size: 14px; font-weight: 700;">' . $safeUsername . '</td></tr>' .
        '<tr><td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">Role:</td><td style="padding: 8px 0; color: #1e293b; font-size: 14px; font-weight: 700;">' . $safeRole . '</td></tr>' .
        '<tr><td style="padding: 8px 0; color: #64748b; font-size: 14px; font-weight: 600;">Temporary Password:</td><td style="padding: 8px 0; color: #1e293b; font-size: 14px; font-weight: 700;">' . $safePassword . '</td></tr>' .
        '</table>' .
        '</div>' .
        '<div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 14px; margin: 20px 0;">' .
        '<p style="color: #9a3412; font-size: 13px; margin: 0;"><strong>⚠ Important:</strong> Please change your password after your first login for security purposes.</p>' .
        '</div>' .
        '<p style="color: #6b7280; font-size: 13px; margin-top: 24px;">If you have any questions, please contact your HR department.</p>' .
        '<hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />' .
        '<p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 0;">REGION X MGB &mdash; Human Resource Information System</p>' .
        '</div>' .
        '</div>';
    $mail->AltBody =
        "Hello {$username},\n\n" .
        "An HRIS account has been created for you.\n\n" .
        "Username: {$username}\n" .
        "Role: {$role}\n" .
        "Temporary Password: {$temporaryPassword}\n\n" .
        "Please change your password after your first login for security purposes.\n\n" .
        "REGION X MGB";

    $mail->send();
}

try {
    $hasLegacyNameColumn = usersTableHasLegacyNameColumn($conn);
    $appSettings = fetchAppSettings($conn);
    ensureUserPasswordMetadataTableExists($conn);
    ensureUsersArchiveColumn($conn);

    // Ensure the must_change_password column exists
    $mustChangeColCheck = $conn->query("SHOW COLUMNS FROM `users` LIKE 'must_change_password'");
    if (!$mustChangeColCheck->fetch()) {
        $conn->exec(
            "ALTER TABLE `users` ADD COLUMN `must_change_password` TINYINT(1) NOT NULL DEFAULT 0 AFTER `status_id`"
        );
    }
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'users' => fetchManagedUsers($conn, $hasLegacyNameColumn),
            ]);
            break;

        case 'POST':
            $rawPayload = parseJsonPayload();
            $payload = validateUserPayload($conn, $rawPayload, $appSettings, true);
            $rawPassword = (string) ($rawPayload['password'] ?? '');

            try {
                if ($hasLegacyNameColumn) {
                    $statement = $conn->prepare(
                        'INSERT INTO `users` (`username`, `name`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`)
                         VALUES (:username, :legacy_name, :email, :password_hash, :role_id, :status_id, 1)'
                    );
                    $statement->execute([
                        'email' => $payload['email'],
                        'legacy_name' => $payload['username'],
                        'password_hash' => $payload['password_hash'],
                        'role_id' => $payload['role_id'],
                        'status_id' => $payload['status_id'],
                        'username' => $payload['username'],
                    ]);
                } else {
                    $statement = $conn->prepare(
                        'INSERT INTO `users` (`username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`)
                         VALUES (:username, :email, :password_hash, :role_id, :status_id, 1)'
                    );
                    $statement->execute([
                        'email' => $payload['email'],
                        'password_hash' => $payload['password_hash'],
                        'role_id' => $payload['role_id'],
                        'status_id' => $payload['status_id'],
                        'username' => $payload['username'],
                    ]);
                }
            } catch (PDOException $exception) {
                if (isDuplicateEntryError($exception)) {
                    respond(409, [
                        'message' => 'That username or email address is already in use.',
                    ]);
                }

                throw $exception;
            }

            $newUserId = (int) $conn->lastInsertId();

            if ($payload['password_hash'] !== null) {
                touchUserPasswordUpdatedAt($conn, $newUserId);
            }

            // Send welcome email with account credentials
            $emailSent = false;
            try {
                sendAccountCreatedEmail(
                    $payload['email'],
                    $payload['username'],
                    $payload['role_name'],
                    $rawPassword
                );
                $emailSent = true;
            } catch (\PHPMailer\PHPMailer\Exception $emailException) {
                // Account was created but email failed — do not block the response
            } catch (\Throwable $emailException) {
                // Catch any other email error gracefully
            }

            respond(201, [
                'message' => $emailSent
                    ? 'User added successfully. Account details have been sent to their email.'
                    : 'User added successfully. However, the email notification could not be sent.',
                'email_sent' => $emailSent,
                'user' => fetchManagedUserById($conn, $newUserId, $hasLegacyNameColumn),
            ]);
            break;

        case 'PUT':
            $userId = getUserIdFromQuery();

            if ($userId === null) {
                respond(422, [
                    'message' => 'A valid user id is required.',
                ]);
            }

            if (fetchManagedUserById($conn, $userId, $hasLegacyNameColumn) === null) {
                respond(404, [
                    'message' => 'The selected user was not found.',
                ]);
            }

            $rawPayload = parseJsonPayload();

            if (array_key_exists('isArchived', $rawPayload)) {
                $statement = $conn->prepare(
                    "UPDATE `users`
                     SET `is_archived` = :is_archived
                     WHERE `id` = :id
                       AND (`username` IS NULL OR `username` <> 'admin')"
                );
                $statement->execute([
                    'id' => $userId,
                    'is_archived' => (int) ((bool) $rawPayload['isArchived']),
                ]);

                respond(200, [
                    'message' => (bool) $rawPayload['isArchived']
                        ? 'User archived successfully.'
                        : 'User restored successfully.',
                    'user' => fetchManagedUserById($conn, $userId, $hasLegacyNameColumn),
                ]);
            }

            $payload = validateUserPayload($conn, $rawPayload, $appSettings);

            try {
                $query = "UPDATE `users`
                          SET
                             `username` = :username,
                             `email` = :email,
                             `role_id` = :role_id,
                             `status_id` = :status_id";
                $params = [
                    'email' => $payload['email'],
                    'id' => $userId,
                    'role_id' => $payload['role_id'],
                    'status_id' => $payload['status_id'],
                    'username' => $payload['username'],
                ];

                if ($hasLegacyNameColumn) {
                    $query .= ',
                             `name` = :legacy_name';
                    $params['legacy_name'] = $payload['username'];
                }

                if ($payload['password_hash'] !== null) {
                    $query .= ',
                             `password_hash` = :password_hash';
                    $params['password_hash'] = $payload['password_hash'];
                }

                $query .= "
                     WHERE `id` = :id
                       AND (`username` IS NULL OR `username` <> 'admin')";

                $statement = $conn->prepare($query);
                $statement->execute($params);

                if ($payload['password_hash'] !== null) {
                    touchUserPasswordUpdatedAt($conn, $userId);
                }
            } catch (PDOException $exception) {
                if (isDuplicateEntryError($exception)) {
                    respond(409, [
                        'message' => 'That username or email address is already in use.',
                    ]);
                }

                throw $exception;
            }

            respond(200, [
                'message' => 'User updated successfully.',
                'user' => fetchManagedUserById($conn, $userId, $hasLegacyNameColumn),
            ]);
            break;

        case 'DELETE':
            $userId = getUserIdFromQuery();

            if ($userId === null) {
                respond(422, [
                    'message' => 'A valid user id is required.',
                ]);
            }

            if (fetchManagedUserById($conn, $userId, $hasLegacyNameColumn) === null) {
                respond(404, [
                    'message' => 'The selected user was not found.',
                ]);
            }

            $statement = $conn->prepare(
                "DELETE FROM `users`
                 WHERE `id` = :id
                   AND (`username` IS NULL OR `username` <> 'admin')"
            );
            $statement->execute([
                'id' => $userId,
            ]);

            respond(200, [
                'message' => 'User deleted successfully.',
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (PDOException $exception) {
    respond(500, [
        'message' => 'Unable to process users right now.',
    ]);
}
