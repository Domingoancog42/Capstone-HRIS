import React from 'react';

const TEXT_PLACEHOLDERS = [
  'employee_name',
  'position',
  'department',
  'award_title',
  'date_awarded',
  'company_name',
];

export default function TextEditorControls({
  onChange,
  onInsertPlaceholder,
  selectedElement,
}) {
  if (!selectedElement || selectedElement.type !== 'text') {
    return null;
  }

  return (
    <div className="rewards-text-editor-controls">
      <label className="rewards-form-field rewards-form-field-wide" htmlFor="designer-text-content">
        <span>Text Content</span>
        <textarea
          id="designer-text-content"
          name="content"
          onChange={onChange}
          rows={4}
          value={selectedElement.content}
        />
      </label>

      <div className="rewards-placeholder-row">
        {TEXT_PLACEHOLDERS.map((placeholder) => (
          <button
            className="rewards-placeholder-chip"
            key={placeholder}
            onClick={() => onInsertPlaceholder?.(`{{${placeholder}}}`)}
            type="button"
          >
            {`{{${placeholder}}}`}
          </button>
        ))}
      </div>
    </div>
  );
}
