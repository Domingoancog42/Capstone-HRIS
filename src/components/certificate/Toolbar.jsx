import React from 'react';
import {
  Eye,
  FileImage,
  FileText,
  Redo2,
  Save,
  Send,
  Undo2,
} from 'lucide-react';

export default function Toolbar({
  canRedo,
  canUndo,
  onDownloadImage,
  onDownloadPdf,
  onNameChange,
  onPreview,
  onPublishTemplate,
  onRedo,
  onSaveTemplate,
  onUndo,
  templateName,
}) {
  return (
    <section className="rewards-designer-toolbar">
      <label className="rewards-toolbar-name" htmlFor="template-name">
        <span>Template Name</span>
        <input
          id="template-name"
          onChange={(event) => onNameChange?.(event.target.value)}
          placeholder="Recognition Excellence"
          type="text"
          value={templateName}
        />
      </label>

      <div className="rewards-toolbar-actions">
        <button className="rewards-icon-action" disabled={!canUndo} onClick={onUndo} type="button">
          <Undo2 size={16} strokeWidth={2.2} />
          <span>Undo</span>
        </button>

        <button className="rewards-icon-action" disabled={!canRedo} onClick={onRedo} type="button">
          <Redo2 size={16} strokeWidth={2.2} />
          <span>Redo</span>
        </button>

        <button className="rewards-icon-action" onClick={onPreview} type="button">
          <Eye size={16} strokeWidth={2.2} />
          <span>Preview</span>
        </button>

        <button className="rewards-icon-action" onClick={onDownloadPdf} type="button">
          <FileText size={16} strokeWidth={2.2} />
          <span>Download PDF</span>
        </button>

        <button className="rewards-icon-action" onClick={onDownloadImage} type="button">
          <FileImage size={16} strokeWidth={2.2} />
          <span>Download PNG</span>
        </button>

        <button className="rewards-secondary-action" onClick={onSaveTemplate} type="button">
          <Save size={16} strokeWidth={2.2} />
          <span>Save Template</span>
        </button>

        <button className="rewards-primary-action" onClick={onPublishTemplate} type="button">
          <Send size={16} strokeWidth={2.2} />
          <span>Publish Template</span>
        </button>
      </div>
    </section>
  );
}
