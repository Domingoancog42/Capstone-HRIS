import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const ACTIVITY_TONE_CLASS_NAMES = {
  approved: 'is-approved',
  neutral: 'is-neutral',
  pending: 'is-pending',
  rejected: 'is-rejected',
};
const MIDDLE_DOT = '\u00B7';

const ADMIN_BAR_COLORS = [
  '#2f7bf6',
  '#14b487',
  '#ff9f43',
  '#f3be45',
  '#bf90df',
  '#ff819e',
  '#6aa8ff',
  '#f06292',
  '#26a69a',
  '#8bc34a',
  '#7e57c2',
  '#ffa726',
];
const REQUEST_TYPE_SERIES = [
  { color: '#7da2ef', key: 'leave', label: 'Leave' },
  { color: '#6fcfb0', key: 'compensatory', label: 'Compensatory' },
  { color: '#f8c76d', key: 'pass-slip', label: 'Pass Slip' },
  { color: '#f08484', key: 'travel', label: 'Travel Order' },
];
const DASHBOARD_CHART_HEIGHT = 248;
const DASHBOARD_PIE_CHART_HEIGHT = 250;

const compactCurrencyFormatter = new Intl.NumberFormat('en-PH', {
  maximumFractionDigits: 1,
  notation: 'compact',
});
const fullCurrencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});
const shortMonthFormatter = new Intl.DateTimeFormat('en-PH', {
  month: 'short',
});
const shortDateFormatter = new Intl.DateTimeFormat('en-PH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const timestampFormatter = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function formatCurrency(value) {
  return fullCurrencyFormatter.format(Number(value) || 0);
}

function formatCurrencyAxis(value) {
  const numericValue = Number(value) || 0;

  if (numericValue === 0) {
    return 'PHP 0';
  }

  return `PHP ${compactCurrencyFormatter.format(numericValue)}`;
}

function normalizeBulletSeparators(value) {
  return String(value || '').replace(/\u00C2?\u00B7/g, MIDDLE_DOT);
}

function normalizeDivisionName(value) {
  const label = String(value || '').trim();
  return label || 'Unassigned';
}

function normalizeStatus(value) {
  return String(value || '').trim().toLowerCase();
}

function isArchivedEmployee(employee) {
  return Number(employee?.is_archived) === 1;
}

function isActiveEmployee(employee) {
  return !isArchivedEmployee(employee) && normalizeStatus(employee?.status) === 'active';
}

function parseDateValue(value) {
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

function buildRequestTypeBreakdown(moduleBreakdown = []) {
  const requestCountMap = new Map(
    (Array.isArray(moduleBreakdown) ? moduleBreakdown : []).map((item) => [
      String(item?.key || '').trim().toLowerCase(),
      Number(item?.count || 0),
    ]),
  );

  return REQUEST_TYPE_SERIES.map((item) => ({
    ...item,
    count: requestCountMap.get(item.key) || 0,
  }));
}

function buildDivisionBreakdown(employees = []) {
  const groupedDivisions = employees
    .filter(isActiveEmployee)
    .reduce((divisionMap, employee) => {
      const divisionName = normalizeDivisionName(employee?.division);

      divisionMap.set(divisionName, (divisionMap.get(divisionName) || 0) + 1);
      return divisionMap;
    }, new Map());

  let items = Array.from(groupedDivisions.entries())
    .map(([name, count]) => ({
      count,
      name,
    }))
    .sort((leftItem, rightItem) => rightItem.count - leftItem.count || leftItem.name.localeCompare(rightItem.name));

  if (items.length > 6) {
    const retainedItems = items.slice(0, 5);
    const remainingCount = items.slice(5).reduce((sum, item) => sum + item.count, 0);

    items = retainedItems.concat({
      count: remainingCount,
      name: 'Others',
    });
  }

  return items.map((item, index) => ({
    ...item,
    color: ADMIN_BAR_COLORS[index % ADMIN_BAR_COLORS.length],
  }));
}

function buildPayrollTrend(payrollHistory = []) {
  const currentYear = new Date().getFullYear();
  const baseMonths = Array.from({ length: 12 }, (_, index) => {
    const monthDate = new Date(currentYear, index, 1);

    return {
      amount: 0,
      label: shortMonthFormatter.format(monthDate),
      month: index + 1,
      year: currentYear,
    };
  });

  payrollHistory.forEach((item) => {
    const year = Number(item?.period?.year || 0);
    const month = Number(item?.period?.month || 0);

    if (year !== currentYear || month < 1 || month > 12) {
      return;
    }

    baseMonths[month - 1].amount += Number(item?.grand_totals?.net_pay || 0);
  });

  return baseMonths;
}

function buildActivityTitle(item) {
  const descriptionParts = normalizeBulletSeparators(item?.description)
    .split(MIDDLE_DOT)
    .map((part) => part.trim())
    .filter(Boolean);

  if (descriptionParts.length > 0 && item?.title) {
    return `${descriptionParts[0]} - ${item.title}`;
  }

  return item?.title || 'Recent activity';
}

function buildActivityDescription(item) {
  const descriptionParts = normalizeBulletSeparators(item?.description)
    .split(MIDDLE_DOT)
    .map((part) => part.trim())
    .filter(Boolean);

  if (descriptionParts.length > 1) {
    return descriptionParts.slice(1).join(' | ');
  }

  return normalizeBulletSeparators(item?.description) || 'System activity recorded.';
}

function formatTimestamp(value) {
  const parsedValue = parseDateValue(value);

  if (!parsedValue) {
    return 'Recently';
  }

  return timestampFormatter.format(parsedValue);
}

function formatAwardDate(value) {
  const parsedValue = parseDateValue(value);

  if (!parsedValue) {
    return 'Recently';
  }

  return shortDateFormatter.format(parsedValue);
}

function getEmployeeName(award = {}) {
  return award.employee_name || award.employee?.full_name || 'Employee';
}

function getEmployeeDivision(award = {}) {
  return award.employee?.division || award.employee_division || 'Unassigned Division';
}

function getAwardTitle(award = {}) {
  return award.reward_title || award.reward_name || award.reward_type || 'Recognition Award';
}

function getEmployeeInitials(name = '') {
  const nameParts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (nameParts.length === 0) {
    return 'NA';
  }

  return nameParts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function buildRecentAwards(recentAwards = []) {
  return (Array.isArray(recentAwards) ? recentAwards : [])
    .slice()
    .sort((leftAward, rightAward) => {
      const leftDate =
        parseDateValue(leftAward?.award_date) || parseDateValue(leftAward?.created_at);
      const rightDate =
        parseDateValue(rightAward?.award_date) || parseDateValue(rightAward?.created_at);

      return (rightDate?.getTime() || 0) - (leftDate?.getTime() || 0);
    })
    .slice(0, 5);
}

function DashboardAnalyticsTooltip({
  active,
  label,
  payload = [],
  valueFormatter = formatNumber,
}) {
  if (!active || payload.length === 0) {
    return null;
  }

  return (
    <div className="dashboard-admin-tooltip">
      <strong>{String(label || '')}</strong>
      {payload.map((entry) => (
        <p key={`${entry.dataKey}-${entry.name}`}>
          <span
            className="dashboard-admin-tooltip-swatch"
            style={{ backgroundColor: entry.color || entry.fill || '#4f7ff0' }}
          />
          {entry.name}: {valueFormatter(entry.value)}
        </p>
      ))}
    </div>
  );
}

function DashboardAnalyticsCard({
  actionLabel = '',
  children,
  className = '',
  onAction,
  subtitle,
  title,
}) {
  return (
    <article className={`dashboard-admin-card ${className}`.trim()}>
      <header className="dashboard-admin-card-header">
        <div>
          <h3>{title}</h3>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actionLabel && typeof onAction === 'function' ? (
          <button className="dashboard-admin-card-action" onClick={onAction} type="button">
            <span>{actionLabel}</span>
          </button>
        ) : null}
      </header>

      <div className="dashboard-admin-card-body">{children}</div>
    </article>
  );
}

function DashboardAnalyticsEmptyState({ message }) {
  return <div className="dashboard-admin-empty-state">{message}</div>;
}

function RecentActivityItem({ item }) {
  return (
    <article
      className={`dashboard-admin-activity-row ${
        ACTIVITY_TONE_CLASS_NAMES[item?.tone] || ACTIVITY_TONE_CLASS_NAMES.neutral
      }`}
    >
      <span className="dashboard-admin-activity-dot" />
      <div className="dashboard-admin-activity-copy">
        <div className="dashboard-admin-activity-head">
          <strong>{buildActivityTitle(item)}</strong>
          <time>{formatTimestamp(item?.timestamp)}</time>
        </div>
        <p>{buildActivityDescription(item)}</p>
      </div>
    </article>
  );
}

function RecentAwardItem({ item }) {
  const employeeName = getEmployeeName(item);
  const employeeDivision = getEmployeeDivision(item);
  const awardTitle = getAwardTitle(item);

  return (
    <article className="dashboard-admin-award-row">
      <div className="dashboard-admin-award-profile">
        <span className="dashboard-admin-award-avatar">{getEmployeeInitials(employeeName)}</span>
        <div className="dashboard-admin-award-copy">
          <strong>{employeeName}</strong>
          <p>{employeeDivision}</p>
        </div>
      </div>

      <div className="dashboard-admin-award-meta">
        <span className="dashboard-admin-award-badge" title={awardTitle}>
          {awardTitle}
        </span>
        <time>{formatAwardDate(item?.award_date || item?.created_at)}</time>
      </div>
    </article>
  );
}

export default function AdminAnalyticsGrid({
  activityFeed = [],
  moduleBreakdown = [],
  onNavigate,
  sourceData = null,
  warningMessages = [],
}) {
  const analytics = useMemo(
    () => ({
      divisionBreakdown: buildDivisionBreakdown(sourceData?.employees || []),
      payrollTrend: buildPayrollTrend(sourceData?.payrollHistory || []),
      recentAwards: buildRecentAwards(sourceData?.recentAwards || []),
      requestTypeBreakdown: buildRequestTypeBreakdown(moduleBreakdown),
    }),
    [moduleBreakdown, sourceData],
  );

  const hasDivisionData = analytics.divisionBreakdown.length > 0;
  const hasPayrollData = analytics.payrollTrend.some((item) => item.amount > 0);
  const hasRecentAwards = analytics.recentAwards.length > 0;
  const hasActivityData = Array.isArray(activityFeed) && activityFeed.length > 0;
  const hasRequestTypeData = analytics.requestTypeBreakdown.some((item) => item.count > 0);

  return (
    <>
      {warningMessages.length > 0 ? (
        <div className="dashboard-admin-inline-message">
          {warningMessages.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      ) : null}

      <section className="dashboard-admin-analytics-grid">
        <DashboardAnalyticsCard
          subtitle="Request distribution for leave, compensatory, pass slip, and travel order."
          title="Request Type Distribution"
        >
          {hasRequestTypeData ? (
            <div className="dashboard-admin-pie-layout">
              <div className="dashboard-admin-chart-wrap dashboard-admin-chart-wrap-pie">
                <div className="dashboard-admin-chart-canvas">
                  <ResponsiveContainer
                    debounce={300}
                    height="100%"
                    minHeight={DASHBOARD_PIE_CHART_HEIGHT}
                    minWidth={0}
                    width="100%"
                  >
                    <PieChart>
                      <Tooltip
                        content={(
                          <DashboardAnalyticsTooltip
                            valueFormatter={(value) =>
                              `${formatNumber(value)} request${Number(value) === 1 ? '' : 's'}`
                            }
                          />
                        )}
                      />
                      <Pie
                        cx="50%"
                        cy="50%"
                        data={analytics.requestTypeBreakdown.filter((item) => item.count > 0)}
                        dataKey="count"
                        innerRadius={56}
                        nameKey="label"
                        outerRadius={94}
                        paddingAngle={3}
                      >
                        {analytics.requestTypeBreakdown
                          .filter((item) => item.count > 0)
                          .map((item) => (
                            <Cell fill={item.color} key={item.key} />
                          ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="dashboard-admin-pie-legend">
                {analytics.requestTypeBreakdown.map((item) => (
                  <div className="dashboard-admin-pie-legend-item" key={item.key}>
                    <span
                      className="dashboard-admin-pie-legend-swatch"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label}</span>
                    <strong>{formatNumber(item.count)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <DashboardAnalyticsEmptyState message="No leave, compensatory, pass slip, or travel order requests are available yet." />
          )}
        </DashboardAnalyticsCard>

        <DashboardAnalyticsCard title="Employees per Division">
          {hasDivisionData ? (
            <div className="dashboard-admin-division-pie-layout">
              <div className="dashboard-admin-division-pie-legend">
                {analytics.divisionBreakdown.map((item) => (
                  <div className="dashboard-admin-division-pie-legend-item" key={item.name}>
                    <span
                      className="dashboard-admin-division-pie-legend-swatch"
                      style={{ backgroundColor: item.color }}
                    />
                    <span title={item.name}>{item.name}</span>
                  </div>
                ))}
              </div>

              <div className="dashboard-admin-chart-wrap dashboard-admin-chart-wrap-division-pie">
                <div className="dashboard-admin-chart-canvas">
                  <ResponsiveContainer
                    debounce={300}
                    height="100%"
                    minHeight={DASHBOARD_PIE_CHART_HEIGHT}
                    minWidth={0}
                    width="100%"
                  >
                    <PieChart>
                      <Tooltip
                        content={(
                          <DashboardAnalyticsTooltip
                            valueFormatter={(value) =>
                              `${formatNumber(value)} active employee${Number(value) === 1 ? '' : 's'}`
                            }
                          />
                        )}
                      />
                      <Pie
                        cx="50%"
                        cy="50%"
                        data={analytics.divisionBreakdown}
                        dataKey="count"
                        innerRadius={0}
                        nameKey="name"
                        outerRadius={88}
                        paddingAngle={2}
                        stroke="#ffffff"
                        strokeWidth={2}
                      >
                        {analytics.divisionBreakdown.map((item) => (
                          <Cell fill={item.color} key={item.name} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            <DashboardAnalyticsEmptyState message="No division distribution is available yet." />
          )}
        </DashboardAnalyticsCard>

        <DashboardAnalyticsCard
          subtitle="Processed payroll expense trend for all months this year."
          title="Payroll Expense Trend"
        >
          {hasPayrollData ? (
            <>
              <div className="dashboard-admin-chart-legend">
                <span className="dashboard-admin-legend-swatch is-payroll" />
                <span>Processed Payroll Expense</span>
              </div>

              <div className="dashboard-admin-chart-wrap">
                <div className="dashboard-admin-chart-canvas">
                  <ResponsiveContainer
                    debounce={300}
                    height="100%"
                    minHeight={DASHBOARD_CHART_HEIGHT}
                    minWidth={0}
                    width="100%"
                  >
                    <AreaChart
                      data={analytics.payrollTrend}
                      margin={{ bottom: 8, left: 2, right: 12, top: 8 }}
                    >
                      <defs>
                        <linearGradient id="dashboard-admin-payroll-fill" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#b046d9" stopOpacity="0.26" />
                          <stop offset="100%" stopColor="#b046d9" stopOpacity="0.04" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(148, 163, 184, 0.22)" strokeDasharray="4 4" />
                      <XAxis
                        axisLine={false}
                        dataKey="label"
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickLine={false}
                      />
                      <YAxis
                        axisLine={false}
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickFormatter={formatCurrencyAxis}
                        tickLine={false}
                        width={74}
                      />
                      <Tooltip
                        content={<DashboardAnalyticsTooltip valueFormatter={formatCurrency} />}
                      />
                      <Area
                        activeDot={{
                          fill: '#b046d9',
                          r: 5,
                          stroke: '#ffffff',
                          strokeWidth: 2,
                        }}
                        dataKey="amount"
                        fill="url(#dashboard-admin-payroll-fill)"
                        name="Processed Payroll Expense"
                        stroke="#b046d9"
                        strokeWidth={3}
                        type="monotone"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <DashboardAnalyticsEmptyState message="No processed payroll history is available for this year yet." />
          )}
        </DashboardAnalyticsCard>

        <DashboardAnalyticsCard
          actionLabel="View All"
          onAction={() => onNavigate?.('/dashboard/rewards-recognition/feed')}
          subtitle="Latest recognized employees published from the rewards and recognition module."
          title="Recent Awards"
        >
          {hasRecentAwards ? (
            <div className="dashboard-admin-award-list">
              {analytics.recentAwards.map((item) => (
                <RecentAwardItem item={item} key={item.id} />
              ))}
            </div>
          ) : (
            <DashboardAnalyticsEmptyState message="Published employee awards will appear here once recognitions are issued." />
          )}
        </DashboardAnalyticsCard>

        <DashboardAnalyticsCard
          className="is-wide"
          subtitle="Attendance, leave, payroll, travel order, and pass slip transactions."
          title="Recent Activity"
        >
          {hasActivityData ? (
            <div className="dashboard-admin-activity-list">
              {activityFeed.slice(0, 8).map((item) => (
                <RecentActivityItem item={item} key={item.id} />
              ))}
            </div>
          ) : (
            <DashboardAnalyticsEmptyState message="Activity will appear here as transactions are recorded." />
          )}
        </DashboardAnalyticsCard>
      </section>
    </>
  );
}
