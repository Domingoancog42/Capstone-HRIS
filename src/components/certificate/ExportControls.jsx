import React from 'react';
import { FileImage, FileText, Link2 } from 'lucide-react';

export default function ExportControls({
  isAttaching = false,
  onAttach,
  onExportImage,
  onExportPdf,
}) {
  return (
    <section className="rewards-designer-panel-block">
      <div className="rewards-designer-panel-head">
        <p className="dashboard-card-label">Export Controls</p>
      </div>

      <div className="rewards-export-stack">
        <button className="rewards-secondary-action" onClick={onExportPdf} type="button">
          <FileText size={16} strokeWidth={2.2} />
          <span>Export as PDF</span>
        </button>

        <button className="rewards-secondary-action" onClick={onExportImage} type="button">
          <FileImage size={16} strokeWidth={2.2} />
          <span>Export as Image</span>
        </button>

        <button
          className="rewards-primary-action"
          disabled={isAttaching}
          onClick={onAttach}
          type="button"
        >
          <Link2 size={16} strokeWidth={2.2} />
          <span>{isAttaching ? 'Attaching...' : 'Attach to Reward'}</span>
        </button>
      </div>
    </section>
  );
}
