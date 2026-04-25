import React from 'react';
import { Cell, Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip } from 'recharts';

const DEFAULT_COLORS = ['#c66b2f', '#2f7d6a', '#4b6cb7', '#c44f7f', '#8a6bd1', '#d7a646'];

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

export default function PieChartPanel({
  className = '',
  colors = DEFAULT_COLORS,
  data = [],
  dataKey = 'value',
  emptyMessage = 'No chart data available yet.',
  footer = null,
  height = 300,
  nameKey = 'name',
  subtitle = '',
  title = '',
  valueFormatter = formatNumber,
}) {
  const hasData = Array.isArray(data) && data.length > 0;
  const chartMinHeight = typeof height === 'number' ? height : 260;

  return (
    <article className={`dashboard-card report-chart-card ${className}`.trim()}>
      <div className="report-chart-header">
        <div>
          <h3 className="report-chart-title">{title}</h3>
        </div>
        {subtitle ? <p className="report-chart-subtitle">{subtitle}</p> : null}
      </div>

      <div className="report-chart-body report-chart-body-pie" style={{ height }}>
        {hasData ? (
          <>
            <div className="report-chart-canvas report-chart-canvas-pie">
              <ResponsiveContainer
                debounce={120}
                height="100%"
                minHeight={chartMinHeight}
                minWidth={0}
                width="100%"
              >
                <RechartsPieChart>
                  <Tooltip
                    formatter={(value, name) => [valueFormatter(value), name]}
                    labelFormatter={(value) => String(value ?? '')}
                  />
                  <Pie
                    cx="50%"
                    cy="50%"
                    data={data}
                    dataKey={dataKey}
                    innerRadius={64}
                    nameKey={nameKey}
                    outerRadius={100}
                    paddingAngle={3}
                  >
                    {data.map((entry, index) => (
                      <Cell
                        fill={colors[index % colors.length]}
                        key={`${entry[nameKey] ?? 'slice'}-${index}`}
                      />
                    ))}
                  </Pie>
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>

            <div className="report-pie-legend">
              {data.map((entry, index) => (
                <div className="report-pie-legend-item" key={`${entry[nameKey] ?? 'legend'}-${index}`}>
                  <span
                    className="report-pie-legend-swatch"
                    style={{ backgroundColor: colors[index % colors.length] }}
                  />
                  <span>{entry[nameKey]}</span>
                  <strong>{valueFormatter(entry[dataKey])}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="report-chart-empty">{emptyMessage}</div>
        )}
      </div>

      {footer ? <div className="report-chart-footer">{footer}</div> : null}
    </article>
  );
}
