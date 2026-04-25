import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Building2, UserRound, Users, X } from 'lucide-react';
import { api } from '../../services/api';

const PREVIEW_MEMBER_LIMIT = 5;

async function fetchEmployeesFromApi() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

async function fetchDivisionsFromApi() {
  const response = await api.get('/divisions.php');
  return Array.isArray(response.data?.divisions) ? response.data.divisions : [];
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-PH').format(Number(value) || 0);
}

function normalizeText(value) {
  return String(value || '').trim();
}

function normalizeDivisionName(value) {
  const label = normalizeText(value);
  return label || 'Unassigned';
}

function normalizeLookupValue(value) {
  return normalizeText(value).toLowerCase();
}

function isArchivedDivision(division) {
  return Number(division?.is_archived) === 1;
}

function isArchivedEmployee(employee) {
  return Number(employee?.is_archived) === 1;
}

function getEmployeeDisplayName(employee) {
  return normalizeText(employee?.full_name) || 'Unnamed employee';
}

function getEmployeeImageSrc(employee) {
  const imagePath = normalizeText(employee?.profile_image);
  return imagePath || '';
}

function getInitials(name) {
  const nameParts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (nameParts.length === 0) {
    return 'HR';
  }

  return nameParts.map((part) => part[0]?.toUpperCase() || '').join('');
}

function matchesDivision(employee, division) {
  const employeeDivisionId = String(employee?.division_id || '').trim();
  const divisionId = String(division?.id || '').trim();

  if (employeeDivisionId && divisionId) {
    return employeeDivisionId === divisionId;
  }

  return normalizeLookupValue(employee?.division) === normalizeLookupValue(division?.name);
}

function DivisionDirectoryMemberAvatar({ employee }) {
  const employeeName = getEmployeeDisplayName(employee);
  const imageSrc = getEmployeeImageSrc(employee);

  return imageSrc ? (
    <img
      alt={`${employeeName} profile`}
      className="division-directory-member-avatar-image"
      src={imageSrc}
    />
  ) : (
    <span className="division-directory-member-avatar-fallback">
      {getInitials(employeeName)}
    </span>
  );
}

function getEmployeeDesignation(employee) {
  return normalizeText(employee?.designation) || 'No designation assigned';
}

function getEmployeeMetaLabel(employee) {
  return (
    normalizeText(employee?.email) ||
    normalizeText(employee?.employee_id) ||
    'No email or employee ID'
  );
}

function getEmployeeStatusLabel(employee) {
  return normalizeText(employee?.status) || 'Unknown';
}

function getEmployeeStatusTone(status) {
  const normalizedStatus = normalizeLookupValue(status);

  if (normalizedStatus === 'active') {
    return 'is-active';
  }

  if (normalizedStatus === 'inactive') {
    return 'is-inactive';
  }

  return 'is-neutral';
}

export default function AllDivisionPage() {
  const [divisions, setDivisions] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [selectedDivisionId, setSelectedDivisionId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadDirectoryData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [nextDivisions, nextEmployees] = await Promise.all([
          fetchDivisionsFromApi(),
          fetchEmployeesFromApi(),
        ]);

        if (!isMounted) {
          return;
        }

        setDivisions(nextDivisions);
        setEmployees(nextEmployees);
      } catch (error) {
        if (isMounted) {
          setPageError(error.response?.data?.message || 'Unable to load divisions right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDirectoryData();

    return () => {
      isMounted = false;
    };
  }, []);

  const divisionCards = useMemo(() => {
    const activeDivisions = divisions
      .filter((division) => !isArchivedDivision(division))
      .sort((leftDivision, rightDivision) =>
        normalizeDivisionName(leftDivision?.name).localeCompare(
          normalizeDivisionName(rightDivision?.name),
        ),
      );

    return activeDivisions.map((division) => {
      const members = employees
        .filter((employee) => !isArchivedEmployee(employee) && matchesDivision(employee, division))
        .sort((leftEmployee, rightEmployee) =>
          getEmployeeDisplayName(leftEmployee).localeCompare(getEmployeeDisplayName(rightEmployee)),
        );

      return {
        id: division.id,
        memberCount: members.length,
        members,
        name: normalizeDivisionName(division?.name),
        previewMembers: members.slice(0, PREVIEW_MEMBER_LIMIT),
      };
    });
  }, [divisions, employees]);

  const totalVisibleEmployees = useMemo(
    () => divisionCards.reduce((sum, division) => sum + division.memberCount, 0),
    [divisionCards],
  );

  const selectedDivision = useMemo(
    () =>
      divisionCards.find(
        (division) => String(division.id) === String(selectedDivisionId),
      ) ?? null,
    [divisionCards, selectedDivisionId],
  );

  useEffect(() => {
    if (!selectedDivision) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedDivisionId(null);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedDivision]);

  const handleViewAll = (divisionId) => {
    setSelectedDivisionId(String(divisionId));
  };

  return (
    <section className="division-directory-page">
      <div className="division-directory-hero">
        <div>
          <h2 className="user-management-title">All Division</h2>
          <p className="division-directory-copy">
            Browse employees by division and preview the full roster for any group without
            leaving this page.
          </p>
        </div>

        <div className="division-directory-summary">
          <div className="division-directory-summary-card">
            <span className="division-directory-summary-icon">
              <Building2 size={16} strokeWidth={2.2} />
            </span>
            <div>
              <strong>{formatNumber(divisionCards.length)}</strong>
              <span>Active divisions</span>
            </div>
          </div>

          <div className="division-directory-summary-card">
            <span className="division-directory-summary-icon is-employees">
              <Users size={16} strokeWidth={2.2} />
            </span>
            <div>
              <strong>{formatNumber(totalVisibleEmployees)}</strong>
              <span>Employee records</span>
            </div>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      {isLoading ? (
        <section className="division-directory-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <article className="division-directory-card is-loading" key={`division-loading-${index}`}>
              <div className="division-directory-loading-line is-heading" />
              <div className="division-directory-loading-line" />
              <div className="division-directory-loading-line is-short" />
            </article>
          ))}
        </section>
      ) : divisionCards.length > 0 ? (
        <section className="division-directory-grid">
          {divisionCards.map((division) => (
            <article className="division-directory-card" key={division.id}>
              <div className="division-directory-card-header">
                <div className="division-directory-card-copy">
                  <h3>{division.name}</h3>
                  <p>
                    {formatNumber(division.memberCount)}{' '}
                    {division.memberCount === 1 ? 'Member' : 'Members'}
                  </p>
                </div>

                <button
                  className="division-directory-view-all"
                  onClick={() => handleViewAll(division.id)}
                  type="button"
                >
                  <span>View All</span>
                  <ArrowRight size={14} strokeWidth={2.2} />
                </button>
              </div>

              {division.previewMembers.length > 0 ? (
                <>
                  <ul className="division-directory-member-list">
                    {division.previewMembers.map((employee) => {
                      const employeeName = getEmployeeDisplayName(employee);

                      return (
                        <li className="division-directory-member-item" key={employee.id}>
                          <span className="division-directory-member-avatar">
                            <DivisionDirectoryMemberAvatar employee={employee} />
                          </span>
                          <span className="division-directory-member-name" title={employeeName}>
                            {employeeName}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  {division.memberCount > PREVIEW_MEMBER_LIMIT ? (
                    <p className="division-directory-more">
                      +{formatNumber(division.memberCount - PREVIEW_MEMBER_LIMIT)} more employees
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="division-directory-empty-card">
                  <UserRound size={16} strokeWidth={2.2} />
                  <span>No employees assigned yet.</span>
                </div>
              )}
            </article>
          ))}
        </section>
      ) : (
        <div className="user-management-empty">No active divisions are available yet.</div>
      )}

      {selectedDivision ? (
        <div
          className="user-modal-backdrop division-directory-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDivisionId(null);
            }
          }}
        >
          <div
            aria-describedby="division-directory-modal-description"
            aria-labelledby="division-directory-modal-title"
            aria-modal="true"
            className="user-modal division-directory-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="division-directory-modal-shell">
              <div className="user-modal-header division-directory-modal-header">
                <div>
                  <p className="division-directory-modal-kicker">Division Directory</p>
                  <h3 id="division-directory-modal-title">{selectedDivision.name}</h3>
                  <p
                    className="division-directory-modal-copy"
                    id="division-directory-modal-description"
                  >
                    Complete list of active employees currently assigned to this division.
                  </p>
                </div>

                <button
                  aria-label="Close division employee list"
                  className="user-modal-close"
                  onClick={() => setSelectedDivisionId(null)}
                  type="button"
                >
                  <X size={16} strokeWidth={2.2} />
                </button>
              </div>

              <div className="division-directory-modal-summary">
                <span className="division-directory-modal-pill">
                  <Users size={15} strokeWidth={2.2} />
                  <span>
                    {formatNumber(selectedDivision.memberCount)}{' '}
                    {selectedDivision.memberCount === 1 ? 'employee' : 'employees'}
                  </span>
                </span>
              </div>

              <div className="division-directory-modal-body">
                {selectedDivision.members.length > 0 ? (
                  <ul className="division-directory-modal-list">
                    {selectedDivision.members.map((employee, index) => {
                      const employeeName = getEmployeeDisplayName(employee);
                      const employeeStatus = getEmployeeStatusLabel(employee);

                      return (
                        <li
                          className="division-directory-modal-item"
                          key={employee.id}
                          style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
                        >
                          <span className="division-directory-member-avatar division-directory-modal-avatar">
                            <DivisionDirectoryMemberAvatar employee={employee} />
                          </span>

                          <div className="division-directory-modal-item-copy">
                            <strong title={employeeName}>{employeeName}</strong>
                            <span title={getEmployeeDesignation(employee)}>
                              {getEmployeeDesignation(employee)}
                            </span>
                          </div>

                          <div className="division-directory-modal-item-meta">
                            <span
                              className="division-directory-modal-meta-label"
                              title={getEmployeeMetaLabel(employee)}
                            >
                              {getEmployeeMetaLabel(employee)}
                            </span>
                            <span
                              className={`division-directory-modal-status ${getEmployeeStatusTone(employeeStatus)}`}
                            >
                              {employeeStatus}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="division-directory-modal-empty">
                    <UserRound size={18} strokeWidth={2.2} />
                    <span>No employees are assigned to this division yet.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
