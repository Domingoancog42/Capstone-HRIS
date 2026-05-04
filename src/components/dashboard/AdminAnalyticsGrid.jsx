import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
const PERFORMANCE_EXAMPLE_RATINGS = [
  { ipcr: 4.08, opcr: 4.01 },
  { ipcr: 4.14, opcr: 4.06 },
  { ipcr: 4.2, opcr: 4.11 },
  { ipcr: 4.28, opcr: 4.16 },
  { ipcr: 4.31, opcr: 4.23 },
  { ipcr: 4.36, opcr: 4.29 },
  { ipcr: 4.42, opcr: 4.34 },
  { ipcr: 4.48, opcr: 4.39 },
  { ipcr: 4.54, opcr: 4.45 },
  { ipcr: 4.6, opcr: 4.51 },
  { ipcr: 4.66, opcr: 4.57 },
  { ipcr: 4.72, opcr: 4.63 },
];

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

function formatRating(value) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return '0.00';
  }

  return numericValue.toFixed(2);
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

function getPerformanceRecordDate(record = {}) {
  return (
    parseDateValue(record.approved_at) ||
    parseDateValue(record.reviewed_at) ||
    parseDateValue(record.submitted_at) ||
    parseDateValue(record.updated_at) ||
    parseDateValue(record.created_at)
  );
}

function getPerformanceRecordRating(record = {}) {
  const rating = Number(record?.metrics?.final_average_rating);
  return Number.isFinite(rating) && rating > 0 ? rating : null;
}

function normalizePerformanceRecords(records = [], type = 'IPCR') {
  return (Array.isArray(records) ? records : [])
    .map((record) => ({
      date: getPerformanceRecordDate(record),
      id: record?.id,
      ownerName:
        record?.owner?.full_name ||
        record?.owner?.name ||
        record?.employee_name ||
        record?.office_name ||
        type,
      rating: getPerformanceRecordRating(record),
      status: record?.status_label || record?.status || '',
      type,
    }))
    .filter((record) => record.rating !== null);
}

function averageRating(records = []) {
  if (records.length === 0) {
    return 0;
  }

  return records.reduce((sum, record) => sum + record.rating, 0) / records.length;
}

function averageNumericRatings(values = []) {
  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((sum, value) => sum + Number(value || 0), 0);

  return Number(formatRating(total / values.length));
}

function buildPerformanceTrend(ipcrRecords = [], opcrRecords = []) {
  const currentYear = new Date().getFullYear();
  const baseMonths = Array.from({ length: 12 }, (_, index) => {
    const monthDate = new Date(currentYear, index, 1);

    return {
      ipcr: null,
      label: shortMonthFormatter.format(monthDate),
      month: index + 1,
      opcr: null,
      performance: null,
      year: currentYear,
    };
  });
  const monthBuckets = baseMonths.map(() => ({
    ipcr: [],
    opcr: [],
  }));

  ipcrRecords.forEach((record) => {
    const date = record.date;

    if (!date || date.getFullYear() !== currentYear) {
      return;
    }

    monthBuckets[date.getMonth()].ipcr.push(record.rating);
  });

  opcrRecords.forEach((record) => {
    const date = record.date;

    if (!date || date.getFullYear() !== currentYear) {
      return;
    }

    monthBuckets[date.getMonth()].opcr.push(record.rating);
  });

  return baseMonths.map((monthItem, index) => {
    const ipcrValues = monthBuckets[index].ipcr;
    const opcrValues = monthBuckets[index].opcr;
    const allValues = [...ipcrValues, ...opcrValues];

    return {
      ...monthItem,
      ipcr: averageNumericRatings(ipcrValues),
      opcr: averageNumericRatings(opcrValues),
      performance: averageNumericRatings(allValues),
    };
  });
}

function buildPerformanceExampleTrend() {
  const currentYear = new Date().getFullYear();

  return PERFORMANCE_EXAMPLE_RATINGS.map((item, index) => {
    const monthDate = new Date(currentYear, index, 1);
    const ipcr = Number(formatRating(item.ipcr));
    const opcr = Number(formatRating(item.opcr));

    return {
      ipcr,
      label: shortMonthFormatter.format(monthDate),
      month: index + 1,
      opcr,
      performance: averageNumericRatings([ipcr, opcr]),
      year: currentYear,
    };
  });
}

function buildPerformanceAnalytics(ipcrRecords = [], opcrRecords = []) {
  const ratedIpcrRecords = normalizePerformanceRecords(ipcrRecords, 'IPCR');
  const ratedOpcrRecords = normalizePerformanceRecords(opcrRecords, 'OPCR');
  const combinedRecords = [...ratedIpcrRecords, ...ratedOpcrRecords];

  if (combinedRecords.length === 0) {
    const exampleTrend = buildPerformanceExampleTrend();
    const exampleIpcrRatings = exampleTrend.map((item) => item.ipcr);
    const exampleOpcrRatings = exampleTrend.map((item) => item.opcr);
    const exampleRatings = [...exampleIpcrRatings, ...exampleOpcrRatings];
    const latestExample = exampleTrend[exampleTrend.length - 1] || null;

    return {
      combinedAverage: averageNumericRatings(exampleRatings) || 0,
      ipcrAverage: averageNumericRatings(exampleIpcrRatings) || 0,
      ipcrCount: exampleIpcrRatings.length,
      isExample: true,
      latestRecord: latestExample
        ? {
            ownerName: 'December sample trend',
            rating: latestExample.performance,
            type: 'Sample',
          }
        : null,
      opcrAverage: averageNumericRatings(exampleOpcrRatings) || 0,
      opcrCount: exampleOpcrRatings.length,
      ratedCount: exampleTrend.length,
      trend: exampleTrend,
    };
  }

  const latestRecord = combinedRecords
    .slice()
    .sort((leftRecord, rightRecord) => {
      const leftTime = leftRecord.date?.getTime() || 0;
      const rightTime = rightRecord.date?.getTime() || 0;
      return rightTime - leftTime;
    })[0] || null;

  return {
    combinedAverage: averageRating(combinedRecords),
    ipcrAverage: averageRating(ratedIpcrRecords),
    ipcrCount: ratedIpcrRecords.length,
    isExample: false,
    latestRecord,
    opcrAverage: averageRating(ratedOpcrRecords),
    opcrCount: ratedOpcrRecords.length,
    ratedCount: combinedRecords.length,
    trend: buildPerformanceTrend(ratedIpcrRecords, ratedOpcrRecords),
  };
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

function PerformanceMetricTile({ label, value, meta }) {
  return (
    <article className="dashboard-admin-performance-tile">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{meta}</p>
    </article>
  );
}

export default function AdminAnalyticsGrid({
  activityFeed = [],
  awardsActionPath = '/dashboard/rewards-recognition/feed',
  moduleBreakdown = [],
  onNavigate,
  sourceData = null,
  visibleCards = ['performance', 'request-type', 'division', 'payroll', 'awards', 'activity'],
  warningMessages = [],
}) {
  const visibleCardSet = useMemo(() => new Set(visibleCards), [visibleCards]);
  const analytics = useMemo(
    () => ({
      divisionBreakdown: buildDivisionBreakdown(sourceData?.employees || []),
      payrollTrend: buildPayrollTrend(sourceData?.payrollHistory || []),
      performance: buildPerformanceAnalytics(
        sourceData?.ipcrRecords || [],
        sourceData?.opcrRecords || [],
      ),
      recentAwards: buildRecentAwards(sourceData?.recentAwards || []),
      requestTypeBreakdown: buildRequestTypeBreakdown(moduleBreakdown),
    }),
    [moduleBreakdown, sourceData],
  );

  const hasDivisionData = analytics.divisionBreakdown.length > 0;
  const hasPayrollData = analytics.payrollTrend.some((item) => item.amount > 0);
  const hasPerformanceData = analytics.performance.ratedCount > 0;
  const hasRecentAwards = analytics.recentAwards.length > 0;
  const hasActivityData = Array.isArray(activityFeed) && activityFeed.length > 0;
  const hasRequestTypeData = analytics.requestTypeBreakdown.some((item) => item.count > 0);
  const isPerformanceExample = Boolean(analytics.performance.isExample);
  const performanceSubtitle = isPerformanceExample
    ? 'Example January-to-December KPI trend shown until saved IPCR and OPCR final average ratings are available.'
    : 'KPI and monthly trend derived from saved IPCR and OPCR final average ratings.';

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
        {visibleCardSet.has('performance') ? (
          <DashboardAnalyticsCard
            className="is-wide dashboard-admin-performance-card"
            subtitle={performanceSubtitle}
            title="Performance Rating Analytics"
          >
          {hasPerformanceData ? (
            <>
              {isPerformanceExample ? (
                <p className="dashboard-admin-sample-note">
                  Sample Jan-Dec ratings are displayed for preview only. Saved IPCR and OPCR ratings replace this trend automatically.
                </p>
              ) : null}

              <div className="dashboard-admin-performance-summary">
                <PerformanceMetricTile
                  label="Overall KPI"
                  meta={
                    isPerformanceExample
                      ? `${formatNumber(analytics.performance.ratedCount)} monthly examples`
                      : `${formatNumber(analytics.performance.ratedCount)} rated record${analytics.performance.ratedCount === 1 ? '' : 's'}`
                  }
                  value={formatRating(analytics.performance.combinedAverage)}
                />
                <PerformanceMetricTile
                  label="IPCR Average"
                  meta={
                    isPerformanceExample
                      ? `${formatNumber(analytics.performance.ipcrCount)} IPCR monthly examples`
                      : `${formatNumber(analytics.performance.ipcrCount)} IPCR record${analytics.performance.ipcrCount === 1 ? '' : 's'}`
                  }
                  value={formatRating(analytics.performance.ipcrAverage)}
                />
                <PerformanceMetricTile
                  label="OPCR Average"
                  meta={
                    isPerformanceExample
                      ? `${formatNumber(analytics.performance.opcrCount)} OPCR monthly examples`
                      : `${formatNumber(analytics.performance.opcrCount)} OPCR record${analytics.performance.opcrCount === 1 ? '' : 's'}`
                  }
                  value={formatRating(analytics.performance.opcrAverage)}
                />
                <PerformanceMetricTile
                  label="Latest Rating"
                  meta={
                    isPerformanceExample
                      ? 'December sample trend'
                      : analytics.performance.latestRecord
                      ? `${analytics.performance.latestRecord.type} - ${analytics.performance.latestRecord.ownerName}`
                      : 'No latest rating'
                  }
                  value={formatRating(analytics.performance.latestRecord?.rating)}
                />
              </div>

              <div className="dashboard-admin-chart-legend">
                <span className="dashboard-admin-legend-swatch is-performance" />
                <span>Overall Performance Trend</span>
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
                    <LineChart
                      data={analytics.performance.trend}
                      margin={{ bottom: 8, left: 2, right: 12, top: 8 }}
                    >
                      <CartesianGrid stroke="rgba(148, 163, 184, 0.22)" strokeDasharray="4 4" />
                      <XAxis
                        axisLine={false}
                        dataKey="label"
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals
                        axisLine={false}
                        domain={[0, 5]}
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickFormatter={formatRating}
                        tickLine={false}
                        width={42}
                      />
                      <Tooltip
                        content={<DashboardAnalyticsTooltip valueFormatter={formatRating} />}
                      />
                      <Line
                        activeDot={{ r: 5, stroke: '#ffffff', strokeWidth: 2 }}
                        connectNulls
                        dataKey="performance"
                        dot={{ r: 3 }}
                        name="Overall"
                        stroke="#2563eb"
                        strokeWidth={3}
                        type="monotone"
                      />
                      <Line
                        connectNulls
                        dataKey="ipcr"
                        dot={{ r: 2 }}
                        name="IPCR"
                        stroke="#16a34a"
                        strokeWidth={2}
                        type="monotone"
                      />
                      <Line
                        connectNulls
                        dataKey="opcr"
                        dot={{ r: 2 }}
                        name="OPCR"
                        stroke="#f97316"
                        strokeWidth={2}
                        type="monotone"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <DashboardAnalyticsEmptyState message="No rated IPCR or OPCR records are available yet." />
          )}
          </DashboardAnalyticsCard>
        ) : null}

        {visibleCardSet.has('request-type') ? (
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
        ) : null}

        {visibleCardSet.has('division') ? (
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
        ) : null}

        {visibleCardSet.has('payroll') ? (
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
                    <LineChart
                      data={analytics.payrollTrend}
                      margin={{ bottom: 8, left: 2, right: 12, top: 8 }}
                    >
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
                      <Line
                        activeDot={{
                          fill: '#b046d9',
                          r: 5,
                          stroke: '#ffffff',
                          strokeWidth: 2,
                        }}
                        connectNulls
                        dataKey="amount"
                        dot={{ r: 3 }}
                        name="Processed Payroll Expense"
                        stroke="#b046d9"
                        strokeWidth={3}
                        type="monotone"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          ) : (
            <DashboardAnalyticsEmptyState message="No processed payroll history is available for this year yet." />
          )}
          </DashboardAnalyticsCard>
        ) : null}

        {visibleCardSet.has('awards') ? (
          <DashboardAnalyticsCard
            actionLabel={awardsActionPath ? 'View All' : ''}
            onAction={awardsActionPath ? () => onNavigate?.(awardsActionPath) : undefined}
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
        ) : null}

        {visibleCardSet.has('activity') ? (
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
        ) : null}
      </section>
    </>
  );
}
