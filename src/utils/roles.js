export const ROLE_CONFIG = {
  Admin: {
    dashboardPath: '/dashboard',
    profilePath: '/dashboard/profile',
  },
  'HR Head': {
    dashboardPath: '/hrpage/dashboard',
    profilePath: '/hrpage/profile',
  },
  'HR Staff': {
    dashboardPath: '/hrstaffpage/dashboard',
    profilePath: '/hrstaffpage/profile',
  },
  'Regional Director': {
    dashboardPath: '/rdpage/dashboard',
    profilePath: '/rdpage/profile',
  },
  Chief: {
    dashboardPath: '/chiefpage/dashboard',
    profilePath: '/chiefpage/profile',
  },
  Employee: {
    dashboardPath: '/employeepage/dashboard',
    profilePath: '/employeepage/profile',
  },
};

export const ROLE_OPTIONS = Object.keys(ROLE_CONFIG);

export function getDashboardPathForRole(role) {
  return ROLE_CONFIG[role]?.dashboardPath ?? ROLE_CONFIG.Admin.dashboardPath;
}

export function getProfilePathForRole(role) {
  return ROLE_CONFIG[role]?.profilePath ?? getDashboardPathForRole(role);
}
