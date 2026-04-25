import { useEffect, useState } from 'react';
import { api } from '../services/api';
import {
  createPermissionMap,
  PERMISSIONS_UPDATED_EVENT,
} from '../utils/permissions';

function createSidebarPermissionMap(rolePermissionMap = {}, permissionMap = {}) {
  const sidebarPermissionMap = {};
  const moduleKeys = new Set([
    ...Object.keys(rolePermissionMap),
    ...Object.keys(permissionMap),
  ]);

  moduleKeys.forEach((moduleKey) => {
    const rolePermission = rolePermissionMap[moduleKey];
    const effectivePermission = permissionMap[moduleKey];

    sidebarPermissionMap[moduleKey] = {
      ...(rolePermission ?? effectivePermission ?? {}),
      ...(effectivePermission ?? {}),
      is_enabled:
        Boolean(rolePermission?.is_enabled) || Boolean(effectivePermission?.is_enabled),
    };
  });

  return sidebarPermissionMap;
}

export default function useRolePermissions(roleName, userId = null) {
  const [isLoading, setIsLoading] = useState(Boolean(roleName || userId));
  const [permissionMap, setPermissionMap] = useState({});
  const [rolePermissionMap, setRolePermissionMap] = useState({});

  useEffect(() => {
    let isMounted = true;

    if (!roleName && !userId) {
      setPermissionMap({});
      setRolePermissionMap({});
      setIsLoading(false);
      return undefined;
    }

    const loadPermissions = async () => {
      setIsLoading(true);

      try {
        const response = userId
          ? await api.get('/permissions.php', {
              params: {
                user_id: userId,
              },
            })
          : await api.get('/permissions.php');
        const permissions = userId
          ? response.data?.data
          : Array.isArray(response.data?.data)
            ? response.data.data.find((entry) => entry.role_name === roleName)?.permissions ?? []
            : [];
        const rolePermissions = userId
          ? Array.isArray(response.data?.role_permissions)
            ? response.data.role_permissions
            : []
          : permissions;

        if (!isMounted) {
          return;
        }

        setPermissionMap(createPermissionMap(Array.isArray(permissions) ? permissions : []));
        setRolePermissionMap(
          createPermissionMap(Array.isArray(rolePermissions) ? rolePermissions : []),
        );
      } catch {
        if (!isMounted) {
          return;
        }

        setPermissionMap({});
        setRolePermissionMap({});
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    const handlePermissionsUpdated = () => {
      void loadPermissions();
    };

    void loadPermissions();
    window.addEventListener(PERMISSIONS_UPDATED_EVENT, handlePermissionsUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener(PERMISSIONS_UPDATED_EVENT, handlePermissionsUpdated);
    };
  }, [roleName, userId]);

  return {
    isLoading,
    permissionMap,
    rolePermissionMap,
    sidebarPermissionMap: createSidebarPermissionMap(rolePermissionMap, permissionMap),
  };
}
