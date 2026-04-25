import React, { useRef } from 'react';
import {
  BadgeCheck,
  ImagePlus,
  Palette,
  RectangleHorizontal,
  Signature,
  Type,
} from 'lucide-react';
import TemplateSelector from './TemplateSelector';

export default function LeftSidebar({
  backgroundColor,
  onAddCircle,
  onAddImage,
  onAddText,
  onBackgroundColorChange,
  onBackgroundImageChange,
  onTemplateSelect,
  selectedTemplateId,
  templates,
  templatesError,
  templatesLoading,
}) {
  const assetInputRef = useRef(null);
  const backgroundInputRef = useRef(null);

  const handleImageSelection = async (event, nextType) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const nextSource = String(reader.result || '');

      if (nextType === 'Background') {
        onBackgroundImageChange?.(nextSource);
      } else {
        onAddImage?.({
          label: nextType,
          src: nextSource,
        });
      }

      event.target.value = '';
    };

    reader.readAsDataURL(file);
  };

  return (
    <aside className="rewards-designer-sidebar">
      <section className="rewards-designer-panel-block">
        <div className="rewards-designer-panel-head">
          <p className="dashboard-card-label">Design Tools</p>
        </div>

        <div className="rewards-tool-grid">
          <button className="rewards-tool-card" onClick={onAddText} type="button">
            <Type size={18} strokeWidth={2.2} />
            <strong>Add Text</strong>
          </button>

          <button className="rewards-tool-card" onClick={onAddCircle} type="button">
            <RectangleHorizontal size={18} strokeWidth={2.2} />
            <strong>Add Shape</strong>
          </button>

          <button
            className="rewards-tool-card"
            onClick={() => assetInputRef.current?.click()}
            type="button"
          >
            <ImagePlus size={18} strokeWidth={2.2} />
            <strong>Upload Logo</strong>
          </button>

          <button
            className="rewards-tool-card"
            onClick={() => assetInputRef.current?.click()}
            type="button"
          >
            <Signature size={18} strokeWidth={2.2} />
            <strong>Signature</strong>
          </button>

          <button
            className="rewards-tool-card"
            onClick={() => assetInputRef.current?.click()}
            type="button"
          >
            <BadgeCheck size={18} strokeWidth={2.2} />
            <strong>Badge / Icon</strong>
          </button>
        </div>

        <input
          accept="image/*,.png"
          className="rewards-hidden-input"
          onChange={(event) => handleImageSelection(event, 'Asset')}
          ref={assetInputRef}
          type="file"
        />
      </section>

      <section className="rewards-designer-panel-block">
        <div className="rewards-designer-panel-head">
          <p className="dashboard-card-label">Background</p>
        </div>

        <label className="rewards-color-field" htmlFor="canvas-background-color">
          <span>
            <Palette size={15} strokeWidth={2.2} />
            <strong>Background Color</strong>
          </span>
          <input
            id="canvas-background-color"
            onChange={(event) => onBackgroundColorChange?.(event.target.value)}
            type="color"
            value={backgroundColor}
          />
        </label>

        <button
          className="rewards-secondary-action"
          onClick={() => backgroundInputRef.current?.click()}
          type="button"
        >
          <ImagePlus size={16} strokeWidth={2.2} />
          <span>Background Image</span>
        </button>

        <input
          accept="image/*,.png"
          className="rewards-hidden-input"
          onChange={(event) => handleImageSelection(event, 'Background')}
          ref={backgroundInputRef}
          type="file"
        />
      </section>

      <TemplateSelector
        isLoading={templatesLoading}
        onSelect={onTemplateSelect}
        selectedTemplateId={selectedTemplateId}
        templates={templates}
      />

      {templatesError ? (
        <div className="rewards-designer-inline-message">{templatesError}</div>
      ) : null}
    </aside>
  );
}
