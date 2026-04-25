import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, Save } from 'lucide-react';
import { fetchMyProfile } from '../../services/profileService';
import {
  buildIpcrTemplatePreview,
  computeIpcrFinalAverage,
  computeIpcrItemAverage,
  createIpcrItem,
  fetchIpcrTemplate,
  getIpcrAdjectivalRating,
  getIpcrDraftStorageKey,
  getMeaningfulIpcrItems,
  hydrateIpcrDraft,
  loadIpcrDraft,
  saveIpcrDraft,
} from '../../services/ipcrTemplateService';

const DETAIL_DATE_FORMATTER = new Intl.DateTimeFormat('en-PH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function formatSavedAt(value) {
  if (!value) {
    return 'Not saved locally yet.';
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Saved locally.';
  }

  return `Saved locally on ${new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsedDate)}.`;
}

function formatDisplayDate(value) {
  if (!value) {
    return 'Not yet';
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }

  return DETAIL_DATE_FORMATTER.format(parsedDate);
}

function formatScore(value) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue.toFixed(2) : '--';
}

function buildRecordForm(draft = {}) {
  return {
    approvedByName: draft.approvedByName || '',
    approvedByTitle: draft.approvedByTitle || '',
    approvedDate: draft.approvedDate || '',
    assessedByName: draft.assessedByName || '',
    assessedByTitle: draft.assessedByTitle || '',
    assessedDate: draft.assessedDate || '',
    commentsAndRecommendations: draft.commentsAndRecommendations || '',
    discussedWithDate: draft.discussedWithDate || '',
    discussedWithName: draft.discussedWithName || '',
    discussedWithTitle: draft.discussedWithTitle || '',
    employeeName: draft.employeeName || '',
    employeePosition: draft.employeePosition || '',
    finalRatingByDate: draft.finalRatingByDate || '',
    finalRatingByName: draft.finalRatingByName || '',
    finalRatingByTitle: draft.finalRatingByTitle || '',
    office: draft.office || '',
    periodCovered: draft.periodCovered || '',
    rateeDate: draft.rateeDate || '',
    reviewedByName: draft.reviewedByName || '',
    reviewedByTitle: draft.reviewedByTitle || '',
    reviewedDate: draft.reviewedDate || '',
    division: draft.division || '',
  };
}

function buildItemForm(item = null, fallbackItem = null) {
  const source = item || {};
  const fallback = fallbackItem || {};

  return {
    accomplishment: source.accomplishment || '',
    e2: source.e2 ?? '',
    groupLabel: source.groupLabel ?? fallback.groupLabel ?? '',
    output: source.output || '',
    programTitle: source.programTitle ?? fallback.programTitle ?? '',
    q1: source.q1 ?? '',
    remarks: source.remarks || '',
    sectionTitle: source.sectionTitle ?? fallback.sectionTitle ?? '',
    successIndicator: source.successIndicator || '',
    t3: source.t3 ?? '',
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
  onChange,
  onClose,
  onSubmit,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="user-modal-backdrop">
      <div className="user-modal opcr-modal opcr-item-modal">
        <div className="user-modal-header">
          <div>
            <p className="dashboard-section-kicker">IPCR Draft</p>
            <h3>Edit IPCR Details</h3>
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

          <div className="opcr-modal-section">
            <div className="opcr-modal-section-heading">
              <strong>Signatories</strong>
              <p>These fields appear in the final IPCR form preview.</p>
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

          <div className="user-modal-actions">
            <button className="user-modal-secondary" onClick={onClose} type="button">
              Cancel
            </button>
            <button className="user-management-add" type="submit">
              Save Details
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
              <span>Actual Accomplishment</span>
              <textarea
                id="ipcr-accomplishment"
                name="accomplishment"
                onChange={onChange}
                required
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
            <button className="user-management-add" type="submit">
              Save Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function IPCRForm({ user }) {
  const draftStorageKey = useMemo(() => getIpcrDraftStorageKey(user), [user]);
  const [draftData, setDraftData] = useState(null);
  const [templateHtml, setTemplateHtml] = useState('');
  const [activeTab, setActiveTab] = useState('encoding');
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [templateError, setTemplateError] = useState('');
  const [pageError, setPageError] = useState('');
  const [pageNotice, setPageNotice] = useState('');
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [recordForm, setRecordForm] = useState(() => buildRecordForm());
  const [itemForm, setItemForm] = useState(() => buildItemForm());

  useEffect(() => {
    let isMounted = true;

    const loadTemplate = async () => {
      setIsLoadingTemplate(true);
      setTemplateError('');

      try {
        const nextTemplate = await fetchIpcrTemplate();

        if (!isMounted) {
          return;
        }

        setTemplateHtml(nextTemplate);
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

    const loadDraft = async () => {
      setIsLoadingProfile(true);
      setPageError('');
      setPageNotice('');

      try {
        const response = await fetchMyProfile(user);
        const savedDraft = loadIpcrDraft(draftStorageKey);
        const nextDraft = hydrateIpcrDraft(savedDraft, response.profile || {}, user);

        if (!isMounted) {
          return;
        }

        setDraftData(nextDraft);
        setRecordForm(buildRecordForm(nextDraft));

        if (savedDraft?.savedAt) {
          setPageNotice(`Loaded your saved IPCR draft. ${formatSavedAt(savedDraft.savedAt)}`);
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const fallbackDraft = hydrateIpcrDraft(loadIpcrDraft(draftStorageKey), {}, user);
        setDraftData(fallbackDraft);
        setRecordForm(buildRecordForm(fallbackDraft));
        setPageError(
          error.response?.data?.message ||
            'Using account defaults because your profile could not be loaded.',
        );
      } finally {
        if (isMounted) {
          setIsLoadingProfile(false);
        }
      }
    };

    void loadDraft();

    return () => {
      isMounted = false;
    };
  }, [draftStorageKey, user]);

  const meaningfulItems = useMemo(
    () => getMeaningfulIpcrItems(draftData?.items || []),
    [draftData?.items],
  );
  const renderedPreview = useMemo(() => {
    if (!templateHtml || !draftData) {
      return {
        bodyHtml: '',
        fullHtml: '',
        stylesText: '',
      };
    }

    return buildIpcrTemplatePreview(templateHtml, draftData);
  }, [draftData, templateHtml]);
  const finalAverageRating = useMemo(
    () => computeIpcrFinalAverage(meaningfulItems),
    [meaningfulItems],
  );
  const itemAveragePreview = computeIpcrItemAverage(itemForm);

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

  const openEditRecordModal = () => {
    if (!draftData) {
      return;
    }

    setPageError('');
    setPageNotice('');
    setRecordForm(buildRecordForm(draftData));
    setIsRecordModalOpen(true);
  };

  const openCreateItemModal = () => {
    const previousItem = meaningfulItems[meaningfulItems.length - 1] || null;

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

  const handleRecordSubmit = (event) => {
    event.preventDefault();

    setDraftData((currentDraft) => ({
      ...currentDraft,
      ...recordForm,
    }));
    setIsRecordModalOpen(false);
    setPageError('');
    setPageNotice('IPCR details updated successfully.');
  };

  const handleItemSubmit = (event) => {
    event.preventDefault();

    if (
      !String(itemForm.output || '').trim() ||
      !String(itemForm.successIndicator || '').trim() ||
      !String(itemForm.accomplishment || '').trim()
    ) {
      setPageError('Output, success indicator, and actual accomplishment are required.');
      return;
    }

    setDraftData((currentDraft) => {
      if (editingItemId) {
        return {
          ...currentDraft,
          items: currentDraft.items.map((item) => (
            item.id === editingItemId
              ? {
                  ...item,
                  ...itemForm,
                }
              : item
          )),
        };
      }

      return {
        ...currentDraft,
        items: [...(currentDraft.items || []), createIpcrItem(itemForm)],
      };
    });

    setIsItemModalOpen(false);
    setEditingItemId(null);
    setPageError('');
    setPageNotice(editingItemId ? 'IPCR item updated successfully.' : 'IPCR item added successfully.');
  };

  const handleDeleteItem = (itemId) => {
    if (!window.confirm('Delete this IPCR item? This cannot be undone.')) {
      return;
    }

    setDraftData((currentDraft) => ({
      ...currentDraft,
      items: (currentDraft.items || []).filter((item) => item.id !== itemId),
    }));
    setPageError('');
    setPageNotice('IPCR item deleted successfully.');
  };

  const handleSaveDraft = () => {
    const savedDraft = saveIpcrDraft(draftStorageKey, draftData);

    if (!savedDraft) {
      setPageError('Unable to save the IPCR draft locally right now.');
      return;
    }

    setDraftData(savedDraft);
    setPageError('');
    setPageNotice(`IPCR draft saved. ${formatSavedAt(savedDraft.savedAt)}`);
  };

  const handlePrint = () => {
    if (!renderedPreview.fullHtml) {
      setPageError('The IPCR preview is still preparing. Please try again.');
      return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
      setPageError('Please allow pop-ups in your browser to print the IPCR.');
      return;
    }

    printWindow.document.open();
    printWindow.document.write(renderedPreview.fullHtml);
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 300);
  };

  if (isLoadingTemplate || isLoadingProfile || !draftData) {
    return (
      <section className="opcr-page ipcr-page">
        <div className="profile-state-card">
          <strong>Loading IPCR workspace</strong>
          <p>Preparing the encoding form, saved items, and generated IPCR view.</p>
        </div>
      </section>
    );
  }

  if (templateError) {
    return (
      <section className="opcr-page ipcr-page">
        <div className="profile-state-card is-error">
          <strong>IPCR template unavailable</strong>
          <p>{templateError}</p>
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
          Encode your IPCR items using the same workspace design as the OPCR admin
          module, then render the final document from the reusable template.
        </p>
      </div>

      <div className="opcr-control-card">
        <div className="opcr-record-picker ipcr-record-summary">
          <label>IPCR Draft</label>
          <div className="ipcr-record-value">
            <strong>{draftData.employeeName || 'Unnamed employee'}</strong>
            <span>
              {draftData.division || 'No division assigned'} | {draftData.periodCovered || 'No period covered'}
            </span>
          </div>
          <p className="ipcr-control-meta">{formatSavedAt(draftData.savedAt)}</p>
        </div>

        <div className="opcr-action-row">
          <button className="user-modal-secondary" onClick={openEditRecordModal} type="button">
            Edit Details
          </button>
          <button className="user-management-add" onClick={handleSaveDraft} type="button">
            <Save size={16} strokeWidth={2.2} />
            <span>Save as Draft</span>
          </button>
        </div>
      </div>

      {pageError ? <MessageStrip tone="error">{pageError}</MessageStrip> : null}
      {pageNotice ? <MessageStrip tone="success">{pageNotice}</MessageStrip> : null}

      <div className="opcr-summary-grid">
        <article className="dashboard-card dashboard-card-primary opcr-summary-card">
          <p className="dashboard-card-label">Employee</p>
          <h2>{draftData.employeeName || 'Unnamed employee'}</h2>
          <p>{draftData.employeePosition || 'No position assigned'}</p>
        </article>

        <article className="dashboard-card opcr-summary-card">
          <p className="dashboard-card-label">Status</p>
          <h2>
            <StatusPill label="Draft" status="draft" />
          </h2>
          <p>{draftData.savedAt ? `Last saved ${formatDisplayDate(draftData.savedAt)}` : 'Local workspace'}</p>
        </article>

        <article className="dashboard-card opcr-summary-card">
          <p className="dashboard-card-label">Final Average</p>
          <h2>{finalAverageRating === null ? '--' : finalAverageRating.toFixed(2)}</h2>
          <p>{getIpcrAdjectivalRating(finalAverageRating)}</p>
        </article>

        <article className="dashboard-card opcr-summary-card">
          <p className="dashboard-card-label">Encoded Items</p>
          <h2>{meaningfulItems.length}</h2>
          <p>{meaningfulItems.length === 1 ? '1 saved line item' : `${meaningfulItems.length} saved line items`}</p>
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
        <div className="opcr-workspace-grid">
          <section className="opcr-panel">
            <div className="opcr-panel-header">
              <div>
                <h3>IPCR Details</h3>
                <p>Employee, period, signatories, and local draft details used in the final IPCR.</p>
              </div>

              <div className="opcr-panel-actions">
                <button className="user-modal-secondary" onClick={openEditRecordModal} type="button">
                  Edit Details
                </button>
              </div>
            </div>

            <div className="opcr-detail-grid">
              <div className="opcr-detail-item">
                <span>Employee</span>
                <strong>{draftData.employeeName || 'Not set'}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Position</span>
                <strong>{draftData.employeePosition || 'Not set'}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Division</span>
                <strong>{draftData.division || 'Not set'}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Office</span>
                <strong>{draftData.office || 'Not set'}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Period Covered</span>
                <strong>{draftData.periodCovered || 'Not set'}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Ratee Date</span>
                <strong>{formatDisplayDate(draftData.rateeDate)}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Saved</span>
                <strong>{formatDisplayDate(draftData.savedAt)}</strong>
              </div>
              <div className="opcr-detail-item">
                <span>Final Rating</span>
                <strong>{getIpcrAdjectivalRating(finalAverageRating)}</strong>
              </div>
            </div>

            <div className="opcr-signatory-grid">
              {[
                ['Reviewed By', draftData.reviewedByName, draftData.reviewedByTitle, draftData.reviewedDate],
                ['Approved By', draftData.approvedByName, draftData.approvedByTitle, draftData.approvedDate],
                ['Discussed With', draftData.discussedWithName, draftData.discussedWithTitle, draftData.discussedWithDate],
                ['Assessed By', draftData.assessedByName, draftData.assessedByTitle, draftData.assessedDate],
                ['Final Rating By', draftData.finalRatingByName, draftData.finalRatingByTitle, draftData.finalRatingByDate],
              ].map(([label, name, title, date]) => (
                <article className="opcr-signatory-preview" key={label}>
                  <span>{label}</span>
                  <strong>{name || 'Not set'}</strong>
                  <p>
                    {title || 'No title assigned'}
                    {date ? ` | ${formatDisplayDate(date)}` : ''}
                  </p>
                </article>
              ))}
            </div>

            <div className="ipcr-comments-preview">
              <span>Comments and Recommendations</span>
              <p>{draftData.commentsAndRecommendations || 'No comments or recommendations added yet.'}</p>
            </div>
          </section>

          <section className="opcr-panel">
            <div className="opcr-panel-header">
              <div>
                <h3>Encoded Items</h3>
                <p>Use the same OPCR-style table workspace for your individual performance targets.</p>
              </div>

              <div className="opcr-panel-actions">
                <button className="user-management-add" onClick={openCreateItemModal} type="button">
                  <Plus size={16} strokeWidth={2.2} />
                  <span>Add Item</span>
                </button>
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
                  {meaningfulItems.length === 0 ? (
                    <tr>
                      <td colSpan="9">
                        No IPCR items saved yet. Use the Add Item button to encode row-by-row.
                      </td>
                    </tr>
                  ) : (
                    meaningfulItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong className="ipcr-item-title">{item.output}</strong>
                          {item.groupLabel ? <div className="opcr-cell-meta">{item.groupLabel}</div> : null}
                          {item.programTitle ? <div className="opcr-cell-meta">{item.programTitle}</div> : null}
                          {item.sectionTitle ? <div className="opcr-cell-meta">{item.sectionTitle}</div> : null}
                        </td>
                        <td>{item.successIndicator || '--'}</td>
                        <td>{item.accomplishment || '--'}</td>
                        <td>{formatScore(item.q1)}</td>
                        <td>{formatScore(item.e2)}</td>
                        <td>{formatScore(item.t3)}</td>
                        <td>
                          <strong>{formatScore(computeIpcrItemAverage(item))}</strong>
                          <div className="opcr-cell-meta">{getIpcrAdjectivalRating(computeIpcrItemAverage(item))}</div>
                        </td>
                        <td>{item.remarks || '--'}</td>
                        <td>
                          <div className="opcr-inline-actions">
                            <button
                              className="opcr-inline-button"
                              onClick={() => openEditItemModal(item)}
                              type="button"
                            >
                              Edit
                            </button>
                            <button
                              className="opcr-inline-button is-danger"
                              onClick={() => handleDeleteItem(item.id)}
                              type="button"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <section className="opcr-panel">
          <div className="opcr-panel-header">
            <div>
              <h3>Formatted IPCR</h3>
              <p>Read-only print preview rendered from the same external template used by the employee module.</p>
            </div>

            <div className="opcr-panel-actions">
              <button className="user-modal-secondary" onClick={handleSaveDraft} type="button">
                Save as Draft
              </button>
              <button className="user-management-add" onClick={handlePrint} type="button">
                <Printer size={16} strokeWidth={2.2} />
                <span>Print IPCR</span>
              </button>
            </div>
          </div>

          <div className="opcr-document-preview-frame">
            {renderedPreview.stylesText ? <style>{renderedPreview.stylesText}</style> : null}
            <div dangerouslySetInnerHTML={{ __html: renderedPreview.bodyHtml }} />
          </div>
        </section>
      )}

      <RecordModal
        form={recordForm}
        isOpen={isRecordModalOpen}
        onChange={handleRecordFormChange}
        onClose={() => setIsRecordModalOpen(false)}
        onSubmit={handleRecordSubmit}
      />

      <ItemModal
        averagePreview={itemAveragePreview}
        form={itemForm}
        isOpen={isItemModalOpen}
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
