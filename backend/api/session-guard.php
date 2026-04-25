<?php
/**
 * Session Guard — Server-Side Authentication Middleware
 *
 * Include this file in any protected API endpoint AFTER the OPTIONS
 * preflight check. It will:
 *   1. Configure and start a secure PHP session
 *   2. Verify that the request comes from an authenticated user
 *   3. Return 401 if no valid session exists
 *
 * After including this file, the authenticated user is available as:
 *   $sessionUser = getSessionUser();
 *
 * For role-based access control, call:
 *   requireRole(['Admin']);
 *   requireRole(['Admin', 'HR Head']);
 */

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_samesite', 'Lax');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.cookie_path', '/');
    // Set to '1' in production when using HTTPS
    ini_set('session.cookie_secure', '0');

    session_start();
}

function setSessionGuardMessage(string $message): void
{
    $GLOBALS['session_guard_message'] = $message;
}

function getSessionGuardMessage(): string
{
    $message = $GLOBALS['session_guard_message'] ?? '';
    return is_string($message) && $message !== ''
        ? $message
        : 'Authentication required. Please sign in.';
}

function expireSessionCookie(): void
{
    if (!ini_get('session.use_cookies')) {
        return;
    }

    $params = session_get_cookie_params();
    $cookieOptions = [
        'expires' => time() - 42000,
        'path' => $params['path'] ?: '/',
        'secure' => (bool) ($params['secure'] ?? false),
        'httponly' => (bool) ($params['httponly'] ?? true),
    ];

    if (!empty($params['domain'])) {
        $cookieOptions['domain'] = $params['domain'];
    }

    if (!empty($params['samesite'])) {
        $cookieOptions['samesite'] = $params['samesite'];
    }

    setcookie(session_name(), '', $cookieOptions);
}

function clearAuthenticatedSession(string $message): void
{
    setSessionGuardMessage($message);

    if (session_status() === PHP_SESSION_ACTIVE) {
        $_SESSION = [];
        session_destroy();
    }

    expireSessionCookie();
}

function getSessionConnection(): ?PDO
{
    $connection = $GLOBALS['conn'] ?? null;
    return $connection instanceof PDO ? $connection : null;
}

function fetchActiveSessionUser(PDO $conn, int $userId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            COALESCE(`users`.`email`, '') AS `email`,
            COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`, '') AS `username`,
            COALESCE(`roles`.`name`, '') AS `role`,
            COALESCE(`status_lookup`.`name`, '') AS `status`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $userId,
    ]);

    $user = $statement->fetch();

    return is_array($user) ? $user : null;
}

function refreshSessionUser(): ?array
{
    $sessionUser = getSessionUser();

    if ($sessionUser === null) {
        return null;
    }

    $userId = (int) ($sessionUser['id'] ?? 0);

    if ($userId < 1) {
        clearAuthenticatedSession('Your session is no longer valid. Please sign in again.');
        return null;
    }

    $conn = getSessionConnection();

    if ($conn === null) {
        return $sessionUser;
    }

    $currentUser = fetchActiveSessionUser($conn, $userId);

    if ($currentUser === null) {
        clearAuthenticatedSession('Your account is no longer available. You have been signed out.');
        return null;
    }

    if (($currentUser['status'] ?? '') !== 'Active') {
        clearAuthenticatedSession('Your account is no longer active. You have been signed out.');
        return null;
    }

    $_SESSION['hris_user'] = [
        'email' => $currentUser['email'],
        'id' => (int) $currentUser['id'],
        'role' => $currentUser['role'],
        'status' => $currentUser['status'],
        'username' => $currentUser['username'],
    ];

    return $_SESSION['hris_user'];
}

/**
 * Returns the authenticated user from the session, or null.
 */
function getSessionUser(): ?array
{
    return $_SESSION['hris_user'] ?? null;
}

/**
 * Requires a valid authenticated session. Halts with 401 if not present.
 *
 * @return array The authenticated user data.
 */
function requireAuth(): array
{
    $user = refreshSessionUser();

    if ($user === null) {
        http_response_code(401);
        echo json_encode([
            'message' => getSessionGuardMessage(),
        ]);
        exit;
    }

    return $user;
}

/**
 * Requires the authenticated user to have one of the given roles.
 * Halts with 403 if the user's role is not in the allowed list.
 *
 * @param string[] $allowedRoles List of role names that may access this resource.
 * @return array The authenticated user data.
 */
function requireRole(array $allowedRoles): array
{
    $user = requireAuth();

    if (!in_array($user['role'] ?? '', $allowedRoles, true)) {
        http_response_code(403);
        echo json_encode([
            'message' => 'You do not have permission to access this resource.',
        ]);
        exit;
    }

    return $user;
}

// Automatically enforce authentication when this file is included.
requireAuth();
