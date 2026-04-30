import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  AlertCircle,
  Download,
  Edit,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createServiceRecordEntry,
  deleteServiceRecordEntry,
  fetchMyServiceRecord,
  fetchServiceRecordEmployees,
  updateServiceRecordEntry,
} from '../../services/serviceRecordService';

const EMPLOYMENT_STATUS_OPTIONS = ['Regular', 'JO', 'Contractual'];
const EMPLOYMENT_STATUS_ALIASES = {
  'contract of service': 'JO',
  contractual: 'Contractual',
  jo: 'JO',
  'job order': 'JO',
  permanent: 'Regular',
  regular: 'Regular',
};
const SERVICE_RECORD_EMPLOYEE_SELECTOR_ROLES = new Set(['admin', 'hr head', 'hr staff']);
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

function createEmptyEmployeeMeta() {
  return {
    agencyAddress: 'North Avenue, Diliman, Quezon City',
    agencyName: 'Mines and Geosciences Bureau',
    dateOfBirth: '',
    departmentName: 'Department of Environment and Natural Resources',
    division: '',
    employeeId: '',
    fullName: '',
    hasEmployeeRecord: false,
    recordId: '',
  };
}

function createEmptyFormRecord(defaultStation = '') {
  return {
    branch: '',
    dateFrom: '',
    dateTo: '',
    designation: '',
    leaveWithoutPay: false,
    leaveWithoutPayDetails: '',
    salary: '',
    salaryGrade: '',
    salaryType: '',
    separationCause: '',
    separationDate: '',
    stationOffice: defaultStation,
    status: '',
  };
}

function canSelectServiceRecordEmployee(user) {
  return SERVICE_RECORD_EMPLOYEE_SELECTOR_ROLES.has(
    String(user?.role || '').trim().toLowerCase(),
  );
}

function normalizeEmploymentStatus(value) {
  const normalizedValue = String(value || '').trim();

  if (!normalizedValue) {
    return '';
  }

  return EMPLOYMENT_STATUS_ALIASES[normalizedValue.toLowerCase()] || normalizedValue;
}

function buildEmployeeName(employee) {
  const fullName = String(employee?.full_name || '').trim();

  if (fullName) {
    return fullName;
  }

  const nameParts = [
    employee?.first_name,
    employee?.middle_name,
    employee?.last_name,
  ]
    .map((part) => String(part || '').trim())
    .filter(Boolean);

  return nameParts.join(' ') || String(employee?.email || '').trim() || 'Unnamed employee';
}

function normalizeEmployeeOptions(employees) {
  return employees
    .filter((employee) => Number(employee?.is_archived || 0) !== 1)
    .map((employee) => ({
      id: String(employee.id),
      label: buildEmployeeName(employee),
    }))
    .sort((leftEmployee, rightEmployee) =>
      leftEmployee.label.localeCompare(rightEmployee.label, 'en'),
    );
}

function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateToUtc(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) {
    return null;
  }

  const [year, month, day] = String(value).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatCscDate(value, options = {}) {
  const { allowPresent = false } = options;

  if (!value) {
    return allowPresent ? 'Present' : '';
  }

  const date = parseDateToUtc(value);

  if (!date) {
    return value;
  }

  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'UTC',
    year: 'numeric',
  });
}

function formatLongDate(value) {
  const date = parseDateToUtc(value);

  if (!date) {
    return 'Not specified';
  }

  return date.toLocaleDateString('en-PH', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: 'numeric',
  });
}

function formatSalary(value) {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return '';
  }

  return `P${currencyFormatter.format(numericValue)}`;
}

function formatSalaryAndGrade(record) {
  const salary = formatSalary(record.salary);
  const salaryGrade = String(record.salaryGrade || '').trim();
  const salaryType = String(record.salaryType || '').trim();
  const parts = [];

  if (salary) {
    parts.push(salaryType ? `${salary} ${salaryType}` : salary);
  }

  if (salaryGrade) {
    parts.push(`SG ${salaryGrade.replace(/^SG\s*/i, '')}`);
  }

  return parts.join(' / ') || 'N/A';
}

function getGovernmentServiceDisplay(record) {
  const details = [];

  if (record.leaveWithoutPay || record.leaveWithoutPayDetails) {
    details.push(`LWOP: ${record.leaveWithoutPayDetails || 'Yes'}`);
  }

  if (record.separationDate || record.separationCause) {
    const separationDate = formatCscDate(record.separationDate);
    details.push(
      `Separation: ${[separationDate, record.separationCause].filter(Boolean).join(' - ')}`,
    );
  }

  return details.length ? details.join('; ') : 'None';
}

function getRecordSearchText(record) {
  return [
    record.dateFrom,
    record.dateTo,
    record.designation,
    record.status,
    formatSalaryAndGrade(record),
    record.stationOffice,
    record.branch,
    getGovernmentServiceDisplay(record),
  ].join(' ').toLowerCase();
}

function compareRecordsByDate(leftRecord, rightRecord) {
  const leftDate = leftRecord.dateFrom || '9999-12-31';
  const rightDate = rightRecord.dateFrom || '9999-12-31';
  const dateComparison = leftDate.localeCompare(rightDate);

  if (dateComparison !== 0) {
    return dateComparison;
  }

  return String(leftRecord.designation || '').localeCompare(String(rightRecord.designation || ''));
}

function calculateTotalServiceDays(records, todayDateString) {
  const intervals = records
    .map((record) => {
      const startDate = parseDateToUtc(record.dateFrom);
      const endDate = parseDateToUtc(record.dateTo || todayDateString);

      if (!startDate || !endDate || endDate.getTime() < startDate.getTime()) {
        return null;
      }

      return {
        end: endDate.getTime(),
        start: startDate.getTime(),
      };
    })
    .filter(Boolean)
    .sort((leftInterval, rightInterval) => leftInterval.start - rightInterval.start);

  if (!intervals.length) {
    return 0;
  }

  const mergedIntervals = [];

  intervals.forEach((interval) => {
    const latestInterval = mergedIntervals[mergedIntervals.length - 1];

    if (!latestInterval || interval.start > latestInterval.end + DAY_IN_MS) {
      mergedIntervals.push({ ...interval });
      return;
    }

    latestInterval.end = Math.max(latestInterval.end, interval.end);
  });

  return mergedIntervals.reduce(
    (totalDays, interval) => totalDays + Math.floor((interval.end - interval.start) / DAY_IN_MS) + 1,
    0,
  );
}

function formatServiceLength(totalDays) {
  if (!totalDays) {
    return '0 days';
  }

  const years = Math.floor(totalDays / 365);
  const months = Math.floor((totalDays % 365) / 30);
  const days = (totalDays % 365) % 30;
  const parts = [];

  if (years) {
    parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  }

  if (months) {
    parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  }

  if (days || !parts.length) {
    parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  }

  return `${parts.join(', ')} (${totalDays.toLocaleString('en-PH')} days)`;
}

function normalizeRecordForForm(record = {}, defaultStation = '') {
  return {
    branch: record.branch || '',
    dateFrom: record.dateFrom || '',
    dateTo: record.dateTo || '',
    designation: record.designation || '',
    leaveWithoutPay: Boolean(record.leaveWithoutPay || record.leaveWithoutPayDetails),
    leaveWithoutPayDetails: record.leaveWithoutPayDetails || '',
    salary: record.salary === null || record.salary === undefined ? '' : String(record.salary),
    salaryGrade: record.salaryGrade || '',
    salaryType: record.salaryType || '',
    separationCause: record.separationCause || '',
    separationDate: record.separationDate || '',
    stationOffice: record.stationOffice || defaultStation,
    status: normalizeEmploymentStatus(record.status),
  };
}

function normalizeFormPayload(formRecord) {
  return {
    branch: formRecord.branch.trim(),
    dateFrom: formRecord.dateFrom,
    dateTo: formRecord.dateTo,
    designation: formRecord.designation.trim(),
    leaveWithoutPay: formRecord.leaveWithoutPay,
    leaveWithoutPayDetails: formRecord.leaveWithoutPayDetails.trim(),
    salary: formRecord.salary.trim(),
    salaryGrade: formRecord.salaryGrade.trim(),
    salaryType: formRecord.salaryType.trim(),
    separationCause: formRecord.separationCause.trim(),
    separationDate: formRecord.separationDate,
    stationOffice: formRecord.stationOffice.trim(),
    status: formRecord.status.trim(),
  };
}

function validateServiceRecordForm(formRecord) {
  const errors = {};

  if (!formRecord.dateFrom) {
    errors.dateFrom = 'From date is required.';
  }

  if (formRecord.dateFrom && formRecord.dateTo && formRecord.dateFrom >= formRecord.dateTo) {
    errors.dateTo = 'To date must be later than From date.';
  }

  if (!formRecord.designation.trim()) {
    errors.designation = 'Designation / Position Title is required.';
  }

  if (!formRecord.status.trim()) {
    errors.status = 'Employment Status is required.';
  }

  if (!formRecord.salary.trim() && !formRecord.salaryGrade.trim()) {
    errors.salary = 'Salary or salary grade is required.';
  }

  if (formRecord.salary.trim() && Number(formRecord.salary) < 0) {
    errors.salary = 'Salary must not be negative.';
  }

  if (!formRecord.stationOffice.trim()) {
    errors.stationOffice = 'Station / Office is required.';
  }

  if (formRecord.separationDate && !formRecord.separationCause.trim()) {
    errors.separationCause = 'Separation cause is required when a separation date is set.';
  }

  if (!formRecord.separationDate && formRecord.separationCause.trim()) {
    errors.separationDate = 'Separation date is required when a separation cause is set.';
  }

  return errors;
}

function showToast(icon, title) {
  void Swal.fire({
    icon,
    position: 'top-end',
    showConfirmButton: false,
    timer: 1900,
    timerProgressBar: true,
    title,
    toast: true,
    width: '20rem',
  });
}

function CscServiceRecordSheet({ certifiedAt, employeeMeta, records, totalServiceDays }) {
  const displayRecords = records.length ? records : [createEmptyFormRecord(employeeMeta.division)];

  return (
    <article className="csc-service-record-sheet">
      <header className="csc-service-record-official-header">
        <p>Republic of the Philippines</p>
        <p>{employeeMeta.departmentName}</p>
        <p className="csc-service-record-agency">{employeeMeta.agencyName}</p>
        <p>{employeeMeta.agencyAddress}</p>
      </header>

      <div className="csc-service-record-title-block">
        <h2>SERVICE RECORD</h2>
        <p>(To be accomplished by Employer)</p>
      </div>

      <section className="csc-service-record-identity-grid" aria-label="Employee service record details">
        <div className="csc-service-record-identity-row">
          <span>NAME:</span>
          <strong>{employeeMeta.fullName || 'N/A'}</strong>
          <small>(Surname) (Given Name) (Middle Initial)</small>
        </div>
        <div className="csc-service-record-identity-row">
          <span>BIRTH:</span>
          <strong>{formatLongDate(employeeMeta.dateOfBirth)}</strong>
          <small>(Date)</small>
        </div>
        <div className="csc-service-record-identity-row">
          <span>EMPLOYEE NO.:</span>
          <strong>{employeeMeta.employeeId || 'N/A'}</strong>
        </div>
        <div className="csc-service-record-identity-row">
          <span>OFFICE:</span>
          <strong>{employeeMeta.division || employeeMeta.agencyName || 'N/A'}</strong>
        </div>
      </section>

      <p className="csc-service-record-certification-copy">
        This certifies that the employee named above rendered service in this Office as shown below,
        with each entry supported by appointment or other approved papers issued by this Office.
      </p>

      <div className="csc-service-record-official-table-wrap">
        <table className="csc-service-record-official-table">
          <thead>
            <tr>
              <th colSpan={2} scope="colgroup">SERVICE<br />(Inclusive Dates)</th>
              <th colSpan={3} scope="colgroup">RECORD OF APPOINTMENT</th>
              <th colSpan={2} scope="colgroup">OFFICE / ENTITY / DIVISION</th>
              <th rowSpan={2} scope="col">L/V ABS<br />W/O PAY</th>
              <th colSpan={2} scope="colgroup">SEPARATION</th>
            </tr>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Designation</th>
              <th scope="col">Status</th>
              <th scope="col">Salary / SG</th>
              <th scope="col">Station / Place</th>
              <th scope="col">Branch</th>
              <th scope="col">Date</th>
              <th scope="col">Cause</th>
            </tr>
          </thead>
          <tbody>
            {displayRecords.map((record, index) => (
              <tr key={`${record.id ?? 'draft'}-${record.dateFrom || 'blank'}-${index}`}>
                <td>{formatCscDate(record.dateFrom)}</td>
                <td>{formatCscDate(record.dateTo, { allowPresent: Boolean(record.dateFrom && !record.dateTo) })}</td>
                <td>{record.designation || ''}</td>
                <td>{record.status || ''}</td>
                <td>{formatSalaryAndGrade(record)}</td>
                <td>{record.stationOffice || employeeMeta.division || ''}</td>
                <td>{record.branch || ''}</td>
                <td>{record.leaveWithoutPay ? (record.leaveWithoutPayDetails || 'Yes') : 'None'}</td>
                <td>{formatCscDate(record.separationDate)}</td>
                <td>{record.separationCause || ''}</td>
              </tr>
            ))}
            <tr className="csc-service-record-nothing-follows">
              <td colSpan={10}>**** NOTHING FOLLOWS ****</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="csc-service-record-total-row">
        <span>Total length of government service</span>
        <strong>{formatServiceLength(totalServiceDays)}</strong>
      </div>

      <p className="csc-service-record-issuance-copy">
        Issued in compliance with Executive Order No. 54 dated August 10, 1954 and
        Circular No. 58 dated August 10, 1954 of the System.
      </p>

      <footer className="csc-service-record-signature-grid">
        <div>
          <p className="csc-service-record-cert-label">CERTIFIED CORRECT:</p>
          <div className="csc-service-record-signature-line" />
          <strong>Authorized HR/Admin Officer</strong>
          <span>Signature over Printed Name</span>
          <span>Designation</span>
        </div>
        <div>
          <p className="csc-service-record-cert-label">DATE CERTIFIED:</p>
          <div className="csc-service-record-signature-line" />
          <strong>{formatLongDate(certifiedAt)}</strong>
        </div>
      </footer>
    </article>
  );
}

export default function ServiceRecordPage({ user }) {
  const canSelectEmployee = canSelectServiceRecordEmployee(user);
  const [employeeMeta, setEmployeeMeta] = useState(createEmptyEmployeeMeta);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [selectedEmployeeRecordId, setSelectedEmployeeRecordId] = useState('');
  const [isEmployeeOptionsLoading, setIsEmployeeOptionsLoading] = useState(false);
  const [employeeOptionsError, setEmployeeOptionsError] = useState('');
  const [records, setRecords] = useState([]);
  const [source, setSource] = useState('empty');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formRecord, setFormRecord] = useState(() => createEmptyFormRecord());
  const [formErrors, setFormErrors] = useState({});
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingRecordId, setDeletingRecordId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [certifiedAt] = useState(getTodayDateString);

  const applyServiceRecordResponse = useCallback((response) => {
    const nextEmployeeMeta = {
      ...createEmptyEmployeeMeta(),
      ...(response.employee || {}),
    };
    const nextRecords = Array.isArray(response.records)
      ? response.records.map((record) => ({
          ...record,
          status: normalizeEmploymentStatus(record.status),
        }))
      : [];

    setEmployeeMeta(nextEmployeeMeta);
    setRecords(nextRecords);
    setSource(response.source || 'empty');

    if (canSelectEmployee && nextEmployeeMeta.recordId) {
      setSelectedEmployeeRecordId((currentEmployeeRecordId) =>
        currentEmployeeRecordId || String(nextEmployeeMeta.recordId),
      );
    }
  }, [canSelectEmployee]);

  const loadServiceRecord = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');

    try {
      const response = await fetchMyServiceRecord(
        canSelectEmployee ? selectedEmployeeRecordId : '',
      );
      applyServiceRecordResponse(response);
    } catch (error) {
      setLoadError(
        error.response?.data?.message || 'Unable to load the service record right now.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [applyServiceRecordResponse, canSelectEmployee, selectedEmployeeRecordId]);

  useEffect(() => {
    void loadServiceRecord();
  }, [loadServiceRecord, user?.id]);

  useEffect(() => {
    if (!canSelectEmployee) {
      setEmployeeOptions([]);
      setEmployeeOptionsError('');
      setIsEmployeeOptionsLoading(false);
      return undefined;
    }

    let isCurrentRequest = true;
    setIsEmployeeOptionsLoading(true);
    setEmployeeOptionsError('');

    fetchServiceRecordEmployees()
      .then((employees) => {
        if (!isCurrentRequest) {
          return;
        }

        setEmployeeOptions(normalizeEmployeeOptions(employees));
      })
      .catch((error) => {
        if (!isCurrentRequest) {
          return;
        }

        setEmployeeOptionsError(
          error.response?.data?.message || 'Unable to load employees right now.',
        );
      })
      .finally(() => {
        if (isCurrentRequest) {
          setIsEmployeeOptionsLoading(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [canSelectEmployee]);

  useEffect(() => {
    setFormRecord((currentRecord) => {
      if (editingRecordId || currentRecord.stationOffice || !employeeMeta.division) {
        return currentRecord;
      }

      return {
        ...currentRecord,
        stationOffice: employeeMeta.division,
      };
    });
  }, [editingRecordId, employeeMeta.division]);

  const sortedRecords = useMemo(() => [...records].sort(compareRecordsByDate), [records]);
  const filteredRecords = useMemo(() => {
    const normalizedSearchTerm = searchTerm.trim().toLowerCase();

    if (!normalizedSearchTerm) {
      return sortedRecords;
    }

    return sortedRecords.filter((record) =>
      getRecordSearchText(record).includes(normalizedSearchTerm),
    );
  }, [searchTerm, sortedRecords]);
  const totalServiceDays = useMemo(
    () => calculateTotalServiceDays(sortedRecords, certifiedAt),
    [certifiedAt, sortedRecords],
  );

  const handleFieldChange = (field, value) => {
    setFormRecord((currentRecord) => ({
      ...currentRecord,
      [field]: value,
    }));

    setFormErrors((currentErrors) => {
      const shouldClearLinkedError = ['salary', 'salaryGrade', 'separationDate', 'separationCause'].includes(field);

      if (!currentErrors[field] && !shouldClearLinkedError) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];

      if (field === 'salaryGrade' || field === 'salary') {
        delete nextErrors.salary;
      }

      if (field === 'separationDate') {
        delete nextErrors.separationCause;
      }

      if (field === 'separationCause') {
        delete nextErrors.separationDate;
      }

      return nextErrors;
    });
  };

  const handleLeaveWithoutPayChange = (checked) => {
    setFormRecord((currentRecord) => ({
      ...currentRecord,
      leaveWithoutPay: checked,
      leaveWithoutPayDetails: checked ? currentRecord.leaveWithoutPayDetails : '',
    }));
  };

  const resetForm = () => {
    setEditingRecordId(null);
    setFormErrors({});
    setFormRecord(createEmptyFormRecord(employeeMeta.division || employeeMeta.agencyName || ''));
  };

  const handleEmployeeSelectionChange = (event) => {
    setSelectedEmployeeRecordId(event.target.value);
    setEditingRecordId(null);
    setFormErrors({});
    setSearchTerm('');
    setFormRecord(createEmptyFormRecord());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = validateServiceRecordForm(formRecord);

    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    setFormErrors({});

    try {
      const payload = normalizeFormPayload(formRecord);
      const response = editingRecordId
        ? await updateServiceRecordEntry(editingRecordId, payload, selectedEmployeeRecordId)
        : await createServiceRecordEntry(payload, selectedEmployeeRecordId);

      applyServiceRecordResponse(response);
      resetForm();
      showToast('success', response.message || 'Service record saved.');
    } catch (error) {
      setFormErrors({
        form: error.response?.data?.message || 'Unable to save the service record entry.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (record) => {
    if (!record.id) {
      return;
    }

    setEditingRecordId(record.id);
    setFormErrors({});
    setFormRecord(normalizeRecordForForm(record, employeeMeta.division || employeeMeta.agencyName));
    window.setTimeout(() => {
      document.getElementById('service-record-editor')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 0);
  };

  const handleDelete = async (record) => {
    if (!record.id) {
      return;
    }

    const result = await Swal.fire({
      cancelButtonColor: '#64748b',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Delete Entry',
      icon: 'warning',
      showCancelButton: true,
      text: 'This will remove the selected service record entry.',
      title: 'Delete service record entry?',
    });

    if (!result.isConfirmed) {
      return;
    }

    setDeletingRecordId(record.id);

    try {
      const response = await deleteServiceRecordEntry(record.id, selectedEmployeeRecordId);
      applyServiceRecordResponse(response);

      if (editingRecordId === record.id) {
        resetForm();
      }

      showToast('success', response.message || 'Service record entry deleted.');
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Unable to delete entry.');
    } finally {
      setDeletingRecordId(null);
    }
  };

  if (isLoading) {
    return (
      <section className="service-record-page csc-service-record-page">
        <div className="profile-state-card">
          <strong>Loading service record</strong>
          <p>Preparing the CSC service record layout and employment history.</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="service-record-page csc-service-record-page">
        <div className="profile-state-card is-error">
          <strong>Service record unavailable</strong>
          <p>{loadError}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="service-record-page csc-service-record-page">
      {employeeMeta.hasEmployeeRecord ? (
        <div className="dashboard-section-header csc-service-record-print-toolbar csc-service-record-screen-only">
          <button
            className="csc-service-record-primary-button"
            onClick={() => window.print()}
            type="button"
          >
            <Download size={17} strokeWidth={2.1} />
            <span>Print / Export PDF</span>
          </button>
        </div>
      ) : null}

      {canSelectEmployee ? (
        <section className="csc-service-record-panel csc-service-record-selector-panel csc-service-record-screen-only">
          <div className="csc-service-record-panel-header">
            <div>
              <p>Employee Record</p>
              <h3>Select employee</h3>
            </div>
          </div>

          <div className="csc-service-record-selector-body">
            <label className="csc-service-record-field" htmlFor="service-record-employee">
              <span>Employee</span>
              <select
                disabled={isEmployeeOptionsLoading}
                id="service-record-employee"
                onChange={handleEmployeeSelectionChange}
                value={selectedEmployeeRecordId}
              >
                <option value="">
                  {isEmployeeOptionsLoading
                    ? 'Loading employees...'
                    : employeeOptions.length === 0
                      ? 'No employees available'
                      : 'Select employee'}
                </option>
                {employeeOptions.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.label}
                  </option>
                ))}
              </select>
              {employeeOptionsError ? <small>{employeeOptionsError}</small> : null}
            </label>
          </div>
        </section>
      ) : null}

      {!employeeMeta.hasEmployeeRecord ? (
        <div className="profile-state-card">
          <strong>{canSelectEmployee ? 'Select an employee' : 'No employee record linked'}</strong>
          <p>
            {canSelectEmployee
              ? 'Choose an employee above to view or update a service record.'
              : 'This account is not linked to an employee record yet, so no service history can be shown.'}
          </p>
        </div>
      ) : (
        <>
          <section
            className="csc-service-record-panel csc-service-record-editor csc-service-record-screen-only"
            id="service-record-editor"
          >
            <div className="csc-service-record-panel-header">
              <div>
                <p>Employment Entry</p>
                <h3>{editingRecordId ? 'Edit service record entry' : 'Add service record entry'}</h3>
              </div>
              {editingRecordId ? (
                <button
                  className="csc-service-record-ghost-button"
                  onClick={resetForm}
                  type="button"
                >
                  <X size={16} strokeWidth={2.1} />
                  <span>Cancel Edit</span>
                </button>
              ) : (
                <span className="csc-service-record-panel-badge">
                  <Plus size={15} strokeWidth={2.1} />
                  New Entry
                </span>
              )}
            </div>

            {source === 'profile-fallback' ? (
              <div className="service-record-note">
                No saved service-history rows were found yet. The print sheet is using current employee profile data until entries are saved.
              </div>
            ) : null}

            {formErrors.form ? (
              <div className="csc-service-record-form-error" role="alert">
                <AlertCircle size={17} strokeWidth={2.1} />
                <span>{formErrors.form}</span>
              </div>
            ) : null}

            <form className="csc-service-record-form" onSubmit={handleSubmit}>
              <label className="csc-service-record-field" htmlFor="sr-date-from">
                <span>Inclusive Date From</span>
                <input
                  id="sr-date-from"
                  onChange={(event) => handleFieldChange('dateFrom', event.target.value)}
                  type="date"
                  value={formRecord.dateFrom}
                />
                {formErrors.dateFrom ? <small>{formErrors.dateFrom}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-date-to">
                <span>Inclusive Date To</span>
                <input
                  id="sr-date-to"
                  onChange={(event) => handleFieldChange('dateTo', event.target.value)}
                  type="date"
                  value={formRecord.dateTo}
                />
                {formErrors.dateTo ? <small>{formErrors.dateTo}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-designation">
                <span>Designation / Position Title</span>
                <input
                  id="sr-designation"
                  onChange={(event) => handleFieldChange('designation', event.target.value)}
                  type="text"
                  value={formRecord.designation}
                />
                {formErrors.designation ? <small>{formErrors.designation}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-status">
                <span>Employment Status</span>
                <select
                  id="sr-status"
                  onChange={(event) => handleFieldChange('status', event.target.value)}
                  value={formRecord.status}
                >
                  <option value="">Select employment status</option>
                  {EMPLOYMENT_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                {formErrors.status ? <small>{formErrors.status}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-salary">
                <span>Salary</span>
                <input
                  id="sr-salary"
                  min="0"
                  onChange={(event) => handleFieldChange('salary', event.target.value)}
                  step="0.01"
                  type="number"
                  value={formRecord.salary}
                />
                {formErrors.salary ? <small>{formErrors.salary}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-salary-grade">
                <span>Salary Grade</span>
                <input
                  id="sr-salary-grade"
                  onChange={(event) => handleFieldChange('salaryGrade', event.target.value)}
                  type="text"
                  value={formRecord.salaryGrade}
                />
              </label>

              <label className="csc-service-record-field" htmlFor="sr-salary-type">
                <span>Salary Type</span>
                <input
                  id="sr-salary-type"
                  onChange={(event) => handleFieldChange('salaryType', event.target.value)}
                  type="text"
                  value={formRecord.salaryType}
                />
              </label>

              <label className="csc-service-record-field" htmlFor="sr-station-office">
                <span>Station / Office</span>
                <input
                  id="sr-station-office"
                  onChange={(event) => handleFieldChange('stationOffice', event.target.value)}
                  type="text"
                  value={formRecord.stationOffice}
                />
                {formErrors.stationOffice ? <small>{formErrors.stationOffice}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-branch">
                <span>Branch</span>
                <input
                  id="sr-branch"
                  onChange={(event) => handleFieldChange('branch', event.target.value)}
                  type="text"
                  value={formRecord.branch}
                />
              </label>

              <label className="csc-service-record-checkbox" htmlFor="sr-lwop">
                <input
                  checked={formRecord.leaveWithoutPay}
                  id="sr-lwop"
                  onChange={(event) => handleLeaveWithoutPayChange(event.target.checked)}
                  type="checkbox"
                />
                <span>Leave Without Pay</span>
              </label>

              <label className="csc-service-record-field" htmlFor="sr-lwop-details">
                <span>LWOP Details</span>
                <input
                  disabled={!formRecord.leaveWithoutPay}
                  id="sr-lwop-details"
                  onChange={(event) => handleFieldChange('leaveWithoutPayDetails', event.target.value)}
                  type="text"
                  value={formRecord.leaveWithoutPayDetails}
                />
              </label>

              <label className="csc-service-record-field" htmlFor="sr-separation-date">
                <span>Separation Date</span>
                <input
                  id="sr-separation-date"
                  onChange={(event) => handleFieldChange('separationDate', event.target.value)}
                  type="date"
                  value={formRecord.separationDate}
                />
                {formErrors.separationDate ? <small>{formErrors.separationDate}</small> : null}
              </label>

              <label className="csc-service-record-field" htmlFor="sr-separation-cause">
                <span>Separation Cause</span>
                <input
                  id="sr-separation-cause"
                  onChange={(event) => handleFieldChange('separationCause', event.target.value)}
                  type="text"
                  value={formRecord.separationCause}
                />
                {formErrors.separationCause ? <small>{formErrors.separationCause}</small> : null}
              </label>

              <div className="csc-service-record-form-actions">
                {editingRecordId ? (
                  <button
                    className="csc-service-record-ghost-button"
                    disabled={isSaving}
                    onClick={resetForm}
                    type="button"
                  >
                    <X size={16} strokeWidth={2.1} />
                    <span>Cancel</span>
                  </button>
                ) : null}
                <button
                  className="csc-service-record-primary-button"
                  disabled={isSaving}
                  type="submit"
                >
                  <Save size={17} strokeWidth={2.1} />
                  <span>{isSaving ? 'Saving...' : editingRecordId ? 'Update Entry' : 'Save Entry'}</span>
                </button>
              </div>
            </form>
          </section>

          <section className="csc-service-record-panel csc-service-record-screen-only">
            <div className="csc-service-record-table-toolbar">
              <div>
                <p>Service Record Table</p>
                <h3>Employment history</h3>
              </div>
              <label className="service-record-search" htmlFor="service-record-search">
                <span>Search</span>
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

            <div className="service-record-table-shell csc-service-record-management-shell">
              <table className="service-record-table csc-service-record-management-table">
                <thead>
                  <tr>
                    <th scope="col">Inclusive Dates</th>
                    <th scope="col">Designation / Position Title</th>
                    <th scope="col">Status</th>
                    <th scope="col">Salary / SG</th>
                    <th scope="col">Station / Office / Branch</th>
                    <th scope="col">Government Service</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length > 0 ? (
                    filteredRecords.map((record, index) => {
                      const isPersistedRecord = record.id !== null && record.id !== undefined;

                      return (
                        <tr key={`${record.id ?? 'fallback'}-${record.dateFrom || index}`}>
                          <td>
                            {formatCscDate(record.dateFrom) || 'N/A'}
                            {' - '}
                            {formatCscDate(record.dateTo, { allowPresent: Boolean(record.dateFrom && !record.dateTo) }) || 'N/A'}
                          </td>
                          <td>{record.designation || 'N/A'}</td>
                          <td>{record.status || 'N/A'}</td>
                          <td>{formatSalaryAndGrade(record)}</td>
                          <td>
                            {[record.stationOffice, record.branch].filter(Boolean).join(' / ') || 'N/A'}
                          </td>
                          <td>{getGovernmentServiceDisplay(record)}</td>
                          <td>
                            <div className="csc-service-record-row-actions">
                              <button
                                aria-label="Edit service record entry"
                                disabled={!isPersistedRecord || deletingRecordId === record.id}
                                onClick={() => handleEdit(record)}
                                title={!isPersistedRecord ? 'Save a record before editing it' : 'Edit entry'}
                                type="button"
                              >
                                <Edit size={15} strokeWidth={2.1} />
                              </button>
                              <button
                                aria-label="Delete service record entry"
                                className="is-danger"
                                disabled={!isPersistedRecord || deletingRecordId === record.id}
                                onClick={() => void handleDelete(record)}
                                title={!isPersistedRecord ? 'Save a record before deleting it' : 'Delete entry'}
                                type="button"
                              >
                                <Trash2 size={15} strokeWidth={2.1} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="service-record-table-empty" colSpan={7}>
                        No matching service records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="csc-service-record-print-area">
            <div className="csc-service-record-preview-heading csc-service-record-screen-only">
              <p>Print View</p>
              <h3>Official CSC layout</h3>
            </div>
            <CscServiceRecordSheet
              certifiedAt={certifiedAt}
              employeeMeta={employeeMeta}
              records={sortedRecords}
              totalServiceDays={totalServiceDays}
            />
          </section>
        </>
      )}
    </section>
  );
}
