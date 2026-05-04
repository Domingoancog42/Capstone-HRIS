import React, { useEffect } from 'react';
import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Calendar,
  ClipboardList,
  Clock3,
  CreditCard,
  FileText,
  HandCoins,
  LayoutDashboard,
  MessageSquareText,
  Plane,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import ModuleAccessState from '../../components/access/ModuleAccessState';
import Header from '../../components/layout/Header';
import useDashboardSidebar from '../../components/layout/useDashboardSidebar';
import useSidebarNavigationLoader from '../../components/layout/useSidebarNavigationLoader';
import Sidebar from '../../components/navigation/Sidebar';
import DashboardOverview from '../../components/dashboard/DashboardOverview';
import { getAdminDashboardDetailByPath } from '../../config/adminDashboardDetailConfig';
import { useRequestApprovalCounts, withRequestApprovalBadges } from '../../components/UI/notify';
import SkeletonLoader from '../../components/UI/skeletonloader';
import useRolePermissions from '../../hooks/useRolePermissions';
import {
  getActiveSidebarLabel,
  getBreadcrumbItems,
  getSidebarPresentationOverride,
} from '../../utils/sidebarNavigation';
import {
  canAccessModule,
  filterSidebarItemsByPermissions,
  getModuleDisplayName,
  getModuleKeyForPath,
} from '../../utils/permissions';
import AttendancePage from '../Modules/attendance/AttendancePage';
import CalendarPage from '../../components/UI/CalendarPage';
import IPCRForm from '../../components/UI/IPCRForm';
import LeaveBalance from '../Modules/leavebalance/LeaveBalance';
import LeaveMonetization from '../Modules/leavemonetization/LeaveMonetization';
import Loan from '../Modules/loan/Loan';
import MessagesPage from '../Modules/messages/MessagesPage';
import DeductionsPage from '../Modules/payroll/DeductionsPage';
import GeneratePayslipsPage from '../Modules/payroll/GeneratePayslipsPage';
import PayrollPage from '../Modules/payroll/PayrollPage';
import CertificateDesigner from '../Modules/rewards/CertificateDesigner';
import CreateReward from '../Modules/rewards/CreateReward';
import RewardCredits from '../Modules/rewards/RewardCredits';
import RewardTypeCatalog from '../Modules/rewards/RewardTypeCatalog';
import CompTimeOffPage from '../Modules/request/CompTimeOffPage';
import PassSlipsPage from '../Modules/request/PassSlipsPage';
import RecognitionFeed from '../Modules/rewards/RecognitionFeed';
import ReportPage from '../Modules/report/ReportPage';
import RequestPage from '../Modules/request/RequestPage';
import LeaveMonetizationRequestPage from '../Modules/request/LeaveMonetizationRequestPage';
import TravelOrdersPage from '../Modules/request/TravelOrdersPage';
import OPCRPage from '../Modules/Performance/OPCRPage';
import AdminSettingsPage from '../Modules/settings/admin_settings';
import AllDivisionPage from './AllDivisionPage';
import CompOffRequestPage from './CompOffRequestPage';
import EmployeeManagement from './EmployeeManagement';
import LeaveRequestPage from './LeaveRequestPage';
import PassSlipRequestPage from './PassSlipRequestPage';
import PermissionManagement from './PermissionManagement';
import TravelOrderRequestPage from './TravelOrderRequestPage';
import AdminDashboardDetailPage from './AdminDashboardDetailPage';
import UserManagement from './UserManagement';
import AdminProfile from '../profile/AdminProfile';

const adminSidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', group: 'Main' },
  { icon: UserRound, label: 'My Profile', path: '/dashboard/profile', group: 'Main' },
  { icon: MessageSquareText, label: 'Messages', path: '/dashboard/messages', group: 'Main' },
  {
    icon: Users,
    label: 'User Management',
    group: 'Main',
    children: [
      { icon: UserRound, label: 'User', path: '/dashboard/usermanagement' },
      { icon: ShieldCheck, label: 'Permission', path: '/dashboard/permissions' },
      { icon: BriefcaseBusiness, label: 'Roles', path: '/dashboard/settings/roles' },
    ],
  },
  {
    icon: Users,
    label: 'Employee Management',
    group: 'Main',
    children: [
      { icon: Users, label: 'All Division', path: '/dashboard/employeemanagement/divisions' },
      { icon: UserRound, label: 'Employees', path: '/dashboard/employeemanagement' },
      {
        icon: BriefcaseBusiness,
        label: 'Designation',
        path: '/dashboard/settings/designation',
      },
      {
        icon: BookOpen,
        label: 'Leave Types',
        path: '/dashboard/settings/leave-types',
      },
    ],
  },
  { icon: Calendar, label: 'Calendar', path: '/dashboard/calendar', group: 'Main' },
  {
    icon: ClipboardList,
    label: 'My Request',
    group: 'Main',
    children: [
      { icon: Calendar, label: 'File Leave', path: '/dashboard/my-request' },
      {
        icon: Wallet,
        label: 'File Leave Monetization',
        path: '/dashboard/my-request/leave-monetization',
      },
      {
        icon: Plane,
        label: 'File Travel Order',
        path: '/dashboard/my-request/travel-orders',
      },
      {
        icon: FileText,
        label: 'File Pass Slips',
        path: '/dashboard/my-request/pass-slips',
      },
      {
        icon: Clock3,
        label: 'File Compensatory',
        path: '/dashboard/my-request/comp-time-off',
      },
    ],
  },
  { icon: Calendar, label: 'Attendance', path: '/dashboard/attendance', group: 'Masterfiles' },
  {
    icon: ClipboardList,
    label: 'Request Approval',
    group: 'Masterfiles',
    children: [
      { icon: Calendar, label: 'Leave Requests', path: '/dashboard/request' },
      { icon: Plane, label: 'Travel Orders', path: '/dashboard/request/travel-orders' },
      { icon: Clock3, label: 'Comp. Time Off', path: '/dashboard/request/comp-time-off' },
      { icon: FileText, label: 'Pass Slips', path: '/dashboard/request/pass-slips' },
    ],
  },
  {
    icon: CreditCard,
    label: 'Payroll',
    group: 'Masterfiles',
    children: [
      { icon: CreditCard, label: 'Create Payroll', path: '/dashboard/payroll' },
      { icon: Wallet, label: 'Deductions', path: '/dashboard/payroll/deductions' },
      { icon: FileText, label: 'Generate Payslips', path: '/dashboard/generate-payslips' },
      { icon: HandCoins, label: 'Loan Management', path: '/dashboard/loan' },
      { icon: Wallet, label: 'Leave Monetization', path: '/dashboard/leave-monetization' },
    ],
  },
  { icon: BookOpen, label: 'Leave Balance', path: '/dashboard/leave-balance', group: 'Masterfiles' },
  {
    icon: ClipboardList,
    label: 'Performance Management',
    group: 'Masterfiles',
    children: [
      { icon: FileText, label: 'IPCR', path: '/dashboard/performance-management/ipcr' },
      { icon: FileText, label: 'OPCR', path: '/dashboard/performance-management/opcr' },
    ],
  },
  { icon: FileText, label: 'Report', path: '/dashboard/report', group: 'Masterfiles' },
  {
    icon: Award,
    label: 'Rewards and Recognition',
    group: 'Masterfiles',
    children: [
      { icon: Award, label: 'Create Reward', path: '/dashboard/rewards-recognition/create' },
      {
        icon: Award,
        label: 'Reward Type',
        path: '/dashboard/rewards-recognition/reward-types',
      },
      {
        icon: HandCoins,
        label: 'Reward Credits',
        path: '/dashboard/rewards-recognition/credits',
      },
      {
        icon: FileText,
        label: 'Certificate Designer',
        path: '/dashboard/rewards-recognition/designer',
      },
      {
        icon: BookOpen,
        label: 'Recognition Feed',
        path: '/dashboard/rewards-recognition/feed',
      },
    ],
  },
  { icon: Settings, label: 'Settings', path: '/dashboard/settings', group: 'Account' },
];

const adminFeaturePages = {
  'All Division': AllDivisionPage,
  Calendar: CalendarPage,
  Attendance: AttendancePage,
  'Comp. Time Off': CompTimeOffPage,
  Employees: EmployeeManagement,
  'File Compensatory': CompOffRequestPage,
  'File Leave': LeaveRequestPage,
  'File Leave Monetization': LeaveMonetizationRequestPage,
  'File Pass Slips': PassSlipRequestPage,
  'File Travel Order': TravelOrderRequestPage,
  'Leave Balance': LeaveBalance,
  'Leave Requests': RequestPage,
  'Create Payroll': PayrollPage,
  Deductions: DeductionsPage,
  'Generate Payslips': GeneratePayslipsPage,
  Messages: MessagesPage,
  'My Profile': AdminProfile,
  'Pass Slips': PassSlipsPage,
  Permission: PermissionManagement,
  Report: ReportPage,
  'Loan Management': Loan,
  'Leave Monetization': LeaveMonetization,
  IPCR: IPCRForm,
  OPCR: OPCRPage,
  Settings: AdminSettingsPage,
  'Travel Orders': TravelOrdersPage,
};

const adminSectionContent = {
  Settings: {
    kicker: 'Settings',
    title: 'System settings',
    copy: 'Control admin-facing options, platform configuration, and future system preferences.',
    statusCopy: 'Settings can now be wired to account preferences or organization-wide configuration.',
  },
};

const REWARDS_BASE_PATH = '/dashboard/rewards-recognition';

const rewardsModuleViews = [
  {
    component: CreateReward,
    key: 'create',
    label: 'Create Reward',
    path: `${REWARDS_BASE_PATH}/create`,
  },
  {
    component: CertificateDesigner,
    key: 'designer',
    label: 'Certificate Designer',
    path: `${REWARDS_BASE_PATH}/designer`,
  },
  {
    component: RewardTypeCatalog,
    key: 'reward-types',
    label: 'Reward Type',
    path: `${REWARDS_BASE_PATH}/reward-types`,
  },
  {
    component: RewardCredits,
    key: 'credits',
    label: 'Reward Credits',
    path: `${REWARDS_BASE_PATH}/credits`,
  },
  {
    component: RecognitionFeed,
    key: 'feed',
    label: 'Recognition Feed',
    path: `${REWARDS_BASE_PATH}/feed`,
  },
];

function getActiveRewardsView(pathname) {
  return rewardsModuleViews.find(
    (view) => pathname === view.path || pathname.startsWith(`${view.path}/`),
  ) ?? rewardsModuleViews[0];
}

export default function AdminDashboard({ onLogout, onUserUpdate, user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const requestApprovalCounts = useRequestApprovalCounts(user);
  const sidebarItems = withRequestApprovalBadges(adminSidebarItems, requestApprovalCounts);
  const {
    isLoading: isPermissionsLoading,
    permissionMap,
    sidebarPermissionMap,
  } = useRolePermissions(
    user?.role,
    user?.id,
  );
  const visibleSidebarItems = filterSidebarItemsByPermissions(
    sidebarItems,
    user?.role,
    sidebarPermissionMap,
  );
  const { closeMobileSidebar, handleMenuToggle, isCollapsed, isMobileOpen } =
    useDashboardSidebar();
  const activeSection = getActiveSidebarLabel(sidebarItems, location.pathname);
  const sidebarPresentationOverride = getSidebarPresentationOverride(
    location.pathname,
    location.search,
  );
  const {
    handleSidebarSelect,
    isNavigationLoading,
    pendingItem,
  } = useSidebarNavigationLoader({
    navigate,
    pathname: location.pathname,
  });
  const sidebarActiveItem =
    pendingItem?.label ?? sidebarPresentationOverride?.label ?? activeSection;
  const activeDashboardDetail = getAdminDashboardDetailByPath(location.pathname);
  const isUserManagementRoute = location.pathname.startsWith('/dashboard/usermanagement');
  const isEmployeeManagementRoute = location.pathname.startsWith('/dashboard/employeemanagement');
  const isDivisionSettingsRoute = location.pathname.startsWith('/dashboard/settings/division');
  const isDesignationSettingsRoute = location.pathname.startsWith('/dashboard/settings/designation');
  const isRoleSettingsRoute = location.pathname.startsWith('/dashboard/settings/roles');
  const isLeaveTypesSettingsRoute = location.pathname.startsWith('/dashboard/settings/leave-types');
  const isSecuritySettingsRoute = location.pathname.startsWith('/dashboard/settings/security');
  const isTwoFactorSettingsRoute = location.pathname.startsWith('/dashboard/settings/two-factor');
  const isMathCaptchaSettingsRoute = location.pathname.startsWith('/dashboard/settings/math-captcha');
  const isRequestLimitsSettingsRoute = location.pathname.startsWith('/dashboard/settings/request-limits');
  const isBackupSettingsRoute = location.pathname.startsWith('/dashboard/settings/backup-data');
  const isAuditLogsSettingsRoute = location.pathname.startsWith('/dashboard/settings/audit-logs');
  const isRewardsRoute = location.pathname.startsWith(REWARDS_BASE_PATH);
  const isSettingsRoute = location.pathname.startsWith('/dashboard/settings');
  const activeRewardsView = getActiveRewardsView(location.pathname);
  const isDashboardRoute = location.pathname === '/dashboard' || location.pathname === '/dashboard/';
  const ActiveFeaturePage = isRewardsRoute
    ? activeRewardsView.component
    : isSettingsRoute
    ? AdminSettingsPage
    : adminFeaturePages[activeSection] ?? null;
  const currentModuleKey = activeDashboardDetail
    ? 'Dashboard'
    : getModuleKeyForPath(location.pathname, user?.role);
  const hasCurrentModuleAccess = canAccessModule(permissionMap, currentModuleKey);
  const currentModuleLabel = getModuleDisplayName(currentModuleKey ?? 'this module');
  const sectionContent = adminSectionContent[activeSection] ?? null;
  const resolvedPageTitle = activeDashboardDetail
    ? activeDashboardDetail.pageTitle
    : isRewardsRoute
    ? activeRewardsView.label
    : activeSection === 'All Division'
    ? 'All Division'
    : isUserManagementRoute
    ? 'User Management'
    : isEmployeeManagementRoute
      ? 'Employee Management'
    : isDivisionSettingsRoute
      ? 'Division'
    : isDesignationSettingsRoute
      ? 'Designation'
    : isRoleSettingsRoute
      ? 'Roles'
    : isLeaveTypesSettingsRoute
      ? 'Leave Types'
    : isSecuritySettingsRoute
      ? 'Security Settings'
    : isTwoFactorSettingsRoute
      ? '2-Factor Authentication'
    : isMathCaptchaSettingsRoute
      ? 'Math Captcha'
    : isRequestLimitsSettingsRoute
      ? 'Request Limits'
    : isBackupSettingsRoute
      ? 'Backup & Data'
    : isAuditLogsSettingsRoute
      ? 'Audit Logs'
      : activeSection === 'Permission'
        ? 'Permission Management'
        : activeSection;
  const pageTitle = sidebarPresentationOverride?.label ?? resolvedPageTitle;
  const baseBreadcrumbs = getBreadcrumbItems(sidebarItems, location.pathname, {
    homeLabel: 'Dashboard',
    homePath: '/dashboard',
  });
  const presentationBreadcrumbs =
    sidebarPresentationOverride && baseBreadcrumbs.length > 0
      ? [
          ...baseBreadcrumbs.slice(0, -1),
          {
            label: sidebarPresentationOverride.label,
            path: sidebarPresentationOverride.path,
          },
        ]
      : baseBreadcrumbs;
  const breadcrumbs = activeDashboardDetail
    ? [
        ...presentationBreadcrumbs,
        { label: activeDashboardDetail.label, path: activeDashboardDetail.path },
      ]
    : location.pathname.startsWith('/dashboard/settings/') &&
      pageTitle !== 'Settings' &&
      presentationBreadcrumbs[presentationBreadcrumbs.length - 1]?.label !== pageTitle
      ? [...presentationBreadcrumbs, { label: pageTitle, path: location.pathname }]
      : presentationBreadcrumbs;
  const handleRewardsNavigate = (viewKey) => {
    const nextView = rewardsModuleViews.find((view) => view.key === viewKey);

    navigate(nextView?.path ?? rewardsModuleViews[0].path);
  };

  useEffect(() => {
    if (location.pathname === REWARDS_BASE_PATH) {
      navigate(rewardsModuleViews[0].path, { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (location.pathname.startsWith('/dashboard/service-record')) {
      navigate('/dashboard', { replace: true });
    }
  }, [location.pathname, navigate]);

  return (
    <main className="dashboard-shell">
      <section className={`dashboard-layout${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
        <Sidebar
          activeItem={sidebarActiveItem}
          collapsed={isCollapsed}
          footerContent={
            <div className="sidebar-account-card">
              <div className="sidebar-account-icon">
                <ShieldCheck size={18} strokeWidth={2.3} />
              </div>

              <div className="sidebar-account-copy">
                <p className="sidebar-account-label">Signed in as</p>
                <strong className="sidebar-account-name">
                  {user?.role ?? 'Admin'}
                </strong>
              </div>
            </div>
          }
          isMobileOpen={isMobileOpen}
          items={visibleSidebarItems}
          onClose={closeMobileSidebar}
          onSelect={handleSidebarSelect}
        />

        <section className="dashboard-panel">
          <div className="dashboard-main">
            <Header
              breadcrumbs={breadcrumbs}
              onLogout={onLogout}
              onMenuToggle={handleMenuToggle}
              pageTitle={pageTitle}
              user={user}
            />

            {isNavigationLoading || isPermissionsLoading ? (
              <SkeletonLoader label={pendingItem?.label ?? activeSection} />
            ) : !hasCurrentModuleAccess ? (
              <ModuleAccessState moduleLabel={currentModuleLabel} />
            ) : isDashboardRoute ? (
              <DashboardOverview
                onNavigate={navigate}
                user={user}
                variant="admin"
              />
            ) : activeDashboardDetail ? (
              <AdminDashboardDetailPage detailKey={activeDashboardDetail.key} user={user} />
            ) : isUserManagementRoute ? (
              <UserManagement />
            ) : ActiveFeaturePage ? (
              <ActiveFeaturePage
                onNavigate={isRewardsRoute ? handleRewardsNavigate : undefined}
                onUserUpdate={onUserUpdate}
                user={user}
              />
            ) : (
              <>
                <div className="dashboard-section-header">
                  <div>
                    <p className="dashboard-section-kicker">
                      {sectionContent?.kicker ?? activeSection}
                    </p>
                    <h2>{sectionContent?.title ?? activeSection}</h2>
                  </div>
                  <p className="dashboard-section-copy">
                    {sectionContent?.copy ?? 'This admin section is ready for content.'}
                  </p>
                </div>

                <div className="dashboard-grid">
                  <article className="dashboard-card dashboard-card-primary">
                    <p className="dashboard-card-label">Module</p>
                    <h2>{activeSection}</h2>
                    <p>{sectionContent?.copy ?? 'This admin module is ready to use.'}</p>
                  </article>

                  <article className="dashboard-card">
                    <p className="dashboard-card-label">Current User</p>
                    <h2>{user?.username ?? 'admin'}</h2>
                    <p>Role: {user?.role ?? 'Admin'}</p>
                  </article>

                  <article className="dashboard-card">
                    <p className="dashboard-card-label">Status</p>
                    <h2>Ready</h2>
                    <p>
                      {sectionContent?.statusCopy ??
                        'This section is ready for the next admin workflow.'}
                    </p>
                  </article>
                </div>
              </>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
