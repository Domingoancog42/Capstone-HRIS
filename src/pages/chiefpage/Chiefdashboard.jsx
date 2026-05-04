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
import SkeletonLoader from '../../components/UI/skeletonloader';
import useRolePermissions from '../../hooks/useRolePermissions';
import ChiefProfile from '../profile/ChiefProfile';
import CompOffRequestPage from './CompOffRequestPage';
import LeaveRequestPage from './LeaveRequestPage';
import LeaveMonetizationRequestPage from '../Modules/request/LeaveMonetizationRequestPage';
import LeaveMonetization from '../Modules/leavemonetization/LeaveMonetization';
import Loan from '../Modules/loan/Loan';
import GeneratePayslipsPage from '../Modules/payroll/GeneratePayslipsPage';
import MyLeaveBalance from '../Modules/leavebalance/MyLeaveBalance';
import PayrollApprovalSheetPage from '../Modules/payroll/PayrollApprovalSheetPage';
import PayrollHistoryPage from '../Modules/payroll/PayrollHistoryPage';
import PayrollPage from '../Modules/payroll/PayrollPage';
import MyPayslipPage from '../Modules/payroll/MyPayslipPage';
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
  { icon: LayoutDashboard, label: 'Dashboard', path: '/chiefpage/dashboard' },
  { icon: UserRound, label: 'My Profile', path: '/chiefpage/profile' },
  { icon: ClipboardList, label: 'Service Record', path: '/chiefpage/service-record' },
  {
    icon: ClipboardList,
    label: 'My Request',
    children: [
      { icon: Calendar, label: 'File Leave', path: '/chiefpage/request' },
      {
        icon: Wallet,
        label: 'File Leave Monetization',
        path: '/chiefpage/request/leave-monetization',
      },
      {
        icon: Plane,
        label: 'File Travel Order',
        path: '/chiefpage/request/travel-orders',
      },
      {
        icon: FileText,
        label: 'File Pass Slips',
        path: '/chiefpage/request/pass-slips',
      },
      {
        icon: Clock3,
        label: 'File Compensatory',
        path: '/chiefpage/request/comp-time-off',
      },
    ],
  },
  { icon: FileText, label: 'OPCR', path: '/chiefpage/opcr' },
  { icon: Calendar, label: 'DTR', path: '/chiefpage/dtr' },
  {
    icon: CreditCard,
    label: 'Payroll',
    children: [
      { icon: CreditCard, label: 'Create Payroll', path: '/chiefpage/payroll' },
      { icon: FileText, label: 'Payroll History', path: '/chiefpage/payroll-history' },
      { icon: FileText, label: 'Generate Payslips', path: '/chiefpage/generate-payslips' },
      { icon: HandCoins, label: 'Loan Management', path: '/chiefpage/loan' },
      { icon: Wallet, label: 'Leave Monetization', path: '/chiefpage/leave-monetization' },
      { icon: Wallet, label: 'My Payslip', path: '/chiefpage/my-payslip' },
    ],
  },
  { icon: BookOpen, label: 'View Leave Balance', path: '/chiefpage/leave-balance' },
  {
    icon: FileText,
    label: 'Request Approval',
    children: [
      {
        icon: FileText,
        label: 'Approve Payroll',
        path: '/chiefpage/request-approval/approve-payroll',
      },
    ],
  },
];

const chiefFeaturePages = {
  'Approve Payroll': PayrollApprovalSheetPage,
  DTR: DTRPage,
  'Create Payroll': PayrollPage,
  'File Compensatory': CompOffRequestPage,
  'File Leave': LeaveRequestPage,
  'File Leave Monetization': LeaveMonetizationRequestPage,
  'File Pass Slips': PassSlipRequestPage,
  'File Travel Order': TravelOrderRequestPage,
  'Generate Payslips': GeneratePayslipsPage,
  'Leave Monetization': LeaveMonetization,
  'Loan Management': Loan,
  'My Payslip': MyPayslipPage,
  'My Profile': ChiefProfile,
  'Payroll History': PayrollHistoryPage,
  'Service Record': ServiceRecordPage,
  OPCR,
  'View Leave Balance': MyLeaveBalance,
};

export default function ChiefDashboard({ onLogout, onUserUpdate, user }) {
  const location = useLocation();
  const navigate = useNavigate();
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
  const ActiveFeaturePage = chiefFeaturePages[activeSection] ?? null;
  const currentModuleKey = getModuleKeyForPath(location.pathname, user?.role);
  const hasCurrentModuleAccess = canAccessModule(permissionMap, currentModuleKey);
  const currentModuleLabel = getModuleDisplayName(currentModuleKey ?? 'this module');
  const breadcrumbs = getBreadcrumbItems(sidebarItems, location.pathname, {
    homeLabel: 'Dashboard',
    homePath: '/chiefpage/dashboard',
  });

  return (
    <main className="dashboard-shell">
      <section className={`dashboard-layout${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
        <Sidebar
          activeItem={sidebarActiveItem}
          ariaLabel="Chief sidebar"
          collapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          items={visibleSidebarItems}
          onClose={closeMobileSidebar}
          onSelect={handleSidebarSelect}
          sectionTitle="Chief Dashboard"
        />

        <section className="dashboard-panel">
          <div className="dashboard-main">
            <Header
              breadcrumbs={breadcrumbs}
              onLogout={onLogout}
              onMenuToggle={handleMenuToggle}
              pageTitle={isDashboardRoute ? 'Chief Dashboard' : activeSection}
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
                variant="chief"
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
