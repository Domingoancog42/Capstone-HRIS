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
require __DIR__ . '/audit-log-helper.php';
require_once __DIR__ . '/session-guard.php';

requireRole(['Admin']);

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

function fetchRoles(PDO $conn): array
{
    $statement = $conn->query(
        "SELECT
            `id`,
            `name`,
            `created_at`
         FROM `roles`
         ORDER BY `name` ASC"
    );

    return $statement->fetchAll();
}

function fetchRoleById(PDO $conn, int $roleId): ?array
{
    $statement = $conn->prepare(
        "SELECT
            `id`,
            `name`,
            `created_at`
         FROM `roles`
         WHERE `id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $roleId,
    ]);

    $role = $statement->fetch();
    return $role ?: null;
}

function roleExistsByName(PDO $conn, string $name): bool
{
    $statement = $conn->prepare(
        'SELECT `id`
         FROM `roles`
         WHERE LOWER(`name`) = LOWER(:name)
         LIMIT 1'
    );
    $statement->execute([
        'name' => $name,
    ]);

    return (bool) $statement->fetch();
}

try {
    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            respond(200, [
                'roles' => fetchRoles($conn),
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $name = trim((string) ($payload['name'] ?? ''));

            if ($name === '') {
                respond(422, [
                    'message' => 'Role name is required.',
                ]);
            }

            if (strlen($name) > 100) {
                respond(422, [
                    'message' => 'Role name must not exceed 100 characters.',
                ]);
            }

            if (roleExistsByName($conn, $name)) {
                respond(409, [
                    'message' => 'That role already exists.',
                ]);
            }

            $statement = $conn->prepare(
                'INSERT INTO `roles` (`name`) VALUES (:name)'
            );
            $statement->execute([
                'name' => $name,
            ]);

            $roleId = (int) $conn->lastInsertId();
            $createdRole = fetchRoleById($conn, $roleId);

            writeAuditLog(
                $conn,
                'settings',
                'role.created',
                'A role was added.',
                'role',
                $roleId,
                [
                    'role' => $createdRole,
                ]
            );

            respond(201, [
                'message' => 'Role added successfully.',
                'role' => $createdRole,
            ]);
            break;

        default:
            respond(405, [
                'message' => 'Method not allowed.',
            ]);
    }
} catch (Throwable $exception) {
    error_log('roles.php error: ' . $exception->getMessage());
    respond(500, [
        'message' => 'Unable to process the role request right now.',
    ]);
}
