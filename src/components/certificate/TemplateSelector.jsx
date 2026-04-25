import React from 'react';
import { Layers3 } from 'lucide-react';

export default function TemplateSelector({
  isLoading = false,
  onSelect,
  selectedTemplateId,
  templates = [],
}) {
  return (
    <section className="rewards-designer-panel-block">
      <div className="rewards-designer-panel-head">
        <p className="dashboard-card-label">Templates</p>
        <span className="rewards-designer-pill">
          <Layers3 size={14} strokeWidth={2.2} />
          <span>{templates.length}</span>
        </span>
      </div>

      {isLoading ? (
        <div className="rewards-designer-empty">Loading saved templates...</div>
      ) : templates.length === 0 ? (
        <div className="rewards-designer-empty">
          No templates yet. Save your first layout to reuse it later.
        </div>
      ) : (
        <div className="rewards-template-list">
          {templates.map((template) => (
            <button
              className={`rewards-template-card${
                selectedTemplateId === template.id ? ' is-active' : ''
              }`}
              key={template.id}
              onClick={() => onSelect?.(template)}
              type="button"
            >
              <strong>{template.template_name}</strong>
              <span>
                Updated {new Date(template.updated_at).toLocaleDateString('en-PH')}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
