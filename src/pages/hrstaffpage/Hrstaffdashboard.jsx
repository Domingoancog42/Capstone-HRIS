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
import EmployeeManagement from '../adminpage/EmployeeManagement';
import HRStaffProfile from '../profile/HRStaffProfile';
import MyPayslipPage from '../Modules/payroll/MyPayslipPage';
import CompOffRequestPage from './CompOffRequestPage';
import IPCR from './IPCR';
import LeaveRequestPage from './LeaveRequestPage';
import LeaveMonetizationRequestPage from '../Modules/request/LeaveMonetizationRequestPage';
import ServiceRecordPage from '../service-record/ServiceRecordPage';
import MyLeaveBalance from '../Modules/leavebalance/MyLeaveBalance';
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
  { icon: LayoutDashboard, label: 'Dashboard', path: '/hrstaffpage/dashboard' },
  { icon: UserRound, label: 'My Profile', path: '/hrstaffpage/profile' },
  { icon: ClipboardList, label: 'Service Record', path: '/hrstaffpage/service-record' },
  {
    icon: Users,
    label: 'Employee Management',
    children: [
      { icon: UserRound, label: 'Employees', path: '/hrstaffpage/employeemanagement' },
    ],
  },
  {
    icon: ClipboardList,
    label: 'My Request',
    children: [
      { icon: Calendar, label: 'File Leave', path: '/hrstaffpage/request' },
      {
        icon: Wallet,
        label: 'File Leave Monetization',
        path: '/hrstaffpage/request/leave-monetization',
      },
      {
        icon: Plane,
        label: 'File Travel Order',
        path: '/hrstaffpage/request/travel-orders',
      },
      {
        icon: FileText,
        label: 'File Pass Slips',
        path: '/hrstaffpage/request/pass-slips',
      },
      {
        icon: Clock3,
        label: 'File Compensatory',
        path: '/hrstaffpage/request/comp-time-off',
      },
    ],
  },
  { icon: FileText, label: 'IPCR', path: '/hrstaffpage/ipcr' },
  { icon: Calendar, label: 'DTR', path: '/hrstaffpage/dtr' },
  { icon: Wallet, label: 'My Payslip', path: '/hrstaffpage/my-payslip' },
  { icon: BookOpen, label: 'View Leave Balance', path: '/hrstaffpage/leave-balance' },
];

const hrStaffFeaturePages = {
  DTR: DTRPage,
  Employees: EmployeeManagement,
  'File Compensatory': CompOffRequestPage,
  'File Leave': LeaveRequestPage,
  'File Leave Monetization': LeaveMonetizationRequestPage,
  'File Pass Slips': PassSlipRequestPage,
  'File Travel Order': TravelOrderRequestPage,
  IPCR,
  'My Payslip': MyPayslipPage,
  'My Profile': HRStaffProfile,
  'Service Record': ServiceRecordPage,
  'View Leave Balance': MyLeaveBalance,
};

export default function HrStaffDashboard({ onLogout, onUserUpdate, user }) {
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
  const isEmployeeManagementRoute = location.pathname.startsWith(
    '/hrstaffpage/employeemanagement',
  );
  const isDashboardRoute = activeSection === 'Dashboard';
  const ActiveFeaturePage = hrStaffFeaturePages[activeSection] ?? null;
  const currentModuleKey = getModuleKeyForPath(location.pathname, user?.role);
  const hasCurrentModuleAccess = canAccessModule(permissionMap, currentModuleKey);
  const currentModuleLabel = getModuleDisplayName(currentModuleKey ?? 'this module');
  const breadcrumbs = getBreadcrumbItems(sidebarItems, location.pathname, {
    homeLabel: 'Dashboard',
    homePath: '/hrstaffpage/dashboard',
  });

  return (
    <main className="dashboard-shell">
      <section className={`dashboard-layout${isCollapsed ? ' is-sidebar-collapsed' : ''}`}>
        <Sidebar
          activeItem={sidebarActiveItem}
          ariaLabel="HR Staff sidebar"
          collapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          items={visibleSidebarItems}
          onClose={closeMobileSidebar}
          onSelect={handleSidebarSelect}
          sectionTitle="HR Staff Dashboard"
        />

        <section className="dashboard-panel">
          <div className="dashboard-main">
            <Header
              breadcrumbs={breadcrumbs}
              onLogout={onLogout}
              onMenuToggle={handleMenuToggle}
              pageTitle={
                isDashboardRoute
                  ? 'HR Staff Dashboard'
                  : isEmployeeManagementRoute
                    ? 'Employee Management'
                    : activeSection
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
                variant="hr-staff"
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
