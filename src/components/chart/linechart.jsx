import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function truncateLabel(value) {
  const label = String(value ?? '');

  if (label.length <= 12) {
    return label;
  }

  return `${label.slice(0, 12)}...`;
}

export default function LineChartPanel({
  className = '',
  data = [],
  emptyMessage = 'No chart data available yet.',
  footer = null,
  height = 300,
  lines = [],
  subtitle = '',
  title = '',
  valueFormatter = formatNumber,
  xKey = 'name',
  yAxisFormatter = formatNumber,
}) {
  const hasData = Array.isArray(data) && data.length > 0 && Array.isArray(lines) && lines.length > 0;
  const chartMinHeight = typeof height === 'number' ? height : 260;

  return (
    <article className={`dashboard-card report-chart-card ${className}`.trim()}>
      <div className="report-chart-header">
        <div>
          <h3 className="report-chart-title">{title}</h3>
        </div>
        {subtitle ? <p className="report-chart-subtitle">{subtitle}</p> : null}
      </div>

      <div className="report-chart-body" style={{ height }}>
        {hasData ? (
          <div className="report-chart-canvas">
            <ResponsiveContainer
              debounce={120}
              height="100%"
              minHeight={chartMinHeight}
              minWidth={0}
              width="100%"
            >
              <RechartsLineChart data={data} margin={{ bottom: 4, left: 0, right: 12, top: 8 }}>
                <CartesianGrid stroke="rgba(111, 120, 144, 0.18)" strokeDasharray="4 4" />
                <XAxis
                  axisLine={false}
                  dataKey={xKey}
                  tickFormatter={truncateLabel}
                  tickLine={false}
                />
                <YAxis axisLine={false} tickFormatter={yAxisFormatter} tickLine={false} />
                <Tooltip
                  formatter={(value, name) => [valueFormatter(value), name]}
                  labelFormatter={(value) => String(value ?? '')}
                />
                <Legend />
                {lines.map((line) => (
                  <Line
                    activeDot={{ r: 5 }}
                    dataKey={line.dataKey}
                    dot={false}
                    key={line.dataKey}
                    name={line.name ?? line.dataKey}
                    stroke={line.color}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={line.strokeWidth ?? 3}
                    type={line.type ?? 'monotone'}
                  />
                ))}
              </RechartsLineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="report-chart-empty">{emptyMessage}</div>
        )}
      </div>

      {footer ? <div className="report-chart-footer">{footer}</div> : null}
    </article>
  );
}
