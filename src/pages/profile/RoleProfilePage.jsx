import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Camera,
  FileText,
  KeyRound,
  PenLine,
  Save,
  UserRound,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import PasswordRequirementList from '../../components/UI/PasswordRequirementList';
import SignaturePadField from '../../components/UI/SignaturePadField';
import {
  fetchMyProfile,
  updateMyProfile,
  updateMyServiceRecord,
} from '../../services/profileService';
import { buildApiUrl } from '../../services/api';
import { getDashboardPathForRole, getProfilePathForRole } from '../../utils/roles';
import { isPasswordPolicySatisfied } from '../../utils/passwordPolicy';

const PHONE_MAX_LENGTH = 11;
const DIGIT_ONLY_PROFILE_FIELDS = new Set(['contactNumber', 'emergencyContactNumber']);
const SIGNATURE_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PROFILE_IMAGE_FILE_TYPES = SIGNATURE_FILE_TYPES;
const FILE_MAX_BYTES = 5_242_880;

function buildProfileForm(profile = {}) {
  return {
    address: profile.address || '',
    civilStatus: profile.civilStatus || '',
    confirmPassword: '',
    contactNumber: profile.contactNumber || '',
    currentPassword: '',
    dateOfBirth: profile.dateOfBirth || '',
    departmentOrDivision: profile.departmentOrDivision || '',
    educationCourse: profile.educationCourse || '',
    email: profile.email || '',
    eSignatureUrl: profile.eSignatureUrl || '',
    employeeRecordId: profile.employeeRecordId || '',
    emergencyContactAddress: profile.emergencyContactAddress || '',
    emergencyContactName: profile.emergencyContactName || '',
    emergencyContactNumber: profile.emergencyContactNumber || '',
    emergencyContactRelationship: profile.emergencyContactRelationship || '',
    employeeId: profile.employeeId || '',
    fatherName: profile.fatherName || '',
    fullName: profile.fullName || '',
    gender: profile.gender || '',
    hasEmployeeRecord: Boolean(profile.hasEmployeeRecord),
    highestEducation: profile.highestEducation || '',
    motherName: profile.motherName || '',
    newPassword: '',
    positionOrRole: profile.positionOrRole || profile.role || '',
    profileImageFile: null,
    profileImageUrl: profile.profileImageUrl || '',
    role: profile.role || '',
    schoolName: profile.schoolName || '',
    spouseName: profile.spouseName || '',
    spouseOccupation: profile.spouseOccupation || '',
    yearGraduated: profile.yearGraduated || '',
  };
}

function getInitials(fullName) {
  const nameParts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (nameParts.length === 0) {
    return 'HR';
  }

  return nameParts.map((part) => part[0]?.toUpperCase() || '').join('');
}

function ProfileField({
  disabled = false,
  id,
  label,
  name,
  onChange,
  readOnly = false,
  type = 'text',
  value = '',
}) {
  return (
    <label className="profile-form-field" htmlFor={id}>
      <span className="profile-form-label">
        <span>{label}</span>
      </span>
      <input
        disabled={disabled}
        id={id}
        name={name || id}
        onChange={onChange}
        readOnly={readOnly}
        type={type}
        value={value}
      />
    </label>
  );
}

function ProfileSelectField({
  disabled = false,
  id,
  label,
  onChange,
  options = [],
  value = '',
}) {
  return (
    <label className="profile-form-field" htmlFor={id}>
      <span className="profile-form-label">
        <span>{label}</span>
      </span>
      <select disabled={disabled} id={id} name={id} onChange={onChange} value={value}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function ProfileTextareaField({
  disabled = false,
  id,
  label,
  name,
  onChange,
  rows = 4,
  value = '',
}) {
  return (
    <label className="profile-form-field profile-form-field-wide" htmlFor={id}>
      <span className="profile-form-label">
        <span>{label}</span>
      </span>
      <textarea
        disabled={disabled}
        id={id}
        name={name || id}
        onChange={onChange}
        rows={rows}
        value={value}
      />
    </label>
  );
}

export default function RoleProfilePage({
  expectedRole,
  onUserUpdate,
  roleLabel,
  user,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [profileForm, setProfileForm] = useState(() => buildProfileForm());
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSignaturePadOpen, setIsSignaturePadOpen] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [savedProfile, setSavedProfile] = useState(null);
  const [draftSignature, setDraftSignature] = useState('');
  const onUserUpdateRef = useRef(onUserUpdate);
  const profileImageInputRef = useRef(null);
  const signatureInputRef = useRef(null);
  const signaturePadRef = useRef(null);
  const visibleImageUrl = profileForm.profileImageUrl;
  const visibleSignatureUrl = profileForm.eSignatureUrl;
  const canEditEmployeeProfile = profileForm.hasEmployeeRecord;

  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setLoadError('');

      try {
        const response = await fetchMyProfile(user);
        const nextProfile = buildProfileForm(response.profile);

        if (!isMounted) {
          return;
        }

        setSavedProfile(nextProfile);
        setProfileForm(nextProfile);

        const nextSessionUser = response.sessionUser ?? null;

        if (
          nextSessionUser
          && (
            nextSessionUser.email !== user?.email
            || nextSessionUser.role !== user?.role
            || nextSessionUser.status !== user?.status
            || nextSessionUser.username !== user?.username
            || JSON.stringify(nextSessionUser.passwordExpiry ?? null)
              !== JSON.stringify(user?.passwordExpiry ?? null)
          )
        ) {
          onUserUpdateRef.current?.(nextSessionUser);
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error.response?.data?.message || 'Unable to load your profile right now.',
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const redirectPath = useMemo(() => {
    if (!user) {
      return '/';
    }

    if (user.role === expectedRole) {
      return '';
    }

    return getProfilePathForRole(user.role) || getDashboardPathForRole(user.role);
  }, [expectedRole, user]);

  useEffect(() => {
    if (!location.state?.openPasswordReset) {
      return;
    }

    setIsResetPasswordOpen(true);
    setIsEditing(false);
    setSaveError('');
    setSuccessMessage('');
    setProfileForm((currentForm) => ({
      ...currentForm,
      confirmPassword: '',
      currentPassword: '',
      newPassword: '',
    }));

    navigate(location.pathname, {
      replace: true,
      state: {},
    });
  }, [location.pathname, location.state, navigate]);

  if (redirectPath) {
    return <Navigate replace to={redirectPath} />;
  }

  const handleFieldChange = (event) => {
    const { name, value } = event.target;

    setSaveError('');
    setSuccessMessage('');
    setProfileForm((currentForm) => ({
      ...currentForm,
      [name]: DIGIT_ONLY_PROFILE_FIELDS.has(name)
        ? value.replace(/\D/g, '').slice(0, PHONE_MAX_LENGTH)
        : value,
    }));
  };

  const handleEditStart = () => {
    setIsEditing(true);
    setIsResetPasswordOpen(false);
    setSaveError('');
    setSuccessMessage('');
  };

  const handlePersonalDataSheetOpen = async () => {
    const employeeRecordId = String(profileForm.employeeRecordId || '').trim();

    if (!employeeRecordId) {
      await Swal.fire({
        confirmButtonText: 'OK',
        icon: 'warning',
        text: 'A linked employee record is required before a Personal Data Sheet can be opened.',
        title: 'Employee Record Required',
      });
      return;
    }

    window.open(
      buildApiUrl(`pds.php?employee_id=${encodeURIComponent(employeeRecordId)}&format=pdf`),
      '_blank',
      'noopener,noreferrer',
    );
  };

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';

    if (!file) {
      return;
    }

    setSaveError('');
    setSuccessMessage('');

    if (!canEditEmployeeProfile) {
      setSaveError('A linked employee record is required before a profile picture can be saved.');
      return;
    }

    if (!PROFILE_IMAGE_FILE_TYPES.includes(file.type)) {
      setSaveError('Please choose a JPG, PNG, GIF, or WebP profile picture.');
      return;
    }

    if (file.size > FILE_MAX_BYTES) {
      setSaveError('Profile picture must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';

      if (!result.startsWith('data:image/')) {
        setSaveError('The selected file could not be used as a profile picture.');
        return;
      }

      setProfileForm((currentForm) => ({
        ...currentForm,
        profileImageFile: file,
        profileImageUrl: result,
      }));
    };

    reader.onerror = () => setSaveError('Unable to read the selected profile picture.');
    reader.readAsDataURL(file);
  };

  const handleResetPasswordOpen = () => {
    setIsResetPasswordOpen(true);
    setIsEditing(false);
    setSaveError('');
    setSuccessMessage('');
    setProfileForm((currentForm) => ({
      ...currentForm,
      confirmPassword: '',
      currentPassword: '',
      newPassword: '',
    }));
  };

  const handleCancel = () => {
    if (savedProfile) {
      setProfileForm(savedProfile);
    }

    setIsEditing(false);
    setIsResetPasswordOpen(false);
    setIsSignaturePadOpen(false);
    setDraftSignature('');
    setSaveError('');
    setSuccessMessage('');
  };

  const handleSignatureUpload = async (nextSignature) => {
    if (!canEditEmployeeProfile) {
      setSaveError('A linked employee record is required before an e-signature can be saved.');
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setSuccessMessage('');

    try {
      const response = await updateMyServiceRecord(user, { eSignature: nextSignature });
      const nextProfile = buildProfileForm(response.profile);

      setSavedProfile(nextProfile);
      setProfileForm(nextProfile);
      setDraftSignature('');
      setIsSignaturePadOpen(false);

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: 'E-signature saved successfully.',
        width: '20rem',
      });
    } catch (error) {
      setSaveError(error.response?.data?.message || 'Unable to save e-signature.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignatureFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!SIGNATURE_FILE_TYPES.includes(file.type)) {
      setSaveError('Please choose a JPG, PNG, GIF, or WebP image.');
      return;
    }

    if (file.size > FILE_MAX_BYTES) {
      setSaveError('Signature image must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';

      if (!result.startsWith('data:image/')) {
        setSaveError('The selected file could not be used as an e-signature.');
        return;
      }

      void handleSignatureUpload(result);
    };

    reader.onerror = () => setSaveError('Unable to read the selected signature file.');
    reader.readAsDataURL(file);
  };

  const handleESignatureClick = async () => {
    setSaveError('');
    setSuccessMessage('');

    if (!canEditEmployeeProfile) {
      await Swal.fire({
        confirmButtonText: 'OK',
        icon: 'warning',
        text: 'A linked employee record is required before you can save an e-signature.',
        title: 'Employee Record Required',
      });
      return;
    }

    if (isEditing || isResetPasswordOpen) {
      await Swal.fire({
        confirmButtonText: 'OK',
        icon: 'info',
        text: 'Save or cancel your current profile changes first before updating your e-signature.',
        title: 'Finish Current Changes',
      });
      return;
    }

    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
      confirmButtonText: 'Upload Image',
      denyButtonColor: '#cb1747',
      denyButtonText: 'Use Signature Pad',
      icon: 'question',
      showCancelButton: true,
      showDenyButton: true,
      text: 'Choose how you want to add your electronic signature.',
      title: visibleSignatureUrl ? 'Update E-Signature' : 'Add E-Signature',
    });

    if (result.isConfirmed) {
      signatureInputRef.current?.click();
      return;
    }

    if (result.isDenied) {
      setDraftSignature(visibleSignatureUrl || '');
      setIsSignaturePadOpen(true);
    }
  };

  const handleSaveSignaturePad = async () => {
    const nextSignature = draftSignature || signaturePadRef.current?.getDataUrl() || '';

    if (!nextSignature) {
      setSaveError('Draw your e-signature first before saving.');
      return;
    }

    await handleSignatureUpload(nextSignature);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const isUpdatingPassword = isResetPasswordOpen;

    setSaveError('');
    setSuccessMessage('');

    if (isResetPasswordOpen) {
      if (
        !profileForm.currentPassword ||
        !profileForm.newPassword ||
        !profileForm.confirmPassword
      ) {
        await Swal.fire({
          confirmButtonText: 'OK',
          icon: 'warning',
          text: 'Please fill in the current, new, and confirm password fields before updating your password.',
          title: 'Missing Password Fields',
        });
        return;
      }
    }

    if (
      profileForm.currentPassword ||
      profileForm.newPassword ||
      profileForm.confirmPassword
    ) {
      if (
        !profileForm.currentPassword ||
        !profileForm.newPassword ||
        !profileForm.confirmPassword
      ) {
        setSaveError('Complete the current, new, and confirm password fields to change your password.');
        return;
      }

      if (profileForm.newPassword !== profileForm.confirmPassword) {
        setSaveError('New password and confirm password do not match.');
        return;
      }

      if (!isPasswordPolicySatisfied(profileForm.newPassword)) {
        setSaveError('New password does not meet the current security policy.');
        return;
      }
    }

    setIsSaving(true);

    try {
      const response = await updateMyProfile(user, profileForm);
      const nextProfile = buildProfileForm(response.profile);

      setSavedProfile(nextProfile);
      setProfileForm(nextProfile);
      setIsEditing(false);
      setSuccessMessage('');

      if (response.sessionUser) {
        onUserUpdate?.(response.sessionUser);
      }

      setIsResetPasswordOpen(false);

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: isUpdatingPassword
          ? 'Password updated successfully.'
          : (response.message || 'Profile updated successfully.'),
        width: '20rem',
      });
    } catch (error) {
      setSaveError(
        error.response?.data?.message || 'Unable to save your profile right now.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <section className="profile-page">
        <div className="profile-state-card">
          <strong>Loading your profile</strong>
          <p>Refreshing profile information and account settings.</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="profile-page">
        <div className="profile-state-card is-error">
          <strong>Profile unavailable</strong>
          <p>{loadError}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="profile-page">
      <section className="profile-hero-card">
        <div className="profile-avatar-block">
          <div className="profile-avatar-shell">
            {visibleImageUrl ? (
              <img
                alt={`${profileForm.fullName || 'User'} profile`}
                className="profile-avatar-image"
                src={visibleImageUrl}
              />
            ) : (
              <span className="profile-avatar-fallback">{getInitials(profileForm.fullName)}</span>
            )}
            {isEditing ? (
              <button
                aria-label="Upload profile picture"
                className="profile-avatar-upload-button"
                disabled={isSaving || !canEditEmployeeProfile}
                onClick={() => profileImageInputRef.current?.click()}
                title={
                  canEditEmployeeProfile
                    ? 'Upload profile picture'
                    : 'A linked employee record is required before uploading a profile picture.'
                }
                type="button"
              >
                <Camera size={18} strokeWidth={2.4} />
              </button>
            ) : null}
          </div>

          <div className="profile-avatar-copy">
            <p className="profile-kicker">Self-Service Profile</p>
            <h2>{profileForm.fullName || roleLabel}</h2>
            <div className="profile-badge-row">
              <span className="profile-badge">
                <BadgeCheck size={14} strokeWidth={2.2} />
                <span>{profileForm.positionOrRole || roleLabel}</span>
              </span>
              <span className="profile-badge">
                <Building2 size={14} strokeWidth={2.2} />
                <span>{profileForm.departmentOrDivision || 'No division assigned'}</span>
              </span>
              <span className="profile-badge">
                <PenLine size={14} strokeWidth={2.2} />
                <span>{visibleSignatureUrl ? 'E-signature ready' : 'No e-signature yet'}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="profile-hero-actions">
          {isEditing ? (
            <>
              <button
                className="user-modal-secondary"
                disabled={isSaving}
                onClick={handleCancel}
                type="button"
              >
                <X size={16} strokeWidth={2.2} />
                <span>Cancel</span>
              </button>
              <button className="user-management-add" disabled={isSaving} form="my-profile-form" type="submit">
                <Save size={16} strokeWidth={2.2} />
                <span>{isSaving ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </>
          ) : (
            <button className="user-management-add" onClick={handleEditStart} type="button">
              <UserRound size={16} strokeWidth={2.2} />
              <span>Edit Profile</span>
            </button>
          )}
          <button
            className="user-modal-secondary"
            disabled={!profileForm.employeeRecordId}
            onClick={() => void handlePersonalDataSheetOpen()}
            title={
              profileForm.employeeRecordId
                ? 'Open Personal Data Sheet'
                : 'A linked employee record is required before opening the Personal Data Sheet.'
            }
            type="button"
          >
            <FileText size={16} strokeWidth={2.2} />
            <span>Personal Data Sheet</span>
          </button>
          <button
            className="user-modal-secondary"
            disabled={isSaving}
            onClick={() => void handleESignatureClick()}
            type="button"
          >
            <PenLine size={16} strokeWidth={2.2} />
            <span>{visibleSignatureUrl ? 'Update E-Signature' : 'Add E-Signature'}</span>
          </button>
          <button className="user-modal-secondary" onClick={handleResetPasswordOpen} type="button">
            <KeyRound size={16} strokeWidth={2.2} />
            <span>Reset Password</span>
          </button>
        </div>
      </section>

      <input
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={handleProfileImageChange}
        ref={profileImageInputRef}
        type="file"
      />

      <input
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={handleSignatureFileChange}
        ref={signatureInputRef}
        type="file"
      />

      {saveError ? <p className="auth-error">{saveError}</p> : null}
      {successMessage ? <p className="auth-success">{successMessage}</p> : null}

      <form className="profile-grid" id="my-profile-form" onSubmit={handleSubmit}>
        <article className="profile-card">
          <div className="profile-card-head">
            <div>
              <p className="profile-section-kicker">Profile Information</p>
              <h3>Professional Details</h3>
            </div>
          </div>

          {!canEditEmployeeProfile ? (
            <p className="profile-inline-note">
              This account is not linked to an employee record yet, so only email and password changes are available.
            </p>
          ) : null}

          <div className="profile-form-grid">
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="fullName"
              label="Full Name"
              onChange={handleFieldChange}
              value={profileForm.fullName}
            />
            <ProfileField
              disabled
              id="positionOrRole"
              label="Position / Role"
              onChange={handleFieldChange}
              value={profileForm.positionOrRole}
            />
            <ProfileField
              disabled
              id="departmentOrDivision"
              label="Department / Division"
              onChange={handleFieldChange}
              value={profileForm.departmentOrDivision}
            />
            <ProfileField
              disabled
              id="employeeId"
              label="Employee ID"
              onChange={handleFieldChange}
              value={profileForm.employeeId}
            />
            <ProfileField
              disabled={!isEditing}
              id="profileEmail"
              label="Email Address"
              name="email"
              onChange={handleFieldChange}
              type="email"
              value={profileForm.email}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="contactNumber"
              label="Contact Number"
              onChange={handleFieldChange}
              value={profileForm.contactNumber}
            />
          </div>
        </article>

        <article className="profile-card">
          <div className="profile-card-head">
            <div>
              <p className="profile-section-kicker">Personal Information</p>
              <h3>Personal Details</h3>
            </div>
          </div>

          <div className="profile-form-grid">
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="dateOfBirth"
              label="Date of Birth"
              onChange={handleFieldChange}
              type="date"
              value={profileForm.dateOfBirth}
            />
            <ProfileSelectField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="gender"
              label="Gender"
              onChange={handleFieldChange}
              options={['Male', 'Female', 'Prefer not to say']}
              value={profileForm.gender}
            />
            <ProfileSelectField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="civilStatus"
              label="Civil Status"
              onChange={handleFieldChange}
              options={['Single', 'Married', 'Widowed', 'Separated', 'Divorced']}
              value={profileForm.civilStatus}
            />
            <ProfileTextareaField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="address"
              label="Address"
              onChange={handleFieldChange}
              value={profileForm.address}
            />
          </div>
        </article>

        <article className="profile-card">
          <div className="profile-card-head">
            <div>
              <p className="profile-section-kicker">Family Information</p>
              <h3>Family Details</h3>
            </div>
          </div>

          <div className="profile-form-grid">
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="spouseName"
              label="Spouse Name"
              onChange={handleFieldChange}
              value={profileForm.spouseName}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="spouseOccupation"
              label="Spouse Occupation"
              onChange={handleFieldChange}
              value={profileForm.spouseOccupation}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="fatherName"
              label="Father's Name"
              onChange={handleFieldChange}
              value={profileForm.fatherName}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="motherName"
              label="Mother's Name"
              onChange={handleFieldChange}
              value={profileForm.motherName}
            />
          </div>
        </article>

        <article className="profile-card">
          <div className="profile-card-head">
            <div>
              <p className="profile-section-kicker">Education</p>
              <h3>Educational Background</h3>
            </div>
          </div>

          <div className="profile-form-grid">
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="highestEducation"
              label="Highest Education"
              onChange={handleFieldChange}
              value={profileForm.highestEducation}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="schoolName"
              label="School Name"
              onChange={handleFieldChange}
              value={profileForm.schoolName}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="educationCourse"
              label="Degree / Course"
              onChange={handleFieldChange}
              value={profileForm.educationCourse}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="yearGraduated"
              label="Year Graduated"
              onChange={handleFieldChange}
              value={profileForm.yearGraduated}
            />
          </div>
        </article>

        <article className="profile-card">
          <div className="profile-card-head">
            <div>
              <p className="profile-section-kicker">Emergency Contact</p>
              <h3>Emergency Contact Details</h3>
            </div>
          </div>

          <div className="profile-form-grid">
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="emergencyContactName"
              label="Contact Name"
              onChange={handleFieldChange}
              value={profileForm.emergencyContactName}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="emergencyContactRelationship"
              label="Relationship"
              onChange={handleFieldChange}
              value={profileForm.emergencyContactRelationship}
            />
            <ProfileField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="emergencyContactNumber"
              label="Contact Number"
              onChange={handleFieldChange}
              value={profileForm.emergencyContactNumber}
            />
            <ProfileTextareaField
              disabled={!isEditing || !canEditEmployeeProfile}
              id="emergencyContactAddress"
              label="Contact Address"
              onChange={handleFieldChange}
              rows={3}
              value={profileForm.emergencyContactAddress}
            />
          </div>
        </article>

      </form>

      {isResetPasswordOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Account Security</p>
                <h3>Reset Password</h3>
              </div>

              <button className="user-modal-close" onClick={handleCancel} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form" id="reset-password-form" onSubmit={handleSubmit}>
              <ProfileField
                disabled={isSaving}
                id="currentPassword"
                label="Current Password"
                onChange={handleFieldChange}
                type="password"
                value={profileForm.currentPassword}
              />
              <ProfileField
                disabled={isSaving}
                id="newPassword"
                label="New Password"
                onChange={handleFieldChange}
                type="password"
                value={profileForm.newPassword}
              />
              <ProfileField
                disabled={isSaving}
                id="confirmPassword"
                label="Confirm Password"
                onChange={handleFieldChange}
                type="password"
                value={profileForm.confirmPassword}
              />

              {profileForm.newPassword ? (
                <div className="profile-password-policy">
                  <PasswordRequirementList password={profileForm.newPassword} />
                </div>
              ) : null}

              <div className="user-modal-actions">
                <button className="user-modal-secondary" onClick={handleCancel} type="button">
                  Cancel
                </button>
                <button className="user-modal-primary" disabled={isSaving} type="submit">
                  {isSaving ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {isSignaturePadOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">E-Signature</p>
                <h3>Draw Your Signature</h3>
              </div>

              <button
                className="user-modal-close"
                onClick={() => {
                  setDraftSignature('');
                  setIsSignaturePadOpen(false);
                }}
                type="button"
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <div className="user-modal-form">
              <SignaturePadField
                hint="Draw your e-signature inside the box, then click Save."
                label={<span>Signature Pad</span>}
                onChange={setDraftSignature}
                ref={signaturePadRef}
                value={draftSignature}
              />

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={() => {
                    setDraftSignature('');
                    setIsSignaturePadOpen(false);
                  }}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="user-management-add"
                  disabled={isSaving}
                  onClick={() => void handleSaveSignaturePad()}
                  type="button"
                >
                  {isSaving ? 'Saving...' : 'Save E-Signature'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

    </section>
  );
}
