import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { fetchMyServiceRecord } from '../../services/serviceRecordService';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const TABLE_COLUMNS = [
  { key: 'dateFrom', label: 'From' },
  { key: 'dateTo', label: 'To' },
  { key: 'designation', label: 'Designation' },
  { key: 'status', label: 'Status' },
  { key: 'salary', label: 'Salary', isNumeric: true },
  { key: 'salaryType', label: 'Salary Type' },
  { key: 'leaveWithoutPay', label: 'Leave Without Pay' },
  { key: 'separationCause', label: 'Separation Cause' },
];

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

function createEmptyEmployeeMeta() {
  return {
    division: '',
    employeeId: '',
    fullName: '',
    hasEmployeeRecord: false,
  };
}

function formatDisplayDate(value, options = {}) {
  const { allowPresent = false } = options;

  if (!value) {
    return allowPresent ? 'Present' : 'N/A';
  }

  const normalizedDate = new Date(`${value}T00:00:00`);

  if (Number.isNaN(normalizedDate.getTime())) {
    return value;
  }

  return normalizedDate.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatSalary(value) {
  if (value === null || value === undefined || value === '') {
    return 'N/A';
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return 'N/A';
  }

  return `P${currencyFormatter.format(numericValue)}`;
}

function formatTableCell(record, columnKey) {
  switch (columnKey) {
    case 'dateFrom':
      return formatDisplayDate(record.dateFrom);
    case 'dateTo':
      return formatDisplayDate(record.dateTo, { allowPresent: true });
    case 'leaveWithoutPay':
      return record.leaveWithoutPay ? 'Yes' : 'No';
    case 'salary':
      return formatSalary(record.salary);
    default: {
      const value = String(record[columnKey] ?? '').trim();
      return value || 'N/A';
    }
  }
}

function getRecordSearchText(record) {
  return [
    formatTableCell(record, 'dateFrom'),
    formatTableCell(record, 'dateTo'),
    formatTableCell(record, 'designation'),
    formatTableCell(record, 'status'),
    formatTableCell(record, 'salary'),
    formatTableCell(record, 'salaryType'),
    formatTableCell(record, 'leaveWithoutPay'),
    formatTableCell(record, 'separationCause'),
  ].join(' ').toLowerCase();
}

function getSortValue(record, columnKey) {
  switch (columnKey) {
    case 'dateFrom':
      return Date.parse(`${record.dateFrom || '1900-01-01'}T00:00:00`) || 0;
    case 'dateTo':
      return Date.parse(`${record.dateTo || '9999-12-31'}T00:00:00`) || 0;
    case 'leaveWithoutPay':
      return record.leaveWithoutPay ? 1 : 0;
    case 'salary':
      return Number(record.salary) || 0;
    default:
      return String(record[columnKey] ?? '').trim().toLowerCase();
  }
}

function compareSortValues(leftValue, rightValue) {
  if (typeof leftValue === 'number' && typeof rightValue === 'number') {
    return leftValue - rightValue;
  }

  return String(leftValue).localeCompare(String(rightValue));
}

export default function ServiceRecordPage({ user }) {
  const [employeeMeta, setEmployeeMeta] = useState(createEmptyEmployeeMeta);
  const [records, setRecords] = useState([]);
  const [source, setSource] = useState('empty');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState('dateFrom');
  const [sortDirection, setSortDirection] = useState('desc');
  const deferredSearchTerm = useDeferredValue(searchTerm);

  useEffect(() => {
    let isMounted = true;

    const loadServiceRecord = async () => {
      setIsLoading(true);
      setLoadError('');

      try {
        const response = await fetchMyServiceRecord();

        if (!isMounted) {
          return;
        }

        setEmployeeMeta({
          ...createEmptyEmployeeMeta(),
          ...(response.employee || {}),
        });
        setRecords(Array.isArray(response.records) ? response.records : []);
        setSource(response.source || 'empty');
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error.response?.data?.message || 'Unable to load your service record right now.',
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadServiceRecord();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [deferredSearchTerm, pageSize, sortDirection, sortKey]);

  const filteredAndSortedRecords = useMemo(() => {
    const normalizedSearchTerm = deferredSearchTerm.trim().toLowerCase();
    const filteredRecords = normalizedSearchTerm
      ? records.filter((record) => getRecordSearchText(record).includes(normalizedSearchTerm))
      : records;

    return [...filteredRecords].sort((leftRecord, rightRecord) => {
      const leftValue = getSortValue(leftRecord, sortKey);
      const rightValue = getSortValue(rightRecord, sortKey);
      const comparisonResult = compareSortValues(leftValue, rightValue);

      return sortDirection === 'asc' ? comparisonResult : comparisonResult * -1;
    });
  }, [deferredSearchTerm, records, sortDirection, sortKey]);

  const totalEntries = filteredAndSortedRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedRecords.slice(startIndex, startIndex + pageSize);
  }, [currentPage, filteredAndSortedRecords, pageSize]);

  const showingFrom = totalEntries === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const showingTo = totalEntries === 0 ? 0 : Math.min(currentPage * pageSize, totalEntries);

  const handleSort = (nextSortKey) => {
    if (sortKey === nextSortKey) {
      setSortDirection((currentDirection) => (currentDirection === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setSortKey(nextSortKey);
    setSortDirection(nextSortKey === 'dateFrom' ? 'desc' : 'asc');
  };

  const renderSortIcon = (columnKey) => {
    if (sortKey !== columnKey) {
      return <ArrowUpDown size={14} strokeWidth={1.9} />;
    }

    return sortDirection === 'asc'
      ? <ArrowUp size={14} strokeWidth={1.9} />
      : <ArrowDown size={14} strokeWidth={1.9} />;
  };

  if (isLoading) {
    return (
      <section className="service-record-page">
        <div className="profile-state-card">
          <strong>Loading your service record</strong>
          <p>Preparing your employment history and service details.</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="service-record-page">
        <div className="profile-state-card is-error">
          <strong>Service record unavailable</strong>
          <p>{loadError}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="service-record-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Service Record</p>
          <h2>Employment service history</h2>
          <p className="service-record-page-copy">
            {employeeMeta.fullName || user?.username || 'Employee'}
            {employeeMeta.employeeId ? ` | ${employeeMeta.employeeId}` : ''}
            {employeeMeta.division ? ` | ${employeeMeta.division}` : ''}
          </p>
        </div>
      </div>

      {!employeeMeta.hasEmployeeRecord ? (
        <div className="profile-state-card">
          <strong>No employee record linked</strong>
          <p>This account is not linked to an employee record yet, so no service history can be shown.</p>
        </div>
      ) : (
        <section className="service-record-table-card">
          {source === 'profile-fallback' ? (
            <div className="service-record-note">
              No saved service-history rows were found yet. The table below is showing your current employee profile details.
            </div>
          ) : null}

          <div className="service-record-toolbar">
            <label className="service-record-toolbar-group" htmlFor="service-record-page-size">
              <span>Show</span>
              <select
                className="service-record-entries-select"
                id="service-record-page-size"
                onChange={(event) => setPageSize(Number(event.target.value))}
                value={pageSize}
              >
                {PAGE_SIZE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </label>

            <label className="service-record-search" htmlFor="service-record-search">
              <span>Search:</span>
              <div className="service-record-search-field">
                <Search size={16} strokeWidth={2} />
                <input
                  id="service-record-search"
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search service records"
                  type="search"
                  value={searchTerm}
                />
              </div>
            </label>
          </div>

          <div className="service-record-table-shell">
            <table className="service-record-table">
              <thead>
                <tr>
                  {TABLE_COLUMNS.map((column) => (
                    <th
                      aria-sort={
                        sortKey === column.key
                          ? (sortDirection === 'asc' ? 'ascending' : 'descending')
                          : 'none'
                      }
                      key={column.key}
                      scope="col"
                    >
                      <button
                        className="service-record-sort-button"
                        onClick={() => handleSort(column.key)}
                        type="button"
                      >
                        <span>{column.label}</span>
                        {renderSortIcon(column.key)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedRecords.length > 0 ? (
                  paginatedRecords.map((record, index) => (
                    <tr key={`${record.dateFrom || 'row'}-${record.designation || 'designation'}-${index}`}>
                      {TABLE_COLUMNS.map((column) => (
                        <td
                          className={column.isNumeric ? 'is-number' : ''}
                          key={`${column.key}-${index}`}
                        >
                          {formatTableCell(record, column.key)}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="service-record-table-empty" colSpan={TABLE_COLUMNS.length}>
                      No matching service records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="service-record-footer">
            <span>
              Showing {showingFrom} to {showingTo} of {totalEntries} entries
            </span>

            <div className="service-record-pagination">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                type="button"
              >
                Previous
              </button>
              <span>
                Page {totalEntries === 0 ? 0 : currentPage} of {totalEntries === 0 ? 0 : totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages || totalEntries === 0}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}
    </section>
  );
}
