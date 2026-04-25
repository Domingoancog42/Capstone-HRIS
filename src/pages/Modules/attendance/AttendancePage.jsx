import React, { useEffect, useRef, useState } from 'react';
import { Search, Upload } from 'lucide-react';
import Swal from 'sweetalert2';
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

  const reloadAttendance = async () => {
    const nextAttendance = await fetchAttendanceFromApi({
      selfService: isSelfServiceView,
    });
    setAttendance(nextAttendance);
  };

  const downloadTemplate = () => {
    const downloadLink = document.createElement('a');
    downloadLink.href = templateHref;
    downloadLink.download = 'attendance-import-template.csv';
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
  };

  const importAttendanceFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    setIsImporting(true);
    setPageError('');

    try {
      const response = await api.post('/attendance.php', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      await reloadAttendance();
      await Swal.fire({
        confirmButtonText: 'OK',
        icon: 'success',
        title: 'Attendance added',
        text:
          response.data?.message || 'Attendance records imported successfully.',
      });
    } catch (error) {
      const responseErrors = error.response?.data?.errors;
      const details =
        Array.isArray(responseErrors) && responseErrors.length > 0
          ? ` ${responseErrors.slice(0, 3).join(' ')}`
          : '';

      await Swal.fire({
        confirmButtonText: 'OK',
        icon: 'error',
        title: 'Import failed',
        text: `${getRequestErrorMessage(
          error,
          'Unable to import attendance records right now.',
        )}${details}`,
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

  const handleAddAttendance = async () => {
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonText: 'Import CSV',
      denyButtonText: 'Download template',
      icon: 'question',
      showCancelButton: true,
      showDenyButton: true,
      text: 'Choose how you want to add attendance records.',
      title: 'Add Attendance',
    });

    if (result.isConfirmed) {
      fileInputRef.current?.click();
      return;
    }

    if (result.isDenied) {
      downloadTemplate();
    }
  };

  const filteredAttendance = attendance.filter((record) => {
    const searchValue = searchTerm.trim().toLowerCase();

    if (!searchValue) {
      return true;
    }

    return [
      record.employee_id,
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
  const lateCount = attendance.filter((record) =>
    (record.status || '').trim().toLowerCase().includes('late'),
  ).length;
  const incompleteCount = attendance.filter((record) => !record.time_out).length;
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
          <p className="dashboard-card-label">Late</p>
          <h2>{lateCount}</h2>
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
              className="user-management-add"
              disabled={isImporting}
              onClick={handleAddAttendance}
              type="button"
            >
              <Upload size={16} strokeWidth={2.2} />
              <span>{isImporting ? 'Importing...' : 'Add Attendance'}</span>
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
              <span>Employee ID</span>
              <span>Name</span>
              <span>Date</span>
              <span>Time In</span>
              <span>Time Out</span>
              <span>Status</span>
              <span>Remarks</span>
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
                  <span>{record.employee_id}</span>
                  <span>
                    <strong>{record.full_name}</strong>
                    <small>{record.division || record.designation || 'Employee record'}</small>
                  </span>
                  <span>{formatAttendanceDate(record.attendance_date)}</span>
                  <span>{formatAttendanceTime(record.time_in)}</span>
                  <span>{formatAttendanceTime(record.time_out)}</span>
                  <span>
                    <span
                      className={`attendance-status-pill ${getAttendanceStatusTone(record.status || '')}`}
                    >
                      {record.status || 'Present'}
                    </span>
                  </span>
                  <span>{record.remarks || 'No remarks'}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </section>
  );
}
