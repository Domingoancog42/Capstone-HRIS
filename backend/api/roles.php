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

function normalizePermissionActions($actions): array
{
    $source = is_array($actions) ? $actions : [];
    $normalized = [];

    foreach ($source as $action) {
        $value = trim((string) $action);

        if ($value !== '') {
            $normalized[$value] = $value;
        }
    }

    return array_values($normalized);
}

function limitText(string $value, int $maxLength): string
{
    return substr($value, 0, $maxLength);
}

function saveRolePermissions(PDO $conn, int $roleId, array $permissions): void
{
    if ($permissions === []) {
        return;
    }

    $statement = $conn->prepare(
        'INSERT INTO `role_permissions`
            (`role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`)
         VALUES
            (:role_id, :module_key, :module_name, :category, :is_enabled, :actions)
         ON DUPLICATE KEY UPDATE
            `module_name` = VALUES(`module_name`),
            `category` = VALUES(`category`),
            `is_enabled` = VALUES(`is_enabled`),
            `actions` = VALUES(`actions`)'
    );

    foreach ($permissions as $permission) {
        if (!is_array($permission)) {
            continue;
        }

        $moduleKey = trim((string) ($permission['module_key'] ?? ''));

        if ($moduleKey === '') {
            continue;
        }

        $actions = normalizePermissionActions($permission['actions'] ?? []);
        $moduleName = trim((string) ($permission['module_name'] ?? $moduleKey));
        $category = trim((string) ($permission['category'] ?? 'General'));

        $statement->execute([
            'actions' => json_encode($actions),
            'category' => limitText($category !== '' ? $category : 'General', 50),
            'is_enabled' => (int) ((bool) ($permission['is_enabled'] ?? count($actions) > 0)),
            'module_key' => limitText($moduleKey, 100),
            'module_name' => limitText($moduleName !== '' ? $moduleName : $moduleKey, 150),
            'role_id' => $roleId,
        ]);
    }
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

            $permissions = isset($payload['permissions']) && is_array($payload['permissions'])
                ? $payload['permissions']
                : [];

            $conn->beginTransaction();

            try {
                $statement = $conn->prepare(
                    'INSERT INTO `roles` (`name`) VALUES (:name)'
                );
                $statement->execute([
                    'name' => $name,
                ]);

                $roleId = (int) $conn->lastInsertId();
                saveRolePermissions($conn, $roleId, $permissions);
                $createdRole = fetchRoleById($conn, $roleId);

                $conn->commit();
            } catch (Throwable $exception) {
                if ($conn->inTransaction()) {
                    $conn->rollBack();
                }

                throw $exception;
            }

            try {
                writeAuditLog(
                    $conn,
                    'settings',
                    'role.created',
                    'A role was added.',
                    'role',
                    $roleId,
                    [
                        'permission_count' => count($permissions),
                        'role' => $createdRole,
                    ]
                );
            } catch (Throwable $auditException) {
                error_log('roles.php audit error: ' . $auditException->getMessage());
            }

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

    if ($exception instanceof PDOException && (int) ($exception->errorInfo[1] ?? 0) === 1062) {
        respond(409, [
            'message' => 'That role already exists.',
        ]);
    }

    respond(500, [
        'message' => 'Unable to process the role request right now.',
    ]);
}
