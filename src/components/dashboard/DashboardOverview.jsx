import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faUserShield, faClipboardList, faSignInAlt } from '@fortawesome/free-solid-svg-icons';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileClock,
  FileSpreadsheet,
  RefreshCw,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react';
import { getAdminDashboardDetailPath } from '../../config/adminDashboardDetailConfig';
import useAutoRefresh from '../../hooks/useAutoRefresh';
import useDataSync from '../../hooks/useDataSync';
import { api } from '../../services/api';
import { DATA_CHANNELS } from '../../utils/dataBroadcast';
import { fetchRecognitionFeed } from '../../services/rewardService';
import AdminAnalyticsGrid from './AdminAnalyticsGrid';
import AdminDashboardDetailPage from '../../pages/adminpage/AdminDashboardDetailPage';
import { fetchDashboardInsights } from '../../services/dashboardInsights';

const DASHBOARD_VARIANTS = {
  admin: {
    copy: 'Monitor workforce activity, track workflow volume, and stay on top of the latest operational events from one executive dashboard.',
    heroTag: '',
    quickActions: [
      { label: 'Review requests', path: '/dashboard/request' },
      { label: 'Manage employees', path: '/dashboard/employeemanagement' },
      { label: 'View audit logs', path: '/dashboard/settings/audit-logs' },
    ],
    scope: 'organization',
    title: '',
    userLabel: 'Administrator',
  },
  chief: {
    copy: 'Keep your day organized with a polished view of filed requests, recent actions, and the workflow items that need your attention first.',
    heroTag: 'Leadership Workspace',
    quickActions: [
      { label: 'File leave', path: '/chiefpage/request' },
      { label: 'File travel order', path: '/chiefpage/request/travel-orders' },
      { label: 'Open OPCR', path: '/chiefpage/opcr' },
    ],
    scope: 'personal',
    title: 'Chief operations desk',
    userLabel: 'Chief',
  },
  employee: {
    copy: 'Review your request history, track approvals, and keep your daily HR actions in one clear, professional workspace.',
    heroTag: 'Personal Workspace',
    quickActions: [
      { label: 'File leave', path: '/employeepage/request' },
      { label: 'File travel order', path: '/employeepage/request/travel-orders' },
      { label: 'Open IPCR', path: '/employeepage/ipcr' },
    ],
    scope: 'personal',
    title: 'Employee workflow hub',
    userLabel: 'Employee',
  },
  'hr-head': {
    copy: 'Balance leadership oversight with day-to-day action using live workflow analytics, approval pressure, and recent operational signals.',
    heroTag: 'Workforce Oversight',
    quickActions: [
      { label: 'Approve requests', path: '/hrpage/request-approval' },
      { label: 'Run payroll', path: '/hrpage/payroll' },
      { label: 'File leave', path: '/hrpage/request' },
    ],
    scope: 'organization',
    title: 'HR leadership dashboard',
    userLabel: 'HR Head',
  },
  'hr-staff': {
    copy: 'Stay productive with a more refined operations view of your filed requests, monthly activity, and the latest workflow updates tied to your account.',
    heroTag: 'Operations Desk',
    quickActions: [
      { label: 'File leave', path: '/hrstaffpage/request' },
      { label: 'File travel order', path: '/hrstaffpage/request/travel-orders' },
      { label: 'Open IPCR', path: '/hrstaffpage/ipcr' },
    ],
    scope: 'personal',
    title: 'HR staff productivity board',
    userLabel: 'HR Staff',
  },
  rd: {
    copy: 'Use a stronger executive view of request volume, approval pressure, and the latest activity affecting regional HR operations.',
    heroTag: 'Regional Oversight',
    quickActions: [
      { label: 'Approve requests', path: '/rdpage/request-approval' },
      { label: 'Open OPCR', path: '/rdpage/opcr' },
      { label: 'File leave', path: '/rdpage/request' },
    ],
    scope: 'organization',
    title: 'Regional director control room',
    userLabel: 'Regional Director',
  },
};

const TONE_CLASS_NAMES = {
  approved: 'is-approved',
  neutral: 'is-neutral',
  pending: 'is-pending',
  rejected: 'is-rejected',
};
const DASHBOARD_CALENDAR_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HR_ANALYTICS_VARIANTS = new Set(['admin', 'hr-head', 'hr-staff']);
const PERSONAL_WIDGET_VARIANTS = new Set(['employee', 'chief']);

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function formatLeaveCredits(value) {
  return Number(value || 0).toFixed(2);
}

function formatDashboardDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getDashboardMonthLabel(date) {
  return new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function buildDashboardCalendarCells(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstDayIndex + daysInMonth) / 7) * 7;

  return Array.from({ length: totalCells }, (_, index) => {
    const dayNumber = index - firstDayIndex + 1;

    if (dayNumber < 1 || dayNumber > daysInMonth) {
      return {
        dayNumber: null,
        key: `empty-${index}`,
      };
    }

    return {
      dateKey: formatDashboardDateKey(new Date(year, month, dayNumber)),
      dayNumber,
      key: `${year}-${month}-${dayNumber}`,
    };
  });
}

function parseDateTime(value) {
  if (!value) {
    return null;
  }

  const normalizedValue = String(value).includes('T')
    ? String(value)
    : String(value).replace(' ', 'T');
  const parsedDate = new Date(normalizedValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
}

function formatDateTime(value) {
  const parsedDate = parseDateTime(value);

  if (!parsedDate) {
    return 'Recently';
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedDate);
}

function formatWelcomeTimestamp(value) {
  return new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    hour: 'numeric',
    hour12: true,
    minute: '2-digit',
    month: 'numeric',
    second: '2-digit',
    year: 'numeric',
  }).format(value);
}

function formatRelativeTime(value) {
  const parsedDate = parseDateTime(value);

  if (!parsedDate) {
    return 'Just now';
  }

  const differenceInMilliseconds = parsedDate.getTime() - Date.now();
  const differenceInMinutes = Math.round(differenceInMilliseconds / (1000 * 60));
  const absoluteMinutes = Math.abs(differenceInMinutes);

  if (absoluteMinutes < 60) {
    return `${absoluteMinutes || 1} min${absoluteMinutes === 1 ? '' : 's'} ago`;
  }

  const absoluteHours = Math.round(absoluteMinutes / 60);

  if (absoluteHours < 24) {
    return `${absoluteHours} hour${absoluteHours === 1 ? '' : 's'} ago`;
  }

  const absoluteDays = Math.round(absoluteHours / 24);
  return `${absoluteDays} day${absoluteDays === 1 ? '' : 's'} ago`;
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

async function fetchAdminAnalyticsSourceData({ includePerformance = true } = {}) {
  const requestResults = await Promise.allSettled([
    api.get('/employees.php'),
    api.get('/payroll.php', {
      params: {
        history: true,
      },
    }),
    includePerformance ? api.get('/ipcr.php') : Promise.resolve({ data: { records: [] } }),
    includePerformance ? api.get('/opcr.php') : Promise.resolve({ data: { records: [] } }),
    fetchRecognitionFeed(),
  ]);
  const [
    employeesResult,
    payrollHistoryResult,
    ipcrResult,
    opcrResult,
    recognitionFeedResult,
  ] = requestResults;
  const warnings = [];
  let loadedSectionCount = 0;

  const employees =
    employeesResult.status === 'fulfilled'
      ? Array.isArray(employeesResult.value.data?.employees)
        ? employeesResult.value.data.employees
        : []
      : [];

  if (employeesResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(
        employeesResult.reason,
        'Unable to load employee analytics right now.',
      ),
    );
  }

  const payrollHistory =
    payrollHistoryResult.status === 'fulfilled'
      ? Array.isArray(payrollHistoryResult.value.data?.history)
        ? payrollHistoryResult.value.data.history
        : []
      : [];

  if (payrollHistoryResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(
        payrollHistoryResult.reason,
        'Unable to load payroll analytics right now.',
      ),
    );
  }

  const ipcrRecords =
    ipcrResult.status === 'fulfilled'
      ? Array.isArray(ipcrResult.value.data?.records)
        ? ipcrResult.value.data.records
        : []
      : [];

  if (ipcrResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(
        ipcrResult.reason,
        'Unable to load IPCR performance analytics right now.',
      ),
    );
  }

  const opcrRecords =
    opcrResult.status === 'fulfilled'
      ? Array.isArray(opcrResult.value.data?.records)
        ? opcrResult.value.data.records
        : []
      : [];

  if (opcrResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push(
      getRequestErrorMessage(
        opcrResult.reason,
        'Unable to load OPCR performance analytics right now.',
      ),
    );
  }

  const recentAwards =
    recognitionFeedResult.status === 'fulfilled'
      ? Array.isArray(recognitionFeedResult.value)
        ? recognitionFeedResult.value
        : []
      : [];

  if (recognitionFeedResult.status === 'fulfilled') {
    loadedSectionCount += 1;
  } else {
    warnings.push('Unable to load recent awards right now.');
  }

  if (loadedSectionCount === 0) {
    throw new Error('Unable to load admin analytics right now.');
  }

  return {
    employees,
    ipcrRecords,
    opcrRecords,
    payrollHistory,
    recentAwards,
    warnings,
  };
}

function getScopeInsights(variant, insights) {
  return DASHBOARD_VARIANTS[variant]?.scope === 'organization'
    ? insights.organization
    : insights.personal;
}

function getFocusPanelContent(variant, insights) {
  const organizationMetrics = insights.organization?.metrics || {};
  const personalMetrics = insights.personal?.metrics || {};

  if (variant === 'admin') {
    return {
      copy: 'Open items across leave, travel, pass slip, and compensatory workflows.',
      label: 'Operational focus',
      value: `${formatNumber(organizationMetrics.pendingApprovals)} pending`,
    };
  }

  if (variant === 'hr-head' || variant === 'rd') {
    return {
      copy: `${formatNumber(organizationMetrics.approvedThisMonth)} workflows approved this month.`,
      label: 'Approval pressure',
      value: `${formatNumber(organizationMetrics.pendingApprovals)} awaiting review`,
    };
  }

  return {
    copy: `${formatNumber(personalMetrics.requestsThisMonth)} request(s) filed this month.`,
    label: 'Your queue',
    value: `${formatNumber(personalMetrics.pendingCount)} in progress`,
  };
}

function getMetricCards(variant, insights) {
  const organizationMetrics = insights.organization?.metrics || {};
  const personalMetrics = insights.personal?.metrics || {};

  if (variant === 'admin') {
    return [
      {
        icon: faUsers,
        isFa: true,
        detailKey: 'employees',
        hideAction: false,
        hideIcon: false,
        hideNote: true,
        label: 'Employees',
        note: '',
        actionLabel: 'Open preview',
        path: getAdminDashboardDetailPath('employees'),
        className: '',
        tone: 'neutral',
        value: formatNumber(organizationMetrics.totalEmployees),
      },
      {
        icon: faUserShield,
        isFa: true,
        detailKey: 'user-accounts',
        hideAction: false,
        hideIcon: false,
        hideNote: true,
        label: 'User Accounts',
        note: '',
        actionLabel: 'Open preview',
        path: getAdminDashboardDetailPath('user-accounts'),
        className: '',
        tone: 'approved',
        value: formatNumber(organizationMetrics.totalUsers),
      },
      {
        icon: faClipboardList,
        isFa: true,
        detailKey: 'pending-workflows',
        hideAction: false,
        hideIcon: false,
        hideNote: true,
        label: 'Pending Workflows',
        note: '',
        actionLabel: 'Open preview',
        path: getAdminDashboardDetailPath('pending-workflows'),
        className: '',
        tone: 'pending',
        value: formatNumber(organizationMetrics.pendingApprovals),
      },
      {
        icon: faSignInAlt,
        isFa: true,
        detailKey: 'todays-logins',
        hideAction: false,
        hideIcon: false,
        hideNote: true,
        label: "Today's Logins",
        note: '',
        actionLabel: 'Open preview',
        path: getAdminDashboardDetailPath('todays-logins'),
        className: '',
        tone: 'approved',
        value: formatNumber(organizationMetrics.successfulLoginsToday),
      },
    ];
  }

  if (variant === 'hr-head' || variant === 'rd') {
    return [
      {
        icon: FileClock,
        label: 'Pending Approvals',
        note: 'Current workflow items waiting for review',
        tone: 'pending',
        value: formatNumber(organizationMetrics.pendingApprovals),
      },
      {
        icon: CalendarDays,
        label: 'Requests This Month',
        note: `${formatNumber(organizationMetrics.approvedThisMonth)} approved this month`,
        tone: 'neutral',
        value: formatNumber(organizationMetrics.requestsThisMonth),
      },
      {
        icon: CheckCircle2,
        label: 'Approval Rate',
        note: 'Approved versus rejected decisions',
        tone: 'approved',
        value: `${formatNumber(organizationMetrics.approvalRate)}%`,
      },
      {
        icon: UserRound,
        label: 'My Filed Requests',
        note: `${formatNumber(personalMetrics.pendingCount)} still in progress`,
        tone: 'neutral',
        value: formatNumber(personalMetrics.totalRequests),
      },
    ];
  }

  return [
    {
      icon: FileSpreadsheet,
      label: 'My Requests',
      note: `${formatNumber(personalMetrics.requestsThisMonth)} filed this month`,
      tone: 'neutral',
      value: formatNumber(personalMetrics.totalRequests),
    },
    {
      icon: Clock3,
      label: 'Pending',
      note: 'Requests still waiting for review',
      tone: 'pending',
      value: formatNumber(personalMetrics.pendingCount),
    },
    {
      icon: CheckCircle2,
      label: 'Approved',
      note: `${formatNumber(personalMetrics.approvalRate)}% approval rate`,
      tone: 'approved',
      value: formatNumber(personalMetrics.approvedCount),
    },
    {
      icon: XCircle,
      label: 'Rejected',
      note: `${formatNumber(personalMetrics.cancelledCount)} cancelled request(s)`,
      tone: 'rejected',
      value: formatNumber(personalMetrics.rejectedCount),
    },
  ];
}

function DashboardMetricCard({ card, onSelect }) {
  const Icon = card.icon;
  const isInteractive =
    (Boolean(card.path) || Boolean(card.detailKey)) && typeof onSelect === 'function';
  const hasIcon = Boolean(Icon) && !card.hideIcon;
  const hasNote = Boolean(card.note) && !card.hideNote;
  const showAction = isInteractive && !card.hideAction;
  const cardClassName = `dashboard-metric-card ${TONE_CLASS_NAMES[card.tone] || ''}${
    isInteractive ? ' is-interactive' : ''
  } ${card.className || ''}`.trim();

  if (isInteractive) {
    return (
      <button
        className={cardClassName}
        onClick={() => onSelect(card)}
        type="button"
      >
        <div className={`dashboard-metric-card-head${hasIcon ? '' : ' is-iconless'}`}>
          {hasIcon ? (
            <span className="dashboard-metric-icon">
              {card.isFa ? <FontAwesomeIcon icon={Icon} style={{ fontSize: '18px' }} /> : <Icon size={18} strokeWidth={2.2} />}
            </span>
          ) : null}
          <p className="dashboard-metric-label">{card.label}</p>
        </div>
        <strong className="dashboard-metric-value">{card.value}</strong>
        {hasNote ? <p className="dashboard-metric-note">{card.note}</p> : null}
        {showAction ? (
          <span className="dashboard-metric-card-action">
            <span>{card.actionLabel || 'View details'}</span>
            <ArrowRight size={15} strokeWidth={2.4} />
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <article className={cardClassName}>
      <div className={`dashboard-metric-card-head${hasIcon ? '' : ' is-iconless'}`}>
        {hasIcon ? (
          <span className="dashboard-metric-icon">
            {card.isFa ? <FontAwesomeIcon icon={Icon} style={{ fontSize: '18px' }} /> : <Icon size={18} strokeWidth={2.2} />}
          </span>
        ) : null}
        <p className="dashboard-metric-label">{card.label}</p>
      </div>
      <strong className="dashboard-metric-value">{card.value}</strong>
      {hasNote ? <p className="dashboard-metric-note">{card.note}</p> : null}
    </article>
  );
}

function DashboardStatusCard({ item, total }) {
  const width = total > 0 ? Math.max((item.count / total) * 100, item.count > 0 ? 8 : 0) : 0;

  return (
    <article className={`dashboard-status-card ${TONE_CLASS_NAMES[item.tone] || ''}`}>
      <div className="dashboard-status-card-copy">
        <p>{item.label}</p>
        <strong>{formatNumber(item.count)}</strong>
      </div>
      <div className="dashboard-status-bar">
        <span className="dashboard-status-bar-fill" style={{ width: `${width}%` }} />
      </div>
    </article>
  );
}

function DashboardRequestItem({ isOrganizationScope, request }) {
  return (
    <article className="dashboard-request-item">
      <div className="dashboard-request-copy">
        <div className="dashboard-request-copy-head">
          <p className="dashboard-request-type">{request.typeLabel}</p>
          <span
            className={`dashboard-status-pill ${
              TONE_CLASS_NAMES[
                request.statusLabel === 'Approved' || request.statusLabel === 'On Leave'
                  ? 'approved'
                  : request.statusLabel === 'Rejected'
                    ? 'rejected'
                    : request.statusLabel === 'Cancelled'
                      ? 'neutral'
                      : 'pending'
              ]
            }`}
          >
            {request.statusLabel}
          </span>
        </div>
        <strong>{request.subject}</strong>
        <p>{request.detail}</p>
        <div className="dashboard-request-meta">
          {isOrganizationScope ? <span>{request.employeeName}</span> : null}
          <span>{request.dateRange}</span>
          <span>{formatDateTime(request.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}

function DashboardActivityItem({ item }) {
  return (
    <article className={`dashboard-activity-item ${TONE_CLASS_NAMES[item.tone] || ''}`}>
      <span className="dashboard-activity-dot" />
      <div className="dashboard-activity-copy">
        <div className="dashboard-activity-head">
          <strong>{item.title}</strong>
          <span>{formatRelativeTime(item.timestamp)}</span>
        </div>
        <p>{item.description}</p>
        <small>{formatDateTime(item.timestamp)}</small>
      </div>
    </article>
  );
}

function WelcomeClock() {
  const [currentTimestamp, setCurrentTimestamp] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTimestamp(new Date());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <p className="dashboard-hero-banner-time">
      <Clock3 size={14} strokeWidth={2.4} />
      <span>{formatWelcomeTimestamp(currentTimestamp)}</span>
    </p>
  );
}

function DashboardCalendarWidget() {
  const [viewDate, setViewDate] = useState(() => {
    const currentDate = new Date();
    return new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  });
  const todayKey = formatDashboardDateKey(new Date());
  const calendarCells = useMemo(() => buildDashboardCalendarCells(viewDate), [viewDate]);

  const showPreviousMonth = () => {
    setViewDate(
      (currentViewDate) =>
        new Date(currentViewDate.getFullYear(), currentViewDate.getMonth() - 1, 1),
    );
  };

  const showNextMonth = () => {
    setViewDate(
      (currentViewDate) =>
        new Date(currentViewDate.getFullYear(), currentViewDate.getMonth() + 1, 1),
    );
  };

  return (
    <article className="dashboard-personal-card dashboard-calendar-widget">
      <header className="dashboard-personal-card-header">
        <div>
          <p className="dashboard-insight-kicker">Calendar</p>
          <h3>{getDashboardMonthLabel(viewDate)}</h3>
        </div>
        <div className="dashboard-calendar-nav">
          <button
            aria-label="Previous month"
            onClick={showPreviousMonth}
            title="Previous month"
            type="button"
          >
            <ChevronLeft size={16} strokeWidth={2.3} />
          </button>
          <button
            aria-label="Next month"
            onClick={showNextMonth}
            title="Next month"
            type="button"
          >
            <ChevronRight size={16} strokeWidth={2.3} />
          </button>
        </div>
      </header>

      <div className="dashboard-calendar-grid" aria-label={getDashboardMonthLabel(viewDate)}>
        {DASHBOARD_CALENDAR_WEEKDAYS.map((weekday) => (
          <span className="dashboard-calendar-weekday" key={weekday}>
            {weekday}
          </span>
        ))}
        {calendarCells.map((cell) => (
          <span
            className={`dashboard-calendar-day${cell.dateKey === todayKey ? ' is-today' : ''}${
              cell.dayNumber ? '' : ' is-empty'
            }`}
            key={cell.key}
          >
            {cell.dayNumber || ''}
          </span>
        ))}
      </div>
    </article>
  );
}

function DashboardLeaveBalanceSummaryCard({ leaveBalances = [] }) {
  const balanceMap = new Map(
    (Array.isArray(leaveBalances) ? leaveBalances : []).map((balance) => [
      balance.key,
      balance,
    ]),
  );
  const balanceItems = [
    {
      icon: CalendarDays,
      key: 'vacation',
      label: 'Vacation Leave',
    },
    {
      icon: BookOpen,
      key: 'sick',
      label: 'Sick Leave',
    },
  ].map((item) => ({
    ...item,
    ...(balanceMap.get(item.key) || {}),
  }));

  return (
    <article className="dashboard-personal-card dashboard-leave-summary-card">
      <header className="dashboard-personal-card-header">
        <div>
          <p className="dashboard-insight-kicker">Leave Balance</p>
          <h3>Summary</h3>
        </div>
      </header>

      <div className="dashboard-leave-summary-list">
        {balanceItems.map((balance) => {
          const Icon = balance.icon;
          const remainingCredits = Number(balance.remainingCredits || 0);
          const totalCredits = Number(balance.totalCredits || 0);
          const usedCredits = Number(balance.usedCredits || 0);

          return (
            <article className="dashboard-leave-summary-item" key={balance.key}>
              <span className="dashboard-leave-summary-icon">
                <Icon size={17} strokeWidth={2.2} />
              </span>
              <div>
                <p>{balance.label}</p>
                <strong>{formatLeaveCredits(remainingCredits)}</strong>
                <small>
                  {formatLeaveCredits(totalCredits)} total | {formatLeaveCredits(usedCredits)} used
                </small>
              </div>
            </article>
          );
        })}
      </div>
    </article>
  );
}

function DashboardDivisionEmployeesCard({ count = 0, division = '' }) {
  return (
    <article className="dashboard-personal-card dashboard-division-employees-card">
      <header className="dashboard-personal-card-header">
        <div>
          <p className="dashboard-insight-kicker">Division</p>
          <h3>Employees</h3>
        </div>
        <span className="dashboard-personal-card-icon">
          <Users size={18} strokeWidth={2.2} />
        </span>
      </header>

      <strong>{formatNumber(count)}</strong>
      <p>{division || 'Assigned division'}</p>
    </article>
  );
}

function PersonalDashboardCards({ insights, profile, variant }) {
  return (
    <section className={`dashboard-personal-grid${variant === 'chief' ? ' is-chief' : ''}`}>
      <DashboardCalendarWidget />
      <DashboardLeaveBalanceSummaryCard leaveBalances={insights.personal?.leaveBalances || []} />
      {variant === 'chief' ? (
        <DashboardDivisionEmployeesCard
          count={insights.personal?.divisionEmployeeCount || profile?.divisionEmployeeCount || 0}
          division={profile?.division || ''}
        />
      ) : null}
    </section>
  );
}

export default function DashboardOverview({ onNavigate, user, variant }) {
  const [insights, setInsights] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [selectedAdminDetailKey, setSelectedAdminDetailKey] = useState('');
  const [adminAnalyticsSource, setAdminAnalyticsSource] = useState(null);
  const [adminAnalyticsWarnings, setAdminAnalyticsWarnings] = useState([]);
  const config = DASHBOARD_VARIANTS[variant] || DASHBOARD_VARIANTS.employee;
  const hasLoadedOnceRef = useRef(false);

  const loadInsights = useCallback(async () => {
    const shouldLoadWorkforceAnalytics = HR_ANALYTICS_VARIANTS.has(variant);
    const isFirstLoad = !hasLoadedOnceRef.current;

    // Only show full loading spinner on first load — subsequent auto-refreshes
    // update data silently so the user is never interrupted.
    if (isFirstLoad) {
      setIsLoading(true);
      setLoadError('');
      setAdminAnalyticsWarnings([]);

      if (shouldLoadWorkforceAnalytics) {
        setAdminAnalyticsSource(null);
      }
    }

    try {
      const [insightsResult, adminAnalyticsResult] = await Promise.allSettled([
        fetchDashboardInsights(user),
        shouldLoadWorkforceAnalytics
          ? fetchAdminAnalyticsSourceData({ includePerformance: variant === 'admin' })
          : Promise.resolve(null),
      ]);

      if (insightsResult.status === 'rejected') {
        throw insightsResult.reason;
      }

      const nextInsights = insightsResult.value;

      setInsights(nextInsights);

      if (shouldLoadWorkforceAnalytics) {
        if (adminAnalyticsResult.status === 'fulfilled') {
          setAdminAnalyticsSource(adminAnalyticsResult.value);
          setAdminAnalyticsWarnings(adminAnalyticsResult.value?.warnings || []);
        } else {
          setAdminAnalyticsSource({
            employees: [],
            ipcrRecords: [],
            opcrRecords: [],
            payrollHistory: [],
            recentAwards: [],
            warnings: [],
          });
          setAdminAnalyticsWarnings([
            getRequestErrorMessage(
              adminAnalyticsResult.reason,
              'Unable to load the dashboard analytics cards right now.',
            ),
          ]);
        }
      } else {
        setAdminAnalyticsSource(null);
      }

      hasLoadedOnceRef.current = true;
    } catch (error) {
      // Only show errors on first load — silent failures on auto-refresh
      // keep the last known good data visible.
      if (isFirstLoad) {
        setLoadError(
          error.response?.data?.message || 'Unable to load dashboard analytics right now.',
        );
      }
    } finally {
      if (isFirstLoad) {
        setIsLoading(false);
      }
    }
  }, [user, variant]);

  // Auto-refresh dashboard data every 10 seconds without disrupting the user.
  useAutoRefresh(
    () => { void loadInsights(); },
    { enabled: Boolean(user?.id) },
  );

  // Also re-fetch when refreshNonce changes (e.g. manual retry).
  useEffect(() => {
    if (refreshNonce > 0) {
      hasLoadedOnceRef.current = false;
      void loadInsights();
    }
  }, [refreshNonce, loadInsights]);

  // Real-time sync: auto-refresh dashboard when another tab triggers data changes.
  useDataSync(
    [DATA_CHANNELS.DASHBOARD],
    () => { setRefreshNonce((n) => n + 1); },
    { enabled: Boolean(user?.id) },
  );

  const resolvedInsights = useMemo(() => insights || {
    activityFeed: [],
    generatedAt: '',
    organization: {
      metrics: {},
      moduleBreakdown: [],
      recentRequests: [],
      statusBreakdown: [],
    },
    personal: {
      metrics: {},
      moduleBreakdown: [],
      recentRequests: [],
      statusBreakdown: [],
    },
    profile: null,
  }, [insights]);

  const scopeInsights = useMemo(
    () => getScopeInsights(variant, resolvedInsights),
    [variant, resolvedInsights],
  );
  const metricCards = useMemo(
    () => getMetricCards(variant, resolvedInsights),
    [variant, resolvedInsights],
  );
  const focusPanel = useMemo(
    () => getFocusPanelContent(variant, resolvedInsights),
    [variant, resolvedInsights],
  );
  const totalStatusCount = useMemo(
    () => (scopeInsights.statusBreakdown || []).reduce(
      (sum, item) => sum + Number(item.count || 0),
      0,
    ),
    [scopeInsights.statusBreakdown],
  );
  const topModules = useMemo(
    () => (scopeInsights.moduleBreakdown || []).slice(0, 4),
    [scopeInsights.moduleBreakdown],
  );
  const recentRequests = useMemo(
    () => scopeInsights.recentRequests || [],
    [scopeInsights.recentRequests],
  );
  const activityFeed = useMemo(
    () => resolvedInsights.activityFeed || [],
    [resolvedInsights.activityFeed],
  );
  const profile = resolvedInsights.profile;
  const displayName = profile?.fullName || user?.name || user?.username || user?.email || 'User';
  const identityTags = useMemo(
    () => [profile?.division, profile?.designation].filter(Boolean),
    [profile?.division, profile?.designation],
  );
  const summaryKicker = config.heroTag || `${config.userLabel} Overview`;
  const summaryTitle = variant === 'admin' ? '' : config.title || `${config.userLabel} dashboard`;
  const handleMetricCardSelect = useCallback((card) => {
    if (variant === 'admin' && card.detailKey) {
      setSelectedAdminDetailKey(card.detailKey);
      return;
    }

    if (card.path) {
      onNavigate(card.path);
    }
  }, [variant, onNavigate]);

  const analyticsModuleBreakdown = useMemo(
    () => resolvedInsights.organization?.moduleBreakdown || [],
    [resolvedInsights.organization?.moduleBreakdown],
  );

  if (isLoading) {
    return (
      <section className="dashboard-overview-loading">
        <span className="dashboard-overview-loading-icon">
          <RefreshCw size={18} strokeWidth={2.2} />
        </span>
        <div>
          <strong>Loading dashboard insights</strong>
          <p>Refreshing analytics, recent workflows, and activity logs.</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="dashboard-overview-error">
        <div className="dashboard-overview-error-copy">
          <strong>Dashboard analytics unavailable</strong>
          <p>{loadError}</p>
        </div>
        <button
          className="dashboard-overview-refresh"
          onClick={() => {
            setInsights(null);
            setIsLoading(true);
            setLoadError('');
            setRefreshNonce((currentValue) => currentValue + 1);
          }}
          type="button"
        >
          <RefreshCw size={16} strokeWidth={2.2} />
          <span>Retry</span>
        </button>
      </section>
    );
  }

  return (
    <section className="dashboard-overview">
      <section className="dashboard-hero-panel">
        <div className="dashboard-hero-banner">
          <span className="dashboard-hero-banner-icon">
            <UserRound size={20} strokeWidth={2.4} />
          </span>

          <div className="dashboard-hero-banner-copy">
            <h2>Welcome, {displayName}</h2>
            <WelcomeClock />
          </div>
        </div>

        <div className={`dashboard-hero-support-grid${variant === 'admin' ? ' is-admin' : ''}`}>
          <article className="dashboard-hero-summary">
            <p className="dashboard-section-kicker">{summaryKicker}</p>
            {summaryTitle ? <h3>{summaryTitle}</h3> : null}
            <p className="dashboard-hero-summary-copy">{config.copy}</p>

            {identityTags.length > 0 ? (
              <div className="dashboard-hero-tags">
                {identityTags.map((tag) => (
                  <span className="dashboard-hero-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </article>

          <aside className="dashboard-hero-focus">
            {variant !== 'admin' ? (
              <>
                <p className="dashboard-hero-focus-label">{focusPanel.label}</p>
                <strong>{focusPanel.value}</strong>
                <p>{focusPanel.copy}</p>
              </>
            ) : (
              <>
                <p className="dashboard-hero-focus-label">Quick actions</p>
              </>
            )}

            <div className={`dashboard-hero-actions${variant === 'admin' ? ' is-stacked' : ''}`}>
              {config.quickActions.map((action) => (
                <button
                  className="dashboard-hero-action"
                  key={action.path}
                  onClick={() => onNavigate(action.path)}
                  type="button"
                >
                  <span>{action.label}</span>
                  <ArrowRight size={14} strokeWidth={2.4} />
                </button>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="dashboard-metrics-grid">
        {metricCards.map((card) => (
          <DashboardMetricCard card={card} key={card.label} onSelect={handleMetricCardSelect} />
        ))}
      </section>

      {variant === 'admin' ? (
        <AdminAnalyticsGrid
          activityFeed={activityFeed}
          moduleBreakdown={analyticsModuleBreakdown}
          onNavigate={onNavigate}
          sourceData={adminAnalyticsSource}
          warningMessages={adminAnalyticsWarnings}
        />
      ) : PERSONAL_WIDGET_VARIANTS.has(variant) ? (
        <PersonalDashboardCards
          insights={resolvedInsights}
          profile={profile}
          variant={variant}
        />
      ) : (
        <>
          <section className="dashboard-insights-grid">
            <article className="dashboard-insight-card">
              <div className="dashboard-insight-header">
                <div>
                  <p className="dashboard-insight-kicker">Analytics</p>
                  <h3>Request health</h3>
                </div>
                <span className="dashboard-insight-icon">
                  <BarChart3 size={18} strokeWidth={2.2} />
                </span>
              </div>

              <div className="dashboard-status-summary">
                <div className="dashboard-status-summary-main">
                  <p>Approval Rate</p>
                  <strong>{formatNumber(scopeInsights.metrics?.approvalRate || 0)}%</strong>
                  <span>
                    {formatNumber(scopeInsights.metrics?.totalRequests || 0)} tracked request(s)
                  </span>
                </div>

                <div className="dashboard-status-summary-stack">
                  {(scopeInsights.statusBreakdown || []).map((item) => (
                    <DashboardStatusCard
                      item={item}
                      key={item.key}
                      total={totalStatusCount}
                    />
                  ))}
                </div>
              </div>
            </article>

            <article className="dashboard-insight-card">
              <div className="dashboard-insight-header">
                <div>
                  <p className="dashboard-insight-kicker">Analytics</p>
                  <h3>Workflow mix</h3>
                </div>
                <span className="dashboard-insight-icon">
                  <FileSpreadsheet size={18} strokeWidth={2.2} />
                </span>
              </div>

              <div className="dashboard-module-list">
                {topModules.length > 0 ? (
                  topModules.map((item) => {
                    const totalRequests = Number(scopeInsights.metrics?.totalRequests || 0);
                    const share =
                      totalRequests > 0
                        ? Math.round((Number(item.count || 0) / totalRequests) * 100)
                        : 0;

                    return (
                      <article className="dashboard-module-item" key={item.key}>
                        <div className="dashboard-module-copy">
                          <p>{item.label}</p>
                          <strong>{formatNumber(item.count)}</strong>
                        </div>
                        <div className="dashboard-module-bar">
                          <span style={{ width: `${share}%` }} />
                        </div>
                        <small>{share}% of tracked requests</small>
                      </article>
                    );
                  })
                ) : (
                  <p className="dashboard-empty-copy">
                    No request records are available yet for this dashboard view.
                  </p>
                )}
              </div>
            </article>
          </section>

          <section className="dashboard-detail-grid">
            <article className="dashboard-insight-card">
              <div className="dashboard-insight-header">
                <div>
                  <p className="dashboard-insight-kicker">Workflow</p>
                  <h3>Recent requests</h3>
                </div>
                <span className="dashboard-insight-icon">
                  <CalendarDays size={18} strokeWidth={2.2} />
                </span>
              </div>

              <div className="dashboard-request-list">
                {recentRequests.length > 0 ? (
                  recentRequests.map((request) => (
                    <DashboardRequestItem
                      isOrganizationScope={config.scope === 'organization'}
                      key={request.id}
                      request={request}
                    />
                  ))
                ) : (
                  <p className="dashboard-empty-copy">
                    No recent requests are available in this view yet.
                  </p>
                )}
              </div>
            </article>

            <article className="dashboard-insight-card">
              <div className="dashboard-insight-header">
                <div>
                  <p className="dashboard-insight-kicker">Activity</p>
                  <h3>Recent activity log</h3>
                </div>
                <span className="dashboard-insight-icon">
                  <Activity size={18} strokeWidth={2.2} />
                </span>
              </div>

              <div className="dashboard-activity-list">
                {activityFeed.length > 0 ? (
                  activityFeed.map((item) => <DashboardActivityItem item={item} key={item.id} />)
                ) : (
                  <p className="dashboard-empty-copy">
                    Activity will appear here as requests and account actions are recorded.
                  </p>
                )}
              </div>
            </article>
          </section>

          {HR_ANALYTICS_VARIANTS.has(variant) ? (
            <AdminAnalyticsGrid
              awardsActionPath=""
              moduleBreakdown={analyticsModuleBreakdown}
              onNavigate={onNavigate}
              sourceData={adminAnalyticsSource}
              visibleCards={['division', 'payroll', 'awards']}
              warningMessages={adminAnalyticsWarnings}
            />
          ) : null}
        </>
      )}

      {variant === 'admin' && selectedAdminDetailKey ? (
        <AdminDashboardDetailPage
          detailKey={selectedAdminDetailKey}
          onClose={() => setSelectedAdminDetailKey('')}
          onOpenFullDetails={(path) => {
            setSelectedAdminDetailKey('');
            onNavigate(path);
          }}
          previewMode
          user={user}
        />
      ) : null}
    </section>
  );
}
