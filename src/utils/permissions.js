import { ROLE_OPTIONS } from './roles';

export const PERMISSIONS_UPDATED_EVENT = 'hris-permissions-updated';

export const ROLE_DESCRIPTIONS = {
  Admin: 'Full access across the system.',
  'HR Head': 'Oversees HR operations and approvals.',
  'HR Staff': 'Handles day-to-day employee records.',
  'Regional Director': 'Monitors requests and high-level updates.',
  Chief: 'Reviews team requests and summaries.',
  Employee: 'Self-service access to personal records.',
};

export const ACTION_LABELS = {
  approve: 'Approve',
  create: 'Create',
  delete: 'Delete',
  edit: 'Edit',
  export: 'Export',
  generate: 'Generate',
  reject: 'Reject',
  view: 'View',
};

export const MODULES_BY_CATEGORY = [
  {
    category: 'Core Access',
    modules: [
      {
        key: 'Dashboard',
        name: 'Dashboard Access',
        description: 'Open the role home page.',
        actions: ['view'],
      },
      {
        key: 'Profile',
        name: 'My Profile',
        description: 'View and update personal account information.',
        actions: ['view', 'edit'],
      },
      {
        key: 'Service Record',
        name: 'Service Record',
        description: 'View and update the employee service record.',
        actions: ['view', 'edit'],
      },
      {
        key: 'User Management',
        name: 'User Management',
        description: 'View and manage system users.',
        actions: ['view', 'create', 'edit', 'delete'],
      },
      {
        key: 'Permissions',
        name: 'Permissions',
        description: 'Configure access rules for each role.',
        actions: ['view', 'edit'],
      },
      {
        key: 'Settings',
        name: 'Settings',
        description: 'Update system settings and preferences.',
        actions: ['view', 'edit'],
      },
      {
        key: 'Audit Logs',
        name: 'Audit Logs',
        description: 'Review system activity and security events.',
        actions: ['view'],
      },
      {
        key: 'Calendar',
        name: 'Calendar',
        description: 'View holidays, events, and schedule references.',
        actions: ['view'],
      },
    ],
  },
  {
    category: 'Employee Management',
    modules: [
      {
        key: 'Employee Management',
        name: 'Employee Management',
        description: 'View and manage employee records.',
        actions: ['view', 'create', 'edit', 'delete'],
      },
    ],
  },
  {
    category: 'Time & Attendance',
    modules: [
      {
        key: 'DTR',
        name: 'Daily Time Record',
        description: 'Manage employee time records.',
        actions: ['view', 'create', 'edit', 'approve'],
      },
      {
        key: 'My DTR',
        name: 'My DTR',
        description: 'View and log personal time records.',
        actions: ['view', 'create'],
      },
      {
        key: 'Attendance',
        name: 'Attendance Records',
        description: 'Review attendance records and logs.',
        actions: ['view', 'edit'],
      },
    ],
  },
  {
    category: 'Leave & Benefits',
    modules: [
      {
        key: 'Leave Management',
        name: 'Leave Management',
        description: 'Manage leave requests and approvals.',
        actions: ['view', 'create', 'edit', 'approve', 'reject'],
      },
      {
        key: 'My Leave',
        name: 'My Leave Requests',
        description: 'Submit and track personal leave requests.',
        actions: ['view', 'create'],
      },
      {
        key: 'Leave Balance',
        name: 'Leave Balance',
        description: 'Review leave balance records.',
        actions: ['view'],
      },
      {
        key: 'My Leave Balance',
        name: 'My Leave Balance',
        description: 'View personal leave credits.',
        actions: ['view'],
      },
    ],
  },
  {
    category: 'Workflow',
    modules: [
      {
        key: 'Travel Orders',
        name: 'Travel Orders',
        description: 'Create, review, and approve travel orders.',
        actions: ['view', 'create', 'approve', 'reject'],
      },
      {
        key: 'Compensatory Off',
        name: 'Compensatory Off',
        description: 'Manage compensatory time off requests.',
        actions: ['view', 'create', 'approve', 'reject'],
      },
      {
        key: 'Pass Slips',
        name: 'Pass Slips',
        description: 'Manage pass slip requests.',
        actions: ['view', 'create', 'approve', 'reject'],
      },
    ],
  },
  {
    category: 'Payroll & Finance',
    modules: [
      {
        key: 'Create Payroll',
        name: 'Create Payroll',
        description: 'Create payroll runs by period, division, and employee type.',
        actions: ['view', 'create'],
      },
      {
        key: 'Payroll',
        name: 'Payroll Management',
        description: 'Review payroll history and approval workflow records.',
        actions: ['view', 'approve'],
      },
      {
        key: 'Generate Payslip',
        name: 'Generate Payslip',
        description: 'Generate employee payslip previews and documents.',
        actions: ['view', 'generate'],
      },
      {
        key: 'My Payslip',
        name: 'My Payslip',
        description: 'View personal payroll summaries.',
        actions: ['view'],
      },
      {
        key: 'Loan',
        name: 'Loan Management',
        description: 'Manage employee loan records and requests.',
        actions: ['view', 'create', 'approve'],
      },
      {
        key: 'Leave Monetization',
        name: 'Leave Monetization',
        description: 'Manage leave conversion and payout requests.',
        actions: ['view', 'create', 'approve'],
      },
    ],
  },
  {
    category: 'Performance',
    modules: [
      {
        key: 'IPCR',
        name: 'IPCR',
        description: 'View and manage the individual performance form.',
        actions: ['view', 'edit'],
      },
      {
        key: 'OPCR',
        name: 'OPCR',
        description: 'View and manage the office performance form.',
        actions: ['view', 'edit', 'approve'],
      },
    ],
  },
  {
    category: 'Reports & Recognition',
    modules: [
      {
        key: 'Reports',
        name: 'Reports & Analytics',
        description: 'Generate and view operational reports.',
        actions: ['view', 'generate', 'export'],
      },
      {
        key: 'Rewards and Recognition',
        name: 'Rewards and Recognition',
        description: 'Manage recognition, rewards, and certificates.',
        actions: ['view', 'create', 'edit'],
      },
    ],
  },
];

const SELF_SERVICE_ROLES = new Set([
  'Chief',
  'Employee',
  'HR Staff',
  'Regional Director',
]);

const MODULE_CATALOG = MODULES_BY_CATEGORY.flatMap((group) =>
  group.modules.map((module) => ({
    ...module,
    category: group.category,
  })),
);

const MODULE_CATALOG_MAP = MODULE_CATALOG.reduce((catalog, module) => {
  catalog[module.key] = module;
  return catalog;
}, {});

function normalizeActions(actions, fallbackActions = []) {
  const sourceActions = Array.isArray(actions) ? actions : fallbackActions;
  return Array.from(new Set(sourceActions.filter(Boolean)));
}

function isSelfServiceRole(role) {
  return SELF_SERVICE_ROLES.has(role);
}

export function getRoleDescription(roleName) {
  return ROLE_DESCRIPTIONS[roleName] ?? 'Custom role configuration.';
}

export function getPermissionCatalog() {
  return MODULE_CATALOG;
}

export function getModuleDisplayName(moduleKey) {
  return MODULE_CATALOG_MAP[moduleKey]?.name ?? moduleKey;
}

export function createPermissionMap(permissions = []) {
  return permissions.reduce((permissionMap, permission) => {
    if (!permission?.module_key) {
      return permissionMap;
    }

    const catalogEntry = MODULE_CATALOG_MAP[permission.module_key];

    permissionMap[permission.module_key] = {
      ...catalogEntry,
      ...permission,
      actions: normalizeActions(permission.actions, catalogEntry?.actions),
      is_enabled: Boolean(permission.is_enabled),
    };

    return permissionMap;
  }, {});
}

export function buildRolePermissionEntries(permissions = []) {
  const permissionMap = createPermissionMap(permissions);

  return MODULE_CATALOG.map((module) => {
    const savedPermission = permissionMap[module.key];

      return {
        category: module.category,
        module_key: module.key,
        module_name: module.name,
      description: module.description,
      is_enabled:
        typeof savedPermission?.is_enabled === 'boolean'
          ? savedPermission.is_enabled
          : true,
      actions: normalizeActions(savedPermission?.actions, module.actions),
    };
  });
}

export function countEnabledPermissions(permissions = []) {
  return permissions.filter((permission) => permission.is_enabled).length;
}

export function getModuleActions(moduleKey, actions = []) {
  const catalogActions = MODULE_CATALOG_MAP[moduleKey]?.actions ?? [];
  return normalizeActions([...catalogActions, ...(Array.isArray(actions) ? actions : [])]);
}

export function togglePermissionAction(actions = [], actionKey, isEnabled) {
  const nextActions = new Set(actions);

  if (isEnabled) {
    nextActions.add(actionKey);
  } else {
    nextActions.delete(actionKey);
  }

  return Array.from(nextActions);
}

export function getModuleKeyForPath(pathname = '', role = '') {
  const normalizedPath = String(pathname).toLowerCase();

  if (!normalizedPath) {
    return null;
  }

  if (normalizedPath === '/dashboard' || normalizedPath.endsWith('/dashboard')) {
    return 'Dashboard';
  }

  if (normalizedPath.includes('/profile')) {
    return 'Profile';
  }

  if (normalizedPath.includes('/service-record')) {
    return 'Service Record';
  }

  if (normalizedPath.includes('/usermanagement')) {
    return 'User Management';
  }

  if (normalizedPath.includes('/permissions')) {
    return 'Permissions';
  }

  if (normalizedPath.includes('/employeemanagement')) {
    return 'Employee Management';
  }

  if (normalizedPath.includes('/calendar')) {
    return 'Calendar';
  }

  if (normalizedPath.includes('/attendance')) {
    return 'Attendance';
  }

  if (normalizedPath.includes('/settings/roles')) {
    return 'User Management';
  }

  if (
    normalizedPath.includes('/settings/designation') ||
    normalizedPath.includes('/settings/leave-types')
  ) {
    return 'Employee Management';
  }

  if (normalizedPath.includes('/settings/audit-logs')) {
    return 'Audit Logs';
  }

  if (normalizedPath.includes('/settings')) {
    return 'Settings';
  }

  if (normalizedPath.includes('/report')) {
    return 'Reports';
  }

  if (normalizedPath.includes('/rewards-recognition')) {
    return 'Rewards and Recognition';
  }

  if (normalizedPath.includes('/leave-monetization')) {
    return 'Leave Monetization';
  }

  if (normalizedPath.includes('/generate-payslips')) {
    return 'Generate Payslip';
  }

  if (normalizedPath.includes('/loan')) {
    return 'Loan';
  }

  if (normalizedPath.includes('/my-payslip')) {
    return 'My Payslip';
  }

  if (normalizedPath.endsWith('/payroll') || normalizedPath.endsWith('/payroll/')) {
    return 'Create Payroll';
  }

  if (normalizedPath.includes('/payroll')) {
    return 'Payroll';
  }

  if (normalizedPath.includes('/leave-balance')) {
    return isSelfServiceRole(role) ? 'My Leave Balance' : 'Leave Balance';
  }

  if (normalizedPath.includes('/dtr')) {
    return isSelfServiceRole(role) ? 'My DTR' : 'DTR';
  }

  if (normalizedPath.includes('/ipcr')) {
    return 'IPCR';
  }

  if (normalizedPath.includes('/opcr')) {
    return 'OPCR';
  }

  if (normalizedPath.includes('/travel-orders')) {
    return 'Travel Orders';
  }

  if (normalizedPath.includes('/pass-slips')) {
    return 'Pass Slips';
  }

  if (normalizedPath.includes('/comp-time-off')) {
    return 'Compensatory Off';
  }

  if (normalizedPath === '/dashboard/request' || normalizedPath === '/dashboard/request/') {
    return 'Leave Management';
  }

  if (normalizedPath.includes('/request-approval')) {
    return 'Leave Management';
  }

  if (normalizedPath.includes('/my-request') || normalizedPath.endsWith('/request')) {
    return 'My Leave';
  }

  return null;
}

export function canAccessModule(permissionMap = {}, moduleKey) {
  if (!moduleKey) {
    return true;
  }

  if (!(moduleKey in permissionMap)) {
    return true;
  }

  return Boolean(permissionMap[moduleKey]?.is_enabled);
}

export function filterSidebarItemsByPermissions(items = [], role = '', permissionMap = {}) {
  return items.reduce((visibleItems, item) => {
    if (!item) {
      return visibleItems;
    }

    const nextChildren = Array.isArray(item.children)
      ? filterSidebarItemsByPermissions(item.children, role, permissionMap)
      : undefined;
    const moduleKey = item.path ? getModuleKeyForPath(item.path, role) : null;
    const isAllowed = canAccessModule(permissionMap, moduleKey);

    if (nextChildren?.length) {
      visibleItems.push({
        ...item,
        children: nextChildren,
      });
      return visibleItems;
    }

    if (item.children?.length) {
      return visibleItems;
    }

    if (isAllowed) {
      visibleItems.push(item);
    }

    return visibleItems;
  }, []);
}

export function sortRolesByConfiguredOrder(roleEntries = []) {
  return [...roleEntries].sort((leftRole, rightRole) => {
    const leftIndex = ROLE_OPTIONS.indexOf(leftRole.role_name);
    const rightIndex = ROLE_OPTIONS.indexOf(rightRole.role_name);

    if (leftIndex === -1 && rightIndex === -1) {
      return String(leftRole.role_name).localeCompare(String(rightRole.role_name));
    }

    if (leftIndex === -1) {
      return 1;
    }

    if (rightIndex === -1) {
      return -1;
    }

    return leftIndex - rightIndex;
  });
}
