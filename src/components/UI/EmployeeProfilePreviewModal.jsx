import React, { useMemo } from 'react';
import { BadgeCheck, Building2, UserRound, X } from 'lucide-react';

const EMPTY_VALUE_LABEL = 'Not provided';

function normalizeText(value) {
  return String(value || '').trim();
}

function getInitials(fullName) {
  const nameParts = normalizeText(fullName)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (nameParts.length === 0) {
    return 'HR';
  }

  return nameParts.map((part) => part[0]?.toUpperCase() || '').join('');
}

function formatPreviewValue(value, fallback = EMPTY_VALUE_LABEL) {
  return normalizeText(value) || fallback;
}

function buildAddress(employee) {
  const address = normalizeText(employee?.address);

  if (address) {
    return address;
  }

  return [employee?.city, employee?.province, employee?.zip_code]
    .map((part) => normalizeText(part))
    .filter(Boolean)
    .join(', ');
}

function buildPreviewProfile(employee, linkedUser) {
  const fullName =
    normalizeText(employee?.full_name) ||
    [employee?.first_name, employee?.middle_name, employee?.last_name]
      .map((part) => normalizeText(part))
      .filter(Boolean)
      .join(' ') ||
    'Unnamed employee';
  const accountRole = normalizeText(linkedUser?.role);

  return {
    accountRole,
    address: buildAddress(employee),
    civilStatus: normalizeText(employee?.civil_status),
    contactNumber: normalizeText(employee?.phone),
    dateOfBirth: normalizeText(employee?.date_of_birth),
    departmentOrDivision: normalizeText(employee?.division),
    educationCourse: normalizeText(employee?.education_course),
    email: normalizeText(employee?.email || linkedUser?.email),
    emergencyContactAddress: normalizeText(employee?.emergency_contact_address),
    emergencyContactName: normalizeText(employee?.emergency_contact_name),
    emergencyContactNumber: normalizeText(employee?.emergency_contact_phone),
    emergencyContactRelationship: normalizeText(employee?.emergency_contact_relationship),
    employmentStatus: normalizeText(employee?.employment_status),
    fatherName: normalizeText(employee?.father_name),
    fullName,
    gender: normalizeText(employee?.gender),
    highestEducation: normalizeText(employee?.highest_education),
    motherName: normalizeText(employee?.mother_name),
    positionOrRole: normalizeText(employee?.designation || linkedUser?.role) || 'Employee',
    profileImageUrl: normalizeText(employee?.profile_image),
    schoolName: normalizeText(employee?.school_name),
    spouseName: normalizeText(employee?.spouse_name),
    spouseOccupation: normalizeText(employee?.spouse_occupation),
    yearGraduated: normalizeText(employee?.year_graduated),
  };
}

function PreviewField({ label, value, wide = false }) {
  return (
    <div className={`employee-profile-preview-field${wide ? ' employee-profile-preview-field-wide' : ''}`}>
      <p className="profile-form-label">{label}</p>
      <strong>{formatPreviewValue(value)}</strong>
    </div>
  );
}

export default function EmployeeProfilePreviewModal({
  employee,
  linkedUser = null,
  onClose,
}) {
  const profile = useMemo(
    () => buildPreviewProfile(employee, linkedUser),
    [employee, linkedUser],
  );

  if (!employee) {
    return null;
  }

  const badgeItems = [
    {
      icon: BadgeCheck,
      key: 'position',
      label: profile.positionOrRole,
    },
    {
      icon: Building2,
      key: 'division',
      label: profile.departmentOrDivision || 'No division assigned',
    },
  ];

  if (profile.accountRole) {
    badgeItems.push({
      icon: UserRound,
      key: 'account',
      label: profile.accountRole,
    });
  }

  if (profile.employmentStatus) {
    badgeItems.push({
      icon: BadgeCheck,
      key: 'employment-status',
      label: profile.employmentStatus,
    });
  }

  return (
    <div
      className="user-modal-backdrop employee-profile-preview-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        aria-labelledby="employee-profile-preview-title"
        aria-modal="true"
        className="user-modal employee-profile-preview-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="employee-profile-preview-shell">
          <div className="user-modal-header employee-profile-preview-header">
            <div>
              <p className="dashboard-card-label">My Profile Preview</p>
              <h3 id="employee-profile-preview-title">{profile.fullName}</h3>
            </div>

            <button
              aria-label="Close profile preview"
              className="user-modal-close"
              onClick={() => onClose?.()}
              type="button"
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>

          <section className="profile-page employee-profile-preview-page">
            <section className="profile-hero-card">
              <div className="profile-avatar-block">
                <div className="profile-avatar-shell">
                  {profile.profileImageUrl ? (
                    <img
                      alt={`${profile.fullName} profile`}
                      className="profile-avatar-image"
                      src={profile.profileImageUrl}
                    />
                  ) : (
                    <span className="profile-avatar-fallback">{getInitials(profile.fullName)}</span>
                  )}
                </div>

                <div className="profile-avatar-copy">
                  <p className="profile-kicker">Employee Self-Service</p>
                  <h2>{profile.fullName}</h2>
                  <div className="profile-badge-row">
                    {badgeItems.map((badge) => {
                      const Icon = badge.icon;

                      return (
                        <span className="profile-badge" key={badge.key}>
                          <Icon size={14} strokeWidth={2.2} />
                          <span>{badge.label}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="employee-profile-preview-meta">
                <div className="employee-profile-preview-meta-item">
                  <span className="profile-section-kicker">Account</span>
                  <strong>{formatPreviewValue(profile.accountRole, 'No linked account')}</strong>
                </div>
              </div>
            </section>

            <div className="profile-grid">
              <article className="profile-card">
                <div className="profile-card-head">
                  <div>
                    <p className="profile-section-kicker">Profile Information</p>
                  </div>
                </div>

                <div className="employee-profile-preview-fields">
                  <PreviewField label="Full Name" value={profile.fullName} />
                  <PreviewField label="Position / Role" value={profile.positionOrRole} />
                  <PreviewField label="Department / Division" value={profile.departmentOrDivision} />
                  <PreviewField label="Email Address" value={profile.email} />
                  <PreviewField label="Contact Number" value={profile.contactNumber} />
                </div>
              </article>

              <article className="profile-card">
                <div className="profile-card-head">
                  <div>
                    <p className="profile-section-kicker">Personal Information</p>
                  </div>
                </div>

                <div className="employee-profile-preview-fields">
                  <PreviewField label="Date of Birth" value={profile.dateOfBirth} />
                  <PreviewField label="Gender" value={profile.gender} />
                  <PreviewField label="Civil Status" value={profile.civilStatus} />
                  <PreviewField label="Address" value={profile.address} wide />
                </div>
              </article>

              <article className="profile-card">
                <div className="profile-card-head">
                  <div>
                    <p className="profile-section-kicker">Family Information</p>
                  </div>
                </div>

                <div className="employee-profile-preview-fields">
                  <PreviewField label="Spouse Name" value={profile.spouseName} />
                  <PreviewField label="Spouse Occupation" value={profile.spouseOccupation} />
                  <PreviewField label="Father&apos;s Name" value={profile.fatherName} />
                  <PreviewField label="Mother&apos;s Name" value={profile.motherName} />
                </div>
              </article>

              <article className="profile-card">
                <div className="profile-card-head">
                  <div>
                    <p className="profile-section-kicker">Education</p>
                  </div>
                </div>

                <div className="employee-profile-preview-fields">
                  <PreviewField label="Highest Education" value={profile.highestEducation} />
                  <PreviewField label="School Name" value={profile.schoolName} />
                  <PreviewField label="Course" value={profile.educationCourse} />
                  <PreviewField label="Year Graduated" value={profile.yearGraduated} />
                </div>
              </article>

              <article className="profile-card">
                <div className="profile-card-head">
                  <div>
                    <p className="profile-section-kicker">Emergency Contact</p>
                  </div>
                </div>

                <div className="employee-profile-preview-fields">
                  <PreviewField label="Contact Name" value={profile.emergencyContactName} />
                  <PreviewField
                    label="Relationship"
                    value={profile.emergencyContactRelationship}
                  />
                  <PreviewField label="Contact Number" value={profile.emergencyContactNumber} />
                  <PreviewField
                    label="Contact Address"
                    value={profile.emergencyContactAddress}
                    wide
                  />
                </div>
              </article>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
