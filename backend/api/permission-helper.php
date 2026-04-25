<?php
/**
 * Permission Helper Functions
 * Resolve module access with optional user-specific overrides.
 */

function decodePermissionActions($actions): array
{
    if ($actions === null || $actions === '') {
        return [];
    }

    $decoded = json_decode((string) $actions, true);
    return is_array($decoded) ? array_values(array_unique(array_filter($decoded))) : [];
}

function fetchUserPermissionOverride(PDO $pdo, int $userId, string $moduleKey): ?array
{
    try {
        $stmt = $pdo->prepare("
            SELECT is_enabled, actions
            FROM user_permissions
            WHERE user_id = ? AND module_key = ?
            LIMIT 1
        ");
        $stmt->execute([$userId, $moduleKey]);
        $override = $stmt->fetch(PDO::FETCH_ASSOC);

        return $override ?: null;
    } catch (PDOException $e) {
        return null;
    }
}

/**
 * Check if a role or specific user has access to a module.
 *
 * @param PDO $pdo Database connection
 * @param int $roleId Role ID
 * @param string $moduleKey Module key to check
 * @param int|null $userId Optional user ID for override-aware checks
 * @return bool
 */
function checkModulePermission($pdo, $roleId, $moduleKey, $userId = null)
{
    try {
        if ($userId !== null) {
            $override = fetchUserPermissionOverride($pdo, (int) $userId, (string) $moduleKey);

            if ($override !== null) {
                return (bool) ($override['is_enabled'] ?? false);
            }
        }

        $stmt = $pdo->prepare("
            SELECT is_enabled
            FROM role_permissions
            WHERE role_id = ? AND module_key = ?
        ");
        $stmt->execute([$roleId, $moduleKey]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        return $result && (bool) ($result['is_enabled'] ?? false);
    } catch (PDOException $e) {
        error_log('Permission check error: ' . $e->getMessage());
        return false;
    }
}

/**
 * Get all enabled modules for a role or specific user.
 *
 * @param PDO $pdo Database connection
 * @param int $roleId Role ID
 * @param int|null $userId Optional user ID for override-aware checks
 * @return array
 */
function getEnabledModules($pdo, $roleId, $userId = null)
{
    try {
        $stmt = $pdo->prepare("
            SELECT module_key, is_enabled
            FROM role_permissions
            WHERE role_id = ?
        ");
        $stmt->execute([$roleId]);
        $rolePermissions = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $enabledModules = [];
        foreach ($rolePermissions as $permission) {
            if ((bool) ($permission['is_enabled'] ?? false)) {
                $enabledModules[$permission['module_key']] = true;
            }
        }

        if ($userId !== null) {
            try {
                $userStmt = $pdo->prepare("
                    SELECT module_key, is_enabled
                    FROM user_permissions
                    WHERE user_id = ?
                ");
                $userStmt->execute([(int) $userId]);

                foreach ($userStmt->fetchAll(PDO::FETCH_ASSOC) as $override) {
                    if ((bool) ($override['is_enabled'] ?? false)) {
                        $enabledModules[$override['module_key']] = true;
                    } else {
                        unset($enabledModules[$override['module_key']]);
                    }
                }
            } catch (PDOException $e) {
            }
        }

        return array_keys($enabledModules);
    } catch (PDOException $e) {
        error_log('Get enabled modules error: ' . $e->getMessage());
        return [];
    }
}

/**
 * Check if a role or specific user has an action permission on a module.
 *
 * @param PDO $pdo Database connection
 * @param int $roleId Role ID
 * @param string $moduleKey Module key
 * @param string $action Action to check
 * @param int|null $userId Optional user ID for override-aware checks
 * @return bool
 */
function checkActionPermission($pdo, $roleId, $moduleKey, $action, $userId = null)
{
    try {
        if ($userId !== null) {
            $override = fetchUserPermissionOverride($pdo, (int) $userId, (string) $moduleKey);

            if ($override !== null) {
                if (!(bool) ($override['is_enabled'] ?? false)) {
                    return false;
                }

                return in_array($action, decodePermissionActions($override['actions'] ?? null), true);
            }
        }

        $stmt = $pdo->prepare("
            SELECT is_enabled, actions
            FROM role_permissions
            WHERE role_id = ? AND module_key = ?
        ");
        $stmt->execute([$roleId, $moduleKey]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$result || !(bool) ($result['is_enabled'] ?? false)) {
            return false;
        }

        return in_array($action, decodePermissionActions($result['actions'] ?? null), true);
    } catch (PDOException $e) {
        error_log('Action permission check error: ' . $e->getMessage());
        return false;
    }
}
?>
