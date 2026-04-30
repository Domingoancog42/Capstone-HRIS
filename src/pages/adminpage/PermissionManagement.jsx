import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../services/api';
import { ROLE_OPTIONS } from '../../utils/roles';
import {
  ACTION_LABELS,
  buildRolePermissionEntries,
  countEnabledPermissions,
  getRoleDescription,
  getModuleActions,
  MODULES_BY_CATEGORY,
  PERMISSIONS_UPDATED_EVENT,
  sortRolesByConfiguredOrder,
  togglePermissionAction,
} from '../../utils/permissions';

const ROLE_SCOPE = 'role';
const USER_SCOPE = 'user';
const ALL_CATEGORIES = 'All categories';

function createFallbackRoles() {
  return ROLE_OPTIONS.map((roleName, index) => ({
    role_id: index + 1,
    role_name: roleName,
    permissions: buildRolePermissionEntries(),
  }));
}

function createRoleSnapshot(roleEntry) {
  return {
    role_id: Number(roleEntry.role_id),
    role_name: roleEntry.role_name,
    permissions: buildRolePermissionEntries(roleEntry.permissions),
  };
}

function normalizeUser(user) {
  return {
    email: user?.email ?? '',
    id: Number(user?.id),
    is_archived: Boolean(user?.is_archived),
    role: user?.role ?? '',
    status: user?.status ?? '',
    username: user?.username ?? 'Unknown user',
  };
}

function getRoleUserCount(users, roleName) {
  return users.filter((user) => user.role === roleName && !user.is_archived).length;
}

function findRoleById(roles, roleId) {
  return roles.find((role) => role.role_id === Number(roleId)) ?? null;
}

function findRoleByName(roles, roleName) {
  return roles.find((role) => role.role_name === roleName) ?? null;
}

function createPermissionLookup(permissions = []) {
  return permissions.reduce((lookup, permission) => {
    if (permission?.module_key) {
      lookup[permission.module_key] = permission;
    }

    return lookup;
  }, {});
}

function normalizeActionSet(actions = []) {
  return Array.from(new Set((Array.isArray(actions) ? actions : []).filter(Boolean))).sort();
}

function getActionSummary(permission) {
  if (!permission?.is_enabled) {
    return 'No access';
  }

  const actionLabels = (Array.isArray(permission.actions) ? permission.actions : [])
    .filter(Boolean)
    .map((actionKey) => ACTION_LABELS[actionKey] ?? actionKey);

  return actionLabels.length ? actionLabels.join(', ') : 'Enabled';
}

function isPermissionOverride(permission, basePermission) {
  if (!basePermission) {
    return true;
  }

  return (
    Boolean(permission?.is_enabled) !== Boolean(basePermission?.is_enabled) ||
    normalizeActionSet(permission?.actions).join('|') !==
      normalizeActionSet(basePermission?.actions).join('|')
  );
}

function annotateUserPermissions(permissions = [], basePermissions = []) {
  const baseLookup = createPermissionLookup(basePermissions);

  return buildRolePermissionEntries(permissions).map((permission) => ({
    ...permission,
    is_override: isPermissionOverride(permission, baseLookup[permission.module_key]),
  }));
}

function toPermissionPayload(permission) {
  return {
    actions: permission.actions,
    category: permission.category,
    is_enabled: permission.is_enabled,
    module_key: permission.module_key,
    module_name: permission.module_name,
  };
}

function createUserSnapshot(payload, roles) {
  const payloadUser = payload?.user ?? {};
  const roleEntry =
    findRoleById(roles, payloadUser.role_id) ?? findRoleByName(roles, payloadUser.role_name);
  const basePermissions = roleEntry?.permissions ?? buildRolePermissionEntries();

  return {
    email: payloadUser.email ?? '',
    id: Number(payloadUser.id),
    is_archived: Boolean(payloadUser.is_archived),
    override_count: Number(payload?.override_count ?? 0),
    permissions: annotateUserPermissions(payload?.data, basePermissions),
    role_id: Number(payloadUser.role_id ?? roleEntry?.role_id ?? 0),
    role_name: payloadUser.role_name ?? roleEntry?.role_name ?? '',
    status: payloadUser.status ?? '',
    username: payloadUser.username ?? 'Unknown user',
  };
}

function getFilterSummary(categoryFilter, searchValue) {
  if (searchValue && categoryFilter !== ALL_CATEGORIES) {
    return `${categoryFilter} â€¢ "${searchValue}"`;
  }

  if (searchValue) {
    return `Search: "${searchValue}"`;
  }

  if (categoryFilter !== ALL_CATEGORIES) {
    return categoryFilter;
  }

  return 'No extra filters';
}

function toDomIdSegment(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildCategoryGroups(
  permissions = [],
  { applyFilters = false, categoryFilter = ALL_CATEGORIES, searchValue = '' } = {},
) {
  const searchNeedle = searchValue.trim().toLowerCase();

  return MODULES_BY_CATEGORY.map((categoryGroup) => {
    const visiblePermissions = permissions.filter((permission) => {
      if (permission.category !== categoryGroup.category) {
        return false;
      }

      if (!applyFilters) {
        return true;
      }

      const matchesCategory =
        categoryFilter === ALL_CATEGORIES || permission.category === categoryFilter;
      const searchableText =
        `${permission.module_name} ${permission.description} ${permission.module_key}`.toLowerCase();
      const matchesSearch = !searchNeedle || searchableText.includes(searchNeedle);

      return matchesCategory && matchesSearch;
    });

    return {
      category: categoryGroup.category,
      permissions: visiblePermissions,
    };
  }).filter((categoryGroup) => categoryGroup.permissions.length > 0);
}

function countVisibleModules(categoryGroups = []) {
  return categoryGroups.reduce(
    (visibleCount, categoryGroup) => visibleCount + categoryGroup.permissions.length,
    0,
  );
}

function PermissionModuleGroups({
  categoryGroups,
  expandedActions,
  scopeBadgeLabel,
  scopeKey,
  onToggleActionsPanel,
  onToggleModuleAction,
  onToggleModulePermission,
}) {
  return categoryGroups.map((categoryGroup) => (
    <section className="permission-role-card-section" key={`${scopeKey}-${categoryGroup.category}`}>
      <p className="permission-role-card-section-label">{categoryGroup.category}</p>

      <div className="permission-role-module-list">
        {categoryGroup.permissions.map((permission) => {
          const availableActions = getModuleActions(permission.module_key, permission.actions);
          const hasActionChecklist = availableActions.some((actionKey) => actionKey !== 'view');
          const panelKey = `${scopeKey}:${permission.module_key}`;
          const isExpanded = Boolean(expandedActions[panelKey]);
          const moduleId = `${scopeKey}-${toDomIdSegment(permission.module_key)}`;

          return (
            <article
              className={`permission-role-module-row${
                permission.is_enabled ? '' : ' is-disabled'
              }`}
              key={`${scopeKey}-${permission.module_key}`}
            >
              <div className="permission-role-module-main">
                <label className="permission-module-checkbox" htmlFor={moduleId}>
                  <input
                    checked={permission.is_enabled}
                    id={moduleId}
                    onChange={(event) =>
                      onToggleModulePermission(permission.module_key, event.target.checked)
                    }
                    type="checkbox"
                  />
                  <span className="permission-checkbox-custom" />
                </label>

                <div className="permission-role-module-copy">
                  <strong>{permission.module_name}</strong>
                  <p>{permission.description}</p>
                </div>

                <div className="permission-role-module-meta">
                  <span className="permission-role-module-status">
                    {scopeBadgeLabel(permission)}
                  </span>

                  <span className="permission-role-module-actions-summary">
                    {getActionSummary(permission)}
                  </span>

                  {hasActionChecklist ? (
                    <button
                      aria-expanded={isExpanded}
                      className="permission-actions-toggle"
                      onClick={() => onToggleActionsPanel(scopeKey, permission.module_key)}
                      type="button"
                    >
                      {isExpanded ? 'Hide Actions' : 'Show Actions'}
                      {isExpanded ? (
                        <ChevronUp size={14} strokeWidth={2.2} />
                      ) : (
                        <ChevronDown size={14} strokeWidth={2.2} />
                      )}
                    </button>
                  ) : null}
                </div>
              </div>

              {hasActionChecklist && isExpanded ? (
                <div className="permission-role-module-actions">
                  {availableActions.map((actionKey) => {
                    const actionId = `${moduleId}-${toDomIdSegment(actionKey)}`;

                    return (
                      <label className="permission-action-pill" htmlFor={actionId} key={actionKey}>
                        <input
                          checked={permission.actions.includes(actionKey)}
                          disabled={!permission.is_enabled}
                          id={actionId}
                          onChange={(event) =>
                            onToggleModuleAction(
                              permission.module_key,
                              actionKey,
                              event.target.checked,
                            )
                          }
                          type="checkbox"
                        />
                        <span>{ACTION_LABELS[actionKey] ?? actionKey}</span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  ));
}

export default function PermissionManagement() {
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedScope, setSelectedScope] = useState(ROLE_SCOPE);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [moduleSearch, setModuleSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES);
  const [expandedActions, setExpandedActions] = useState({});
  const [userSnapshots, setUserSnapshots] = useState({});
  const [loading, setLoading] = useState(true);
  const [userPermissionLoading, setUserPermissionLoading] = useState(false);
  const [savingTarget, setSavingTarget] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    void loadEditorCatalog();
  }, []);

  useEffect(() => {
    const handlePermissionsUpdated = () => {
      void loadEditorCatalog();
    };

    window.addEventListener(PERMISSIONS_UPDATED_EVENT, handlePermissionsUpdated);

    return () => {
      window.removeEventListener(PERMISSIONS_UPDATED_EVENT, handlePermissionsUpdated);
    };
  }, []);

  useEffect(() => {
    if (selectedScope !== USER_SCOPE) {
      return;
    }

    const filteredUsers = users.filter(
      (user) => !selectedRoleId || user.role === findRoleById(roles, selectedRoleId)?.role_name,
    );

    if (!filteredUsers.length) {
      setSelectedUserId('');
      return;
    }

    const userStillVisible = filteredUsers.some((user) => user.id === Number(selectedUserId));

    if (!userStillVisible) {
      setSelectedUserId(String(filteredUsers[0].id));
    }
  }, [roles, selectedRoleId, selectedScope, selectedUserId, users]);

  useEffect(() => {
    if (selectedScope !== USER_SCOPE || !selectedUserId) {
      return;
    }

    let isMounted = true;
    const userId = Number(selectedUserId);

    const loadSelectedUserPermissions = async () => {
      setUserPermissionLoading(true);
      setError('');

      try {
        const response = await api.get('/permissions.php', {
          params: {
            user_id: userId,
          },
        });

        if (!isMounted) {
          return;
        }

        setUserSnapshots((currentSnapshots) => ({
          ...currentSnapshots,
          [userId]: createUserSnapshot(response.data, roles),
        }));
      } catch (requestError) {
        if (!isMounted) {
          return;
        }

        setError('Failed to load user-specific access settings. Please try again.');
        console.error('Error loading user permissions:', requestError);
      } finally {
        if (isMounted) {
          setUserPermissionLoading(false);
        }
      }
    };

    void loadSelectedUserPermissions();

    return () => {
      isMounted = false;
    };
  }, [selectedScope, selectedUserId, roles]);

  const loadEditorCatalog = async () => {
    setLoading(true);
    setError('');

    const [permissionsResult, usersResult] = await Promise.allSettled([
      api.get('/permissions.php'),
      api.get('/users.php'),
    ]);

    let nextRoles = createFallbackRoles();
    let nextUsers = [];
    let nextError = '';

    if (permissionsResult.status === 'fulfilled') {
      const fetchedRoles = Array.isArray(permissionsResult.value.data?.data)
        ? permissionsResult.value.data.data
        : [];
      nextRoles = (fetchedRoles.length
        ? sortRolesByConfiguredOrder(fetchedRoles).map(createRoleSnapshot)
        : createFallbackRoles());
    } else {
      nextError = 'Failed to load permission templates. Showing the default role catalog.';
    }

    if (usersResult.status === 'fulfilled') {
      nextUsers = Array.isArray(usersResult.value.data?.users)
        ? usersResult.value.data.users.map(normalizeUser)
        : [];
    } else {
      nextError = nextError
        ? `${nextError} User filters are temporarily unavailable.`
        : 'Failed to load users for the override filter.';
    }

    setRoles(nextRoles);
    setUsers(nextUsers);
    setUserSnapshots({});
    setSelectedRoleId((currentRoleId) => currentRoleId || String(nextRoles[0]?.role_id ?? ''));
    setError(nextError);
    setLoading(false);
  };

  const loadUserPermissions = async (userId) => {
    if (!userId) {
      return;
    }

    setUserPermissionLoading(true);
    setError('');

    try {
      const response = await api.get('/permissions.php', {
        params: {
          user_id: userId,
        },
      });

      setUserSnapshots((currentSnapshots) => ({
        ...currentSnapshots,
        [userId]: createUserSnapshot(response.data, roles),
      }));
    } catch (requestError) {
      setError('Failed to load user-specific access settings. Please try again.');
      console.error('Error loading user permissions:', requestError);
    } finally {
      setUserPermissionLoading(false);
    }
  };

  const showSuccessMessage = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => {
      setSuccessMessage((currentMessage) => (currentMessage === message ? '' : currentMessage));
    }, 3000);
  };

  const showActionToast = (icon, title) =>
    Swal.fire({
      icon,
      position: 'top-end',
      padding: '0.75rem 1rem',
      showConfirmButton: false,
      timer: 2200,
      timerProgressBar: true,
      toast: true,
      title,
      width: '22rem',
    });

  const updateRolePermissions = (roleId, updater) => {
    setRoles((currentRoles) =>
      currentRoles.map((role) =>
        role.role_id === Number(roleId)
          ? {
              ...role,
              permissions:
                typeof updater === 'function' ? updater(role.permissions) : role.permissions,
            }
          : role,
      ),
    );
  };

  const updateUserPermissions = (userId, updater) => {
    setUserSnapshots((currentSnapshots) => {
      const snapshot = currentSnapshots[userId];

      if (!snapshot) {
        return currentSnapshots;
      }

      const basePermissions =
        findRoleById(roles, snapshot.role_id)?.permissions ?? buildRolePermissionEntries();
      const nextPermissions =
        typeof updater === 'function' ? updater(snapshot.permissions) : snapshot.permissions;
      const annotatedPermissions = annotateUserPermissions(nextPermissions, basePermissions);

      return {
        ...currentSnapshots,
        [userId]: {
          ...snapshot,
          override_count: annotatedPermissions.filter((permission) => permission.is_override).length,
          permissions: annotatedPermissions,
        },
      };
    });
  };

  const selectedRole = findRoleById(roles, selectedRoleId);
  const filteredUsers = users.filter(
    (user) => !selectedRole || user.role === selectedRole.role_name,
  );
  const selectedUserRecord = filteredUsers.find((user) => user.id === Number(selectedUserId)) ?? null;
  const selectedUserSnapshot = selectedUserRecord
    ? userSnapshots[selectedUserRecord.id] ?? null
    : null;
  const currentTargetPermissions = selectedUserSnapshot?.permissions ?? [];
  const currentOverrideCount = currentTargetPermissions.filter(
    (permission) => permission.is_override,
  ).length;
  const targetLabel = selectedUserRecord?.username ?? 'Select a user';
  const targetDescription = selectedUserSnapshot
    ? `Overrides are applied on top of the ${selectedUserSnapshot.role_name} template.`
    : 'Choose a user to create a module-specific access override.';
  const filteredCategories = buildCategoryGroups(currentTargetPermissions, {
    applyFilters: true,
    categoryFilter,
    searchValue: moduleSearch,
  });
  const filteredModuleCount = countVisibleModules(filteredCategories);
  const categoryOptions = [ALL_CATEGORIES, ...MODULES_BY_CATEGORY.map(({ category }) => category)];
  const isSavingCurrentTarget = savingTarget === `user:${selectedUserId}`;
  const roleCardEntries = roles.map((role) => {
    const roleCategories = buildCategoryGroups(role.permissions);

    return {
      ...role,
      activeUserCount: getRoleUserCount(users, role.role_name),
      enabledCount: countEnabledPermissions(role.permissions),
      filteredCategories: roleCategories,
      visibleModuleCount: countVisibleModules(roleCategories),
      isSaving: savingTarget === `role:${role.role_id}`,
    };
  });

  const toggleRoleModulePermission = (roleId, moduleKey, isEnabled) => {
    updateRolePermissions(roleId, (permissions) =>
      permissions.map((permission) =>
        permission.module_key === moduleKey
          ? {
              ...permission,
              is_enabled: isEnabled,
            }
          : permission,
      ),
    );
  };

  const toggleRoleModuleAction = (roleId, moduleKey, actionKey, isEnabled) => {
    updateRolePermissions(roleId, (permissions) =>
      permissions.map((permission) =>
        permission.module_key === moduleKey
          ? {
              ...permission,
              actions: togglePermissionAction(permission.actions, actionKey, isEnabled),
            }
          : permission,
      ),
    );
  };

  const toggleUserModulePermission = (moduleKey, isEnabled) => {
    if (!selectedUserId) {
      return;
    }

    updateUserPermissions(Number(selectedUserId), (permissions) =>
      permissions.map((permission) =>
        permission.module_key === moduleKey
          ? {
              ...permission,
              is_enabled: isEnabled,
            }
          : permission,
      ),
    );
  };

  const toggleUserModuleAction = (moduleKey, actionKey, isEnabled) => {
    if (!selectedUserId) {
      return;
    }

    updateUserPermissions(Number(selectedUserId), (permissions) =>
      permissions.map((permission) =>
        permission.module_key === moduleKey
          ? {
              ...permission,
              actions: togglePermissionAction(permission.actions, actionKey, isEnabled),
            }
          : permission,
      ),
    );
  };

  const saveRolePermissions = async (roleEntry) => {
    if (!roleEntry) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#0f9f6e',
      confirmButtonText: 'Save',
      icon: 'question',
      showCancelButton: true,
      text: `Save permission changes for ${roleEntry.role_name}?`,
      title: 'Save role template',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setSavingTarget(`role:${roleEntry.role_id}`);
    setError('');

    try {
      await api.post('/permissions.php', {
        permissions: roleEntry.permissions.map(toPermissionPayload),
        role_id: roleEntry.role_id,
      });

      setUserSnapshots({});
      window.dispatchEvent(new Event(PERMISSIONS_UPDATED_EVENT));
      const successCopy = `${roleEntry.role_name} template saved successfully.`;
      showSuccessMessage(successCopy);
      await showActionToast('success', successCopy);
    } catch (requestError) {
      const errorCopy = `Failed to save ${roleEntry.role_name} template. Please try again.`;
      setError(errorCopy);
      console.error('Error saving role permissions:', requestError);
      await Swal.fire({
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'OK',
        icon: 'error',
        text: errorCopy,
        title: 'Save failed',
      });
      await loadEditorCatalog();
    } finally {
      setSavingTarget('');
    }
  };

  const saveCurrentPermissions = async () => {
    if (!selectedUserRecord || !selectedUserSnapshot) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#0f9f6e',
      confirmButtonText: 'Save',
      icon: 'question',
      showCancelButton: true,
      text: `Save module overrides for ${selectedUserRecord.username}?`,
      title: 'Save user access',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setSavingTarget(`user:${selectedUserRecord.id}`);
    setError('');

    try {
      await api.post('/permissions.php', {
        permissions: selectedUserSnapshot.permissions.map(toPermissionPayload),
        user_id: selectedUserRecord.id,
      });

      window.dispatchEvent(new Event(PERMISSIONS_UPDATED_EVENT));
      const successCopy = `${selectedUserRecord.username} access updated successfully.`;
      showSuccessMessage(successCopy);
      await showActionToast('success', successCopy);
      await loadUserPermissions(selectedUserRecord.id);
    } catch (requestError) {
      const errorCopy = `Failed to save ${selectedUserRecord.username} access. Please try again.`;
      setError(errorCopy);
      console.error('Error saving user permissions:', requestError);
      await Swal.fire({
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'OK',
        icon: 'error',
        text: errorCopy,
        title: 'Save failed',
      });
      await loadUserPermissions(selectedUserRecord.id);
    } finally {
      setSavingTarget('');
    }
  };

  const disableRolePermissions = async (roleEntry) => {
    if (!roleEntry) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Disable',
      icon: 'warning',
      showCancelButton: true,
      text: `Disable all module access for ${roleEntry.role_name}?`,
      title: 'Disable role template',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    const disabledPermissions = roleEntry.permissions.map((permission) => ({
      ...permission,
      is_enabled: false,
    }));

    updateRolePermissions(roleEntry.role_id, () => disabledPermissions);
    setSavingTarget(`role:${roleEntry.role_id}`);
    setError('');

    try {
      await api.delete('/permissions.php', {
        data: {
          role_id: roleEntry.role_id,
        },
      });

      setUserSnapshots({});
      window.dispatchEvent(new Event(PERMISSIONS_UPDATED_EVENT));
      const successCopy = `${roleEntry.role_name} template disabled successfully.`;
      showSuccessMessage(successCopy);
      await showActionToast('success', successCopy);
    } catch (requestError) {
      const errorCopy = `Failed to disable ${roleEntry.role_name} template. Please try again.`;
      setError(errorCopy);
      console.error('Error disabling role permissions:', requestError);
      await Swal.fire({
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'OK',
        icon: 'error',
        text: errorCopy,
        title: 'Update failed',
      });
      await loadEditorCatalog();
    } finally {
      setSavingTarget('');
    }
  };

  const resetCurrentTarget = async () => {
    if (!selectedUserRecord || !selectedUserSnapshot) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
      confirmButtonText: 'Reset',
      icon: 'warning',
      showCancelButton: true,
      text: `Remove the custom access override for ${selectedUserRecord.username} and revert to the ${selectedUserSnapshot.role_name} template?`,
      title: 'Reset to role template',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setSavingTarget(`user:${selectedUserRecord.id}`);
    setError('');

    try {
      await api.delete('/permissions.php', {
        data: {
          user_id: selectedUserRecord.id,
        },
      });

      window.dispatchEvent(new Event(PERMISSIONS_UPDATED_EVENT));
      const basePermissions =
        findRoleById(roles, selectedUserSnapshot.role_id)?.permissions ?? buildRolePermissionEntries();

      setUserSnapshots((currentSnapshots) => ({
        ...currentSnapshots,
        [selectedUserRecord.id]: {
          ...selectedUserSnapshot,
          override_count: 0,
          permissions: annotateUserPermissions(basePermissions, basePermissions),
        },
      }));

      const successCopy = `${selectedUserRecord.username} now inherits the ${selectedUserSnapshot.role_name} template again.`;
      showSuccessMessage(successCopy);
      await showActionToast('success', successCopy);
    } catch (requestError) {
      const errorCopy = `Failed to reset ${selectedUserRecord.username} access. Please try again.`;
      setError(errorCopy);
      console.error('Error resetting user permissions:', requestError);
      await Swal.fire({
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'OK',
        icon: 'error',
        text: errorCopy,
        title: 'Reset failed',
      });
      await loadUserPermissions(selectedUserRecord.id);
    } finally {
      setSavingTarget('');
    }
  };

  const toggleActionsPanel = (scopeKey, moduleKey) => {
    const panelKey = `${scopeKey}:${moduleKey}`;
    setExpandedActions((currentState) => ({
      ...currentState,
      [panelKey]: !currentState[panelKey],
    }));
  };

  if (loading) {
    return (
      <div className="permission-management-page">
        <div className="loading">Loading permission workspace...</div>
      </div>
    );
  }

  return (
    <section className="permission-management-page">
      <header className="permission-page-head">
        <div className="permission-page-title">
          <h2>Permissions</h2>
          <p>
            {selectedScope === ROLE_SCOPE
              ? 'Use the cards to allow or restrict access for every role in the system.'
              : 'Select a role and employee to create a custom access override without changing the base template.'}
          </p>
        </div>

        <div className="permission-view-switch" role="tablist" aria-label="Permission scope">
          <button
            aria-pressed={selectedScope === ROLE_SCOPE}
            className={`permission-view-switch-button${
              selectedScope === ROLE_SCOPE ? ' is-active' : ''
            }`}
            onClick={() => setSelectedScope(ROLE_SCOPE)}
            type="button"
          >
            <ShieldCheck size={16} />
            <span>Role Templates</span>
          </button>

          <button
            aria-pressed={selectedScope === USER_SCOPE}
            className={`permission-view-switch-button${
              selectedScope === USER_SCOPE ? ' is-active' : ''
            }`}
            onClick={() => setSelectedScope(USER_SCOPE)}
            type="button"
          >
            <UserCog size={16} />
            <span>User Overrides</span>
          </button>
        </div>
      </header>

      {error ? <div className="auth-error permission-error">{error}</div> : null}
      {successMessage ? (
        <div className="auth-success permission-success">{successMessage}</div>
      ) : null}

      {selectedScope === ROLE_SCOPE ? (
        <section className="permission-role-card-grid">
          {roleCardEntries.map((roleEntry) => (
            <article className="permission-role-card" key={roleEntry.role_id}>
              <div className="permission-role-card-header">
                <div className="permission-role-card-title">
                  <h3>{roleEntry.role_name}</h3>
                  <p>{getRoleDescription(roleEntry.role_name)}</p>
                  <span className="permission-role-card-caption">
                    {roleEntry.activeUserCount} active users inherit this template.
                  </span>
                </div>

                <span className="permission-role-count-pill">
                  {roleEntry.enabledCount} enabled
                </span>
              </div>

              <div className="permission-role-card-controls">
                <button
                  className="permission-secondary-btn"
                  disabled={roleEntry.isSaving}
                  onClick={() => disableRolePermissions(roleEntry)}
                  type="button"
                >
                  Disable
                </button>

                <button
                  className="permission-primary-btn"
                  disabled={roleEntry.isSaving}
                  onClick={() => saveRolePermissions(roleEntry)}
                  type="button"
                >
                  {roleEntry.isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>

              <div className="permission-role-card-body">
                {!roleEntry.visibleModuleCount ? (
                  <div className="permission-empty-state permission-card-empty">
                    <h3>No modules available</h3>
                    <p>This role does not have a permission template loaded yet.</p>
                  </div>
                ) : (
                  <PermissionModuleGroups
                    categoryGroups={roleEntry.filteredCategories}
                    expandedActions={expandedActions}
                    onToggleActionsPanel={toggleActionsPanel}
                    onToggleModuleAction={(moduleKey, actionKey, isEnabled) =>
                      toggleRoleModuleAction(
                        roleEntry.role_id,
                        moduleKey,
                        actionKey,
                        isEnabled,
                      )
                    }
                    onToggleModulePermission={(moduleKey, isEnabled) =>
                      toggleRoleModulePermission(roleEntry.role_id, moduleKey, isEnabled)
                    }
                    scopeBadgeLabel={(permission) =>
                      permission.is_enabled ? 'Enabled' : 'Disabled'
                    }
                    scopeKey={`role-${roleEntry.role_id}`}
                  />
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="permission-override-shell">
          <div className="permission-override-toolbar">
            <div className="permission-override-select-grid">
              <label className="permission-override-field" htmlFor="permission-role-select">
                <span>Role</span>
                <select
                  id="permission-role-select"
                  onChange={(event) => setSelectedRoleId(event.target.value)}
                  value={selectedRoleId}
                >
                  {roles.map((role) => (
                    <option key={role.role_id} value={role.role_id}>
                      {role.role_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="permission-override-field" htmlFor="permission-user-select">
                <span>User</span>
                <select
                  id="permission-user-select"
                  onChange={(event) => setSelectedUserId(event.target.value)}
                  value={selectedUserId}
                >
                  {!filteredUsers.length ? <option value="">No users in this role</option> : null}
                  {filteredUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {`${user.username} - ${user.status || 'No status'}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="permission-override-select-grid">
              <label
                className="permission-override-field permission-filter-field-search"
                htmlFor="permission-search"
              >
                <span>Search modules</span>
                <div className="permission-search-input">
                  <Search size={16} strokeWidth={2.2} />
                  <input
                    id="permission-search"
                    onChange={(event) => setModuleSearch(event.target.value)}
                    placeholder="Search by module name"
                    type="search"
                    value={moduleSearch}
                  />
                </div>
              </label>

              <label className="permission-override-field" htmlFor="permission-category-select">
                <span>Category</span>
                <select
                  id="permission-category-select"
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  value={categoryFilter}
                >
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {!filteredUsers.length ? (
            <div className="permission-empty-state">
              <h3>No users available for this role</h3>
              <p>Select another role to configure a user-specific module override.</p>
            </div>
          ) : userPermissionLoading ? (
            <div className="permission-empty-state">
              <h3>Loading user access profile...</h3>
              <p>Fetching the current role template and any saved module overrides.</p>
            </div>
          ) : (
            <article className="permission-role-card permission-override-card">
              <div className="permission-role-card-header">
                <div className="permission-role-card-title">
                  <h3>{targetLabel}</h3>
                  <p>{targetDescription}</p>

                  <div className="permission-override-caption-row">
                    <span className="permission-role-card-caption">
                      Based on {selectedUserSnapshot?.role_name ?? 'role template'}
                    </span>
                    <span className="permission-role-card-caption">
                      {currentOverrideCount} overrides
                    </span>
                    <span className="permission-role-card-caption">
                      {getFilterSummary(categoryFilter, moduleSearch)}
                    </span>
                  </div>
                </div>

                <span className="permission-role-count-pill">{filteredModuleCount} visible</span>
              </div>

              <div className="permission-role-card-controls">
                <button
                  className="permission-secondary-btn"
                  disabled={isSavingCurrentTarget || currentOverrideCount === 0}
                  onClick={resetCurrentTarget}
                  type="button"
                >
                  <RotateCcw size={16} />
                  Reset to Role
                </button>

                <button
                  className="permission-primary-btn"
                  disabled={isSavingCurrentTarget || !selectedUserRecord}
                  onClick={saveCurrentPermissions}
                  type="button"
                >
                  <Save size={16} />
                  {isSavingCurrentTarget ? 'Saving...' : 'Save Override'}
                </button>
              </div>

              <div className="permission-role-card-body">
                {!filteredModuleCount ? (
                  <div className="permission-empty-state permission-card-empty">
                    <h3>No modules match the current filters</h3>
                    <p>Adjust the search or category filter to continue editing access.</p>
                  </div>
                ) : (
                  <PermissionModuleGroups
                    categoryGroups={filteredCategories}
                    expandedActions={expandedActions}
                    onToggleActionsPanel={toggleActionsPanel}
                    onToggleModuleAction={toggleUserModuleAction}
                    onToggleModulePermission={toggleUserModulePermission}
                    scopeBadgeLabel={(permission) =>
                      permission.is_override ? 'Custom' : 'Inherited'
                    }
                    scopeKey={`user-${selectedUserId}`}
                  />
                )}
              </div>
            </article>
          )}
        </section>
      )}
    </section>
  );
}
