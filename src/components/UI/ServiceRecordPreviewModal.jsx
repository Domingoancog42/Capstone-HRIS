import React, { useEffect, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { X, PenLine } from 'lucide-react';
import SignaturePadField from './SignaturePadField';
import { fetchMyProfile, updateMyServiceRecord } from '../../services/profileService';

const PHOTO_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const SIGNATURE_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const FILE_MAX_BYTES = 5_242_880;

function buildServiceRecord(profile = {}) {
  return {
    address: profile.address || '',
    civilStatus: profile.civilStatus || '',
    contactNumber: profile.contactNumber || '',
    dateHired: profile.dateHired || '',
    dateOfBirth: profile.dateOfBirth || '',
    departmentOrDivision: profile.departmentOrDivision || '',
    eSignatureUrl: profile.eSignatureUrl || profile.e_signature || profile.eSignature || '',
    email: profile.email || '',
    employeeId: profile.employeeId || '',
    employmentStatus: profile.employmentStatus || '',
    fullName: profile.fullName || '',
    gender: profile.gender || '',
    hasEmployeeRecord: Boolean(profile.hasEmployeeRecord),
    positionOrRole: profile.positionOrRole || profile.role || '',
    profileImageUrl: profile.profileImageUrl || '',
    role: profile.role || '',
    salaryRate: profile.salaryRate || '',
    status: profile.status || '',
  };
}

function formatDisplayDate(value) {
  if (!value) return 'Not specified';
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getDisplayValue(value) {
  const v = String(value ?? '').trim();
  return v || 'Not specified';
}

function getInitials(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (!parts.length) return 'SR';
  return parts.map((p) => p[0]?.toUpperCase() || '').join('');
}

function mergeServiceRecord(
  currentRecord,
  nextProfile,
  fallbackSignature = '',
  fallbackProfileImage = '',
) {
  const nextRecord = nextProfile ? buildServiceRecord(nextProfile) : {};

  return {
    ...currentRecord,
    ...nextRecord,
    eSignatureUrl: nextRecord.eSignatureUrl || fallbackSignature || currentRecord.eSignatureUrl || '',
    profileImageUrl: nextRecord.profileImageUrl || fallbackProfileImage || currentRecord.profileImageUrl || '',
  };
}

export default function ServiceRecordPreviewModal({ onClose, onProfileUpdated, user }) {
  const [record, setRecord] = useState(() => buildServiceRecord());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSignaturePadOpen, setIsSignaturePadOpen] = useState(false);
  const [draftSignature, setDraftSignature] = useState('');
  const photoInputRef = useRef(null);
  const signatureInputRef = useRef(null);
  const signaturePadRef = useRef(null);
  const logoImage = `${process.env.PUBLIC_URL}/MGB-logo.png`;

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setLoadError('');

    fetchMyProfile(user)
      .then((response) => {
        if (isMounted) setRecord(buildServiceRecord(response.profile));
      })
      .catch((error) => {
        if (isMounted)
          setLoadError(error.response?.data?.message || 'Unable to load service record.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => { isMounted = false; };
  }, [user]);

  // Prevent background scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const handleSignatureUpload = async (nextSignature) => {
    if (!record.hasEmployeeRecord) {
      setSaveError('A linked employee record is required before an e-signature can be saved.');
      return;
    }
    setIsSaving(true);
    setSaveError('');
    setSuccessMessage('');

    try {
      const response = await updateMyServiceRecord(user, { eSignature: nextSignature });
      setRecord((currentRecord) => mergeServiceRecord(currentRecord, response.profile, nextSignature));
      onProfileUpdated?.(response.profile);
      setDraftSignature('');
      setIsSignaturePadOpen(false);
      setSuccessMessage('E-signature saved successfully.');
    } catch (error) {
      setSaveError(error.response?.data?.message || 'Unable to save e-signature.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignatureFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;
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

  const handlePhotoUpload = async (nextFile, previewUrl = '') => {
    if (!record.hasEmployeeRecord) {
      setSaveError('A linked employee record is required before a profile photo can be saved.');
      return;
    }

    setIsSaving(true);
    setSaveError('');
    setSuccessMessage('');

    try {
      const response = await updateMyServiceRecord(user, { profileImageFile: nextFile });
      setRecord((currentRecord) =>
        mergeServiceRecord(currentRecord, response.profile, '', previewUrl),
      );
      onProfileUpdated?.(response.profile);
      setSuccessMessage('Profile photo updated successfully.');
    } catch (error) {
      setSaveError(error.response?.data?.message || 'Unable to save your profile photo.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!PHOTO_FILE_TYPES.includes(file.type)) {
      setSaveError('Please choose a JPG, PNG, GIF, or WebP image.');
      return;
    }

    if (file.size > FILE_MAX_BYTES) {
      setSaveError('Profile photo must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const previewUrl = typeof reader.result === 'string' ? reader.result : '';
      void handlePhotoUpload(file, previewUrl);
    };

    reader.onerror = () => setSaveError('Unable to read the selected profile image.');
    reader.readAsDataURL(file);
  };

  const handleESignatureClick = async () => {
    setSaveError('');
    setSuccessMessage('');

    const result = await Swal.fire({
      title: 'Add E-Signature',
      html: `
        <p style="color:#6b7280;margin-bottom:1.5rem;font-size:0.9rem;">
          Choose how you want to add your electronic signature.
        </p>
        <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;">
          <button
            id="swal-upload-btn"
            style="
              padding:0.75rem 1.5rem;
              background:linear-gradient(135deg,#2563eb,#1d4ed8);
              color:#fff;
              border:none;
              border-radius:0.5rem;
              font-size:0.9rem;
              font-weight:600;
              cursor:pointer;
              display:flex;
              align-items:center;
              gap:0.5rem;
            "
            onmouseover="this.style.opacity='0.85'"
            onmouseout="this.style.opacity='1'"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M8 12l4-4m0 0l4 4m-4-4v9"/></svg>
            Upload Image
          </button>
          <button
            id="swal-pad-btn"
            style="
              padding:0.75rem 1.5rem;
              background:linear-gradient(135deg,#7c3aed,#6d28d9);
              color:#fff;
              border:none;
              border-radius:0.5rem;
              font-size:0.9rem;
              font-weight:600;
              cursor:pointer;
              display:flex;
              align-items:center;
              gap:0.5rem;
            "
            onmouseover="this.style.opacity='0.85'"
            onmouseout="this.style.opacity='1'"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
            Signature Pad
          </button>
        </div>
      `,
      showConfirmButton: false,
      showCancelButton: true,
      cancelButtonText: 'Cancel',
      cancelButtonColor: '#6b7280',
      width: '420px',
      customClass: {
        container: 'sr-esig-swal-container',
      },
      didOpen: () => {
        document.getElementById('swal-upload-btn')?.addEventListener('click', () => {
          Swal.close({ isConfirmed: false, isDenied: false, isDismissed: false, value: 'upload' });
        });
        document.getElementById('swal-pad-btn')?.addEventListener('click', () => {
          Swal.close({ isConfirmed: false, isDenied: false, isDismissed: false, value: 'pad' });
        });
      },
    });

    if (result.value === 'upload') {
      signatureInputRef.current?.click();
    } else if (result.value === 'pad') {
      setDraftSignature('');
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

  return (
    <div className="sr-modal-backdrop" role="dialog" aria-modal="true" aria-label="Service Record Preview">
      <div className="sr-modal-shell">
        {/* Modal header controls */}
        <div className="sr-modal-controls">
          <span className="sr-modal-title-badge">Service Record Preview</span>
          <button className="sr-modal-close-btn" onClick={onClose} type="button" aria-label="Close">
            <X size={18} strokeWidth={2.2} />
          </button>
        </div>

        {/* Hidden file input */}
        <input
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={handlePhotoFileChange}
          ref={photoInputRef}
          type="file"
        />
        <input
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={handleSignatureFileChange}
          ref={signatureInputRef}
          type="file"
        />

        {/* Scrollable body */}
        <div className="sr-modal-body">
          {isLoading ? (
            <div className="sr-modal-state">
              <strong>Loading service record…</strong>
              <p>Fetching your employee details.</p>
            </div>
          ) : loadError ? (
            <div className="sr-modal-state is-error">
              <strong>Unable to load record</strong>
              <p>{loadError}</p>
            </div>
          ) : (
            <>
              {saveError && <p className="auth-error sr-modal-feedback">{saveError}</p>}
              {successMessage && <p className="auth-success sr-modal-feedback">{successMessage}</p>}

              {/* A4 Paper */}
              <div className="sr-a4-paper">
                {/* A4 Header */}
                <div className="sr-a4-header">
                  <img alt="MGB Logo" className="sr-a4-logo" src={logoImage} />
                  <div className="sr-a4-header-text">
                    <p className="sr-a4-republic">Republic of the Philippines</p>
                    <p className="sr-a4-dept">Department of Environment and Natural Resources</p>
                    <p className="sr-a4-bureau">Mines and Geosciences Bureau</p>
                  </div>
                </div>

                <div className="sr-a4-divider" />

                <h2 className="sr-a4-title">EMPLOYEE SERVICE RECORD</h2>

                {/* Photo + Name + Signature Row */}
                <div className="sr-a4-top-row">
                  {/* Photo */}
                  <div className="sr-a4-photo-box">
                    {record.profileImageUrl ? (
                      <img
                        alt={`${record.fullName || 'Employee'} profile`}
                        className="sr-a4-photo-img"
                        src={record.profileImageUrl}
                      />
                    ) : (
                      <span className="sr-a4-photo-fallback">{getInitials(record.fullName)}</span>
                    )}
                    <button
                      className="sr-a4-photo-btn"
                      disabled={isSaving}
                      onClick={() => photoInputRef.current?.click()}
                      type="button"
                    >
                      {isSaving ? 'Uploading...' : 'Upload Photo'}
                    </button>
                  </div>

                  {/* Name & basic info */}
                  <div className="sr-a4-name-block">
                    <p className="sr-a4-field-label">Full Name</p>
                    <p className="sr-a4-field-value sr-a4-name">{getDisplayValue(record.fullName)}</p>
                    <p className="sr-a4-field-label">Employee ID</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.employeeId)}</p>
                    <p className="sr-a4-field-label">Position / Designation</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.positionOrRole)}</p>
                    <p className="sr-a4-field-label">Department / Division</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.departmentOrDivision)}</p>
                  </div>

                  {/* E-Signature box */}
                  <div className="sr-a4-sig-box">
                    <p className="sr-a4-field-label">E-Signature</p>
                    <div className="sr-a4-sig-area">
                      {record.eSignatureUrl ? (
                        <img
                          alt="Employee e-signature"
                          className="sr-a4-sig-img"
                          src={record.eSignatureUrl}
                        />
                      ) : (
                        <span className="sr-a4-sig-placeholder">No signature</span>
                      )}
                    </div>
                    <button
                      className="sr-a4-sig-btn"
                      disabled={isSaving}
                      onClick={handleESignatureClick}
                      type="button"
                    >
                      <PenLine size={13} strokeWidth={2.2} />
                      <span>{record.eSignatureUrl ? 'Update Signature' : 'Add E-Signature'}</span>
                    </button>
                  </div>
                </div>

                <div className="sr-a4-divider" />

                {/* Details grid */}
                <div className="sr-a4-details-grid">
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Date of Birth</p>
                    <p className="sr-a4-field-value">{formatDisplayDate(record.dateOfBirth)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Gender</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.gender)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Civil Status</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.civilStatus)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Contact Number</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.contactNumber)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Email Address</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.email)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Employment Status</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.employmentStatus)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Salary Rate</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.salaryRate)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Date Hired</p>
                    <p className="sr-a4-field-value">{formatDisplayDate(record.dateHired)}</p>
                  </div>
                  <div className="sr-a4-detail-item">
                    <p className="sr-a4-field-label">Record Status</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.status)}</p>
                  </div>
                  <div className="sr-a4-detail-item sr-a4-detail-wide">
                    <p className="sr-a4-field-label">Address</p>
                    <p className="sr-a4-field-value">{getDisplayValue(record.address)}</p>
                  </div>
                </div>

                {/* Signature Pad inline block */}
                {isSignaturePadOpen ? (
                  <div className="sr-a4-pad-block">
                    <SignaturePadField
                      hint="Draw your e-signature inside the box, then click Save."
                      label={<span className="sr-a4-pad-label">Draw your signature</span>}
                      onChange={setDraftSignature}
                      ref={signaturePadRef}
                      value={draftSignature}
                    />
                    <div className="sr-a4-pad-actions">
                      <button
                        className="service-record-action-button is-secondary"
                        disabled={isSaving}
                        onClick={() => { setDraftSignature(''); setIsSignaturePadOpen(false); }}
                        type="button"
                      >
                        Cancel
                      </button>
                      <button
                        className="service-record-action-button"
                        disabled={isSaving}
                        onClick={() => void handleSaveSignaturePad()}
                        type="button"
                      >
                        {isSaving ? 'Saving…' : 'Save E-Signature'}
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* A4 Footer */}
                <div className="sr-a4-divider" />
                <div className="sr-a4-footer">
                  <p>This document is generated from the HRIS system and is for official reference only.</p>
                  <p>Date Printed: {new Date().toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
