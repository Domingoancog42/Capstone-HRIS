export const ADMIN_DASHBOARD_DETAIL_ROUTES = [
  {
    key: 'employees',
    label: 'Employees',
    pageTitle: 'Employees',
    path: '/dashboard/overview/employees',
  },
  {
    key: 'user-accounts',
    label: 'User Accounts',
    pageTitle: 'User Accounts',
    path: '/dashboard/overview/user-accounts',
  },
  {
    key: 'pending-workflows',
    label: 'Pending Workflows',
    pageTitle: 'Pending Workflows',
    path: '/dashboard/overview/pending-workflows',
  },
  {
    key: 'todays-logins',
    label: "Today's Logins",
    pageTitle: "Today's Logins",
    path: '/dashboard/overview/todays-logins',
  },
];

export function getAdminDashboardDetail(detailKey) {
  return (
    ADMIN_DASHBOARD_DETAIL_ROUTES.find((detail) => detail.key === detailKey) ?? null
  );
}

export function getAdminDashboardDetailByPath(pathname = '') {
  const normalizedPath = String(pathname || '').toLowerCase();

  return (
    ADMIN_DASHBOARD_DETAIL_ROUTES.find(
      (detail) => normalizedPath === detail.path || normalizedPath.startsWith(`${detail.path}/`),
    ) ?? null
  );
}

export function getAdminDashboardDetailPath(detailKey) {
  return getAdminDashboardDetail(detailKey)?.path ?? '/dashboard';
}
