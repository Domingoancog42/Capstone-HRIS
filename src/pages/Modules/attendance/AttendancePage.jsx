import React, { useEffect, useRef, useState } from 'react';
import { Download, Search, Upload } from 'lucide-react';
import Swal from 'sweetalert2';
import useAutoRefresh from '../../../hooks/useAutoRefresh';
import { api } from '../../../services/api';

async function fetchAttendanceFromApi(options = {}) {
  const response = await api.get('/attendance.php', {
    params: options.selfService
      ? {
        self: true,
      }
      : undefined,
  });
  return Array.isArray(response.data?.attendance) ? response.data.attendance : [];
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function formatAttendanceDate(value) {
  if (!value) {
    return 'Not set';
  }

  const parsedDate = new Date(`${value}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
  }).format(parsedDate);
}

function formatAttendanceTime(value) {
  if (!value) {
    return 'Not recorded';
  }

  const normalizedValue = value.length === 5 ? `${value}:00` : value;
  const parsedTime = new Date(`1970-01-01T${normalizedValue}`);

  if (Number.isNaN(parsedTime.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsedTime);
}

function getAttendanceStatusTone(status) {
  const normalizedStatus = status.trim().toLowerCase();

  if (!normalizedStatus || normalizedStatus === 'present') {
    return 'tone-positive';
  }

  if (normalizedStatus.includes('late') || normalizedStatus.includes('undertime')) {
    return 'tone-warning';
  }

  if (normalizedStatus.includes('absent')) {
    return 'tone-danger';
  }

  return 'tone-neutral';
}

function getBiometricFlag(record, field) {
  return record?.[field] === 1 || record?.[field] === '1' || record?.[field] === true;
}

function formatBiometricLog(record, field, fallbackTimeField, actualTimeField) {
  if (!getBiometricFlag(record, field)) {
    return 'Not logged';
  }

  if (actualTimeField && record?.[actualTimeField]) {
    return formatAttendanceTime(record[actualTimeField]);
  }

  if (fallbackTimeField && record?.[fallbackTimeField]) {
    return formatAttendanceTime(record[fallbackTimeField]);
  }

  return 'Logged';
}

function hasMissingBiometricTimeOut(record) {
  return (
    (getBiometricFlag(record, 'time_in_1') && !getBiometricFlag(record, 'time_out_1')) ||
    (getBiometricFlag(record, 'time_in_2') && !getBiometricFlag(record, 'time_out_2'))
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatImportStatusLabel(status, action) {
  if (status === 'valid' && action) {
    return `valid (${action})`;
  }

  return status || 'unknown';
}

function formatImportLogValue(row, flagKey, valueKey) {
  const value = row?.[valueKey] || row?.[flagKey];
  return value === undefined || value === null || value === '' ? '-' : value;
}

function buildImportResultsHtml(payload, fallbackMessage, options = {}) {
  const rowResults = Array.isArray(payload?.row_results) ? payload.row_results : [];
  const visibleRows = rowResults.slice(0, 20);
  const hiddenRowCount = Math.max(rowResults.length - visibleRows.length, 0);
  const errors = Array.isArray(payload?.errors) ? payload.errors : [];
  const isPreview = options.isPreview === true;
  const summaryItems = [
    ['Ready to import', Number(payload?.imported ?? 0) + Number(payload?.updated ?? 0)],
    [isPreview ? 'New records' : 'Imported', payload?.imported ?? 0],
    [isPreview ? 'Existing records' : 'Updated', payload?.updated ?? 0],
    ['Skipped', payload?.skipped ?? 0],
    ['Errors', payload?.error_count ?? errors.length],
  ];

  const summaryHtml = summaryItems
    .map(
      ([label, value]) => `
        <div style="border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;text-align:left;">
          <div style="font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748b;">${escapeHtml(label)}</div>
          <div style="font-size:20px;font-weight:800;color:#1e293b;">${escapeHtml(value)}</div>
        </div>
      `,
    )
    .join('');

  const rowsHtml = visibleRows
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.row)}</td>
          <td>${escapeHtml(row.employee_number || '-')}</td>
          <td>${escapeHtml(row.date || '-')}</td>
          <td>${escapeHtml(formatImportLogValue(row, 'time_in_1', 'time_in_1_value'))}</td>
          <td>${escapeHtml(formatImportLogValue(row, 'time_out_1', 'time_out_1_value'))}</td>
          <td>${escapeHtml(formatImportLogValue(row, 'time_in_2', 'time_in_2_value'))}</td>
          <td>${escapeHtml(formatImportLogValue(row, 'time_out_2', 'time_out_2_value'))}</td>
          <td><strong>${escapeHtml(formatImportStatusLabel(row.status, row.action))}</strong><br /><span style="color:#64748b;">${escapeHtml(row.message)}</span></td>
        </tr>
      `,
    )
    .join('');

  const tableHtml = rowResults.length
    ? `
      <div style="max-height:320px;overflow:auto;border:1px solid #e5e7eb;border-radius:8px;">
        <table style="border-collapse:collapse;width:100%;font-size:12px;text-align:left;">
          <thead>
            <tr style="background:#f8fafc;color:#475569;">
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">Row</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">Employee</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">Date</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">In 1</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">Out 1</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">In 2</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">Out 2</th>
              <th style="padding:8px;border-bottom:1px solid #e5e7eb;">Result</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      ${hiddenRowCount > 0
      ? `<p style="margin:10px 0 0;color:#64748b;font-size:12px;">Showing first 20 rows. ${hiddenRowCount} more row result${hiddenRowCount === 1 ? '' : 's'} returned.</p>`
      : ''
    }
    `
    : `<p style="margin:0;color:#475569;">${escapeHtml(fallbackMessage || payload?.message || 'No row results were returned.')}</p>`;

  const errorsHtml = errors.length
    ? `
      <div style="margin-top:12px;text-align:left;">
        <strong style="display:block;margin-bottom:6px;color:#b91c1c;">Validation errors</strong>
        <ul style="margin:0;padding-left:18px;color:#b91c1c;font-size:12px;">
          ${errors.slice(0, 8).map((error) => `<li>${escapeHtml(error)}</li>`).join('')}
        </ul>
      </div>
    `
    : '';

  return `
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:14px;">
      ${summaryHtml}
    </div>
    ${tableHtml}
    ${errorsHtml}
  `;
}

export default function AttendancePage({ user }) {
  const [attendance, setAttendance] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageError, setPageError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef(null);
  const isSelfServiceView = user?.role && user.role !== 'Admin';

  useEffect(() => {
    let isMounted = true;

    const loadAttendance = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextAttendance = await fetchAttendanceFromApi({
          selfService: isSelfServiceView,
        });

        if (isMounted) {
          setAttendance(nextAttendance);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load attendance records right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAttendance();

    return () => {
      isMounted = false;
    };
  }, [isSelfServiceView]);

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => { void reloadAttendance(); },
    { enabled: true },
  );

  const reloadAttendance = async () => {
    const nextAttendance = await fetchAttendanceFromApi({
      selfService: isSelfServiceView,
    });
    setAttendance(nextAttendance);
  };

  const downloadTemplate = () => {
    const downloadLink = document.createElement('a');
    downloadLink.href = templateHref;
    downloadLink.download = 'biometric-attendance-template.csv';
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
  };

  const submitAttendanceFile = async (file, action) => {
    const formData = new FormData();
    formData.append('action', action);
    formData.append('file', file);

    return api.post('/attendance.php', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  };

  const importAttendanceFile = async (file) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      await Swal.fire({
        confirmButtonText: 'OK',
        icon: 'error',
        title: 'Invalid file',
        text: 'Please choose a .csv file.',
      });

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      return;
    }

    setIsImporting(true);
    setPageError('');

    try {
      const validationResponse = await submitAttendanceFile(file, 'validate');
      const confirmation = await Swal.fire({
        cancelButtonText: 'Cancel',
        confirmButtonText: 'Import records',
        html: buildImportResultsHtml(
          validationResponse.data,
          'CSV passed validation and is ready to import.',
          { isPreview: true },
        ),
        icon: 'question',
        showCancelButton: true,
        title: 'Confirm biometric import',
        width: 820,
      });

      if (!confirmation.isConfirmed) {
        return;
      }

      const response = await submitAttendanceFile(file, 'import');

      if (Array.isArray(response.data?.attendance)) {
        setAttendance(response.data.attendance);
      } else {
        await reloadAttendance();
      }

      await Swal.fire({
        confirmButtonText: 'OK',
        html: buildImportResultsHtml(response.data, response.data?.message),
        icon: 'success',
        title: 'Import complete',
        width: 820,
      });
    } catch (error) {
      const responseData = error.response?.data;
      const hasRowResults = Array.isArray(responseData?.row_results);

      await Swal.fire({
        confirmButtonText: 'OK',
        html: hasRowResults
          ? buildImportResultsHtml(
            responseData,
            getRequestErrorMessage(error, 'Unable to import attendance records right now.'),
            { isPreview: true },
          )
          : undefined,
        icon: 'error',
        text: hasRowResults
          ? undefined
          : getRequestErrorMessage(error, 'Unable to import attendance records right now.'),
        title: hasRowResults ? 'Validation failed' : 'Import failed',
        width: hasRowResults ? 820 : undefined,
      });
    } finally {
      setIsImporting(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = async (event) => {
    const nextFile = event.target.files?.[0] ?? null;

    if (!nextFile) {
      return;
    }

    await importAttendanceFile(nextFile);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const filteredAttendance = attendance.filter((record) => {
    const searchValue = searchTerm.trim().toLowerCase();

    if (!searchValue) {
      return true;
    }

    return [
      record.employee_id,
      record.employee_number,
      record.full_name,
      record.division,
      record.designation,
      record.attendance_date,
      record.status,
      record.remarks,
    ]
      .join(' ')
      .toLowerCase()
      .includes(searchValue);
  });

  const presentCount = attendance.filter(
    (record) => (record.status || '').trim().toLowerCase() === 'present',
  ).length;
  const absentCount = attendance.filter(
    (record) => (record.status || '').trim().toLowerCase() === 'absent',
  ).length;
  const incompleteCount = attendance.filter(
    (record) =>
      (record.status || '').trim().toLowerCase() === 'incomplete' ||
      hasMissingBiometricTimeOut(record),
  ).length;
  const templateHref = `${process.env.PUBLIC_URL}/templates/attendance-import-template.csv`;

  return (
    <section className="attendance-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Attendance</p>
          <h2>{isSelfServiceView ? 'DTR' : 'Attendance records'}</h2>
        </div>
        {isSelfServiceView ? (
          <p className="dashboard-section-copy">
            Review your daily time record entries, attendance status, and recorded time
            in/out history.
          </p>
        ) : null}
      </div>

      <div className="attendance-summary-grid">
        <article className="dashboard-card attendance-summary-card">
          <p className="dashboard-card-label">Total Records</p>
          <h2>{attendance.length}</h2>
        </article>

        <article className="dashboard-card attendance-summary-card">
          <p className="dashboard-card-label">Present</p>
          <h2>{presentCount}</h2>
        </article>

        <article className="dashboard-card attendance-summary-card">
          <p className="dashboard-card-label">Absent</p>
          <h2>{absentCount}</h2>
        </article>

        <article className="dashboard-card attendance-summary-card">
          <p className="dashboard-card-label">Missing Time Out</p>
          <h2>{incompleteCount}</h2>
        </article>
      </div>

      <div className="attendance-toolbar">
        <div className="user-management-search">
          <Search size={16} strokeWidth={2.2} />
          <input
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={
              isSelfServiceView
                ? 'Search your DTR records...'
                : 'Search attendance records...'
            }
            type="text"
            value={searchTerm}
          />
        </div>

        {!isSelfServiceView ? (
          <div className="attendance-toolbar-actions">
            <input
              accept=".csv,text/csv"
              className="attendance-file-input"
              id="attendance-import-file"
              onChange={handleFileChange}
              ref={fileInputRef}
              type="file"
            />

            <button
              className="attendance-action-button"
              onClick={downloadTemplate}
              type="button"
            >
              <Download size={16} strokeWidth={2.2} />
              <span>Download Template</span>
            </button>

            <button
              className="user-management-add"
              disabled={isImporting}
              onClick={handleImportClick}
              type="button"
            >
              <Upload size={16} strokeWidth={2.2} />
              <span>{isImporting ? 'Processing...' : 'Import Biometric'}</span>
            </button>
          </div>
        ) : null}
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="attendance-table-card">
        <div className="attendance-table-scroll">
          <div className="attendance-table">
            <div className="attendance-row attendance-row-head">
              <span>#</span>
              <span>Name</span>
              <span>Date</span>
              <span>Time In 1</span>
              <span>Time Out 1</span>
              <span>Time In 2</span>
              <span>Time Out 2</span>
              <span>Status</span>
            </div>

            {isLoading ? (
              <div className="user-management-empty">Loading attendance records...</div>
            ) : filteredAttendance.length === 0 ? (
              <div className="user-management-empty">
                {searchTerm.trim()
                  ? `No ${isSelfServiceView ? 'DTR' : 'attendance'} records matched your search.`
                  : isSelfServiceView
                    ? 'No DTR records are available yet.'
                    : 'No attendance records imported yet.'}
              </div>
            ) : (
              filteredAttendance.map((record, index) => (
                <div className="attendance-row" key={record.id}>
                  <span>{index + 1}</span>
                  <span>
                    <strong>{record.full_name}</strong>
                    <small>{record.division || record.designation || 'Employee record'}</small>
                  </span>
                  <span>{formatAttendanceDate(record.attendance_date)}</span>
                  <span>
                    <span
                      className={`attendance-log-pill ${getBiometricFlag(record, 'time_in_1') ? 'tone-positive' : 'tone-neutral'
                        }`}
                    >
                      {formatBiometricLog(record, 'time_in_1', 'time_in', 'time_in_1_value')}
                    </span>
                  </span>
                  <span>
                    <span
                      className={`attendance-log-pill ${getBiometricFlag(record, 'time_out_1') ? 'tone-positive' : 'tone-neutral'
                        }`}
                    >
                      {formatBiometricLog(record, 'time_out_1', 'time_out', 'time_out_1_value')}
                    </span>
                  </span>
                  <span>
                    <span
                      className={`attendance-log-pill ${getBiometricFlag(record, 'time_in_2') ? 'tone-positive' : 'tone-neutral'
                        }`}
                    >
                      {formatBiometricLog(record, 'time_in_2', '', 'time_in_2_value')}
                    </span>
                  </span>
                  <span>
                    <span
                      className={`attendance-log-pill ${getBiometricFlag(record, 'time_out_2') ? 'tone-positive' : 'tone-neutral'
                        }`}
                    >
                      {formatBiometricLog(record, 'time_out_2', '', 'time_out_2_value')}
                    </span>
                  </span>
                  <span>
                    <span
                      className={`attendance-status-pill ${getAttendanceStatusTone(record.status || '')}`}
                    >
                      {record.status || 'Present'}
                    </span>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </section>
  );
}
