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

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    require __DIR__ . '/connection-pdo.php';
    require __DIR__ . '/app-settings-store.php';

    try {
        $captchaEnabled = (int) normalizeAppSettingValue(
            'math_captcha_enabled',
            fetchAppSettingValue(
                $conn,
                'math_captcha_enabled',
                (string) DEFAULT_APP_SETTINGS['math_captcha_enabled']
            )
        );

        $twoFactorEnabled = (int) normalizeAppSettingValue(
            'two_factor_enabled',
            fetchAppSettingValue(
                $conn,
                'two_factor_enabled',
                (string) DEFAULT_APP_SETTINGS['two_factor_enabled']
            )
        );

        echo json_encode([
            'settings' => [
                'math_captcha_enabled' => $captchaEnabled,
                'two_factor_enabled' => $twoFactorEnabled,
            ],
        ]);
    } catch (Throwable $throwable) {
        http_response_code(500);
        echo json_encode([
            'message' => 'Unable to load login settings right now.',
        ]);
    }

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
require __DIR__ . '/smtp-config.php';
require dirname(__DIR__, 2) . '/PHPMailer-master/src/Exception.php';
require dirname(__DIR__, 2) . '/PHPMailer-master/src/PHPMailer.php';
require dirname(__DIR__, 2) . '/PHPMailer-master/src/SMTP.php';

const LOGIN_TWO_FACTOR_CODE_LENGTH = 6;
const LOGIN_TWO_FACTOR_EXPIRY_MINUTES = 10;
const LOGIN_TWO_FACTOR_MAX_ATTEMPTS = 5;
const LOGIN_TWO_FACTOR_RESEND_COOLDOWN_SECONDS = 30;
const LOGIN_TWO_FACTOR_REQUIRED_ROLES = [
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

function getRequestedAction(): string
{
    return trim((string) ($_GET['action'] ?? 'login'));
}

function parseJsonPayload(): array
{
    $payload = json_decode(file_get_contents('php://input'), true);
    return is_array($payload) ? $payload : [];
}

function usersTableHasLegacyNameColumn(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'name'");
    return (bool) $statement->fetch();
}

function ensureMustChangePasswordColumn(PDO $conn): void
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'must_change_password'");
    if (!$statement->fetch()) {
        $conn->exec(
            "ALTER TABLE `users` ADD COLUMN `must_change_password` TINYINT(1) NOT NULL DEFAULT 0 AFTER `status_id`"
        );
    }
}

function startSecureSession(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        ini_set('session.cookie_httponly', '1');
        ini_set('session.cookie_samesite', 'Lax');
        ini_set('session.use_strict_mode', '1');
        ini_set('session.cookie_path', '/');
        ini_set('session.cookie_secure', '0');
        session_start();
    }
}

function getDisplayNameSelect(bool $hasLegacyNameColumn): string
{
    return $hasLegacyNameColumn
        ? "COALESCE(NULLIF(`users`.`username`, ''), `users`.`name`, `users`.`email`, '') AS `display_name`"
        : "COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`, '') AS `display_name`";
}

function getDisplayUsername(array $user): string
{
    $username = trim((string) ($user['username'] ?? ''));
    if ($username !== '') {
        return $username;
    }

    $displayName = trim((string) ($user['display_name'] ?? ''));
    if ($displayName !== '') {
        return $displayName;
    }

    return trim((string) ($user['email'] ?? ''));
}

function fetchLoginUserByIdentifier(PDO $conn, string $loginIdentifier, bool $hasLegacyNameColumn): ?array
{
    $displayNameSelect = getDisplayNameSelect($hasLegacyNameColumn);
    $legacyNameWhereClause = $hasLegacyNameColumn
        ? ' OR `users`.`name` = :legacy_name'
        : '';
    $statement = $conn->prepare(
        "SELECT `users`.`id`, `users`.`username`, {$displayNameSelect}, `users`.`email`,
                `status_lookup`.`name` AS `status_name`, `users`.`password_hash`, `users`.`created_at`,
                `roles`.`name` AS `role_name`, COALESCE(`users`.`must_change_password`, 0) AS `must_change_password`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`username` = :login_username
            OR `users`.`email` = :login_email{$legacyNameWhereClause}
         LIMIT 1"
    );

    $params = [
        'login_email' => $loginIdentifier,
        'login_username' => $loginIdentifier,
    ];

    if ($hasLegacyNameColumn) {
        $params['legacy_name'] = $loginIdentifier;
    }

    $statement->execute($params);

    $user = $statement->fetch();
    return $user ?: null;
}

function fetchLoginUserById(PDO $conn, int $userId, bool $hasLegacyNameColumn): ?array
{
    $displayNameSelect = getDisplayNameSelect($hasLegacyNameColumn);
    $statement = $conn->prepare(
        "SELECT `users`.`id`, `users`.`username`, {$displayNameSelect}, `users`.`email`,
                `status_lookup`.`name` AS `status_name`, `users`.`created_at`,
                `roles`.`name` AS `role_name`, COALESCE(`users`.`must_change_password`, 0) AS `must_change_password`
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
    return $user ?: null;
}

function buildUserPayload(PDO $conn, array $user, array $appSettings): array
{
    return [
        'id' => (int) $user['id'],
        'email' => $user['email'],
        'must_change_password' => (int) $user['must_change_password'] === 1,
        'name' => trim((string) ($user['display_name'] ?? '')),
        'passwordExpiry' => getUserPasswordExpiryState(
            $conn,
            (int) $user['id'],
            (int) ($appSettings['password_expiry_days'] ?? 0),
            $user['created_at'] ?? null
        ),
        'sessionTimeoutMinutes' => (int) $appSettings['session_timeout_minutes'],
        'status' => $user['status_name'],
        'username' => getDisplayUsername($user),
        'role' => $user['role_name'],
    ];
}

function roleRequiresTwoFactor(string $roleName): bool
{
    return in_array($roleName, LOGIN_TWO_FACTOR_REQUIRED_ROLES, true);
}

function generateTwoFactorCode(): string
{
    return str_pad((string) random_int(0, 999999), LOGIN_TWO_FACTOR_CODE_LENGTH, '0', STR_PAD_LEFT);
}

function maskEmailAddress(string $email): string
{
    $email = trim($email);
    if ($email === '' || strpos($email, '@') === false) {
        return $email;
    }

    [$localPart, $domain] = explode('@', $email, 2);

    if ($localPart === '') {
        return $email;
    }

    $visiblePrefix = substr($localPart, 0, 1);
    $maskedLocalPart = $visiblePrefix . str_repeat('*', max(strlen($localPart) - 1, 2));

    return $maskedLocalPart . '@' . $domain;
}

function ensureSmtpConfiguration(): void
{
    if (
        trim((string) SMTP_HOST) === ''
        || trim((string) SMTP_USERNAME) === ''
        || trim((string) SMTP_PASSWORD) === ''
        || trim((string) SMTP_FROM_EMAIL) === ''
    ) {
        throw new RuntimeException('SMTP settings are incomplete.');
    }
}

function sendTwoFactorCode(string $recipientEmail, string $recipientName, string $verificationCode): void
{
    ensureSmtpConfiguration();

    $safeRecipientName = htmlspecialchars($recipientName, ENT_QUOTES, 'UTF-8');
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
    $mail->addAddress($recipientEmail, $recipientName);
    $mail->isHTML(true);
    $mail->Subject = 'HRIS Login Verification Code';
    $mail->Body =
        '<p>Hello ' . $safeRecipientName . ',</p>' .
        '<p>Your HRIS sign-in requires a 6-digit verification code.</p>' .
        '<p style="font-size: 24px; font-weight: 700; letter-spacing: 0.3em; margin: 24px 0;">' . $verificationCode . '</p>' .
        '<p>This code expires in ' . LOGIN_TWO_FACTOR_EXPIRY_MINUTES . ' minutes.</p>' .
        '<p>If you did not try to sign in, you can ignore this email.</p>' .
        '<p>REGION X MGB</p>';
    $mail->AltBody =
        "Hello {$recipientName},\n\n" .
        "Your HRIS sign-in requires a 6-digit verification code.\n\n" .
        "Verification code: {$verificationCode}\n" .
        'This code expires in ' . LOGIN_TWO_FACTOR_EXPIRY_MINUTES . " minutes.\n\n" .
        "If you did not try to sign in, you can ignore this email.\n\n" .
        "REGION X MGB";

    $mail->send();
}

function clearPendingTwoFactorSession(): void
{
    startSecureSession();
    unset($_SESSION['hris_pending_2fa']);
}

function setPendingTwoFactorSession(array $userPayload, string $verificationCode): array
{
    startSecureSession();
    unset($_SESSION['hris_user']);
    session_regenerate_id(true);

    $pendingChallenge = [
        'attempts_remaining' => LOGIN_TWO_FACTOR_MAX_ATTEMPTS,
        'code_hash' => password_hash($verificationCode, PASSWORD_DEFAULT),
        'expires_at' => time() + (LOGIN_TWO_FACTOR_EXPIRY_MINUTES * 60),
        'resend_available_at' => time() + LOGIN_TWO_FACTOR_RESEND_COOLDOWN_SECONDS,
        'user' => $userPayload,
    ];

    $_SESSION['hris_pending_2fa'] = $pendingChallenge;

    return $pendingChallenge;
}

function getPendingTwoFactorSession(): ?array
{
    startSecureSession();
    $pendingChallenge = $_SESSION['hris_pending_2fa'] ?? null;

    if (!is_array($pendingChallenge) || !is_array($pendingChallenge['user'] ?? null)) {
        return null;
    }

    return $pendingChallenge;
}

function savePendingTwoFactorSession(array $pendingChallenge): void
{
    startSecureSession();
    $_SESSION['hris_pending_2fa'] = $pendingChallenge;
}

function buildTwoFactorPayload(array $pendingChallenge): array
{
    $expiresAt = (int) ($pendingChallenge['expires_at'] ?? 0);
    $resendAvailableAt = (int) ($pendingChallenge['resend_available_at'] ?? 0);
    $remainingExpirySeconds = max(0, $expiresAt - time());

    return [
        'email_masked' => maskEmailAddress((string) ($pendingChallenge['user']['email'] ?? '')),
        'expires_at' => $expiresAt > 0 ? gmdate(DATE_ATOM, $expiresAt) : null,
        'expires_in_minutes' => max(1, (int) ceil($remainingExpirySeconds / 60)),
        'resend_available_in_seconds' => max(0, $resendAvailableAt - time()),
        'role' => (string) ($pendingChallenge['user']['role'] ?? ''),
        'username' => (string) ($pendingChallenge['user']['username'] ?? ''),
    ];
}

function finalizeAuthenticatedSession(array $userPayload): void
{
    startSecureSession();
    unset($_SESSION['hris_pending_2fa']);
    session_regenerate_id(true);

    $_SESSION['hris_user'] = [
        'id' => (int) $userPayload['id'],
        'email' => $userPayload['email'],
        'username' => $userPayload['username'] ?: ($userPayload['name'] ?: $userPayload['email']),
        'role' => $userPayload['role'],
        'status' => $userPayload['status'],
    ];
}

function writeSuccessfulLoginAuditLog(PDO $conn, array $user): void
{
    writeAuditLog(
        $conn,
        'auth',
        'login.success',
        'A user signed in successfully.',
        'user',
        (int) $user['id'],
        [
            'username' => getDisplayUsername($user),
        ],
        [
            'actor_id' => (int) $user['id'],
            'actor_name' => getDisplayUsername($user),
            'actor_role' => $user['role_name'],
        ]
    );
}

function writeTwoFactorAuditLog(PDO $conn, array $user, string $action, string $summary, array $details = []): void
{
    writeAuditLog(
        $conn,
        'auth',
        $action,
        $summary,
        'user',
        (int) $user['id'],
        array_merge([
            'email' => $user['email'],
            'username' => getDisplayUsername($user),
        ], $details),
        [
            'actor_id' => (int) $user['id'],
            'actor_name' => getDisplayUsername($user),
            'actor_role' => $user['role_name'],
        ]
    );
}

function validateVerifiedUserState(PDO $conn, array $user, array $appSettings): void
{
    if (($user['status_name'] ?? 'Inactive') !== 'Active') {
        clearPendingTwoFactorSession();
        respond(403, [
            'message' => 'Only active accounts can access the dashboard.',
        ]);
    }

    if (
        isUserPasswordExpired(
            $conn,
            (int) $user['id'],
            (int) ($appSettings['password_expiry_days'] ?? 0),
            $user['created_at'] ?? null
        )
    ) {
        clearPendingTwoFactorSession();
        respond(403, [
            'message' => 'Your password has expired. Please reset your password to continue.',
        ]);
    }
}

function handleVerifyTwoFactor(PDO $conn, array $appSettings, bool $hasLegacyNameColumn): void
{
    $pendingChallenge = getPendingTwoFactorSession();

    if ($pendingChallenge === null) {
        respond(401, [
            'message' => 'Your verification session has expired. Please sign in again.',
        ]);
    }

    if ((int) ($pendingChallenge['expires_at'] ?? 0) < time()) {
        clearPendingTwoFactorSession();
        respond(401, [
            'message' => 'The verification code has expired. Please sign in again.',
        ]);
    }

    $payload = parseJsonPayload();
    $code = preg_replace('/\D/', '', (string) ($payload['code'] ?? ''));

    if (strlen($code) !== LOGIN_TWO_FACTOR_CODE_LENGTH) {
        respond(422, [
            'message' => 'Please enter the 6-digit verification code sent to your email.',
            'two_factor' => buildTwoFactorPayload($pendingChallenge),
        ]);
    }

    $userId = (int) ($pendingChallenge['user']['id'] ?? 0);
    $user = fetchLoginUserById($conn, $userId, $hasLegacyNameColumn);

    if ($user === null) {
        clearPendingTwoFactorSession();
        respond(401, [
            'message' => 'Your verification session has expired. Please sign in again.',
        ]);
    }

    validateVerifiedUserState($conn, $user, $appSettings);

    if (!password_verify($code, (string) ($pendingChallenge['code_hash'] ?? ''))) {
        $pendingChallenge['attempts_remaining'] = max(
            0,
            ((int) ($pendingChallenge['attempts_remaining'] ?? LOGIN_TWO_FACTOR_MAX_ATTEMPTS)) - 1
        );

        writeTwoFactorAuditLog(
            $conn,
            $user,
            'login.two-factor.failed',
            'A login verification code was entered incorrectly.',
            [
                'attempts_remaining' => $pendingChallenge['attempts_remaining'],
            ]
        );

        if ((int) $pendingChallenge['attempts_remaining'] <= 0) {
            clearPendingTwoFactorSession();
            respond(401, [
                'message' => 'Too many invalid verification attempts. Please sign in again.',
            ]);
        }

        savePendingTwoFactorSession($pendingChallenge);
        respond(422, [
            'message' => 'The verification code is invalid. Please try again.',
            'two_factor' => buildTwoFactorPayload($pendingChallenge),
        ]);
    }

    clearUserSecurityState($conn, (int) $user['id']);
    $userPayload = buildUserPayload($conn, $user, $appSettings);
    finalizeAuthenticatedSession($userPayload);
    writeSuccessfulLoginAuditLog($conn, $user);

    respond(200, [
        'message' => 'Login successful.',
        'user' => $userPayload,
    ]);
}

function handleResendTwoFactor(PDO $conn, bool $hasLegacyNameColumn): void
{
    $pendingChallenge = getPendingTwoFactorSession();

    if ($pendingChallenge === null) {
        respond(401, [
            'message' => 'Your verification session has expired. Please sign in again.',
        ]);
    }

    if ((int) ($pendingChallenge['expires_at'] ?? 0) < time()) {
        clearPendingTwoFactorSession();
        respond(401, [
            'message' => 'The verification code has expired. Please sign in again.',
        ]);
    }

    if ((int) ($pendingChallenge['resend_available_at'] ?? 0) > time()) {
        respond(429, [
            'message' => 'Please wait a moment before requesting another code.',
            'two_factor' => buildTwoFactorPayload($pendingChallenge),
        ]);
    }

    $userId = (int) ($pendingChallenge['user']['id'] ?? 0);
    $user = fetchLoginUserById($conn, $userId, $hasLegacyNameColumn);

    if ($user === null) {
        clearPendingTwoFactorSession();
        respond(401, [
            'message' => 'Your verification session has expired. Please sign in again.',
        ]);
    }

    $verificationCode = generateTwoFactorCode();

    try {
        sendTwoFactorCode(
            (string) $user['email'],
            getDisplayUsername($user),
            $verificationCode
        );
    } catch (Throwable $throwable) {
        respond(500, [
            'message' => 'Unable to send the verification code right now. Please try again later.',
        ]);
    }

    $pendingChallenge['code_hash'] = password_hash($verificationCode, PASSWORD_DEFAULT);
    $pendingChallenge['expires_at'] = time() + (LOGIN_TWO_FACTOR_EXPIRY_MINUTES * 60);
    $pendingChallenge['resend_available_at'] = time() + LOGIN_TWO_FACTOR_RESEND_COOLDOWN_SECONDS;
    savePendingTwoFactorSession($pendingChallenge);

    writeTwoFactorAuditLog(
        $conn,
        $user,
        'login.two-factor.resent',
        'A login verification code was resent.',
        [
            'expires_in_minutes' => LOGIN_TWO_FACTOR_EXPIRY_MINUTES,
        ]
    );

    respond(200, [
        'message' => 'A new verification code has been sent to your email.',
        'two_factor' => buildTwoFactorPayload($pendingChallenge),
    ]);
}

try {
    $action = getRequestedAction();
    $appSettings = fetchAppSettings($conn);
    migrateLegacyUserSecurityStateTable($conn);
    ensureUserPasswordMetadataTableExists($conn);
    ensureMustChangePasswordColumn($conn);
    $hasLegacyNameColumn = usersTableHasLegacyNameColumn($conn);

    if ($action === 'verify-two-factor') {
        handleVerifyTwoFactor($conn, $appSettings, $hasLegacyNameColumn);
    }

    if ($action === 'resend-two-factor') {
        handleResendTwoFactor($conn, $hasLegacyNameColumn);
    }

    if ($action !== 'login') {
        respond(422, [
            'message' => 'A valid authentication action is required.',
        ]);
    }

    $payload = parseJsonPayload();
    $loginIdentifier = trim((string) ($payload['username'] ?? ''));
    $password = (string) ($payload['password'] ?? '');

    if ($loginIdentifier === '' || $password === '') {
        respond(422, [
            'message' => 'Username or email and password are required.',
        ]);
    }

    $user = fetchLoginUserByIdentifier($conn, $loginIdentifier, $hasLegacyNameColumn);

    if ($user && isUserTemporarilyLocked($conn, (int) $user['id'])) {
        writeAuditLog(
            $conn,
            'auth',
            'login.locked',
            'A login attempt was blocked because the account is temporarily locked.',
            'user',
            (int) $user['id'],
            [
                'username' => getDisplayUsername($user),
            ],
            [
                'actor_id' => (int) $user['id'],
                'actor_name' => getDisplayUsername($user),
                'actor_role' => $user['role_name'],
            ]
        );

        respond(423, [
            'message' => 'This account is temporarily locked due to repeated failed login attempts. Please try again later.',
        ]);
    }

    if (
        !$user
        || empty($user['password_hash'])
        || !password_verify($password, $user['password_hash'])
    ) {
        if ($user) {
            $failedAttemptState = registerFailedLoginAttempt(
                $conn,
                (int) $user['id'],
                (int) $appSettings['max_login_attempts'],
                (int) $appSettings['lockout_duration_minutes']
            );

            writeAuditLog(
                $conn,
                'auth',
                $failedAttemptState['is_locked'] ? 'login.lockout-triggered' : 'login.failed',
                $failedAttemptState['is_locked']
                    ? 'An account was temporarily locked after repeated failed logins.'
                    : 'A login attempt failed.',
                'user',
                (int) $user['id'],
                [
                    'failed_attempts' => $failedAttemptState['failed_attempts'],
                    'locked_until' => $failedAttemptState['locked_until'],
                    'username' => getDisplayUsername($user),
                ],
                [
                    'actor_id' => (int) $user['id'],
                    'actor_name' => getDisplayUsername($user),
                    'actor_role' => $user['role_name'],
                ]
            );

            if ($failedAttemptState['is_locked']) {
                respond(423, [
                    'message' => 'Too many failed login attempts. This account has been temporarily locked.',
                ]);
            }
        } else {
            writeAuditLog(
                $conn,
                'auth',
                'login.failed',
                'A login attempt failed for an unknown username or email.',
                'login_identifier',
                $loginIdentifier,
                [
                    'identifier' => $loginIdentifier,
                ]
            );
        }

        respond(401, [
            'message' => 'Invalid username or password.',
        ]);
    }

    if (($user['status_name'] ?? 'Inactive') !== 'Active') {
        writeAuditLog(
            $conn,
            'auth',
            'login.denied',
            'A login attempt was denied because the account is not active.',
            'user',
            (int) $user['id'],
            [
                'status' => $user['status_name'],
                'username' => getDisplayUsername($user),
            ],
            [
                'actor_id' => (int) $user['id'],
                'actor_name' => getDisplayUsername($user),
                'actor_role' => $user['role_name'],
            ]
        );
        respond(403, [
            'message' => 'Only active accounts can access the dashboard.',
        ]);
    }

    if (
        isUserPasswordExpired(
            $conn,
            (int) $user['id'],
            (int) ($appSettings['password_expiry_days'] ?? 0),
            $user['created_at'] ?? null
        )
    ) {
        writeAuditLog(
            $conn,
            'auth',
            'login.password-expired',
            'A login attempt was denied because the account password has expired.',
            'user',
            (int) $user['id'],
            [
                'password_expiry_days' => (int) ($appSettings['password_expiry_days'] ?? 0),
                'username' => getDisplayUsername($user),
            ],
            [
                'actor_id' => (int) $user['id'],
                'actor_name' => getDisplayUsername($user),
                'actor_role' => $user['role_name'],
            ]
        );
        respond(403, [
            'message' => 'Your password has expired. Please reset your password to continue.',
        ]);
    }

    clearUserSecurityState($conn, (int) $user['id']);
    $userPayload = buildUserPayload($conn, $user, $appSettings);

    if (((int) ($appSettings['two_factor_enabled'] ?? 1) === 1) && roleRequiresTwoFactor((string) $user['role_name'])) {
        $email = trim((string) ($user['email'] ?? ''));

        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            respond(422, [
                'message' => 'This account does not have a valid email address for two-factor authentication. Please contact the administrator.',
            ]);
        }

        clearPendingTwoFactorSession();
        $verificationCode = generateTwoFactorCode();

        try {
            sendTwoFactorCode(
                $email,
                getDisplayUsername($user),
                $verificationCode
            );
        } catch (Throwable $throwable) {
            writeTwoFactorAuditLog(
                $conn,
                $user,
                'login.two-factor.email-failed',
                'A login verification email could not be delivered.'
            );

            respond(500, [
                'message' => 'Unable to send the verification code right now. Please try again later.',
            ]);
        }

        $pendingChallenge = setPendingTwoFactorSession($userPayload, $verificationCode);

        writeTwoFactorAuditLog(
            $conn,
            $user,
            'login.two-factor.sent',
            'A login verification code was sent.',
            [
                'expires_in_minutes' => LOGIN_TWO_FACTOR_EXPIRY_MINUTES,
            ]
        );

        respond(200, [
            'message' => 'A verification code has been sent to your email.',
            'requires_two_factor' => true,
            'two_factor' => buildTwoFactorPayload($pendingChallenge),
        ]);
    }

    writeSuccessfulLoginAuditLog($conn, $user);
    finalizeAuthenticatedSession($userPayload);

    respond(200, [
        'message' => 'Login successful.',
        'user' => $userPayload,
    ]);
} catch (PDOException $exception) {
    respond(500, [
        'message' => 'Unable to log in right now.',
    ]);
} catch (Throwable $exception) {
    respond(500, [
        'message' => 'Unable to process authentication right now.',
    ]);
}
