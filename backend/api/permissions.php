<?php
/**
 * Permissions API
 * Handles role templates and user-specific module access overrides.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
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

$sessionUser = getSessionUser();

function respondJson(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function isAdminSession(?array $sessionUser): bool
{
    return ($sessionUser['role'] ?? '') === 'Admin';
}

function formatModuleNameFromKey($moduleKey)
{
    return trim(preg_replace('/\s+/', ' ', str_replace(['-', '_'], ' ', (string) $moduleKey)));
}

function normalizeActions($actions, array $fallback = []): array
{
    $source = is_array($actions) ? $actions : $fallback;
    $normalized = [];

    foreach ($source as $action) {
        $value = trim((string) $action);
        if ($value !== '') {
            $normalized[$value] = $value;
        }
    }

    return array_values($normalized);
}

function encodeActions($actions, array $fallback = []): ?string
{
    return json_encode(normalizeActions($actions, $fallback));
}

function decodeActions($actions): array
{
    if ($actions === null || $actions === '') {
        return [];
    }

    $decoded = json_decode((string) $actions, true);
    return normalizeActions($decoded);
}

function actionsMatch(array $leftActions, array $rightActions): bool
{
    $left = normalizeActions($leftActions);
    $right = normalizeActions($rightActions);

    sort($left);
    sort($right);

    return $left === $right;
}

function resolvePermissionMetadata(PDO $pdo, $moduleKey, $moduleName = '', $category = ''): array
{
    $resolvedModuleName = trim((string) $moduleName);
    $resolvedCategory = trim((string) $category);

    if ($resolvedModuleName !== '' && $resolvedCategory !== '') {
        return [$resolvedModuleName, $resolvedCategory];
    }

    $stmtModule = $pdo->prepare("
        SELECT module_name, category
        FROM role_permissions
        WHERE module_key = ?
        LIMIT 1
    ");
    $stmtModule->execute([$moduleKey]);
    $moduleInfo = $stmtModule->fetch(PDO::FETCH_ASSOC) ?: [];

    if ($resolvedModuleName === '') {
        $resolvedModuleName = $moduleInfo['module_name'] ?? formatModuleNameFromKey($moduleKey);
    }

    if ($resolvedCategory === '') {
        $resolvedCategory = $moduleInfo['category'] ?? 'General';
    }

    return [$resolvedModuleName, $resolvedCategory];
}

function ensureUserPermissionsTableExists(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `user_permissions` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `user_id` INT UNSIGNED NOT NULL,
            `module_key` VARCHAR(100) NOT NULL,
            `module_name` VARCHAR(150) NOT NULL,
            `category` VARCHAR(50) NOT NULL DEFAULT 'General',
            `is_enabled` TINYINT(1) NOT NULL DEFAULT 1,
            `actions` JSON DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uniq_user_module` (`user_id`, `module_key`),
            KEY `idx_user_permissions_user_id` (`user_id`),
            KEY `idx_user_permissions_module_key` (`module_key`),
            CONSTRAINT `fk_user_permissions_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
                ON UPDATE CASCADE
                ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );
}

function fetchRolePermissions(PDO $pdo, int $roleId): array
{
    $stmt = $pdo->prepare("
        SELECT
            rp.id,
            rp.module_key,
            rp.module_name,
            rp.category,
            rp.is_enabled,
            rp.actions,
            r.name AS role_name
        FROM role_permissions rp
        JOIN roles r ON rp.role_id = r.id
        WHERE rp.role_id = ?
        ORDER BY rp.category, rp.module_name
    ");
    $stmt->execute([$roleId]);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    return array_map(
        static function (array $row): array {
            return [
                'actions' => decodeActions($row['actions'] ?? null),
                'category' => $row['category'],
                'id' => isset($row['id']) ? (int) $row['id'] : null,
                'is_enabled' => (bool) ($row['is_enabled'] ?? false),
                'module_key' => $row['module_key'],
                'module_name' => $row['module_name'],
                'role_name' => $row['role_name'] ?? null,
            ];
        },
        $rows
    );
}

function fetchAllRolePermissions(PDO $pdo): array
{
    $stmt = $pdo->query("
        SELECT
            r.id AS role_id,
            r.name AS role_name,
            rp.id,
            rp.module_key,
            rp.module_name,
            rp.category,
            rp.is_enabled,
            rp.actions
        FROM roles r
        LEFT JOIN role_permissions rp ON r.id = rp.role_id
        ORDER BY r.id, rp.category, rp.module_name
    ");
    $allPermissions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $groupedPermissions = [];
    foreach ($allPermissions as $permission) {
        $roleId = (int) $permission['role_id'];

        if (!isset($groupedPermissions[$roleId])) {
            $groupedPermissions[$roleId] = [
                'permissions' => [],
                'role_id' => $roleId,
                'role_name' => $permission['role_name'],
            ];
        }

        if (!empty($permission['module_key'])) {
            $groupedPermissions[$roleId]['permissions'][] = [
                'actions' => decodeActions($permission['actions'] ?? null),
                'category' => $permission['category'],
                'id' => isset($permission['id']) ? (int) $permission['id'] : null,
                'is_enabled' => (bool) ($permission['is_enabled'] ?? false),
                'module_key' => $permission['module_key'],
                'module_name' => $permission['module_name'],
            ];
        }
    }

    return array_values($groupedPermissions);
}

function fetchManagedUser(PDO $pdo, int $userId): ?array
{
    $stmt = $pdo->prepare(
        "SELECT
            `users`.`id`,
            COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`, '') AS `username`,
            COALESCE(`users`.`email`, '') AS `email`,
            `users`.`role_id`,
            `roles`.`name` AS `role_name`,
            `status_lookup`.`name` AS `status`,
            COALESCE(`users`.`is_archived`, 0) AS `is_archived`
         FROM `users`
         INNER JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         INNER JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`id` = :id
         LIMIT 1"
    );
    $stmt->execute([
        'id' => $userId,
    ]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        return null;
    }

    $user['id'] = (int) $user['id'];
    $user['role_id'] = (int) $user['role_id'];
    $user['is_archived'] = (bool) ($user['is_archived'] ?? false);

    return $user;
}

function fetchUserPermissionOverrides(PDO $pdo, int $userId): array
{
    ensureUserPermissionsTableExists($pdo);

    $stmt = $pdo->prepare("
        SELECT
            id,
            module_key,
            module_name,
            category,
            is_enabled,
            actions
        FROM user_permissions
        WHERE user_id = ?
        ORDER BY category, module_name
    ");
    $stmt->execute([$userId]);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    return array_map(
        static function (array $row): array {
            return [
                'actions' => decodeActions($row['actions'] ?? null),
                'category' => $row['category'],
                'id' => isset($row['id']) ? (int) $row['id'] : null,
                'is_enabled' => (bool) ($row['is_enabled'] ?? false),
                'module_key' => $row['module_key'],
                'module_name' => $row['module_name'],
            ];
        },
        $rows
    );
}

function mergeRoleAndUserPermissions(array $rolePermissions, array $userOverrides): array
{
    $overrideMap = [];
    foreach ($userOverrides as $override) {
        $overrideMap[$override['module_key']] = $override;
    }

    $mergedPermissions = [];
    foreach ($rolePermissions as $permission) {
        $moduleKey = $permission['module_key'];

        if (isset($overrideMap[$moduleKey])) {
            $override = $overrideMap[$moduleKey];
            $mergedPermissions[] = [
                'actions' => $override['actions'],
                'category' => $override['category'] ?: $permission['category'],
                'id' => $override['id'],
                'is_enabled' => (bool) $override['is_enabled'],
                'is_override' => true,
                'module_key' => $moduleKey,
                'module_name' => $override['module_name'] ?: $permission['module_name'],
            ];
            unset($overrideMap[$moduleKey]);
            continue;
        }

        $mergedPermissions[] = [
            'actions' => $permission['actions'],
            'category' => $permission['category'],
            'id' => $permission['id'],
            'is_enabled' => (bool) $permission['is_enabled'],
            'is_override' => false,
            'module_key' => $moduleKey,
            'module_name' => $permission['module_name'],
        ];
    }

    foreach ($overrideMap as $override) {
        $mergedPermissions[] = [
            'actions' => $override['actions'],
            'category' => $override['category'],
            'id' => $override['id'],
            'is_enabled' => (bool) $override['is_enabled'],
            'is_override' => true,
            'module_key' => $override['module_key'],
            'module_name' => $override['module_name'],
        ];
    }

    usort(
        $mergedPermissions,
        static function (array $leftPermission, array $rightPermission): int {
            $categoryComparison = strcmp($leftPermission['category'], $rightPermission['category']);

            if ($categoryComparison !== 0) {
                return $categoryComparison;
            }

            return strcmp($leftPermission['module_name'], $rightPermission['module_name']);
        }
    );

    return $mergedPermissions;
}

function findRolePermissionMap(array $rolePermissions): array
{
    $permissionMap = [];

    foreach ($rolePermissions as $permission) {
        $permissionMap[$permission['module_key']] = [
            'actions' => normalizeActions($permission['actions'] ?? []),
            'category' => $permission['category'] ?? 'General',
            'is_enabled' => (bool) ($permission['is_enabled'] ?? false),
            'module_name' => $permission['module_name'] ?? formatModuleNameFromKey($permission['module_key'] ?? ''),
        ];
    }

    return $permissionMap;
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $pdo = $conn;

    if ($method === 'GET') {
        $roleId = isset($_GET['role_id']) ? (int) $_GET['role_id'] : null;
        $requestedUserId = isset($_GET['user_id']) ? (int) $_GET['user_id'] : null;

        if ($requestedUserId) {
            if (!isAdminSession($sessionUser) && (int) ($sessionUser['id'] ?? 0) !== $requestedUserId) {
                respondJson(403, [
                    'message' => 'You do not have permission to view this user access profile.',
                    'success' => false,
                ]);
            }

            $managedUser = fetchManagedUser($pdo, $requestedUserId);

            if ($managedUser === null) {
                respondJson(404, [
                    'message' => 'The selected user was not found.',
                    'success' => false,
                ]);
            }

            $rolePermissions = fetchRolePermissions($pdo, (int) $managedUser['role_id']);
            $userOverrides = fetchUserPermissionOverrides($pdo, $requestedUserId);
            $effectivePermissions = mergeRoleAndUserPermissions($rolePermissions, $userOverrides);

            respondJson(200, [
                'data' => $effectivePermissions,
                'override_count' => count($userOverrides),
                'role_permissions' => $rolePermissions,
                'role_id' => (int) $managedUser['role_id'],
                'scope' => 'user',
                'success' => true,
                'user' => $managedUser,
            ]);
        }

        if (!isAdminSession($sessionUser)) {
            respondJson(403, [
                'message' => 'You do not have permission to view permission templates.',
                'success' => false,
            ]);
        }

        if ($roleId) {
            respondJson(200, [
                'data' => fetchRolePermissions($pdo, $roleId),
                'role_id' => $roleId,
                'scope' => 'role',
                'success' => true,
            ]);
        }

        respondJson(200, [
            'data' => fetchAllRolePermissions($pdo),
            'scope' => 'role',
            'success' => true,
        ]);
    }

    if (!isAdminSession($sessionUser)) {
        respondJson(403, [
            'message' => 'You do not have permission to manage module access.',
            'success' => false,
        ]);
    }

    if ($method === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!isset($input['role_id']) || !isset($input['module_key']) || !isset($input['is_enabled'])) {
            respondJson(400, [
                'message' => 'Missing required fields: role_id, module_key, is_enabled',
                'success' => false,
            ]);
        }

        $roleId = (int) $input['role_id'];
        $moduleKey = trim((string) $input['module_key']);
        $isEnabled = (int) ((bool) $input['is_enabled']);
        $actions = encodeActions($input['actions'] ?? []);
        [$resolvedModuleName, $resolvedCategory] = resolvePermissionMetadata(
            $pdo,
            $moduleKey,
            $input['module_name'] ?? '',
            $input['category'] ?? ''
        );

        $stmt = $pdo->prepare("
            INSERT INTO role_permissions (role_id, module_key, module_name, category, is_enabled, actions)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                module_name = VALUES(module_name),
                category = VALUES(category),
                is_enabled = VALUES(is_enabled),
                actions = VALUES(actions)
        ");
        $stmt->execute([
            $roleId,
            $moduleKey,
            $resolvedModuleName,
            $resolvedCategory,
            $isEnabled,
            $actions,
        ]);

        respondJson(200, [
            'message' => 'Permission updated successfully',
            'success' => true,
        ]);
    }

    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        $permissions = isset($input['permissions']) && is_array($input['permissions'])
            ? $input['permissions']
            : null;

        if ($permissions === null) {
            respondJson(400, [
                'message' => 'Missing required field: permissions',
                'success' => false,
            ]);
        }

        $requestedUserId = isset($input['user_id']) ? (int) $input['user_id'] : null;

        if ($requestedUserId) {
            $managedUser = fetchManagedUser($pdo, $requestedUserId);

            if ($managedUser === null) {
                respondJson(404, [
                    'message' => 'The selected user was not found.',
                    'success' => false,
                ]);
            }

            ensureUserPermissionsTableExists($pdo);

            $rolePermissionMap = findRolePermissionMap(
                fetchRolePermissions($pdo, (int) $managedUser['role_id'])
            );

            $pdo->beginTransaction();

            try {
                $deleteStmt = $pdo->prepare('DELETE FROM user_permissions WHERE user_id = ?');
                $deleteStmt->execute([$requestedUserId]);

                $insertStmt = $pdo->prepare("
                    INSERT INTO user_permissions (user_id, module_key, module_name, category, is_enabled, actions)
                    VALUES (?, ?, ?, ?, ?, ?)
                ");

                $overrideCount = 0;

                foreach ($permissions as $permission) {
                    if (!isset($permission['module_key']) || !isset($permission['is_enabled'])) {
                        continue;
                    }

                    $moduleKey = trim((string) $permission['module_key']);
                    $requestedIsEnabled = (bool) $permission['is_enabled'];
                    $basePermission = $rolePermissionMap[$moduleKey] ?? null;
                    $requestedActions = normalizeActions(
                        $permission['actions'] ?? [],
                        $basePermission['actions'] ?? []
                    );

                    $matchesRoleTemplate =
                        $basePermission !== null &&
                        $requestedIsEnabled === (bool) $basePermission['is_enabled'] &&
                        actionsMatch($requestedActions, $basePermission['actions']);

                    if ($matchesRoleTemplate) {
                        continue;
                    }

                    [$resolvedModuleName, $resolvedCategory] = resolvePermissionMetadata(
                        $pdo,
                        $moduleKey,
                        $permission['module_name'] ?? '',
                        $permission['category'] ?? ''
                    );

                    $insertStmt->execute([
                        $requestedUserId,
                        $moduleKey,
                        $resolvedModuleName,
                        $resolvedCategory,
                        (int) $requestedIsEnabled,
                        json_encode($requestedActions),
                    ]);
                    $overrideCount++;
                }

                $pdo->commit();

                respondJson(200, [
                    'message' => 'User access overrides updated successfully.',
                    'override_count' => $overrideCount,
                    'success' => true,
                ]);
            } catch (Exception $exception) {
                $pdo->rollBack();
                throw $exception;
            }
        }

        if (!isset($input['role_id'])) {
            respondJson(400, [
                'message' => 'Missing required field: role_id',
                'success' => false,
            ]);
        }

        $roleId = (int) $input['role_id'];

        $pdo->beginTransaction();

        try {
            $stmt = $pdo->prepare("
                INSERT INTO role_permissions (role_id, module_key, module_name, category, is_enabled, actions)
                VALUES (?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    module_name = VALUES(module_name),
                    category = VALUES(category),
                    is_enabled = VALUES(is_enabled),
                    actions = VALUES(actions)
            ");

            foreach ($permissions as $permission) {
                if (!isset($permission['module_key']) || !isset($permission['is_enabled'])) {
                    continue;
                }

                $moduleKey = trim((string) $permission['module_key']);
                [$resolvedModuleName, $resolvedCategory] = resolvePermissionMetadata(
                    $pdo,
                    $moduleKey,
                    $permission['module_name'] ?? '',
                    $permission['category'] ?? ''
                );

                $stmt->execute([
                    $roleId,
                    $moduleKey,
                    $resolvedModuleName,
                    $resolvedCategory,
                    (int) ((bool) $permission['is_enabled']),
                    encodeActions($permission['actions'] ?? []),
                ]);
            }

            $pdo->commit();

            respondJson(200, [
                'message' => 'Permissions updated successfully',
                'success' => true,
            ]);
        } catch (Exception $exception) {
            $pdo->rollBack();
            throw $exception;
        }
    }

    if ($method === 'DELETE') {
        $input = json_decode(file_get_contents('php://input'), true);
        $requestedUserId = isset($input['user_id']) ? (int) $input['user_id'] : null;

        if ($requestedUserId) {
            ensureUserPermissionsTableExists($pdo);

            $stmt = $pdo->prepare('DELETE FROM user_permissions WHERE user_id = ?');
            $stmt->execute([$requestedUserId]);

            respondJson(200, [
                'message' => 'User-specific permission overrides cleared successfully.',
                'success' => true,
            ]);
        }

        $roleId = isset($input['role_id']) ? (int) $input['role_id'] : null;

        if (!$roleId) {
            respondJson(400, [
                'message' => 'Missing role_id or user_id',
                'success' => false,
            ]);
        }

        $stmt = $pdo->prepare('UPDATE role_permissions SET is_enabled = 0 WHERE role_id = ?');
        $stmt->execute([$roleId]);

        respondJson(200, [
            'message' => 'All permissions disabled for this role',
            'success' => true,
        ]);
    }

    respondJson(405, [
        'message' => 'Method not allowed.',
        'success' => false,
    ]);
} catch (PDOException $exception) {
    respondJson(500, [
        'message' => 'Unable to process permissions right now.',
        'success' => false,
    ]);
} catch (Exception $exception) {
    respondJson(500, [
        'message' => 'Unable to process permissions right now.',
        'success' => false,
    ]);
}
?>
