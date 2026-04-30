import React, { useEffect, useMemo, useState } from 'react';
import { fetchRewardCreditsLedger } from '../../../services/rewardService';

const ALL_PERIODS_VALUE = 'all';
const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  maximumFractionDigits: 0,
  style: 'currency',
});

function buildAvatarLabel(name) {
  return String(name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function formatCount(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function toCreditTone(creditType) {
  const normalizedType = String(creditType || '').trim().toLowerCase();

  if (normalizedType.includes('bonus')) {
    return 'bonus';
  }

  if (normalizedType.includes('performance')) {
    return 'performance';
  }

  if (normalizedType.includes('incentive')) {
    return 'incentive';
  }

  if (normalizedType.includes('milestone')) {
    return 'milestone';
  }

  return 'recognition';
}

export default function RewardCredits() {
  const [creditEntries, setCreditEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(ALL_PERIODS_VALUE);

  useEffect(() => {
    let isMounted = true;

    const loadCreditLedger = async () => {
      setIsLoading(true);

      try {
        const nextCreditEntries = await fetchRewardCreditsLedger();

        if (isMounted) {
          setCreditEntries(nextCreditEntries);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadCreditLedger();

    return () => {
      isMounted = false;
    };
  }, []);

  const periodOptions = useMemo(() => {
    const uniquePeriods = Array.from(
      new Set(creditEntries.map((entry) => entry.period_key).filter(Boolean)),
    ).sort((leftPeriod, rightPeriod) => rightPeriod.localeCompare(leftPeriod));

    return [
      { label: 'All Periods', value: ALL_PERIODS_VALUE },
      ...uniquePeriods.map((periodKey) => ({
        label: creditEntries.find((entry) => entry.period_key === periodKey)?.period_label || periodKey,
        value: periodKey,
      })),
    ];
  }, [creditEntries]);

  useEffect(() => {
    if (
      selectedPeriod !== ALL_PERIODS_VALUE &&
      !periodOptions.some((option) => option.value === selectedPeriod)
    ) {
      setSelectedPeriod(ALL_PERIODS_VALUE);
    }
  }, [periodOptions, selectedPeriod]);

  const filteredEntries = useMemo(() => {
    if (selectedPeriod === ALL_PERIODS_VALUE) {
      return creditEntries;
    }

    return creditEntries.filter((entry) => entry.period_key === selectedPeriod);
  }, [creditEntries, selectedPeriod]);

  const ledgerSummary = useMemo(
    () => ({
      awardCount: filteredEntries.length,
      employeeCount: new Set(
        filteredEntries.map((entry) => `${entry.employee_id || entry.employee_name}::${entry.employee_name}`),
      ).size,
      totalCredits: filteredEntries.reduce(
        (runningTotal, entry) => runningTotal + Number(entry.credit_amount || 0),
        0,
      ),
    }),
    [filteredEntries],
  );

  const employeeSummaries = useMemo(() => {
    const summaryMap = filteredEntries.reduce((employeeMap, entry) => {
      const employeeKey = String(entry.employee_id || entry.employee_name || entry.id);

      if (!employeeMap.has(employeeKey)) {
        employeeMap.set(employeeKey, {
          award_count: 0,
          breakdown: new Map(),
          employee_division: entry.employee_division || 'Unassigned Division',
          employee_key: employeeKey,
          employee_name: entry.employee_name || 'Employee',
          total_amount: 0,
        });
      }

      const currentSummary = employeeMap.get(employeeKey);
      const creditTypeLabel = entry.credit_type || 'Recognition';

      currentSummary.award_count += 1;
      currentSummary.total_amount += Number(entry.credit_amount || 0);
      currentSummary.breakdown.set(
        creditTypeLabel,
        (currentSummary.breakdown.get(creditTypeLabel) || 0) + Number(entry.credit_amount || 0),
      );

      return employeeMap;
    }, new Map());

    return Array.from(summaryMap.values())
      .map((summary) => ({
        ...summary,
        breakdown: Array.from(summary.breakdown.entries())
          .map(([label, amount]) => ({
            amount,
            label,
          }))
          .sort((leftItem, rightItem) => rightItem.amount - leftItem.amount),
      }))
      .sort((leftSummary, rightSummary) => {
        if (rightSummary.total_amount !== leftSummary.total_amount) {
          return rightSummary.total_amount - leftSummary.total_amount;
        }

        if (rightSummary.award_count !== leftSummary.award_count) {
          return rightSummary.award_count - leftSummary.award_count;
        }

        return leftSummary.employee_name.localeCompare(rightSummary.employee_name, 'en');
      });
  }, [filteredEntries]);

  return (
    <section className="rewards-form-shell reward-credits-page">
      <div className="dashboard-section-header reward-type-page-header">
        <div>
          <p className="dashboard-section-kicker">Rewards</p>
          <h2>Reward Credits</h2>
          <p className="reward-type-page-meta">
            Track earned reward credits by employee, period, and recognition type.
          </p>
        </div>
      </div>

      <section className="dashboard-card reward-credits-toolbar">
        <label className="reward-credits-period-field" htmlFor="reward-credits-period">
          <span>Period:</span>
          <select
            id="reward-credits-period"
            onChange={(event) => setSelectedPeriod(event.target.value)}
            value={selectedPeriod}
          >
            {periodOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="reward-credits-toolbar-stats">
          <div className="reward-credits-toolbar-stat">
            <span>Total</span>
            <strong>{currencyFormatter.format(ledgerSummary.totalCredits)}</strong>
          </div>

          <div className="reward-credits-toolbar-stat">
            <span>Awards</span>
            <strong>{formatCount(ledgerSummary.awardCount)}</strong>
          </div>

          <div className="reward-credits-toolbar-stat">
            <span>Employees</span>
            <strong>{formatCount(ledgerSummary.employeeCount)}</strong>
          </div>
        </div>
      </section>

      {isLoading ? (
        <article className="rewards-feed-empty reward-credits-empty-state">
          <h3>Loading reward credits...</h3>
          <p>Fetching employee credit totals and ledger records.</p>
        </article>
      ) : creditEntries.length === 0 ? (
        <article className="rewards-feed-empty reward-credits-empty-state">
          <h3>No reward credits yet</h3>
          <p>Published rewards will appear here once recognition entries have been submitted.</p>
        </article>
      ) : (
        <>
          {filteredEntries.length === 0 ? (
            <article className="rewards-feed-empty reward-credits-empty-state">
              <h3>No credits found for this period</h3>
              <p>Try another period filter to view reward credit activity.</p>
            </article>
          ) : (
            <>
              <section className="reward-credits-summary-grid">
                {employeeSummaries.map((employeeSummary) => (
                  <article
                    className="dashboard-card reward-credits-employee-card"
                    key={employeeSummary.employee_key}
                  >
                    <div className="reward-credits-employee-head">
                      <div className="reward-credits-employee-profile">
                        <span className="reward-credits-avatar">
                          {buildAvatarLabel(employeeSummary.employee_name)}
                        </span>

                        <div>
                          <strong>{employeeSummary.employee_name}</strong>
                          <span>{employeeSummary.employee_division}</span>
                        </div>
                      </div>

                      <strong className="reward-credits-total">
                        {currencyFormatter.format(employeeSummary.total_amount)}
                      </strong>
                    </div>

                    <p className="reward-credits-award-count">
                      {employeeSummary.award_count} awards
                    </p>

                    <div className="reward-credits-breakdown">
                      {employeeSummary.breakdown.map((breakdownItem) => (
                        <div className="reward-credits-breakdown-row" key={breakdownItem.label}>
                          <span>{breakdownItem.label}</span>
                          <strong>{currencyFormatter.format(breakdownItem.amount)}</strong>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </section>

              <section className="dashboard-card reward-credits-ledger-card">
                <div className="rewards-card-head reward-credits-ledger-head">
                  <div className="reward-credits-ledger-title">
                    <strong>Credit Ledger</strong>
                  </div>

                  <span className="reward-credits-ledger-meta">
                    {formatCount(filteredEntries.length)} entries
                  </span>
                </div>

                <div className="reward-credits-ledger-table-wrap">
                  <table className="reward-credits-ledger-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Award</th>
                        <th>Type</th>
                        <th>Period</th>
                        <th>Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredEntries.map((entry) => (
                        <tr key={entry.id}>
                          <td>
                            <div className="reward-credits-ledger-employee">
                              <strong>{entry.employee_name}</strong>
                              <span>{entry.employee_division}</span>
                            </div>
                          </td>
                          <td className="reward-credits-ledger-award">{entry.reward_name}</td>
                          <td>
                            <span
                              className={`reward-credits-type-pill is-${toCreditTone(entry.credit_type)}`}
                            >
                              {entry.credit_type}
                            </span>
                          </td>
                          <td>{entry.period_label}</td>
                          <td className="reward-credits-amount-cell">
                            {currencyFormatter.format(entry.credit_amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </section>
  );
}
