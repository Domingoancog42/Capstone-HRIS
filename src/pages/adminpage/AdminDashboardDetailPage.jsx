import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  FileClock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getAdminDashboardDetail } from '../../config/adminDashboardDetailConfig';
import { fetchDashboardInsights } from '../../services/dashboardInsights';
import { api } from '../../services/api';

const LEAVE_PENDING_STATUSES = new Set([1, 5]);
const STANDARD_PENDING_STATUS = 1;

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function normalizeSearchValue(value) {
  return String(value || '').trim().toLowerCase();
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function parseDateTime(value) {
  if (!value) {
    return null;
  }

  const rawValue = String(value);
  const normalizedValue = rawValue.includes('T')
    ? rawValue
    : rawValue.includes(' ')
      ? rawValue.replace(' ', 'T')
      : `${rawValue}T00:00:00`;
  const parsedValue = new Date(normalizedValue);

  if (Number.isNaN(parsedValue.getTime())) {
    return null;
  }

  return parsedValue;
}

function formatDateTime(value) {
  const parsedValue = parseDateTime(value);

  if (!parsedValue) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedValue);
}

function formatDateOnly(value) {
  if (!value) {
    return 'Not scheduled';
  }

  const parsedValue = parseDateTime(value);

  if (!parsedValue) {
    return String(value);
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
  }).format(parsedValue);
}

function formatTimeOnly(value) {
  const parsedValue = parseDateTime(value);

  if (!parsedValue) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en-PH', {
    timeStyle: 'short',
  }).format(parsedValue);
}

function buildLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function extractDateKeyFromTimestamp(value) {
  const rawValue = String(value || '').trim();

  if (/^\d{4}-\d{2}-\d{2}/.test(rawValue)) {
    return rawValue.slice(0, 10);
  }

  const parsedValue = parseDateTime(value);

  if (!parsedValue) {
    return '';
  }

  return buildLocalDateKey(parsedValue);
}

function compareDescendingTimestamps(leftValue, rightValue) {
  const leftTimestamp = parseDateTime(leftValue)?.getTime() ?? 0;
  const rightTimestamp = parseDateTime(rightValue)?.getTime() ?? 0;

  return rightTimestamp - leftTimestamp;
}

function getStatusTone(statusLabel) {
  const normalizedLabel = normalizeSearchValue(statusLabel);

  if (
    normalizedLabel === 'active'
    || normalizedLabel === 'approved'
    || normalizedLabel === 'on leave'
    || normalizedLabel === 'successful'
  ) {
    return 'approved';
  }

  if (
    normalizedLabel === 'pending'
    || normalizedLabel.includes('awaiting')
    || normalizedLabel === 'pending workflow'
  ) {
    return 'pending';
  }

  if (normalizedLabel === 'rejected' || normalizedLabel === 'inactive') {
    return 'rejected';
  }

  return 'neutral';
}

async function fetchEmployeesFromApi() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

async function fetchUsersFromApi() {
  const response = await api.get('/users.php');
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

async function fetchPendingWorkflowRows() {
  const [leaveResponse, travelResponse, passSlipResponse, compensatoryResponse] =
    await Promise.all([
      api.get('/leave-requests.php'),
      api.get('/travel-orders.php'),
      api.get('/pass-slips.php'),
      api.get('/compensatory.php'),
    ]);

  const leaveRows = (Array.isArray(leaveResponse.data?.requests)
    ? leaveResponse.data.requests
    : []
  )
    .filter((request) => LEAVE_PENDING_STATUSES.has(Number(request.status)))
    .map((request) => ({
      createdAt: request.created_at,
      detail: `${formatDateOnly(request.start_date)} to ${formatDateOnly(request.end_date)}`,
      employeeName: request.employee_name || 'Unknown employee',
      id: `leave-${request.leave_id}`,
      moduleLabel: 'Leave',
      requestCode: request.request_code || `LV-${request.leave_id}`,
      statusLabel: request.status_label || 'Pending',
      subject: request.leave_type || 'Leave request',
      supportingText: request.division || 'Unassigned division',
    }));

  const travelRows = (Array.isArray(travelResponse.data?.travelOrders)
    ? travelResponse.data.travelOrders
    : []
  )
    .filter((request) => Number(request.status) === STANDARD_PENDING_STATUS)
    .map((request) => ({
      createdAt: request.created_at,
      detail: `${formatDateOnly(request.start_date)} to ${formatDateOnly(request.end_date)}`,
      employeeName: request.employee_name || 'Unknown employee',
      id: `travel-${request.to_id}`,
      moduleLabel: 'Travel Order',
      requestCode: request.request_code || `TO-${request.to_id}`,
      statusLabel: request.status_label || 'Pending',
      subject: request.destination || 'Travel order',
      supportingText: request.division || 'Unassigned division',
    }));

  const passSlipRows = (Array.isArray(passSlipResponse.data?.passSlips)
    ? passSlipResponse.data.passSlips
    : []
  )
    .filter((request) => Number(request.status) === STANDARD_PENDING_STATUS)
    .map((request) => ({
      createdAt: request.created_at,
      detail: `${formatDateOnly(request.pass_date)} - ${
        request.departure_time?.slice(0, 5) || '--:--'
      } to ${request.time_returned?.slice(0, 5) || '--:--'}`,
      employeeName: request.employee_name || 'Unknown employee',
      id: `pass-slip-${request.ps_id}`,
      moduleLabel: 'Pass Slip',
      requestCode: request.request_code || `PS-${request.ps_id}`,
      statusLabel: request.status_label || 'Pending',
      subject: request.destination || 'Pass slip',
      supportingText: request.division || 'Unassigned division',
    }));

  const compensatoryRows = (Array.isArray(compensatoryResponse.data?.compensatoryRequests)
    ? compensatoryResponse.data.compensatoryRequests
    : []
  )
    .filter((request) => Number(request.status) === STANDARD_PENDING_STATUS)
    .map((request) => ({
      createdAt: request.created_at,
      detail: `${formatDateOnly(request.start_date)} to ${formatDateOnly(request.end_date)}`,
      employeeName: request.employee_name || 'Unknown employee',
      id: `compensatory-${request.cto_id}`,
      moduleLabel: 'Compensatory',
      requestCode: request.request_code || `CTO-${request.cto_id}`,
      statusLabel: request.status_label || 'Pending',
      subject: `${request.hours_applied || '0'} hour(s) requested`,
      supportingText: request.division || 'Unassigned division',
    }));

  return [...leaveRows, ...travelRows, ...passSlipRows, ...compensatoryRows].sort(
    (leftItem, rightItem) =>
      compareDescendingTimestamps(leftItem.createdAt, rightItem.createdAt),
  );
}

async function fetchTodaysLoginRows() {
  const response = await api.get('/audit-logs.php', {
    params: {
      category: 'auth',
      limit: 250,
    },
  });
  const todayKey = buildLocalDateKey(new Date());
  const logs = Array.isArray(response.data?.logs) ? response.data.logs : [];

  return logs
    .filter(
      (log) =>
        log.action === 'login.success'
        && extractDateKeyFromTimestamp(log.created_at) === todayKey,
    )
    .map((log) => ({
      actorName: log.actor_name || 'Unknown user',
      actorRole: log.actor_role || 'No role',
      createdAt: log.created_at,
      id: `login-${log.id}`,
      ipAddress: log.ip_address || 'Not recorded',
      summary: log.summary || 'Successful login recorded.',
    }))
    .sort((leftItem, rightItem) =>
      compareDescendingTimestamps(leftItem.createdAt, rightItem.createdAt),
    );
}

async function fetchDetailDataset(detailKey) {
  switch (detailKey) {
    case 'employees':
      return fetchEmployeesFromApi();
    case 'user-accounts':
      return fetchUsersFromApi();
    case 'pending-workflows':
      return fetchPendingWorkflowRows();
    case 'todays-logins':
      return fetchTodaysLoginRows();
    default:
      return [];
  }
}

function buildEmployeesSection(employees, insights) {
  const activeEmployeesCount = Number(insights.organization?.metrics?.activeEmployees || 0);
  const totalEmployeesCount = Number(
    insights.organization?.metrics?.totalEmployees || employees.length,
  );
  const pendingEmployeesCount = employees.filter(
    (employee) =>
      Number(employee.is_archived) !== 1
      && normalizeSearchValue(employee.status) === 'pending',
  ).length;
  const archivedEmployeesCount = employees.filter(
    (employee) => Number(employee.is_archived) === 1,
  ).length;
  const rows = [...employees].sort((leftEmployee, rightEmployee) =>
    String(leftEmployee.full_name || '').localeCompare(
      String(rightEmployee.full_name || ''),
      'en',
    ),
  );

  return {
    actionLinks: [
      {
        label: 'Open Employee Management',
        path: '/dashboard/employeemanagement',
      },
    ],
    description:
      'Review employee records, organizational assignments, and workforce status from one admin workspace.',
    emptyMessage: 'No employee records are available yet.',
    headers: ['Employee ID', 'Employee', 'Division', 'Designation', 'Status'],
    noResultsMessage: 'No employee records matched your search.',
    recordCountText: `${formatNumber(rows.length)} employee record${
      rows.length === 1 ? '' : 's'
    } loaded`,
    rowClassName: 'admin-dashboard-detail-row-employees',
    rows,
    searchNote:
      archivedEmployeesCount > 0
        ? `${formatNumber(archivedEmployeesCount)} archived employee record${
            archivedEmployeesCount === 1 ? '' : 's'
          } included in this view.`
        : '',
    searchPlaceholder:
      'Search employee ID, employee name, division, designation, or status...',
    summaryCards: [
      {
        label: 'Total Employees',
        note: 'All employee records tracked in the system.',
        value: formatNumber(totalEmployeesCount),
      },
      {
        label: 'Active Employees',
        note: 'Employee records currently marked as active.',
        value: formatNumber(activeEmployeesCount),
      },
      {
        label: 'Pending Records',
        note: 'Employee records still awaiting activation or completion.',
        value: formatNumber(pendingEmployeesCount),
      },
      {
        label: 'Archived Records',
        note: 'Employee records kept for historical reference.',
        value: formatNumber(archivedEmployeesCount),
      },
    ],
    getSearchValue: (employee) =>
      [
        employee.employee_id,
        employee.full_name,
        employee.email,
        employee.division,
        employee.designation,
        employee.status,
        Number(employee.is_archived) === 1 ? 'archived' : '',
      ]
        .join(' ')
        .toLowerCase(),
    renderRow: (employee) => {
      const statusLabel =
        Number(employee.is_archived) === 1 ? 'Archived' : employee.status || 'Unknown';

      return (
        <>
          <span>{employee.employee_id || 'Unassigned'}</span>
          <div className="admin-dashboard-table-stack">
            <strong>{employee.full_name || 'Unnamed employee'}</strong>
            <small>{employee.email || 'No email address'}</small>
          </div>
          <span>{employee.division || 'Unassigned'}</span>
          <span>{employee.designation || 'Unassigned'}</span>
          <span>
            <span className={`admin-dashboard-status-pill is-${getStatusTone(statusLabel)}`}>
              {statusLabel}
            </span>
          </span>
        </>
      );
    },
  };
}

function buildUserAccountsSection(users, insights) {
  const totalUsersCount = Number(insights.organization?.metrics?.totalUsers || users.length);
  const activeUsersCount = users.filter(
    (account) =>
      Number(account.is_archived) !== 1 && normalizeSearchValue(account.status) === 'active',
  ).length;
  const pendingUsersCount = users.filter(
    (account) =>
      Number(account.is_archived) !== 1 && normalizeSearchValue(account.status) === 'pending',
  ).length;
  const archivedUsersCount = users.filter(
    (account) => Number(account.is_archived) === 1,
  ).length;
  const rows = [...users].sort((leftUser, rightUser) =>
    String(leftUser.username || leftUser.email || '').localeCompare(
      String(rightUser.username || rightUser.email || ''),
      'en',
    ),
  );

  return {
    actionLinks: [
      {
        label: 'Open User Management',
        path: '/dashboard/usermanagement',
      },
    ],
    description:
      'Track sign-in accounts, assigned roles, and account status across the admin-managed user base.',
    emptyMessage: 'No managed user accounts are available yet.',
    headers: ['Username', 'Role', 'Email', 'Status'],
    noResultsMessage: 'No user accounts matched your search.',
    recordCountText: `${formatNumber(rows.length)} managed account${
      rows.length === 1 ? '' : 's'
    } loaded`,
    rowClassName: 'admin-dashboard-detail-row-users',
    rows,
    searchNote:
      'Protected system admin account(s) are excluded from the management table for safety.',
    searchPlaceholder: 'Search username, role, email address, or status...',
    summaryCards: [
      {
        label: 'Total Sign-in Accounts',
        note: 'All sign-in accounts recorded in the organization metrics.',
        value: formatNumber(totalUsersCount),
      },
      {
        label: 'Active Managed Accounts',
        note: 'Accounts currently ready to sign in.',
        value: formatNumber(activeUsersCount),
      },
      {
        label: 'Pending Managed Accounts',
        note: 'Accounts still waiting for activation or completion.',
        value: formatNumber(pendingUsersCount),
      },
      {
        label: 'Archived Managed Accounts',
        note: 'Accounts retained for historical reference.',
        value: formatNumber(archivedUsersCount),
      },
    ],
    getSearchValue: (account) =>
      [
        account.username,
        account.role,
        account.email,
        account.status,
        Number(account.is_archived) === 1 ? 'archived' : '',
      ]
        .join(' ')
        .toLowerCase(),
    renderRow: (account) => {
      const statusLabel =
        Number(account.is_archived) === 1 ? 'Archived' : account.status || 'Unknown';

      return (
        <>
          <div className="admin-dashboard-table-stack">
            <strong>{account.username || 'No username'}</strong>
            <small>{`ID #${account.id}`}</small>
          </div>
          <span>{account.role || 'No role assigned'}</span>
          <span>{account.email || 'No email address'}</span>
          <span>
            <span className={`admin-dashboard-status-pill is-${getStatusTone(statusLabel)}`}>
              {statusLabel}
            </span>
          </span>
        </>
      );
    },
  };
}

function buildPendingWorkflowsSection(rows, insights) {
  const totalPendingCount = Number(
    insights.organization?.metrics?.pendingApprovals || rows.length,
  );
  const leaveCount = rows.filter((row) => row.moduleLabel === 'Leave').length;
  const travelCount = rows.filter((row) => row.moduleLabel === 'Travel Order').length;
  const passSlipCount = rows.filter((row) => row.moduleLabel === 'Pass Slip').length;
  const compensatoryCount = rows.filter(
    (row) => row.moduleLabel === 'Compensatory',
  ).length;

  return {
    actionLinks: [
      { label: 'Leave Requests', path: '/dashboard/request' },
      { label: 'Travel Orders', path: '/dashboard/request/travel-orders' },
      { label: 'Pass Slips', path: '/dashboard/request/pass-slips' },
      { label: 'Comp. Time Off', path: '/dashboard/request/comp-time-off' },
    ],
    description:
      'See every workflow still waiting on a decision across leave, travel orders, pass slips, and compensatory requests.',
    emptyMessage: 'No workflows are waiting for review right now.',
    headers: ['Module', 'Request', 'Employee', 'Details', 'Submitted', 'Status'],
    noResultsMessage: 'No pending workflows matched your search.',
    recordCountText: `${formatNumber(rows.length)} workflow item${
      rows.length === 1 ? '' : 's'
    } waiting for action`,
    rowClassName: 'admin-dashboard-detail-row-workflows',
    rows,
    searchNote:
      'Leave requests awaiting Regional Director approval remain included because they are still open workflows.',
    searchPlaceholder:
      'Search module, request code, employee, division, request details, or status...',
    summaryCards: [
      {
        label: 'Total Pending',
        note: 'Open workflows currently waiting for an approval decision.',
        value: formatNumber(totalPendingCount),
      },
      {
        label: 'Leave Requests',
        note: 'Pending leave items, including escalated approvals.',
        value: formatNumber(leaveCount),
      },
      {
        label: 'Travel Orders',
        note: 'Travel orders still awaiting review.',
        value: formatNumber(travelCount),
      },
      {
        label: 'Pass Slips',
        note: 'Pass slip submissions still awaiting action.',
        value: formatNumber(passSlipCount),
      },
      {
        label: 'Compensatory',
        note: 'Compensatory requests still awaiting action.',
        value: formatNumber(compensatoryCount),
      },
    ],
    getSearchValue: (row) =>
      [
        row.moduleLabel,
        row.requestCode,
        row.employeeName,
        row.subject,
        row.supportingText,
        row.detail,
        row.statusLabel,
      ]
        .join(' ')
        .toLowerCase(),
    renderRow: (row) => (
      <>
        <span>{row.moduleLabel}</span>
        <div className="admin-dashboard-table-stack">
          <strong>{row.requestCode}</strong>
          <small>{row.subject}</small>
        </div>
        <div className="admin-dashboard-table-stack">
          <strong>{row.employeeName}</strong>
          <small>{row.supportingText}</small>
        </div>
        <span>{row.detail}</span>
        <span>{formatDateTime(row.createdAt)}</span>
        <span>
          <span className={`admin-dashboard-status-pill is-${getStatusTone(row.statusLabel)}`}>
            {row.statusLabel}
          </span>
        </span>
      </>
    ),
  };
}

function buildTodaysLoginsSection(rows, insights) {
  const successfulLoginsToday = Number(
    insights.organization?.metrics?.successfulLoginsToday || rows.length,
  );
  const uniqueUsersCount = new Set(
    rows.map((row) => normalizeSearchValue(`${row.actorName}|${row.actorRole}`)).filter(Boolean),
  ).size;
  const roleCount = new Set(
    rows.map((row) => normalizeSearchValue(row.actorRole)).filter(Boolean),
  ).size;
  const latestLogin = rows[0]?.createdAt ?? '';

  return {
    actionLinks: [
      {
        label: 'Open Audit Logs',
        path: '/dashboard/settings/audit-logs',
      },
    ],
    description:
      'Review successful sign-ins recorded today to spot active users, login volume, and authentication activity at a glance.',
    emptyMessage: 'No successful sign-ins have been recorded today yet.',
    headers: ['Time', 'User', 'Role', 'IP Address', 'Summary'],
    noResultsMessage: "No login records matched your search for today's activity.",
    recordCountText: `${formatNumber(rows.length)} successful sign-in${
      rows.length === 1 ? '' : 's'
    } loaded for today`,
    rowClassName: 'admin-dashboard-detail-row-logins',
    rows,
    searchNote:
      "This view shows today's successful logins only. Use Audit Logs for the full authentication history.",
    searchPlaceholder:
      "Search today's login activity by user, role, IP address, or summary...",
    summaryCards: [
      {
        label: "Today's Successful Logins",
        note: 'Successful sign-ins recorded in the dashboard metrics for today.',
        value: formatNumber(successfulLoginsToday),
      },
      {
        label: 'Unique Users',
        note: 'Distinct users who successfully signed in today.',
        value: formatNumber(uniqueUsersCount),
      },
      {
        label: 'Active Roles',
        note: "Different roles represented in today's login activity.",
        value: formatNumber(roleCount),
      },
      {
        label: 'Latest Login',
        note: "Most recent successful login captured in today's list.",
        value: latestLogin ? formatTimeOnly(latestLogin) : 'No logins yet',
      },
    ],
    getSearchValue: (row) =>
      [row.actorName, row.actorRole, row.ipAddress, row.summary]
        .join(' ')
        .toLowerCase(),
    renderRow: (row) => (
      <>
        <span>{formatDateTime(row.createdAt)}</span>
        <div className="admin-dashboard-table-stack">
          <strong>{row.actorName}</strong>
          <small>{row.summary}</small>
        </div>
        <span>{row.actorRole}</span>
        <span>{row.ipAddress}</span>
        <span>{row.summary}</span>
      </>
    ),
  };
}

function buildSection(detailKey, dataset, insights) {
  switch (detailKey) {
    case 'employees':
      return buildEmployeesSection(dataset, insights);
    case 'user-accounts':
      return buildUserAccountsSection(dataset, insights);
    case 'pending-workflows':
      return buildPendingWorkflowsSection(dataset, insights);
    case 'todays-logins':
      return buildTodaysLoginsSection(dataset, insights);
    default:
      return null;
  }
}

function DetailRecordIcon({ detailKey }) {
  if (detailKey === 'employees') {
    return <Users size={16} strokeWidth={2.2} />;
  }

  if (detailKey === 'user-accounts') {
    return <ShieldCheck size={16} strokeWidth={2.2} />;
  }

  if (detailKey === 'pending-workflows') {
    return <FileClock size={16} strokeWidth={2.2} />;
  }

  return <Activity size={16} strokeWidth={2.2} />;
}

export default function AdminDashboardDetailPage({
  detailKey,
  onClose,
  onOpenFullDetails,
  previewMode = false,
  user,
}) {
  const navigate = useNavigate();
  const detail = getAdminDashboardDetail(detailKey);
  const [detailDataset, setDetailDataset] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setSearchTerm('');
  }, [detailKey]);

  useEffect(() => {
    let isMounted = true;

    const loadDetailData = async () => {
      if (!detail) {
        return;
      }

      setIsLoading(true);
      setLoadError('');

      try {
        const [nextInsights, nextDataset] = await Promise.all([
          fetchDashboardInsights(user),
          fetchDetailDataset(detail.key),
        ]);

        if (!isMounted) {
          return;
        }

        setInsights(nextInsights);
        setDetailDataset(nextDataset);
      } catch (error) {
        if (isMounted) {
          setLoadError(
            getRequestErrorMessage(
              error,
              `Unable to load ${detail.label.toLowerCase()} right now.`,
            ),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDetailData();

    return () => {
      isMounted = false;
    };
  }, [detail, refreshNonce, user]);

  const section = useMemo(() => {
    if (!detail || !insights) {
      return null;
    }

    return buildSection(detail.key, detailDataset, insights);
  }, [detail, detailDataset, insights]);

  const filteredRows = useMemo(() => {
    if (!section) {
      return [];
    }

    const normalizedSearchTerm = normalizeSearchValue(searchTerm);

    if (!normalizedSearchTerm) {
      return section.rows;
    }

    return section.rows.filter((row) =>
      section.getSearchValue(row).includes(normalizedSearchTerm),
    );
  }, [searchTerm, section]);
  const previewRows = useMemo(() => {
    if (!section) {
      return [];
    }

    return section.rows.slice(0, 5);
  }, [section]);
  const handleRefresh = () => {
    setRefreshNonce((currentValue) => currentValue + 1);
  };
  const handleOpenFullDetails = () => {
    const nextPath = detail?.path ?? '/dashboard';

    onClose?.();

    if (typeof onOpenFullDetails === 'function') {
      onOpenFullDetails(nextPath);
      return;
    }

    navigate(nextPath);
  };

  if (!detail) {
    return null;
  }

  if (previewMode) {
    return (
      <div className="user-modal-backdrop" onClick={onClose}>
        <div
          aria-labelledby={`admin-dashboard-preview-title-${detail.key}`}
          aria-modal="true"
          className="user-modal admin-dashboard-preview-modal"
          onClick={(event) => event.stopPropagation()}
          role="dialog"
        >
          <div className="admin-dashboard-preview-header">
            <div className="admin-dashboard-preview-header-copy">
              <p className="admin-dashboard-preview-kicker">Dashboard Preview</p>
              <h3 id={`admin-dashboard-preview-title-${detail.key}`}>{detail.pageTitle}</h3>
              <p className="admin-dashboard-preview-copy">
                {section?.description ||
                  `Preview a summary of ${detail.label.toLowerCase()} before opening the full page.`}
              </p>

              {section ? (
                <div className="admin-dashboard-preview-meta">
                  <div className="settings-detail-pill">
                    <DetailRecordIcon detailKey={detail.key} />
                    <span>{section.recordCountText}</span>
                  </div>
                </div>
              ) : null}
            </div>

            <button
              aria-label="Close preview"
              className="user-modal-close"
              onClick={onClose}
              type="button"
            >
              <X size={18} strokeWidth={2.2} />
            </button>
          </div>

          <div className="admin-dashboard-preview-body">
            {isLoading ? (
              <section className="dashboard-overview-loading">
                <span className="dashboard-overview-loading-icon">
                  <RefreshCw size={18} strokeWidth={2.2} />
                </span>
                <div>
                  <strong>{`Loading ${detail.label.toLowerCase()}`}</strong>
                  <p>Refreshing the latest admin detail records for this dashboard module.</p>
                </div>
              </section>
            ) : loadError ? (
              <section className="dashboard-overview-error">
                <div className="dashboard-overview-error-copy">
                  <strong>{`${detail.label} unavailable`}</strong>
                  <p>{loadError}</p>
                </div>
                <button
                  className="dashboard-overview-refresh"
                  onClick={handleRefresh}
                  type="button"
                >
                  <RefreshCw size={16} strokeWidth={2.2} />
                  <span>Retry</span>
                </button>
              </section>
            ) : section ? (
              <>
                <div className="admin-dashboard-preview-summary-grid">
                  {section.summaryCards.map((summaryCard, index) => (
                    <article
                      className={`dashboard-card admin-dashboard-detail-summary-card${
                        index === 0 ? ' dashboard-card-primary' : ''
                      }`}
                      key={summaryCard.label}
                    >
                      <p className="dashboard-card-label">{summaryCard.label}</p>
                      <h2>{summaryCard.value}</h2>
                      <p>{summaryCard.note}</p>
                    </article>
                  ))}
                </div>

                <section className="settings-data-card admin-dashboard-preview-table-card">
                  <div className="admin-dashboard-preview-table-meta">
                    <span>
                      Showing {formatNumber(previewRows.length)} of{' '}
                      {formatNumber(section.rows.length)} records
                    </span>
                    <p>
                      {section.searchNote ||
                        (section.rows.length > previewRows.length
                          ? 'Open the full details page to browse the complete list.'
                          : 'This preview already includes the complete list for this section.')}
                    </p>
                  </div>

                  <div className="settings-data-table">
                    <div
                      className={`settings-data-row settings-data-row-head admin-dashboard-detail-row ${
                        section.rowClassName
                      }`}
                    >
                      {section.headers.map((header) => (
                        <span key={header}>{header}</span>
                      ))}
                    </div>

                    {previewRows.length === 0 ? (
                      <div className="settings-data-empty">{section.emptyMessage}</div>
                    ) : (
                      previewRows.map((row) => (
                        <div
                          className={`settings-data-row admin-dashboard-detail-row ${section.rowClassName}`}
                          key={row.id}
                        >
                          {section.renderRow(row)}
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <div className="admin-dashboard-preview-actions">
                  <button
                    className="settings-card-action"
                    onClick={handleRefresh}
                    type="button"
                  >
                    <RefreshCw size={16} strokeWidth={2.2} />
                    <span>Refresh</span>
                  </button>

                  <button className="user-modal-secondary" onClick={onClose} type="button">
                    Close
                  </button>

                  <button
                    className="user-management-add"
                    onClick={handleOpenFullDetails}
                    type="button"
                  >
                    <span>View Full Details</span>
                    <ArrowRight size={16} strokeWidth={2.2} />
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <section className="dashboard-overview-loading">
        <span className="dashboard-overview-loading-icon">
          <RefreshCw size={18} strokeWidth={2.2} />
        </span>
        <div>
          <strong>{`Loading ${detail.label.toLowerCase()}`}</strong>
          <p>Refreshing the latest admin detail records for this dashboard module.</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="dashboard-overview-error">
        <div className="dashboard-overview-error-copy">
          <strong>{`${detail.label} unavailable`}</strong>
          <p>{loadError}</p>
        </div>
        <button
          className="dashboard-overview-refresh"
          onClick={handleRefresh}
          type="button"
        >
          <RefreshCw size={16} strokeWidth={2.2} />
          <span>Retry</span>
        </button>
      </section>
    );
  }

  if (!section) {
    return null;
  }

  return (
    <section className="admin-dashboard-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Dashboard Detail</p>
          <h2>{detail.pageTitle}</h2>
        </div>
        <p className="dashboard-section-copy">{section.description}</p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Dashboard</span>
        </button>

        <div className="settings-detail-actions">
          {section.actionLinks.map((actionLink) => (
            <button
            className="settings-card-action"
            key={actionLink.path}
            onClick={() => navigate(actionLink.path)}
              type="button"
            >
              <span>{actionLink.label}</span>
              <ArrowRight size={16} strokeWidth={2.2} />
            </button>
          ))}

          <button
            className="settings-card-action"
            onClick={handleRefresh}
            type="button"
          >
            <RefreshCw size={16} strokeWidth={2.2} />
            <span>Refresh</span>
          </button>

          <div className="settings-detail-pill">
            <DetailRecordIcon detailKey={detail.key} />
            <span>{section.recordCountText}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid admin-dashboard-detail-summary-grid">
        {section.summaryCards.map((summaryCard, index) => (
          <article
            className={`dashboard-card admin-dashboard-detail-summary-card${
              index === 0 ? ' dashboard-card-primary' : ''
            }`}
            key={summaryCard.label}
          >
            <p className="dashboard-card-label">{summaryCard.label}</p>
            <h2>{summaryCard.value}</h2>
            <p>{summaryCard.note}</p>
          </article>
        ))}
      </div>

      <section className="settings-data-card">
        <div className="admin-dashboard-detail-filter-bar">
          <label
            className="user-management-search admin-dashboard-detail-search"
            htmlFor={`dashboard-detail-search-${detail.key}`}
          >
            <Search size={16} strokeWidth={2.2} />
            <input
              id={`dashboard-detail-search-${detail.key}`}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={section.searchPlaceholder}
              type="text"
              value={searchTerm}
            />
          </label>

          <div className="admin-dashboard-detail-filter-meta">
            <span>
              Showing {formatNumber(filteredRows.length)} of {formatNumber(section.rows.length)}
            </span>
            {section.searchNote ? <p>{section.searchNote}</p> : null}
          </div>
        </div>
      </section>

      <section className="settings-data-card">
        <div className="settings-data-table">
          <div
            className={`settings-data-row settings-data-row-head admin-dashboard-detail-row ${
              section.rowClassName
            }`}
          >
            {section.headers.map((header) => (
              <span key={header}>{header}</span>
            ))}
          </div>

          {filteredRows.length === 0 ? (
            <div className="settings-data-empty">
              {normalizeSearchValue(searchTerm)
                ? section.noResultsMessage
                : section.emptyMessage}
            </div>
          ) : (
            filteredRows.map((row) => (
              <div
                className={`settings-data-row admin-dashboard-detail-row ${section.rowClassName}`}
                key={row.id}
              >
                {section.renderRow(row)}
              </div>
            ))
          )}
        </div>
      </section>
    </section>
  );
}
