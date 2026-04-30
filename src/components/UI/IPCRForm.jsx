import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import {
  createIpcrItem,
  createIpcrRecord,
  deleteIpcrItem,
  deleteIpcrRecord,
  fetchIpcrRecords,
  updateIpcrItem,
  updateIpcrRecord,
  updateIpcrStatus,
} from '../../services/ipcrService';
import {
  buildIpcrTemplatePreview,
  computeIpcrFinalAverage,
  computeIpcrItemAverage,
  createDefaultIpcrDraft,
  getIpcrAdjectivalRating,
} from '../../services/ipcrTemplateService';

const STORAGE_KEYS = ['hris_user_session', 'hris_admin_session'];
const STATUS_ACTION_CONFIG = {
  approved: {
    confirmButtonText: 'Approve IPCR',
    confirmTitle: 'Approve this IPCR record?',
    confirmText: 'This will finalize the IPCR record for printing and final endorsement.',
    successText: 'The IPCR record has been approved.',
    successTitle: 'IPCR approved',
  },
  reviewed: {
    confirmButtonText: 'Mark Reviewed',
    confirmTitle: 'Mark this IPCR as reviewed?',
    confirmText: 'This marks the IPCR record as reviewed and ready for final approval.',
    successText: 'The IPCR record is now ready for approval.',
    successTitle: 'IPCR reviewed',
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

function toInputDate(value) {
  if (!value) {
    return '';
  }

  const normalizedValue = String(value);
  const inputDateMatch = normalizedValue.match(/^\d{4}-\d{2}-\d{2}/);

  if (inputDateMatch) {
    return inputDateMatch[0];
  }

  const parsedDate = new Date(normalizedValue);
  return Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toISOString().slice(0, 10);
}

function formatScore(value) {
  if (value === null || value === undefined || value === '') {
    return '--';
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue.toFixed(2) : '--';
}

function buildProfileDefaults(currentProfile, sessionUser) {
  return {
    departmentOrDivision: currentProfile?.division || 'Unassigned Division',
    fullName:
      currentProfile?.full_name ||
      sessionUser?.name ||
      sessionUser?.username ||
      sessionUser?.email ||
      '',
    positionOrRole: currentProfile?.designation || sessionUser?.role || 'Employee',
  };
}

function buildRecordForm(currentProfile, sessionUser, record = null) {
  if (record) {
    const signatories = record.signatories || {};

    return {
      approvedByName: signatories.approved_by?.name || '',
      approvedByTitle: signatories.approved_by?.title || '',
      approvedDate: toInputDate(signatories.approved_by?.date || record.approved_at),
      assessedByName: signatories.assessed_by?.name || '',
      assessedByTitle: signatories.assessed_by?.title || '',
      assessedDate: toInputDate(signatories.assessed_by?.date),
      commentsAndRecommendations: record.comments_and_recommendations || '',
      discussedWithDate: toInputDate(signatories.discussed_with?.date),
      discussedWithName: signatories.discussed_with?.name || '',
      discussedWithTitle: signatories.discussed_with?.title || '',
      division: record.division || '',
      employeeName: record.employee_name || '',
      employeePosition: record.employee_position || '',
      finalRatingByDate: toInputDate(signatories.final_rating_by?.date),
      finalRatingByName: signatories.final_rating_by?.name || '',
      finalRatingByTitle: signatories.final_rating_by?.title || '',
      office: record.office || '',
      periodCovered: record.period_covered || '',
      rateeDate: toInputDate(record.ratee_date),
      reviewedByName: signatories.reviewed_by?.name || '',
      reviewedByTitle: signatories.reviewed_by?.title || '',
      reviewedDate: toInputDate(signatories.reviewed_by?.date || record.reviewed_at),
    };
  }

  const defaultDraft = createDefaultIpcrDraft(
    buildProfileDefaults(currentProfile, sessionUser),
    sessionUser || {},
  );

  return {
    approvedByName: defaultDraft.approvedByName || '',
    approvedByTitle: defaultDraft.approvedByTitle || '',
    approvedDate: defaultDraft.approvedDate || '',
    assessedByName: defaultDraft.assessedByName || '',
    assessedByTitle: defaultDraft.assessedByTitle || '',
    assessedDate: defaultDraft.assessedDate || '',
    commentsAndRecommendations: defaultDraft.commentsAndRecommendations || '',
    discussedWithDate: defaultDraft.discussedWithDate || '',
    discussedWithName: defaultDraft.discussedWithName || '',
    discussedWithTitle: defaultDraft.discussedWithTitle || '',
    division: defaultDraft.division || '',
    employeeName: defaultDraft.employeeName || '',
    employeePosition: defaultDraft.employeePosition || '',
    finalRatingByDate: defaultDraft.finalRatingByDate || '',
    finalRatingByName: defaultDraft.finalRatingByName || '',
    finalRatingByTitle: defaultDraft.finalRatingByTitle || '',
    office: defaultDraft.office || '',
    periodCovered: defaultDraft.periodCovered || '',
    rateeDate: defaultDraft.rateeDate || '',
    reviewedByName: defaultDraft.reviewedByName || '',
    reviewedByTitle: defaultDraft.reviewedByTitle || '',
    reviewedDate: defaultDraft.reviewedDate || '',
  };
}

function readItemValue(item, camelKey, snakeKey) {
  if (!item) {
    return undefined;
  }

  return item[camelKey] ?? item[snakeKey];
}

function buildItemForm(item = null, fallbackItem = null) {
  return {
    accomplishment: readItemValue(item, 'accomplishment', 'accomplishment') || '',
    e2: readItemValue(item, 'e2', 'e2') ?? '',
    groupLabel:
      readItemValue(item, 'groupLabel', 'group_label') ??
      readItemValue(fallbackItem, 'groupLabel', 'group_label') ??
      '',
    output: readItemValue(item, 'output', 'output') || '',
    programTitle:
      readItemValue(item, 'programTitle', 'program_title') ??
      readItemValue(fallbackItem, 'programTitle', 'program_title') ??
      '',
    q1: readItemValue(item, 'q1', 'q1') ?? '',
    remarks: readItemValue(item, 'remarks', 'remarks') || '',
    sectionTitle:
      readItemValue(item, 'sectionTitle', 'section_title') ??
      readItemValue(fallbackItem, 'sectionTitle', 'section_title') ??
      '',
    successIndicator: readItemValue(item, 'successIndicator', 'success_indicator') || '',
    t3: readItemValue(item, 't3', 't3') ?? '',
  };
}

function buildRecordPayload(form) {
  return {
    approved_by_name: form.approvedByName,
    approved_by_title: form.approvedByTitle,
    approved_date: form.approvedDate,
    assessed_by_name: form.assessedByName,
    assessed_by_title: form.assessedByTitle,
    assessed_date: form.assessedDate,
    comments_and_recommendations: form.commentsAndRecommendations,
    discussed_with_date: form.discussedWithDate,
    discussed_with_name: form.discussedWithName,
    discussed_with_title: form.discussedWithTitle,
    division: form.division,
    employee_name: form.employeeName,
    employee_position: form.employeePosition,
    final_rating_by_date: form.finalRatingByDate,
    final_rating_by_name: form.finalRatingByName,
    final_rating_by_title: form.finalRatingByTitle,
    office: form.office,
    period_covered: form.periodCovered,
    ratee_date: form.rateeDate,
    reviewed_by_name: form.reviewedByName,
    reviewed_by_title: form.reviewedByTitle,
    reviewed_date: form.reviewedDate,
  };
}

function buildItemPayload(form) {
  return {
    accomplishment: form.accomplishment,
    e2: form.e2,
    group_label: form.groupLabel,
    output: form.output,
    program_title: form.programTitle,
    q1: form.q1,
    remarks: form.remarks,
    section_title: form.sectionTitle,
    success_indicator: form.successIndicator,
    t3: form.t3,
  };
}

function buildTemplateDraftFromRecord(record) {
  if (!record) {
    return null;
  }

  const signatories = record.signatories || {};

  return {
    approvedByName: signatories.approved_by?.name || '',
    approvedByTitle: signatories.approved_by?.title || '',
    approvedDate: signatories.approved_by?.date || record.approved_at || '',
    assessedByName: signatories.assessed_by?.name || '',
    assessedByTitle: signatories.assessed_by?.title || '',
    assessedDate: signatories.assessed_by?.date || '',
    commentsAndRecommendations: record.comments_and_recommendations || '',
    discussedWithDate: signatories.discussed_with?.date || '',
    discussedWithName: signatories.discussed_with?.name || '',
    discussedWithTitle: signatories.discussed_with?.title || '',
    division: record.division || '',
    employeeName: record.employee_name || '',
    employeePosition: record.employee_position || '',
    finalRatingByDate: signatories.final_rating_by?.date || '',
    finalRatingByName: signatories.final_rating_by?.name || '',
    finalRatingByTitle: signatories.final_rating_by?.title || '',
    items: (record.items || []).map((item) => ({
      accomplishment: item.accomplishment || '',
      e2: item.e2 ?? '',
      groupLabel: item.group_label || '',
      id: item.id,
      output: item.output || '',
      programTitle: item.program_title || '',
      q1: item.q1 ?? '',
      remarks: item.remarks || '',
      sectionTitle: item.section_title || '',
      successIndicator: item.success_indicator || '',
      t3: item.t3 ?? '',
    })),
    office: record.office || '',
    periodCovered: record.period_covered || '',
    rateeDate: record.ratee_date || '',
    reviewedByName: signatories.reviewed_by?.name || '',
    reviewedByTitle: signatories.reviewed_by?.title || '',
    reviewedDate: signatories.reviewed_by?.date || record.reviewed_at || '',
    savedAt: record.updated_at,
    schemaVersion: 1,
  };
}

function StatusPill({ status = 'draft', label = 'Draft' }) {
  return <span className={`opcr-status-pill is-${status}`}>{label}</span>;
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
  showExtendedDetails,
  title,
}) {
  if (!isOpen) {
    return null;
  }

  const modalClassName = `user-modal opcr-modal${showExtendedDetails ? ' opcr-item-modal' : ''}`;

  return (
    <div className="user-modal-backdrop">
      <div className={modalClassName}>
        <div className="user-modal-header">
          <div>
            <p className="dashboard-section-kicker">IPCR Record</p>
            <h3>{title}</h3>
          </div>
          <button className="user-modal-close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <form className="user-modal-form" onSubmit={onSubmit}>
          <div className="opcr-modal-grid">
            <label className="user-modal-field" htmlFor="ipcr-employee-name">
              <span>Employee Name</span>
              <input
                id="ipcr-employee-name"
                name="employeeName"
                onChange={onChange}
                required
                value={form.employeeName}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-employee-position">
              <span>Employee Position</span>
              <input
                id="ipcr-employee-position"
                name="employeePosition"
                onChange={onChange}
                value={form.employeePosition}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-division">
              <span>Division</span>
              <input
                id="ipcr-division"
                name="division"
                onChange={onChange}
                required
                value={form.division}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-office">
              <span>Office</span>
              <input
                id="ipcr-office"
                name="office"
                onChange={onChange}
                required
                value={form.office}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-period-covered">
              <span>Period Covered</span>
              <input
                id="ipcr-period-covered"
                name="periodCovered"
                onChange={onChange}
                required
                value={form.periodCovered}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-ratee-date">
              <span>Ratee Date</span>
              <input
                id="ipcr-ratee-date"
                name="rateeDate"
                onChange={onChange}
                type="date"
                value={form.rateeDate}
              />
            </label>
          </div>

          {showExtendedDetails ? (
            <>
              <div className="opcr-modal-section">
                <div className="opcr-modal-section-heading">
                  <strong>Signatories</strong>
                  <p>These fields are printed in the final IPCR form.</p>
                </div>

                <div className="opcr-modal-grid">
                  <label className="user-modal-field" htmlFor="ipcr-reviewed-by-name">
                    <span>Reviewed By Name</span>
                    <input
                      id="ipcr-reviewed-by-name"
                      name="reviewedByName"
                      onChange={onChange}
                      value={form.reviewedByName}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-reviewed-by-title">
                    <span>Reviewed By Title</span>
                    <input
                      id="ipcr-reviewed-by-title"
                      name="reviewedByTitle"
                      onChange={onChange}
                      value={form.reviewedByTitle}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-reviewed-date">
                    <span>Reviewed Date</span>
                    <input
                      id="ipcr-reviewed-date"
                      name="reviewedDate"
                      onChange={onChange}
                      type="date"
                      value={form.reviewedDate}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-approved-by-name">
                    <span>Approved By Name</span>
                    <input
                      id="ipcr-approved-by-name"
                      name="approvedByName"
                      onChange={onChange}
                      value={form.approvedByName}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-approved-by-title">
                    <span>Approved By Title</span>
                    <input
                      id="ipcr-approved-by-title"
                      name="approvedByTitle"
                      onChange={onChange}
                      value={form.approvedByTitle}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-approved-date">
                    <span>Approved Date</span>
                    <input
                      id="ipcr-approved-date"
                      name="approvedDate"
                      onChange={onChange}
                      type="date"
                      value={form.approvedDate}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-discussed-with-name">
                    <span>Discussed With Name</span>
                    <input
                      id="ipcr-discussed-with-name"
                      name="discussedWithName"
                      onChange={onChange}
                      value={form.discussedWithName}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-discussed-with-title">
                    <span>Discussed With Title</span>
                    <input
                      id="ipcr-discussed-with-title"
                      name="discussedWithTitle"
                      onChange={onChange}
                      value={form.discussedWithTitle}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-discussed-with-date">
                    <span>Discussed With Date</span>
                    <input
                      id="ipcr-discussed-with-date"
                      name="discussedWithDate"
                      onChange={onChange}
                      type="date"
                      value={form.discussedWithDate}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-assessed-by-name">
                    <span>Assessed By Name</span>
                    <input
                      id="ipcr-assessed-by-name"
                      name="assessedByName"
                      onChange={onChange}
                      value={form.assessedByName}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-assessed-by-title">
                    <span>Assessed By Title</span>
                    <input
                      id="ipcr-assessed-by-title"
                      name="assessedByTitle"
                      onChange={onChange}
                      value={form.assessedByTitle}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-assessed-date">
                    <span>Assessed Date</span>
                    <input
                      id="ipcr-assessed-date"
                      name="assessedDate"
                      onChange={onChange}
                      type="date"
                      value={form.assessedDate}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-final-rating-by-name">
                    <span>Final Rating By Name</span>
                    <input
                      id="ipcr-final-rating-by-name"
                      name="finalRatingByName"
                      onChange={onChange}
                      value={form.finalRatingByName}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-final-rating-by-title">
                    <span>Final Rating By Title</span>
                    <input
                      id="ipcr-final-rating-by-title"
                      name="finalRatingByTitle"
                      onChange={onChange}
                      value={form.finalRatingByTitle}
                    />
                  </label>

                  <label className="user-modal-field" htmlFor="ipcr-final-rating-date">
                    <span>Final Rating Date</span>
                    <input
                      id="ipcr-final-rating-date"
                      name="finalRatingByDate"
                      onChange={onChange}
                      type="date"
                      value={form.finalRatingByDate}
                    />
                  </label>
                </div>
              </div>

              <div className="opcr-modal-section">
                <div className="opcr-modal-section-heading">
                  <strong>Development Notes</strong>
                  <p>Comments and recommendations shown beneath the IPCR table.</p>
                </div>

                <label className="user-modal-field" htmlFor="ipcr-comments-and-recommendations">
                  <span>Comments and Recommendations</span>
                  <textarea
                    id="ipcr-comments-and-recommendations"
                    name="commentsAndRecommendations"
                    onChange={onChange}
                    rows={5}
                    value={form.commentsAndRecommendations}
                  />
                </label>
              </div>
            </>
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
      <div className="user-modal opcr-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-section-kicker">IPCR Item</p>
            <h3>{title}</h3>
          </div>
          <button className="user-modal-close" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <form className="user-modal-form" onSubmit={onSubmit}>
          <div className="opcr-modal-grid">
            <label className="user-modal-field" htmlFor="ipcr-group-label">
              <span>Group Label</span>
              <input
                id="ipcr-group-label"
                name="groupLabel"
                onChange={onChange}
                placeholder="e.g. PROGRAMS/OPERATIONS"
                value={form.groupLabel}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-program-title">
              <span>Program Title</span>
              <input
                id="ipcr-program-title"
                name="programTitle"
                onChange={onChange}
                placeholder="Program or major output title"
                value={form.programTitle}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-section-title">
              <span>Section Title</span>
              <input
                id="ipcr-section-title"
                name="sectionTitle"
                onChange={onChange}
                placeholder="Section heading"
                value={form.sectionTitle}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="ipcr-output">
              <span>Output</span>
              <textarea
                id="ipcr-output"
                name="output"
                onChange={onChange}
                required
                rows={4}
                value={form.output}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="ipcr-success-indicator">
              <span>Success Indicator</span>
              <textarea
                id="ipcr-success-indicator"
                name="successIndicator"
                onChange={onChange}
                required
                rows={4}
                value={form.successIndicator}
              />
            </label>

            <label className="user-modal-field opcr-modal-grid-wide" htmlFor="ipcr-accomplishment">
              <span>Actual Accomplishment (Optional)</span>
              <textarea
                id="ipcr-accomplishment"
                name="accomplishment"
                onChange={onChange}
                rows={4}
                value={form.accomplishment}
              />
            </label>
          </div>

          <div className="opcr-rating-grid">
            <label className="user-modal-field" htmlFor="ipcr-q1">
              <span>Q1</span>
              <input
                id="ipcr-q1"
                max="5"
                min="0"
                name="q1"
                onChange={onChange}
                required
                step="0.01"
                type="number"
                value={form.q1}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-e2">
              <span>E2</span>
              <input
                id="ipcr-e2"
                max="5"
                min="0"
                name="e2"
                onChange={onChange}
                required
                step="0.01"
                type="number"
                value={form.e2}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-t3">
              <span>T3</span>
              <input
                id="ipcr-t3"
                max="5"
                min="0"
                name="t3"
                onChange={onChange}
                required
                step="0.01"
                type="number"
                value={form.t3}
              />
            </label>

            <label className="user-modal-field" htmlFor="ipcr-a4">
              <span>A4</span>
              <input
                id="ipcr-a4"
                name="a4"
                readOnly
                type="text"
                value={averagePreview === null ? '' : averagePreview.toFixed(2)}
              />
            </label>
          </div>

          <div className="opcr-item-average-preview">
            <span>Computed Row Rating</span>
            <strong>{averagePreview === null ? '--' : averagePreview.toFixed(2)}</strong>
            <small>{getIpcrAdjectivalRating(averagePreview)}</small>
          </div>

          <label className="user-modal-field" htmlFor="ipcr-item-remarks">
            <span>Remarks</span>
            <textarea
              id="ipcr-item-remarks"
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

export default function IPCRForm({ user }) {
  const sessionUser = resolveSessionUser(user);
  const sessionUserId = sessionUser?.id || '';
  const sessionUserEmail = sessionUser?.email || '';
  const sessionUserRole = sessionUser?.role || '';
  const sessionUsername = sessionUser?.username || '';
  const [records, setRecords] = useState([]);
  const [currentProfile, setCurrentProfile] = useState(null);
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [templateHtml, setTemplateHtml] = useState('');
  const [activeTab, setActiveTab] = useState('encoding');
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [templateError, setTemplateError] = useState('');
  const [pageError, setPageError] = useState('');
  const [pageNotice, setPageNotice] = useState('');
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);
  const [recordForm, setRecordForm] = useState(() =>
    buildRecordForm(null, sessionUser),
  );
  const [itemForm, setItemForm] = useState(() => buildItemForm());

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
      ? 'Add at least one encoded item before reviewing the IPCR.'
      : 'Mark Reviewed'
    : sessionUserRole === 'Admin'
      ? 'Review is only available for IPCR records that are still in draft or submitted.'
      : 'Only an admin can review a draft or submitted IPCR record.';
  const approveActionTitle = canApproveRecord
    ? 'Approve IPCR'
    : sessionUserRole === 'Admin'
      ? 'Approval becomes available after the IPCR is reviewed.'
      : 'Only an admin can approve a reviewed IPCR record.';
  const itemAveragePreview = computeIpcrItemAverage(itemForm);
  const activeOwnerName =
    activeRecord?.owner?.full_name || activeRecord?.owner?.name || 'Record owner';
  const activeRecordDraft = useMemo(
    () => buildTemplateDraftFromRecord(activeRecord),
    [activeRecord],
  );
  const renderedPreview = useMemo(() => {
    if (!templateHtml || !activeRecordDraft) {
      return {
        bodyHtml: '',
        fullHtml: '',
        stylesText: '',
      };
    }

    return buildIpcrTemplatePreview(templateHtml, activeRecordDraft);
  }, [activeRecordDraft, templateHtml]);
  const finalAverageRating =
    activeRecord?.metrics?.final_average_rating ?? computeIpcrFinalAverage(activeRecordDraft?.items || []);

  useEffect(() => {
    let isMounted = true;

    const loadTemplate = async () => {
      setIsLoadingTemplate(true);
      setTemplateError('');

      try {
        const response = await fetch(`${process.env.PUBLIC_URL || ''}/templates/ipcr-template.html`, {
          credentials: 'same-origin',
        });

        if (!response.ok) {
          throw new Error('Unable to load the IPCR template right now.');
        }

        const nextTemplate = await response.text();

        if (isMounted) {
          setTemplateHtml(nextTemplate);
        }
      } catch (error) {
        if (isMounted) {
          setTemplateError(error.message || 'Unable to load the IPCR template right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingTemplate(false);
        }
      }
    };

    void loadTemplate();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRecords = async () => {
      setIsLoadingRecords(true);
      setPageError('');

      try {
        const response = await fetchIpcrRecords();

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
          buildRecordForm(response.current_profile || null, {
            email: sessionUserEmail,
            id: sessionUserId,
            role: sessionUserRole,
            username: sessionUsername,
          }),
        );
      } catch (error) {
        if (isMounted) {
          setPageError(error.response?.data?.message || 'Unable to load IPCR records right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingRecords(false);
        }
      }
    };

    void loadRecords();

    return () => {
      isMounted = false;
    };
  }, [sessionUserEmail, sessionUserId, sessionUserRole, sessionUsername]);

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
    setRecordForm(buildRecordForm(currentProfile, sessionUser));
    setIsRecordModalOpen(true);
  };

  const openEditRecordModal = () => {
    if (!activeRecord) {
      return;
    }

    setPageError('');
    setPageNotice('');
    setEditingRecordId(activeRecord.id);
    setRecordForm(buildRecordForm(currentProfile, sessionUser, activeRecord));
    setIsRecordModalOpen(true);
  };

  const openCreateItemModal = () => {
    const previousItem = (activeRecord?.items || [])[activeItemCount - 1] || null;

    setPageError('');
    setPageNotice('');
    setEditingItemId(null);
    setItemForm(buildItemForm(null, previousItem));
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item) => {
    setPageError('');
    setPageNotice('');
    setEditingItemId(item.id);
    setItemForm(buildItemForm(item));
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
      const payload = buildRecordPayload(recordForm);
      const response = editingRecordId
        ? await updateIpcrRecord(editingRecordId, payload)
        : await createIpcrRecord(payload);

      upsertRecord(response.record);
      setPageNotice(response.message || 'IPCR record saved successfully.');
      setIsRecordModalOpen(false);
      setEditingRecordId(null);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'success',
        text: response.message || 'IPCR record saved successfully.',
        title: editingRecordId ? 'IPCR record updated' : 'IPCR record created',
      });
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || 'Unable to save the IPCR record.';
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
      setPageError('Create or select an IPCR record first.');
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const payload = buildItemPayload(itemForm);
      const response = editingItemId
        ? await updateIpcrItem(editingItemId, payload)
        : await createIpcrItem(activeRecord.id, payload);

      upsertRecord(response.record);
      setPageNotice(response.message || 'IPCR item saved successfully.');
      setIsItemModalOpen(false);
      setEditingItemId(null);
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'success',
        text: response.message || 'IPCR item saved successfully.',
        title: editingItemId ? 'IPCR item updated' : 'IPCR item created',
      });
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || 'Unable to save the IPCR item.';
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
    if (!window.confirm('Delete this IPCR item? This cannot be undone.')) {
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = await deleteIpcrItem(itemId);
      upsertRecord(response.record, false);
      setPageNotice(response.message || 'IPCR item deleted successfully.');
    } catch (error) {
      setPageError(error.response?.data?.message || 'Unable to delete the IPCR item.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecord = async () => {
    if (!activeRecord) {
      return;
    }

    if (!window.confirm('Delete this draft IPCR record and all its items?')) {
      return;
    }

    setIsSaving(true);
    setPageError('');
    setPageNotice('');

    try {
      const response = await deleteIpcrRecord(activeRecord.id);
      removeRecordFromState(activeRecord.id);
      setPageNotice(response.message || 'IPCR record deleted successfully.');
    } catch (error) {
      setPageError(error.response?.data?.message || 'Unable to delete the IPCR record.');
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
        text: 'Add at least one encoded IPCR item before reviewing the record.',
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
      const response = await updateIpcrStatus(activeRecord.id, status);
      upsertRecord(response.record, false);
      setPageNotice(response.message || 'IPCR status updated successfully.');
      await Swal.fire({
        confirmButtonColor: '#dc2626',
        icon: 'success',
        text: response.message || actionConfig.successText,
        title: actionConfig.successTitle,
      });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Unable to update the IPCR status.';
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
      setPageError('Select an IPCR record first.');
      return;
    }

    if (templateError || !renderedPreview.fullHtml) {
      setPageError(templateError || 'The IPCR preview is still preparing. Please try again.');
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError(
        intent === 'pdf'
          ? 'Please allow pop-ups in your browser to export the IPCR as PDF.'
          : 'Please allow pop-ups in your browser to print the IPCR form.',
      );
      return;
    }

    printWindow.document.open();
    printWindow.document.write(renderedPreview.fullHtml);
    printWindow.document.close();

    if (intent === 'pdf') {
      setPageNotice('Choose "Save as PDF" in the browser print dialog to export a PDF copy.');
    }
  };

  if (isLoadingRecords || isLoadingTemplate) {
    return (
      <section className="opcr-page ipcr-page">
        <div className="profile-state-card">
          <strong>Loading IPCR workspace</strong>
          <p>Preparing the encoding form, saved items, and generated IPCR view.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="opcr-page ipcr-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Performance Management</p>
          <h2>Individual Performance Commitment and Review</h2>
        </div>
        <p className="dashboard-section-copy">
          Encode IPCR items one row at a time, keep drafts editable before submission, and render the
          final form from saved data.
        </p>
      </div>

      <div className="opcr-control-card">
        <div className="opcr-record-picker">
          <label htmlFor="ipcr-record-select">IPCR Record</label>
          <select
            id="ipcr-record-select"
            onChange={(event) => setSelectedRecordId(Number(event.target.value) || null)}
            value={selectedRecordId || ''}
          >
            <option value="">Select IPCR record</option>
            {records.map((record) => (
              <option key={record.id} value={record.id}>
                {record.period_covered} | {record.employee_name} | {record.division}
                {sessionUser?.role === 'Admin' ? ` | ${record.owner?.full_name || record.owner?.name || 'Owner'}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="opcr-action-row">
          <button className="user-management-add" onClick={openCreateRecordModal} type="button">
            Add IPCR Record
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
          <strong>No IPCR record selected</strong>
          <p>Create a new IPCR record to start encoding items one row at a time.</p>
        </div>
      ) : (
        <>
          <div className="opcr-summary-grid">
            <article className="dashboard-card dashboard-card-primary opcr-summary-card">
              <p className="dashboard-card-label">Employee</p>
              <h2>{activeRecord.employee_name}</h2>
              <p>{activeRecord.employee_position || 'No position assigned'}</p>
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
              <h2>{formatScore(finalAverageRating)}</h2>
              <p>{activeRecord.metrics?.adjectival_rating || getIpcrAdjectivalRating(finalAverageRating)}</p>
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
              Final IPCR View
            </button>
          </div>

          {activeTab === 'encoding' ? (
            <section className="opcr-panel">
              <div className="opcr-panel-header">
                <div>
                  <h3>Encoded Items</h3>
                  <p>Rows are saved individually and grouped by output in the final IPCR output.</p>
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
                      <th>Output</th>
                      <th>Success Indicator</th>
                      <th>Actual Accomp.</th>
                      <th>Q1</th>
                      <th>E2</th>
                      <th>T3</th>
                      <th>A4</th>
                      <th>Remarks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(activeRecord.items || []).length === 0 ? (
                      <tr>
                        <td className="opcr-empty-row" colSpan="9">
                          No IPCR items saved yet. Use the Add Item button to encode row-by-row.
                        </td>
                      </tr>
                    ) : (
                      activeRecord.items.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong className="ipcr-item-title">{item.output}</strong>
                            {item.group_label ? <div className="opcr-cell-meta">{item.group_label}</div> : null}
                            {item.program_title ? <div className="opcr-cell-meta">{item.program_title}</div> : null}
                            {item.section_title ? <div className="opcr-cell-meta">{item.section_title}</div> : null}
                          </td>
                          <td>{item.success_indicator || '--'}</td>
                          <td>{item.accomplishment || '--'}</td>
                          <td>{formatScore(item.q1)}</td>
                          <td>{formatScore(item.e2)}</td>
                          <td>{formatScore(item.t3)}</td>
                          <td>
                            <strong>{formatScore(item.row_average)}</strong>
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
          ) : (
            <section className="opcr-panel">
              <div className="opcr-panel-header">
                <div>
                  <h3>Formatted IPCR</h3>
                  <p>Dynamic rendering based on saved data, computed row ratings, and signatories.</p>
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

              {templateError ? <MessageStrip tone="error">{templateError}</MessageStrip> : null}

              <div className="opcr-document-preview-frame">
                {renderedPreview.stylesText ? <style>{renderedPreview.stylesText}</style> : null}
                <div dangerouslySetInnerHTML={{ __html: renderedPreview.bodyHtml }} />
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
        showExtendedDetails={Boolean(editingRecordId)}
        title={editingRecordId ? 'Edit IPCR Record' : 'Create IPCR Record'}
      />

      <ItemModal
        averagePreview={itemAveragePreview}
        form={itemForm}
        isOpen={isItemModalOpen}
        isSaving={isSaving}
        onChange={handleItemFormChange}
        onClose={() => {
          setIsItemModalOpen(false);
          setEditingItemId(null);
        }}
        onSubmit={handleItemSubmit}
        title={editingItemId ? 'Edit IPCR Item' : 'Add IPCR Item'}
      />
    </section>
  );
}
