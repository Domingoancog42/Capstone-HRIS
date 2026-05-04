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
import CompTimeOffPage from '../Modules/request/CompTimeOffPage';
import PassSlipsPage from '../Modules/request/PassSlipsPage';
import RequestPage from '../Modules/request/RequestPage';
import LeaveMonetizationRequestPage from '../Modules/request/LeaveMonetizationRequestPage';
import TravelOrdersPage from '../Modules/request/TravelOrdersPage';
import LeaveMonetization from '../Modules/leavemonetization/LeaveMonetization';
import Loan from '../Modules/loan/Loan';
import GeneratePayslipsPage from '../Modules/payroll/GeneratePayslipsPage';
import PayrollApprovalSheetPage from '../Modules/payroll/PayrollApprovalSheetPage';
import PayrollHistoryPage from '../Modules/payroll/PayrollHistoryPage';
import PayrollPage from '../Modules/payroll/PayrollPage';
import MyPayslipPage from '../Modules/payroll/MyPayslipPage';
import RegionalDirectorProfile from '../profile/RegionalDirectorProfile';
import CompOffRequestPage from './CompOffRequestPage';
import LeaveRequestPage from './LeaveRequestPage';
import MyLeaveBalance from '../Modules/leavebalance/MyLeaveBalance';
import OPCR from './OPCR';
import PassSlipRequestPage from './PassSlipRequestPage';
import ServiceRecordPage from '../service-record/ServiceRecordPage';
import TravelOrderRequestPage from './TravelOrderRequestPage';
import DTRPage from '../Modules/dtr/DTRPage';
import {
  getActiveSidebarLabel,
  getBreadcrumbItems,
} from '../../utils/sidebarNavigation';
import {
  canAccessModule,
  filterSidebarItemsByPermissions,
  getModuleDisplayName,
  getModuleKeyForPath,
} from '../../utils/permissions';

const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/rdpage/dashboard' },
  { icon: UserRound, label: 'My Profile', path: '/rdpage/profile' },
  { icon: ClipboardList, label: 'Service Record', path: '/rdpage/service-record' },
  {
    icon: ClipboardList,
    label: 'My Request',
    children: [
      { icon: Calendar, label: 'File Leave', path: '/rdpage/request' },
      {
        icon: Wallet,
        label: 'File Leave Monetization',
        path: '/rdpage/request/leave-monetization',
      },
      { icon: Plane, label: 'File Travel Order', path: '/rdpage/request/travel-orders' },
      { icon: FileText, label: 'File Pass Slips', path: '/rdpage/request/pass-slips' },
      { icon: Clock3, label: 'File Compensatory', path: '/rdpage/request/comp-time-off' },
    ],
  },
  { icon: FileText, label: 'OPCR', path: '/rdpage/opcr' },
  { icon: Calendar, label: 'DTR', path: '/rdpage/dtr' },
  {
    icon: CreditCard,
    label: 'Payroll',
    children: [
      { icon: CreditCard, label: 'Create Payroll', path: '/rdpage/payroll' },
      { icon: FileText, label: 'Payroll History', path: '/rdpage/payroll-history' },
      { icon: FileText, label: 'Generate Payslips', path: '/rdpage/generate-payslips' },
      { icon: HandCoins, label: 'Loan Management', path: '/rdpage/loan' },
      { icon: Wallet, label: 'Leave Monetization', path: '/rdpage/leave-monetization' },
      { icon: Wallet, label: 'My Payslip', path: '/rdpage/my-payslip' },
    ],
  },
  { icon: BookOpen, label: 'View Leave Balance', path: '/rdpage/leave-balance' },
  {
    icon: FileText,
    label: 'Request Approval',
    children: [
      { icon: Calendar, label: 'Leave Requests', path: '/rdpage/request-approval' },
      {
        icon: Plane,
        label: 'Travel Orders',
        path: '/rdpage/request-approval/travel-orders',
      },
      {
        icon: Clock3,
        label: 'Comp. Time Off',
        path: '/rdpage/request-approval/comp-time-off',
      },
      {
        icon: FileText,
        label: 'Pass Slips',
        path: '/rdpage/request-approval/pass-slips',
      },
      {
        icon: FileText,
        label: 'Approve Payroll',
        path: '/rdpage/request-approval/approve-payroll',
      },
    ],
  },
];

const regionalDirectorFeaturePages = {
  'Approve Payroll': PayrollApprovalSheetPage,
  DTR: DTRPage,
  'Comp. Time Off': CompTimeOffPage,
  'Create Payroll': PayrollPage,
  'File Compensatory': CompOffRequestPage,
  'File Leave': LeaveRequestPage,
  'File Leave Monetization': LeaveMonetizationRequestPage,
  'File Pass Slips': PassSlipRequestPage,
  'File Travel Order': TravelOrderRequestPage,
  'Generate Payslips': GeneratePayslipsPage,
  'Leave Monetization': LeaveMonetization,
  'Leave Requests': RequestPage,
  'Loan Management': Loan,
  'My Payslip': MyPayslipPage,
  'My Profile': RegionalDirectorProfile,
  'Payroll History': PayrollHistoryPage,
  'Service Record': ServiceRecordPage,
  OPCR,
  'Pass Slips': PassSlipsPage,
  'Travel Orders': TravelOrdersPage,
  'View Leave Balance': MyLeaveBalance,
};

export default function RegionalDirectorDashboard({ onLogout, onUserUpdate, user }) {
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
  const {
    handleSidebarSelect,
    isNavigationLoading,
    pendingItem,
  } = useSidebarNavigationLoader({
    navigate,
    pathname: location.pathname,
  });
  const sidebarActiveItem = pendingItem?.label ?? activeSection;
  const isDashboardRoute = activeSection === 'Dashboard';
  const ActiveFeaturePage = regionalDirectorFeaturePages[activeSection] ?? null;
  const currentModuleKey = getModuleKeyForPath(location.pathname, user?.role);
  const hasCurrentModuleAccess = canAccessModule(permissionMap, currentModuleKey);
  const currentModuleLabel = getModuleDisplayName(currentModuleKey ?? 'this module');
  const breadcrumbs = getBreadcrumbItems(resolvedSidebarItems, location.pathname, {
    homeLabel: 'Dashboard',
    homePath: '/rdpage/dashboard',
  });

  return (
    <main className="dashboard-shell">
      <section className={`dashboard-layout${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
        <Sidebar
          activeItem={sidebarActiveItem}
          ariaLabel="Regional Director sidebar"
          collapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          items={visibleSidebarItems}
          onClose={closeMobileSidebar}
          onSelect={handleSidebarSelect}
          sectionTitle="Regional Director Dashboard"
        />

        <section className="dashboard-panel">
          <div className="dashboard-main">
            <Header
              breadcrumbs={breadcrumbs}
              onLogout={onLogout}
              onMenuToggle={handleMenuToggle}
              pageTitle={isDashboardRoute ? 'Regional Director Dashboard' : activeSection}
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
                variant="rd"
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
