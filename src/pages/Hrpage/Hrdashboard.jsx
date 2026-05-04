import React from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardList,
  Clock3,
  CreditCard,
  FileText,
  HandCoins,
  LayoutDashboard,
  Plane,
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
import { useRequestApprovalCounts, withRequestApprovalBadges } from '../../components/UI/notify';
import SkeletonLoader from '../../components/UI/skeletonloader';
import useRolePermissions from '../../hooks/useRolePermissions';
import EmployeeManagement from '../adminpage/EmployeeManagement';
import Loan from '../Modules/loan/Loan';
import MyLeaveBalance from '../Modules/leavebalance/MyLeaveBalance';
import MyPayslipPage from '../Modules/payroll/MyPayslipPage';
import PayrollHistoryPage from '../Modules/payroll/PayrollHistoryPage';
import PayrollPage from '../Modules/payroll/PayrollPage';
import OPCR from './OPCR';
import CompTimeOffPage from '../Modules/request/CompTimeOffPage';
import PassSlipsPage from '../Modules/request/PassSlipsPage';
import RequestPage from '../Modules/request/RequestPage';
import LeaveMonetizationRequestPage from '../Modules/request/LeaveMonetizationRequestPage';
import TravelOrdersPage from '../Modules/request/TravelOrdersPage';
import HRHeadProfile from '../profile/HRHeadProfile';
import CompOffRequestPage from './CompOffRequestPage';
import LeaveRequestPage from './LeaveRequestPage';
import PassSlipRequestPage from './PassSlipRequestPage';
import ServiceRecordPage from '../service-record/ServiceRecordPage';
import TravelOrderRequestPage from './TravelOrderRequestPage';
import DTRPage from '../Modules/dtr/DTRPage';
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

const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/hrpage/dashboard' },
  { icon: UserRound, label: 'My Profile', path: '/hrpage/profile' },
  { icon: ClipboardList, label: 'Service Record', path: '/hrpage/service-record' },
  {
    icon: Users,
    label: 'Employee Management',
    children: [
      { icon: UserRound, label: 'Employees', path: '/hrpage/employeemanagement' },
    ],
  },
  {
    icon: ClipboardList,
    label: 'My Request',
    children: [
      { icon: Calendar, label: 'File Leave', path: '/hrpage/request' },
      {
        icon: Wallet,
        label: 'File Leave Monetization',
        path: '/hrpage/request/leave-monetization',
      },
      { icon: Plane, label: 'File Travel Order', path: '/hrpage/request/travel-orders' },
      { icon: FileText, label: 'File Pass Slips', path: '/hrpage/request/pass-slips' },
      { icon: Clock3, label: 'File Compensatory', path: '/hrpage/request/comp-time-off' },
    ],
  },
  {
    icon: CreditCard,
    label: 'Payroll',
    children: [
      { icon: CreditCard, label: 'Generate Payroll', path: '/hrpage/payroll' },
      { icon: FileText, label: 'Payroll History', path: '/hrpage/payroll-history' },
      { icon: Wallet, label: 'My Payslip', path: '/hrpage/my-payslip' },
      { icon: HandCoins, label: 'Loan Management', path: '/hrpage/loan' },
    ],
  },
  { icon: FileText, label: 'OPCR', path: '/hrpage/opcr' },
  { icon: Calendar, label: 'DTR', path: '/hrpage/dtr' },
  { icon: BookOpen, label: 'View Leave Balance', path: '/hrpage/leave-balance' },
  {
    icon: FileText,
    label: 'Request Approval',
    children: [
      { icon: Calendar, label: 'Leave Requests', path: '/hrpage/request-approval' },
      {
        icon: Plane,
        label: 'Travel Orders',
        path: '/hrpage/request-approval/travel-orders',
      },
      {
        icon: Clock3,
        label: 'Comp. Time Off',
        path: '/hrpage/request-approval/comp-time-off',
      },
      {
        icon: FileText,
        label: 'Pass Slips',
        path: '/hrpage/request-approval/pass-slips',
      },
    ],
  },
];

const hrFeaturePages = {
  DTR: DTRPage,
  'Comp. Time Off': CompTimeOffPage,
  Employees: EmployeeManagement,
  'File Compensatory': CompOffRequestPage,
  'File Leave': LeaveRequestPage,
  'File Leave Monetization': LeaveMonetizationRequestPage,
  'File Pass Slips': PassSlipRequestPage,
  'File Travel Order': TravelOrderRequestPage,
  'Leave Requests': RequestPage,
  'Pass Slips': PassSlipsPage,
  'Generate Payroll': PayrollPage,
  'Payroll History': PayrollHistoryPage,
  'Loan Management': Loan,
  'My Payslip': MyPayslipPage,
  'My Profile': HRHeadProfile,
  'Service Record': ServiceRecordPage,
  OPCR,
  'Travel Orders': TravelOrdersPage,
  'View Leave Balance': MyLeaveBalance,
};

export default function HrDashboard({ onLogout, onUserUpdate, user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const requestApprovalCounts = useRequestApprovalCounts(user);
  const resolvedSidebarItems = withRequestApprovalBadges(
    sidebarItems,
    requestApprovalCounts,
  );
  const {
    isLoading: isPermissionsLoading,
    permissionMap,
    sidebarPermissionMap,
  } = useRolePermissions(
    user?.role,
    user?.id,
  );
  const visibleSidebarItems = filterSidebarItemsByPermissions(
    resolvedSidebarItems,
    user?.role,
    sidebarPermissionMap,
  );
  const { closeMobileSidebar, handleMenuToggle, isCollapsed, isMobileOpen } =
    useDashboardSidebar();
  const activeSection = getActiveSidebarLabel(resolvedSidebarItems, location.pathname);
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
  const isEmployeeManagementRoute = location.pathname.startsWith('/hrpage/employeemanagement');
  const isDashboardRoute = activeSection === 'Dashboard';
  const ActiveFeaturePage = hrFeaturePages[activeSection] ?? null;
  const currentModuleKey = getModuleKeyForPath(location.pathname, user?.role);
  const hasCurrentModuleAccess = canAccessModule(permissionMap, currentModuleKey);
  const currentModuleLabel = getModuleDisplayName(currentModuleKey ?? 'this module');
  const baseBreadcrumbs = getBreadcrumbItems(resolvedSidebarItems, location.pathname, {
    homeLabel: 'Dashboard',
    homePath: '/hrpage/dashboard',
  });
  const breadcrumbs =
    sidebarPresentationOverride && baseBreadcrumbs.length > 0
      ? [
          ...baseBreadcrumbs.slice(0, -1),
          {
            label: sidebarPresentationOverride.label,
            path: sidebarPresentationOverride.path,
          },
        ]
      : baseBreadcrumbs;

  return (
    <main className="dashboard-shell">
      <section className={`dashboard-layout${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
        <Sidebar
          activeItem={sidebarActiveItem}
          ariaLabel="HR Head sidebar"
          collapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          items={visibleSidebarItems}
          onClose={closeMobileSidebar}
          onSelect={handleSidebarSelect}
          sectionTitle="HR Head Dashboard"
        />

        <section className="dashboard-panel">
          <div className="dashboard-main">
            <Header
              breadcrumbs={breadcrumbs}
              onLogout={onLogout}
              onMenuToggle={handleMenuToggle}
              pageTitle={
                isDashboardRoute
                  ? 'HR Head Dashboard'
                  : isEmployeeManagementRoute
                    ? 'Employee Management'
                    : sidebarPresentationOverride?.label ?? activeSection
              }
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
                variant="hr-head"
              />
            ) : ActiveFeaturePage ? (
              <ActiveFeaturePage onUserUpdate={onUserUpdate} user={user} />
            ) : null}
          </div>
        </section>
      </section>
    </main>
  );
}
