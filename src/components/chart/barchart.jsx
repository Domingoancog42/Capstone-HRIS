import React from 'react';
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function getTooltipEntryColor(entry) {
  return entry?.payload?.color || entry?.fill || entry?.color || '#2f7d6a';
}

function truncateLabel(value) {
  const label = String(value ?? '');

  if (label.length <= 16) {
    return label;
  }

  return `${label.slice(0, 16)}...`;
}

function CustomBarTooltip({ active, label, payload = [], valueFormatter }) {
  if (!active || payload.length === 0) {
    return null;
  }

  const labelColor = getTooltipEntryColor(payload[0]);

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #d9e1ee',
        boxShadow: '0 12px 24px rgba(35, 50, 74, 0.12)',
        padding: '10px 12px',
      }}
    >
      <p
        style={{
          color: labelColor,
          fontSize: '14px',
          fontWeight: 600,
          margin: '0 0 6px',
        }}
      >
        {String(label ?? '')}
      </p>

      {payload.map((entry) => (
        <p
          key={`${entry.dataKey}-${entry.name}`}
          style={{
            color: getTooltipEntryColor(entry),
            fontSize: '14px',
            margin: 0,
          }}
        >
          {entry.name}: {valueFormatter(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function BarChartPanel({
  bars = [],
  categoryAxisFormatter = truncateLabel,
  categoryAxisWidth = 120,
  className = '',
  data = [],
  emptyMessage = 'No chart data available yet.',
  footer = null,
  height = 300,
  layout = 'horizontal',
  subtitle = '',
  title = '',
  valueFormatter = formatNumber,
  xKey = 'name',
  yAxisFormatter = formatNumber,
}) {
  const hasData = Array.isArray(data) && data.length > 0 && Array.isArray(bars) && bars.length > 0;
  const isVertical = layout === 'vertical';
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
              <RechartsBarChart
                data={data}
                layout={isVertical ? 'vertical' : 'horizontal'}
                margin={{ bottom: 4, left: isVertical ? 16 : 0, right: 8, top: 8 }}
              >
                <CartesianGrid stroke="rgba(111, 120, 144, 0.18)" strokeDasharray="4 4" />
                {isVertical ? (
                  <>
                    <XAxis
                      axisLine={false}
                      tickFormatter={yAxisFormatter}
                      tickLine={false}
                      type="number"
                    />
                    <YAxis
                      axisLine={false}
                      dataKey={xKey}
                      tickFormatter={categoryAxisFormatter}
                      tickLine={false}
                      type="category"
                      width={categoryAxisWidth}
                    />
                  </>
                ) : (
                  <>
                    <XAxis
                      axisLine={false}
                      dataKey={xKey}
                      tickFormatter={categoryAxisFormatter}
                      tickLine={false}
                    />
                    <YAxis axisLine={false} tickFormatter={yAxisFormatter} tickLine={false} />
                  </>
                )}
                <Tooltip
                  content={
                    <CustomBarTooltip
                      valueFormatter={valueFormatter}
                    />
                  }
                  cursor={false}
                  formatter={(value, name) => [valueFormatter(value), name]}
                  labelFormatter={(value) => String(value ?? '')}
                />
                {bars.length > 1 ? <Legend /> : null}
                {bars.map((bar) => {
                  const colorKey = bar.colorKey ?? 'color';
                  const usePointColors =
                    bar.usePointColors
                    || data.some((item) => item?.[colorKey])
                    || Array.isArray(bar.colors);

                  return (
                    <Bar
                      activeBar={{
                        fillOpacity: 0.9,
                        stroke: 'rgba(36, 52, 77, 0.18)',
                        strokeWidth: 1,
                      }}
                      barSize={bar.barSize ?? 24}
                      dataKey={bar.dataKey}
                      fill={bar.color}
                      key={bar.dataKey}
                      name={bar.name ?? bar.dataKey}
                      radius={isVertical ? [0, 10, 10, 0] : [10, 10, 0, 0]}
                    >
                      {usePointColors
                        ? data.map((entry, index) => (
                            <Cell
                              fill={
                                entry?.[colorKey]
                                || bar.colors?.[index % bar.colors.length]
                                || bar.color
                              }
                              key={`${bar.dataKey}-${entry?.[xKey] ?? index}`}
                            />
                          ))
                        : null}
                    </Bar>
                  );
                })}
              </RechartsBarChart>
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
