import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import {
  buildPlaceholderMap,
  createSvgDataUrl,
  renderDesignToSvg,
} from '../services/certificateService';

export default function CertificatePreviewModal({
  companyName,
  design,
  employee,
  isOpen,
  onClose,
  reward,
  title = 'Certificate Preview',
}) {
  const variables = useMemo(
    () =>
      buildPlaceholderMap({
        companyName,
        employee,
        reward,
      }),
    [companyName, employee, reward],
  );
  const previewUrl = useMemo(() => {
    if (!design) {
      return '';
    }

    return createSvgDataUrl(renderDesignToSvg(design, variables));
  }, [design, variables]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="rewards-preview-modal-backdrop" role="presentation">
      <div
        aria-labelledby="certificate-preview-title"
        aria-modal="true"
        className="rewards-preview-modal"
        role="dialog"
      >
        <div className="rewards-preview-modal-header">
          <div>
            <p className="dashboard-card-label">Preview</p>
            <h3 id="certificate-preview-title">{title}</h3>
          </div>

          <button
            aria-label="Close certificate preview"
            className="rewards-preview-modal-close"
            onClick={onClose}
            type="button"
          >
            <X size={18} strokeWidth={2.2} />
          </button>
        </div>

        <div className="rewards-preview-modal-body">
          <div className="rewards-preview-stage">
            {previewUrl ? (
              <img alt="Certificate preview" src={previewUrl} />
            ) : (
              <div className="rewards-preview-empty">
                No certificate design is available yet.
              </div>
            )}
          </div>

          <aside className="rewards-preview-sidebar">
            <div className="rewards-preview-card">
              <p className="dashboard-card-label">Dynamic Variables</p>
              <div className="rewards-variable-list">
                {Object.entries(variables).map(([key, value]) => (
                  <article className="rewards-variable-card" key={key}>
                    <span>{`{{${key}}}`}</span>
                    <strong>{value || 'Pending value'}</strong>
                  </article>
                ))}
              </div>
            </div>

            <div className="rewards-preview-card">
              <p className="dashboard-card-label">Export Ready</p>
              <p>
                This preview reflects how placeholders resolve for the selected employee
                and reward details.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
