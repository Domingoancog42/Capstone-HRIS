<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/cors.php';
applyCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'message' => 'Method not allowed.',
    ]);
    exit;
}

require __DIR__ . '/connection-pdo.php';
require __DIR__ . '/app-settings-store.php';
require __DIR__ . '/audit-log-helper.php';
require __DIR__ . '/auth-security-helper.php';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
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

try {
    $payload = json_decode(file_get_contents('php://input'), true);

    if (!is_array($payload)) {
        respond(422, [
            'message' => 'Invalid request payload.',
        ]);
    }

    $userId = filter_var($payload['user_id'] ?? null, FILTER_VALIDATE_INT);
    $currentPassword = (string) ($payload['current_password'] ?? '');
    $newPassword = (string) ($payload['new_password'] ?? '');
    $confirmPassword = (string) ($payload['confirm_password'] ?? '');

    if ($userId === false || $userId === null || $userId < 1) {
        respond(422, [
            'message' => 'A valid user id is required.',
        ]);
    }

    if ($currentPassword === '') {
        respond(422, [
            'message' => 'Current password is required.',
        ]);
    }

    if ($newPassword === '') {
        respond(422, [
            'message' => 'New password is required.',
        ]);
    }

    if ($newPassword !== $confirmPassword) {
        respond(422, [
            'message' => 'New password and confirmation do not match.',
        ]);
    }

    if ($newPassword === $currentPassword) {
        respond(422, [
            'message' => 'New password must be different from your current password.',
        ]);
    }

    $appSettings = fetchAppSettings($conn);
    ensureUserPasswordMetadataTableExists($conn);

    $minLength = (int) $appSettings['password_min_length'];
    $maxLength = (int) ($appSettings['password_max_length'] ?? 64);
    $minCategories = (int) $appSettings['password_min_category_count'];

    if (strlen($newPassword) < $minLength || strlen($newPassword) > $maxLength) {
        respond(422, [
            'message' => "Password must be between {$minLength} and {$maxLength} characters.",
        ]);
    }

    if (getPasswordCategoryCount($newPassword) < $minCategories) {
        respond(422, [
            'message' => "Password must contain at least {$minCategories} of the following: lowercase, uppercase, number, special character.",
        ]);
    }

    // Fetch the user
    $statement = $conn->prepare(
        "SELECT `users`.`id`, `users`.`username`, `users`.`email`, `users`.`password_hash`,
                COALESCE(`users`.`must_change_password`, 0) AS `must_change_password`,
                `roles`.`name` AS `role_name`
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
        respond(404, [
            'message' => 'User not found.',
        ]);
    }

    if ((int) $user['must_change_password'] !== 1) {
        respond(422, [
            'message' => 'Password change is not required for this account.',
        ]);
    }

    // Verify current password
    if (empty($user['password_hash']) || !password_verify($currentPassword, $user['password_hash'])) {
        respond(401, [
            'message' => 'Current password is incorrect.',
        ]);
    }

    // Update the password and clear the flag
    $updateStatement = $conn->prepare(
        'UPDATE `users`
         SET `password_hash` = :password_hash,
             `must_change_password` = 0
         WHERE `id` = :id'
    );
    $updateStatement->execute([
        'id' => $userId,
        'password_hash' => password_hash($newPassword, PASSWORD_DEFAULT),
    ]);

    touchUserPasswordUpdatedAt($conn, $userId);

    writeAuditLog(
        $conn,
        'auth',
        'password.forced-change',
        'A user changed their password on first login.',
        'user',
        $userId,
        [
            'username' => $user['username'],
        ],
        [
            'actor_id' => $userId,
            'actor_name' => $user['username'],
            'actor_role' => $user['role_name'],
        ]
    );

    respond(200, [
        'message' => 'Password changed successfully. You can now access the dashboard.',
    ]);
} catch (Throwable $exception) {
    respond(500, [
        'message' => 'Unable to change password right now. Please try again.',
    ]);
}
?>
