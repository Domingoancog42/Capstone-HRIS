import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Calendar, Search } from 'lucide-react';
import { api } from '../../../services/api';

const LEAVE_TYPE_FILTERS = ['All', 'Vacation Leave', 'Sick Leave', 'Special Leave', 'Others'];

function formatDate(value) {
  if (!value) {
    return '—';
  }

  const parsedValue = new Date(`${value}T12:00:00`);

  if (Number.isNaN(parsedValue.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
  }).format(parsedValue);
}

function getStatusClassName(statusLabel) {
  switch (statusLabel) {
    case 'Approved':
    case 'On Leave':
      return 'loan-status-pill tone-active';
    case 'Pending':
    case 'Awaiting Regional Director Approval':
      return 'loan-status-pill tone-completed';
    case 'Rejected':
    case 'Cancelled':
      return 'loan-status-pill tone-cancelled';
    default:
      return 'loan-status-pill';
  }
}

function BalanceCard({ credits, icon, label, sublabel, tone }) {
  const toneClass =
    tone === 'low'
      ? 'leave-bal-card--low'
      : tone === 'warn'
        ? 'leave-bal-card--warn'
        : '';

  return (
    <article className={`dashboard-card payroll-summary-card leave-bal-card ${toneClass}`}>
      <div className="leave-bal-card-icon">{icon}</div>
      <p className="dashboard-card-label">{label}</p>
      <h2>{credits}</h2>
      {sublabel ? <small className="leave-bal-sublabel">{sublabel}</small> : null}
    </article>
  );
}

export default function MyLeaveBalance({ user }) {
  const [balances, setBalances] = useState([]);
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [historyFilter, setHistoryFilter] = useState('All');
  const [historySearch, setHistorySearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!user?.email) {
        setPageError('Unable to identify your account. Please log in again.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/leave-balance.php', {
          params: { employee_email: user.email },
        });

        if (!isMounted) {
          return;
        }

        setBalances(
          Array.isArray(response.data?.balances) ? response.data.balances : [],
        );
        setLeaveHistory(
          Array.isArray(response.data?.leave_history)
            ? response.data.leave_history
            : [],
        );
      } catch (error) {
        if (isMounted) {
          setPageError(
            error.response?.data?.message ||
              'Unable to load your leave balance right now.',
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [user?.email]);

  const vacationBalance = balances.find((b) => b.leave_type === 'Vacation Leave');
  const sickBalance = balances.find((b) => b.leave_type === 'Sick Leave');
  const specialBalance = balances.find((b) => b.leave_type === 'Special Leave');
  const otherBalance = balances.find((b) => b.leave_type === 'Others');

  const getRemaining = (balance) => {
    if (!balance) {
      return '0.00';
    }

    return (
      Number(balance.total_credits) - Number(balance.used_credits)
    ).toFixed(2);
  };

  const getTone = (balance) => {
    if (!balance) {
      return 'low';
    }

    const remaining =
      Number(balance.total_credits) - Number(balance.used_credits);

    if (remaining <= 0) {
      return 'low';
    }

    if (remaining <= 3) {
      return 'warn';
    }

    return '';
  };

  const filteredHistory = useMemo(() => {
    const normalizedSearch = historySearch.trim().toLowerCase();

    return leaveHistory.filter((row) => {
      if (historyFilter !== 'All' && row.leave_type !== historyFilter) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return [row.leave_type, row.reason, row.status_label]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [leaveHistory, historyFilter, historySearch]);

  if (isLoading) {
    return (
      <section className="loan-page">
        <div className="dashboard-section-header">
          <div>
            <p className="dashboard-section-kicker">Leave Management</p>
            <h2>My Leave Balance</h2>
          </div>
        </div>
        <p style={{ padding: '2rem', opacity: 0.6 }}>Loading your leave balance...</p>
      </section>
    );
  }

  return (
    <section className="loan-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Leave Management</p>
          <h2>My Leave Balance</h2>
        </div>
      </div>

      {pageError ? (
        <p className="auth-error user-management-message">{pageError}</p>
      ) : null}

      {/* ── Balance Cards ── */}
      <div className="payroll-summary-grid leave-bal-grid">
        <BalanceCard
          credits={getRemaining(vacationBalance)}
          icon={<Calendar size={22} strokeWidth={1.8} />}
          label="Vacation Leave"
          sublabel={
            vacationBalance
              ? `${Number(vacationBalance.total_credits).toFixed(2)} total · ${Number(vacationBalance.used_credits).toFixed(2)} used`
              : 'No balance set'
          }
          tone={getTone(vacationBalance)}
        />

        <BalanceCard
          credits={getRemaining(sickBalance)}
          icon={<BookOpen size={22} strokeWidth={1.8} />}
          label="Sick Leave"
          sublabel={
            sickBalance
              ? `${Number(sickBalance.total_credits).toFixed(2)} total · ${Number(sickBalance.used_credits).toFixed(2)} used`
              : 'No balance set'
          }
          tone={getTone(sickBalance)}
        />

        <BalanceCard
          credits={getRemaining(specialBalance)}
          icon={<BookOpen size={22} strokeWidth={1.8} />}
          label="Special Leave"
          sublabel={
            specialBalance
              ? `${Number(specialBalance.total_credits).toFixed(2)} total · ${Number(specialBalance.used_credits).toFixed(2)} used`
              : 'No balance set'
          }
          tone={getTone(specialBalance)}
        />

        <BalanceCard
          credits={getRemaining(otherBalance)}
          icon={<BookOpen size={22} strokeWidth={1.8} />}
          label="Others"
          sublabel={
            otherBalance
              ? `${Number(otherBalance.total_credits).toFixed(2)} total · ${Number(otherBalance.used_credits).toFixed(2)} used`
              : 'No balance set'
          }
          tone={getTone(otherBalance)}
        />
      </div>

      {/* ── Balance Detail Table ── */}
      {balances.length > 0 ? (
        <section className="payroll-table-card" style={{ marginBottom: '1.5rem' }}>
          <div className="payroll-control-copy" style={{ padding: '1.25rem 1.5rem 0.5rem' }}>
            <h3>Balance Summary</h3>
          </div>

          <div className="loan-table-scroll">
            <table className="loan-table">
              <thead>
                <tr>
                  <th>Leave Type</th>
                  <th>Total Credits</th>
                  <th>Used Credits</th>
                  <th>Remaining</th>
                </tr>
              </thead>

              <tbody>
                {balances.map((balance) => {
                  const remaining = (
                    Number(balance.total_credits) -
                    Number(balance.used_credits)
                  ).toFixed(2);
                  const remainingNum = Number(remaining);

                  return (
                    <tr key={balance.id}>
                      <td>
                        <strong>{balance.leave_type}</strong>
                      </td>
                      <td className="payroll-number-cell">
                        {Number(balance.total_credits).toFixed(2)}
                      </td>
                      <td className="payroll-number-cell">
                        {Number(balance.used_credits).toFixed(2)}
                      </td>
                      <td>
                        <span
                          className={
                            remainingNum <= 0
                              ? 'loan-status-pill tone-cancelled'
                              : remainingNum <= 3
                                ? 'loan-status-pill tone-completed'
                                : 'loan-status-pill tone-active'
                          }
                        >
                          {remaining}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* ── Leave History ── */}
      <section className="payroll-control-card">
        <div className="payroll-control-copy">
          <h3>Leave History</h3>
        </div>

        <div className="loan-toolbar">
          <label className="user-management-search loan-search">
            <Search size={16} strokeWidth={2.2} />
            <input
              onChange={(event) => setHistorySearch(event.target.value)}
              placeholder="Search by leave type, reason, or status"
              type="search"
              value={historySearch}
            />
          </label>

          <label
            className="payroll-filter-field loan-filter-field"
            htmlFor="my-lb-history-filter"
          >
            <span>Leave Type</span>
            <select
              id="my-lb-history-filter"
              onChange={(event) => setHistoryFilter(event.target.value)}
              value={historyFilter}
            >
              {LEAVE_TYPE_FILTERS.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="payroll-table-card">
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Leave Type</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Filed On</th>
              </tr>
            </thead>

            <tbody>
              {filteredHistory.length === 0 ? (
                <tr>
                  <td className="payroll-empty-state" colSpan={8}>
                    {leaveHistory.length === 0
                      ? 'You have not filed any leave requests yet.'
                      : 'No leave requests matched the current filters.'}
                  </td>
                </tr>
              ) : (
                filteredHistory.map((row) => (
                  <tr key={row.leave_id}>
                    <td>LR-{String(row.leave_id).padStart(3, '0')}</td>
                    <td>{row.leave_type}</td>
                    <td>{formatDate(row.start_date)}</td>
                    <td>{formatDate(row.end_date)}</td>
                    <td className="payroll-number-cell">{row.requested_days}</td>
                    <td>{row.reason || '—'}</td>
                    <td>
                      <span className={getStatusClassName(row.status_label)}>
                        {row.status_label}
                      </span>
                    </td>
                    <td>{formatDate(row.created_at?.split(' ')[0])}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
