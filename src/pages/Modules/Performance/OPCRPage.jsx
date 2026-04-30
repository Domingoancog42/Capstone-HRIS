import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';
import {
  createOpcrItem,
  createOpcrRecord,
  deleteOpcrItem,
  deleteOpcrRecord,
  fetchOpcrRecords,
  updateOpcrItem,
  updateOpcrRecord,
  updateOpcrStatus,
} from '../../../services/opcrService';
import {
  buildOpcrDocumentBody,
  buildOpcrDocumentHtml,
  formatBudget,
  formatRating,
  getAdjectivalRating,
  OPCR_DOCUMENT_STYLES,
} from './opcrDocument';

const STORAGE_KEYS = ['hris_user_session', 'hris_admin_session'];
const STATUS_ACTION_CONFIG = {
  approved: {
    confirmButtonText: 'Approve OPCR',
    confirmTitle: 'Approve this OPCR record?',
    confirmText: 'This will finalize the OPCR record for printing and final endorsement.',
    successText: 'The OPCR record has been approved.',
    successTitle: 'OPCR approved',
  },
  reviewed: {
    confirmButtonText: 'Mark Reviewed',
    confirmTitle: 'Mark this OPCR as reviewed?',
    confirmText: 'This marks the OPCR record as reviewed and ready for final approval.',
    successText: 'The OPCR record is now ready for approval.',
    successTitle: 'OPCR reviewed',
  },
};

function resolveSessionUser(user) {
  if (user) {
    return user;
  }

  if (typeof window === 'undefined') {
    return null;
  }

  for (const storageKey of STORAGE_KEYS) {
    try {
      const rawValue = window.localStorage.getItem(storageKey);

      if (!rawValue) {
        continue;
      }

      const parsedValue = JSON.parse(rawValue);

      if (parsedValue) {
        return parsedValue;
      }
    } catch (error) {
    }
  }

  return null;
}

function buildDefaultRecordForm(currentProfile, sessionUser, record = null) {
  if (record) {
    return {
      approved_by_name: record.signatories?.approved_by?.name || '',
      approved_by_title: record.signatories?.approved_by?.title || '',
      fiscal_year: record.fiscal_year ? String(record.fiscal_year) : '',
      office_name: record.office_name || '',
      period_label: record.period_label || '',
      prepared_by_name:
        record.signatories?.prepared_by?.name ||
        currentProfile?.full_name ||
        sessionUser?.username ||
        '',
      prepared_by_title:
        record.signatories?.prepared_by?.title ||
        currentProfile?.designation ||
        sessionUser?.role ||
        '',
      reviewed_by_name: record.signatories?.reviewed_by?.name || '',
      reviewed_by_title: record.signatories?.reviewed_by?.title || '',
    };
  }

  return {
    approved_by_name: '',
    approved_by_title: '',
    fiscal_year: '',
    office_name: '',
    period_label: '',
    prepared_by_name: currentProfile?.full_name || sessionUser?.username || '',
    prepared_by_title: currentProfile?.designation || sessionUser?.role || '',
    reviewed_by_name: '',
    reviewed_by_title: '',
  };
}

function buildDefaultItemForm(item = null) {
  if (item) {
    return {
      accountable_person: item.accountable_person || '',
      actual_accomplishment: item.actual_accomplishment || '',
      allotted_budget:
        item.allotted_budget === null || item.allotted_budget === undefined ? '' : item.allotted_budget,
      program_title: item.program_title || '',
      q1: item.q1 ?? '',
      q2: item.q2 ?? '',
      q3: item.q3 ?? '',
      q4: item.q4 ?? '',
      remarks: item.remarks || '',
      success_indicator: item.success_indicator || '',
      target: item.target || '',
    };
  }

  return {
    accountable_person: '',
    actual_accomplishment: '',
    allotted_budget: '',
    program_title: '',
    q1: '',
    q2: '',
    q3: '',
    q4: '',
    remarks: '',
    success_indicator: '',
    target: '',
  };
}

function computeDraftAverage(itemForm) {
  const ratingKeys = ['q1', 'q2', 'q3', 'q4'];
  const ratings = ratingKeys.map((key) => Number(itemForm[key]));

  if (ratings.some((rating) => !Number.isFinite(rating))) {
    return null;
  }

  return Number((ratings.reduce((sum, rating) => sum + rating, 0) / 4).toFixed(2));
}

function StatusPill({ status, label }) {
  return <span className={`opcr-status-pill is-${status || 'draft'}`}>{label || status}</span>;
}

function MessageStrip({ tone = 'info', children }) {
  return <div className={`opcr-message-strip is-${tone}`}>{children}</div>;
}

function RecordModal({
  form,
  isOpen,
  isSaving,
  onChange,
  onClose,
  onSubmit,
  showSignatories = true,
  title,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal opcr-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-section-kicker">OPCR Record</p>
            <h3>{title}</h3>
          </div>
          <button className="user-modal-close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <form className="user-modal-form" onSubmit={onSubmit}>
          <div className="opcr-modal-grid">
            <label className="user-modal-field" htmlFor="opcr-office-name">
              <span>Office</span>
              <input
                id="opcr-office-name"
                name="office_name"
                onChange={onChange}
                placeholder="e.g. Geosciences Division"
                required
                value={form.office_name}
              />
            </label>

            <label className="user-modal-field" htmlFor="opcr-fiscal-year">
              <span>Fiscal Year</span>
              <input
                id="opcr-fiscal-year"
                inputMode="numeric"
                max="2100"
                min="2000"
                name="fiscal_year"
                onChange={onChange}
                placeholder="e.g. 2026"
                required
                type="number"
                value={form.fiscal_year}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="opcr-period-label">
              <span>Period Label</span>
              <input
                id="opcr-period-label"
                name="period_label"
                onChange={onChange}
                placeholder="e.g. Annual"
                required
                value={form.period_label}
              />
            </label>
          </div>

          {showSignatories ? (
            <div className="opcr-modal-section">
              <div className="opcr-modal-section-heading">
                <strong>Signatories</strong>
                <p>These fields are printed in the final OPCR form.</p>
              </div>

              <div className="opcr-modal-grid">
                <label className="user-modal-field" htmlFor="prepared-by-name">
                  <span>Prepared by Name</span>
                  <input
                    id="prepared-by-name"
                    name="prepared_by_name"
                    onChange={onChange}
                    required
                    value={form.prepared_by_name}
                  />
                </label>

                <label className="user-modal-field" htmlFor="prepared-by-title">
                  <span>Prepared by Title</span>
                  <input
                    id="prepared-by-title"
                    name="prepared_by_title"
                    onChange={onChange}
                    required
                    value={form.prepared_by_title}
                  />
                </label>

                <label className="user-modal-field" htmlFor="reviewed-by-name">
                  <span>Reviewed by Name</span>
                  <input
                    id="reviewed-by-name"
                    name="reviewed_by_name"
                    onChange={onChange}
                    value={form.reviewed_by_name}
                  />
                </label>

                <label className="user-modal-field" htmlFor="reviewed-by-title">
                  <span>Reviewed by Title</span>
                  <input
                    id="reviewed-by-title"
                    name="reviewed_by_title"
                    onChange={onChange}
                    value={form.reviewed_by_title}
                  />
                </label>

                <label className="user-modal-field" htmlFor="approved-by-name">
                  <span>Approved by Name</span>
                  <input
                    id="approved-by-name"
                    name="approved_by_name"
                    onChange={onChange}
                    value={form.approved_by_name}
                  />
                </label>

                <label className="user-modal-field" htmlFor="approved-by-title">
                  <span>Approved by Title</span>
                  <input
                    id="approved-by-title"
                    name="approved_by_title"
                    onChange={onChange}
                    value={form.approved_by_title}
                  />
                </label>
              </div>
            </div>
          ) : null}

          <div className="user-modal-actions">
            <button className="user-modal-secondary" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="user-management-add" disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ItemModal({
  averagePreview,
  divisions,
  form,
  isOpen,
  isSaving,
  onChange,
  onClose,
  onSubmit,
  title,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal opcr-modal opcr-item-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-section-kicker">OPCR Item</p>
            <h3>{title}</h3>
          </div>
          <button className="user-modal-close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <form className="user-modal-form" onSubmit={onSubmit}>
          <div className="opcr-modal-grid">
            <label className="user-modal-field" htmlFor="opcr-program-title">
              <span>Program Title</span>
              <input
                id="opcr-program-title"
                name="program_title"
                onChange={onChange}
                required
                value={form.program_title}
              />
            </label>

            <label className="user-modal-field" htmlFor="opcr-target">
              <span>Success Indicator: FY Target</span>
              <input
                id="opcr-target"
                name="target"
                onChange={onChange}
                placeholder="e.g. FY 2026 - 1st Semester"
                required
                value={form.target}
              />
            </label>

            <label className="user-modal-field" htmlFor="opcr-allotted-budget">
              <span>Allotted Budget (MOOE Php '000)</span>
              <input
                id="opcr-allotted-budget"
                min="0"
                name="allotted_budget"
                onChange={onChange}
                placeholder="Optional budget amount"
                step="0.01"
                type="number"
                value={form.allotted_budget}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="opcr-success-indicator">
              <span>Success Indicator: Current Period</span>
              <textarea
                id="opcr-success-indicator"
                name="success_indicator"
                onChange={onChange}
                required
                rows={4}
                value={form.success_indicator}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="opcr-actual-accomplishment">
              <span>Actual Accomplishment (Optional)</span>
              <textarea
                id="opcr-actual-accomplishment"
                name="actual_accomplishment"
                onChange={onChange}
                rows={4}
                value={form.actual_accomplishment}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="opcr-accountable-person">
              <span>Division / Individuals Accountable</span>
              <select
                id="opcr-accountable-person"
                name="accountable_person"
                onChange={onChange}
                required
                value={form.accountable_person}
              >
                <option value="">Select Division</option>
                {divisions.map((division) => (
                  <option key={division.id} value={division.name}>
                    {division.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="opcr-rating-grid">
            {['q1', 'q2', 'q3', 'q4'].map((key) => (
              <label className="user-modal-field" htmlFor={`opcr-${key}`} key={key}>
                <span>{key.toUpperCase()}</span>
                <input
                  id={`opcr-${key}`}
                  max="5"
                  min="0"
                  name={key}
                  onChange={onChange}
                  required
                  step="0.01"
                  type="number"
                  value={form[key]}
                />
              </label>
            ))}
          </div>

          <div className="opcr-item-average-preview">
            <span>Computed Row Rating</span>
            <strong>{averagePreview === null ? '--' : formatRating(averagePreview)}</strong>
            <small>{averagePreview === null ? 'Awaiting all quarterly ratings' : getAdjectivalRating(averagePreview)}</small>
          </div>

          <label className="user-modal-field" htmlFor="opcr-item-remarks">
            <span>Remarks</span>
            <textarea
              id="opcr-item-remarks"
              name="remarks"
              onChange={onChange}
              rows={3}
              value={form.remarks}
            />
          </label>

          <div className="user-modal-actions">
            <button className="user-modal-secondary" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="user-management-add" disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : 'Save Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OPCRPage({ user }) {
  const sessionUser = resolveSessionUser(user);
  const sessionUserId = sessionUser?.id || '';
  const sessionUserEmail = sessionUser?.email || '';
  const sessionUserRole = sessionUser?.role || '';
  const sessionUsername = sessionUser?.username || '';
  const [records, setRecords] = useState([]);
  const [currentProfile, setCurrentProfile] = useState(null);
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [activeTab, setActiveTab] = useState('encoding');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [pageNotice, setPageNotice] = useState('');
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);
  const [recordForm, setRecordForm] = useState(() =>
    buildDefaultRecordForm(null, sessionUser),
  );
  const [itemForm, setItemForm] = useState(() => buildDefaultItemForm());
  const [divisions, setDivisions] = useState([]);

  const activeRecord =
    records.find((record) => Number(record.id) === Number(selectedRecordId)) || null;
  const activeRecordPermissions = activeRecord?.permissions || {};
  const activeItemCount = activeRecord?.metrics?.item_count || 0;
  const canReviewRecord = Boolean(activeRecordPermissions.can_review);
  const canApproveRecord = Boolean(activeRecordPermissions.can_approve);
  const reviewActionDisabled = isSaving || !canReviewRecord || activeItemCount === 0;
  const approveActionDisabled = isSaving || !canApproveRecord;
  const reviewActionTitle = canReviewRecord
    ? activeItemCount === 0
      ? 'Add at least one encoded item before reviewing the OPCR.'
      : 'Mark Reviewed'
    : sessionUserRole === 'Admin'
      ? 'Review is only available for OPCR records that are still in draft or submitted.'
      : 'Only an admin can review a draft or submitted OPCR record.';
  const approveActionTitle = canApproveRecord
    ? 'Approve OPCR'
    : sessionUserRole === 'Admin'
      ? 'Approval becomes available after the OPCR is reviewed.'
      : 'Only an admin can approve a reviewed OPCR record.';
  const itemAveragePreview = computeDraftAverage(itemForm);
  const activeOwnerName =
    activeRecord?.owner?.full_name || activeRecord?.owner?.name || 'Record owner';

  useEffect(() => {
    let isMounted = true;

    const loadRecords = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await fetchOpcrRecords();

        if (!isMounted) {
          return;
        }

        const nextRecords = Array.isArray(response.records) ? response.records : [];
        setCurrentProfile(response.current_profile || null);
        setRecords(nextRecords);
        setSelectedRecordId((currentRecordId) => {
          if (currentRecordId && nextRecords.some((record) => Number(record.id) === Number(currentRecordId))) {
            return currentRecordId;
          }

          return nextRecords[0]?.id ?? null;
        });
        setRecordForm(
          buildDefaultRecordForm(response.current_profile || null, {
            email: sessionUserEmail,
            id: sessionUserId,
            role: sessionUserRole,
            username: sessionUsername,
          }),
        );
      } catch (error) {
        if (isMounted) {
          setPageError(error.response?.data?.message || 'Unable to load OPCR records right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadRecords();

    return () => {
      isMounted = false;
    };
  }, [sessionUserEmail, sessionUserId, sessionUserRole, sessionUsername]);

  useEffect(() => {
    let isMounted = true;

    const loadDivisions = async () => {
      try {
        const response = await api.get('/divisions.php');
        if (!isMounted) {
          return;
        }
        const nextDivisions = Array.isArray(response.data?.divisions) ? response.data.divisions : [];
        setDivisions(nextDivisions);
      } catch (error) {
      }
    };

    void loadDivisions();

    return () => {
      isMounted = false;
    };
  }, []);

  const upsertRecord = (nextRecord, shouldSelect = true) => {
    if (!nextRecord) {
      return;
    }

    setRecords((currentRecords) => {
      const recordExists = currentRecords.some((record) => Number(record.id) === Number(nextRecord.id));
      const mergedRecords = recordExists
        ? currentRecords.map((record) => (Number(record.id) === Number(nextRecord.id) ? nextRecord : record))
        : [nextRecord, ...currentRecords];

      return [...mergedRecords].sort((left, right) => {
        const leftValue = Date.parse(left.created_at || '') || 0;
        const rightValue = Date.parse(right.created_at || '') || 0;
        return rightValue - leftValue;
      });
    });

    if (shouldSelect) {
      setSelectedRecordId(nextRecord.id);
    }
  };

  const removeRecordFromState = (recordId) => {
    const remainingRecords = records.filter((record) => Number(record.id) !== Number(recordId));
    setRecords(remainingRecords);
    setSelectedRecordId((currentRecordId) =>
      Number(currentRecordId) === Number(recordId) ? remainingRecords[0]?.id ?? null : currentRecordId,
    );
  };

  const openCreateRecordModal = () => {
    setPageError('');
    setPageNotice('');
    setEditingRecordId(null);
    setRecordForm(buildDefaultRecordForm(currentProfile, sessionUser));
    setIsRecordModalOpen(true);
  };

  const openEditRecordModal = () => {
    if (!activeRecord) {
      return;
    }

    setPageError('');
    setPageNotice('');
    setEditingRecordId(activeRecord.id);
    setRecordForm(buildDefaultRecordForm(currentProfile, sessionUser, activeRecord));
    setIsRecordModalOpen(true);
  };

  const openCreateItemModal = () => {
    setPageError('');
    setPageNotice('');
    setEditingItemId(null);
    setItemForm(buildDefaultItemForm());
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item) => {
    setPageError('');
    setPageNotice('');
    setEditingItemId(item.id);
    setItemForm(buildDefaultItemForm(item));
    setIsItemModalOpen(true);
  };

  const handleRecordFormChange = (event) => {
    const { name, value } = event.target;

    setRecordForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  };

  const handleItemFormChange = (event) => {
    const { name, value } = event.target;

    setItemForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  };

  const handleRecordSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = editingRecordId
        ? await updateOpcrRecord(editingRecordId, recordForm)
        : await createOpcrRecord(recordForm);

      upsertRecord(response.record);
      setPageNotice(response.message || 'OPCR record saved successfully.');
      setIsRecordModalOpen(false);
      setEditingRecordId(null);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'success',
        text: response.message || 'OPCR record saved successfully.',
        title: editingRecordId ? 'OPCR record updated' : 'OPCR record created',
      });
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || 'Unable to save the OPCR record.';
      setPageError(errorMessage);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'error',
        text: errorMessage,
        title: 'Save failed',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleItemSubmit = async (event) => {
    event.preventDefault();

    if (!activeRecord) {
      setPageError('Create or select an OPCR record first.');
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = editingItemId
        ? await updateOpcrItem(editingItemId, itemForm)
        : await createOpcrItem(activeRecord.id, itemForm);

      upsertRecord(response.record);
      setPageNotice(response.message || 'OPCR item saved successfully.');
      setIsItemModalOpen(false);
      setEditingItemId(null);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'success',
        text: response.message || 'OPCR item saved successfully.',
        title: editingItemId ? 'OPCR item updated' : 'OPCR item created',
      });
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || 'Unable to save the OPCR item.';
      setPageError(errorMessage);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'error',
        text: errorMessage,
        title: 'Save failed',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Delete this OPCR item? This cannot be undone.')) {
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = await deleteOpcrItem(itemId);
      upsertRecord(response.record, false);
      setPageNotice(response.message || 'OPCR item deleted successfully.');
    } catch (error) {
      setPageError(error.response?.data?.message || 'Unable to delete the OPCR item.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecord = async () => {
    if (!activeRecord) {
      return;
    }

    if (!window.confirm('Delete this draft OPCR record and all its items?')) {
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = await deleteOpcrRecord(activeRecord.id);
      removeRecordFromState(activeRecord.id);
      setPageNotice(response.message || 'OPCR record deleted successfully.');
    } catch (error) {
      setPageError(error.response?.data?.message || 'Unable to delete the OPCR record.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (!activeRecord) {
      return;
    }

    const actionConfig = STATUS_ACTION_CONFIG[status];
    if (!actionConfig) {
      return;
    }

    if (status === 'reviewed' && activeItemCount === 0) {
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'warning',
        text: 'Add at least one encoded OPCR item before reviewing the record.',
        title: 'Nothing to review yet',
      });
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      confirmButtonText: actionConfig.confirmButtonText,
      focusCancel: true,
      icon: status === 'approved' ? 'warning' : 'question',
      reverseButtons: true,
      showCancelButton: true,
      text: actionConfig.confirmText,
      title: actionConfig.confirmTitle,
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = await updateOpcrStatus(activeRecord.id, status);
      upsertRecord(response.record, false);
      setPageNotice(response.message || 'OPCR status updated successfully.');
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'success',
        text: response.message || actionConfig.successText,
        title: actionConfig.successTitle,
      });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Unable to update the OPCR status.';
      setPageError(errorMessage);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'error',
        text: errorMessage,
        title: 'Status update failed',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const openPrintableWindow = (intent = 'print') => {
    if (!activeRecord) {
      setPageError('Select an OPCR record first.');
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError(
        intent === 'pdf'
          ? 'Please allow pop-ups in your browser to export the OPCR as PDF.'
          : 'Please allow pop-ups in your browser to print the OPCR form.',
      );
      return;
    }

    printWindow.document.open();
    printWindow.document.write(buildOpcrDocumentHtml(activeRecord));
    printWindow.document.close();

    if (intent === 'pdf') {
      setPageNotice('Choose "Save as PDF" in the browser print dialog to export a PDF copy.');
    }
  };

  if (isLoading) {
    return (
      <section className="opcr-page">
        <div className="profile-state-card">
          <strong>Loading OPCR workspace</strong>
          <p>Preparing the encoding form, saved items, and generated OPCR view.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="opcr-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Performance Management</p>
          <h2>Office Performance Commitment and Review</h2>
        </div>
        <p className="dashboard-section-copy">
          Encode OPCR items one row at a time, keep drafts editable before submission, and render the
          final form from saved data.
        </p>
      </div>

      <div className="opcr-control-card">
        <div className="opcr-record-picker">
          <label htmlFor="opcr-record-select">OPCR Record</label>
          <select
            id="opcr-record-select"
            onChange={(event) => setSelectedRecordId(Number(event.target.value) || null)}
            value={selectedRecordId || ''}
          >
            <option value="">Select OPCR record</option>
            {records.map((record) => (
              <option key={record.id} value={record.id}>
                {record.fiscal_year} | {record.period_label} | {record.office_name}
                {sessionUser?.role === 'Admin' ? ` | ${record.owner?.full_name || record.owner?.name || 'Owner'}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="opcr-action-row">
          <button className="user-management-add" onClick={openCreateRecordModal} type="button">
            Add OPCR Record
          </button>

          {activeRecord && activeRecordPermissions.can_edit ? (
            <button className="user-modal-secondary" onClick={openEditRecordModal} type="button">
              Edit Details
            </button>
          ) : null}

          {activeRecord && activeRecordPermissions.can_delete ? (
            <button className="opcr-danger-button" onClick={handleDeleteRecord} type="button">
              Delete Record
            </button>
          ) : null}
        </div>
      </div>

      {pageError ? <MessageStrip tone="error">{pageError}</MessageStrip> : null}
      {pageNotice ? <MessageStrip tone="success">{pageNotice}</MessageStrip> : null}

      {!activeRecord ? (
        <div className="opcr-empty-state">
          <strong>No OPCR record selected</strong>
          <p>Create a new OPCR record to start encoding items one row at a time.</p>
        </div>
      ) : (
        <>
          <div className="opcr-summary-grid">
            <article className="dashboard-card dashboard-card-primary opcr-summary-card">
              <p className="dashboard-card-label">Office</p>
              <h2>{activeRecord.office_name}</h2>
              <p>
                FY {activeRecord.fiscal_year} | {activeRecord.period_label}
              </p>
            </article>

            <article className="dashboard-card opcr-summary-card">
              <p className="dashboard-card-label">Status</p>
              <h2>
                <StatusPill label={activeRecord.status_label} status={activeRecord.status} />
              </h2>
              <p>Owner: {activeOwnerName}</p>
            </article>

            <article className="dashboard-card opcr-summary-card">
              <p className="dashboard-card-label">Final Average</p>
              <h2>{formatRating(activeRecord.metrics?.final_average_rating)}</h2>
              <p>{activeRecord.metrics?.adjectival_rating || 'Not Yet Rated'}</p>
            </article>

            <article className="dashboard-card opcr-summary-card">
              <p className="dashboard-card-label">Encoded Items</p>
              <h2>{activeRecord.metrics?.item_count || 0}</h2>
              <p>{activeRecord.metrics?.rated_item_count || 0} rated rows</p>
            </article>
          </div>

          <div className="opcr-tab-row">
            <button
              className={`opcr-tab-button${activeTab === 'encoding' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('encoding')}
              type="button"
            >
              Encoding View
            </button>
            <button
              className={`opcr-tab-button${activeTab === 'final' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('final')}
              type="button"
            >
              Final OPCR View
            </button>
          </div>

          {activeTab === 'encoding' ? (
            <>
              <section className="opcr-panel">
                <div className="opcr-panel-header">
                  <div>
                    <h3>Encoded Items</h3>
                    <p>Rows are saved individually and grouped by program in the final OPCR output.</p>
                  </div>

                  <div className="opcr-panel-actions">
                    <button
                      className="opcr-inline-button opcr-status-action-button is-review"
                      disabled={reviewActionDisabled}
                      onClick={() => void handleStatusChange('reviewed')}
                      title={reviewActionTitle}
                      type="button"
                    >
                      <ShieldCheck size={15} strokeWidth={2.2} />
                      <span>Review</span>
                    </button>

                    <button
                      className="opcr-inline-button opcr-status-action-button is-approve"
                      disabled={approveActionDisabled}
                      onClick={() => void handleStatusChange('approved')}
                      title={approveActionTitle}
                      type="button"
                    >
                      <CheckCircle2 size={15} strokeWidth={2.2} />
                      <span>Approve</span>
                    </button>

                    {activeRecordPermissions.can_edit ? (
                      <button className="user-management-add" onClick={openCreateItemModal} type="button">
                        Add Item
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="opcr-table-wrap">
                  <table className="opcr-preview-table">
                    <thead>
                      <tr>
                        <th>OOPAP</th>
                        <th>{`FY ${activeRecord.fiscal_year}`}</th>
                        <th>{activeRecord.period_label}</th>
                        <th>Allotted Budget</th>
                        <th>Division / Individuals Accountable</th>
                        <th>Actual Accomp.</th>
                        <th>Q1</th>
                        <th>Q2</th>
                        <th>Q3</th>
                        <th>Q4</th>
                        <th>Average</th>
                        <th>Remarks</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeRecord.items || []).length === 0 ? (
                        <tr>
                          <td className="opcr-empty-row" colSpan="12">
                            No OPCR items saved yet. Use the Add Item button to encode row-by-row.
                          </td>
                        </tr>
                      ) : (
                        activeRecord.items.map((item) => (
                          <tr key={item.id}>
                            <td>{item.program_title}</td>
                            <td>{item.target}</td>
                            <td>{item.success_indicator}</td>
                            <td>{formatBudget(item.allotted_budget)}</td>
                            <td>{item.accountable_person}</td>
                            <td>{item.actual_accomplishment}</td>
                            <td>{formatRating(item.q1)}</td>
                            <td>{formatRating(item.q2)}</td>
                            <td>{formatRating(item.q3)}</td>
                            <td>{formatRating(item.q4)}</td>
                            <td>
                              <strong>{formatRating(item.row_average)}</strong>
                              <div className="opcr-cell-meta">{item.adjectival_rating}</div>
                            </td>
                            <td>{item.remarks || '--'}</td>
                            <td>
                              <div className="opcr-inline-actions">
                                {activeRecordPermissions.can_edit ? (
                                  <button
                                    className="opcr-inline-button"
                                    onClick={() => openEditItemModal(item)}
                                    type="button"
                                  >
                                    Edit
                                  </button>
                                ) : null}

                                {activeRecordPermissions.can_edit ? (
                                  <button
                                    className="opcr-inline-button is-danger"
                                    onClick={() => void handleDeleteItem(item.id)}
                                    type="button"
                                  >
                                    Delete
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <section className="opcr-panel">
              <div className="opcr-panel-header">
                <div>
                  <h3>Formatted OPCR</h3>
                  <p>Dynamic grouped rendering based on saved data, computed row ratings, and signatories.</p>
                </div>

                <div className="opcr-panel-actions">
                  <button className="user-modal-secondary" onClick={() => openPrintableWindow('print')} type="button">
                    Print
                  </button>
                  <button className="user-management-add" onClick={() => openPrintableWindow('pdf')} type="button">
                    Export PDF
                  </button>
                </div>
              </div>

              <div className="opcr-document-preview-frame">
                <style>{OPCR_DOCUMENT_STYLES}</style>
                <div dangerouslySetInnerHTML={{ __html: buildOpcrDocumentBody(activeRecord) }} />
              </div>
            </section>
          )}
        </>
      )}

      <RecordModal
        form={recordForm}
        isOpen={isRecordModalOpen}
        isSaving={isSaving}
        onChange={handleRecordFormChange}
        onClose={() => setIsRecordModalOpen(false)}
        onSubmit={handleRecordSubmit}
        showSignatories={Boolean(editingRecordId)}
        title={editingRecordId ? 'Edit OPCR Record' : 'Create OPCR Record'}
      />

      <ItemModal
        averagePreview={itemAveragePreview}
        divisions={divisions}
        form={itemForm}
        isOpen={isItemModalOpen}
        isSaving={isSaving}
        onChange={handleItemFormChange}
        onClose={() => setIsItemModalOpen(false)}
        onSubmit={handleItemSubmit}
        title={editingItemId ? 'Edit OPCR Item' : 'Add OPCR Item'}
      />
    </section>
  );
}
