import React from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardList,
  Clock3,
  FileText,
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
import SkeletonLoader from '../../components/UI/skeletonloader';
import useRolePermissions from '../../hooks/useRolePermissions';
import UserManagement from '../adminpage/UserManagement';
import EmployeeProfile from '../profile/EmployeeProfile';
import CompOffRequestPage from './CompOffRequestPage';
import IPCR from './IPCR';
import LeaveRequestPage from './LeaveRequestPage';
import LeaveMonetizationRequestPage from '../Modules/request/LeaveMonetizationRequestPage';
import ServiceRecordPage from '../service-record/ServiceRecordPage';
import MyLeaveBalance from '../Modules/leavebalance/MyLeaveBalance';
import EmployeePayslipModalPage from '../Modules/payroll/EmployeePayslipModalPage';
import PassSlipRequestPage from './PassSlipRequestPage';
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
  { icon: LayoutDashboard, label: 'Dashboard', path: '/employeepage/dashboard' },
  { icon: UserRound, label: 'My Profile', path: '/employeepage/profile' },
  { icon: ClipboardList, label: 'Service Record', path: '/employeepage/service-record' },
  { icon: Users, label: 'User Management', path: '/employeepage/usermanagement' },
  {
    icon: ClipboardList,
    label: 'My Request',
    children: [
      { icon: Calendar, label: 'File Leave', path: '/employeepage/request' },
      {
        icon: Wallet,
        label: 'File Leave Monetization',
        path: '/employeepage/request/leave-monetization',
      },
      {
        icon: Plane,
        label: 'File Travel Order',
        path: '/employeepage/request/travel-orders',
      },
      {
        icon: FileText,
        label: 'File Pass Slips',
        path: '/employeepage/request/pass-slips',
      },
      {
        icon: Clock3,
        label: 'File Compensatory',
        path: '/employeepage/request/comp-time-off',
      },
    ],
  },
  { icon: FileText, label: 'IPCR', path: '/employeepage/ipcr' },
  { icon: Calendar, label: 'DTR', path: '/employeepage/dtr' },
  { icon: Wallet, label: 'My Payslip', path: '/employeepage/my-payslip' },
  { icon: BookOpen, label: 'View Leave Balance', path: '/employeepage/leave-balance' },
];

const employeeFeaturePages = {
  DTR: DTRPage,
  'File Compensatory': CompOffRequestPage,
  'File Leave': LeaveRequestPage,
  'File Leave Monetization': LeaveMonetizationRequestPage,
  'File Pass Slips': PassSlipRequestPage,
  'File Travel Order': TravelOrderRequestPage,
  IPCR,
  'My Payslip': EmployeePayslipModalPage,
  'My Profile': EmployeeProfile,
  'Service Record': ServiceRecordPage,
  'User Management': UserManagement,
  'View Leave Balance': MyLeaveBalance,
};

export default function EmployeeDashboard({ onLogout, onUserUpdate, user }) {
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
  const ActiveFeaturePage = employeeFeaturePages[activeSection] ?? null;
  const currentModuleKey = getModuleKeyForPath(location.pathname, user?.role);
  const hasCurrentModuleAccess = canAccessModule(permissionMap, currentModuleKey);
  const currentModuleLabel = getModuleDisplayName(currentModuleKey ?? 'this module');
  const breadcrumbs = getBreadcrumbItems(sidebarItems, location.pathname, {
    homeLabel: 'Dashboard',
    homePath: '/employeepage/dashboard',
  });

  return (
    <main className="dashboard-shell">
      <section className={`dashboard-layout${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
        <Sidebar
          activeItem={sidebarActiveItem}
          ariaLabel="Employee sidebar"
          collapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          items={visibleSidebarItems}
          onClose={closeMobileSidebar}
          onSelect={handleSidebarSelect}
          sectionTitle="Employee Dashboard"
        />

        <section className="dashboard-panel">
          <div className="dashboard-main">
            <Header
              breadcrumbs={breadcrumbs}
              onLogout={onLogout}
              onMenuToggle={handleMenuToggle}
              pageTitle={isDashboardRoute ? 'Employee Dashboard' : activeSection}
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
                variant="employee"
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
