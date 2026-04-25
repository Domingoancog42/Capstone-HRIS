import React from 'react';
import { AlignCenter, AlignLeft, AlignRight, Copy, Trash2 } from 'lucide-react';
import ExportControls from './ExportControls';
import LayerManager from './LayerManager';
import TextEditorControls from './TextEditorControls';

const FONT_OPTIONS = [
  `'Georgia', 'Times New Roman', serif`,
  `'Trebuchet MS', 'Segoe UI', sans-serif`,
  `'Palatino Linotype', 'Book Antiqua', serif`,
  `'Gill Sans', 'Trebuchet MS', sans-serif`,
];

function AlignmentButton({ icon: Icon, isActive, onClick, label }) {
  return (
    <button
      aria-label={label}
      className={`rewards-alignment-button${isActive ? ' is-active' : ''}`}
      onClick={onClick}
      type="button"
    >
      <Icon size={15} strokeWidth={2.2} />
    </button>
  );
}

export default function RightPropertiesPanel({
  design,
  isAttaching,
  onAttach,
  onDeleteElement,
  onDuplicateElement,
  onExportImage,
  onExportPdf,
  onInsertPlaceholder,
  onMoveLayerDown,
  onMoveLayerUp,
  onPropertyChange,
  onSelectElement,
  selectedElement,
  selectedElementId,
}) {
  const isTextElement = selectedElement?.type === 'text';
  const isShapeElement = selectedElement?.type === 'shape';
  const isImageElement = selectedElement?.type === 'image';

  return (
    <aside className="rewards-designer-properties">
      <section className="rewards-designer-panel-block">
        <div className="rewards-designer-panel-head">
          <p className="dashboard-card-label">Properties</p>
          {selectedElement ? (
            <div className="rewards-designer-panel-actions">
              <button onClick={() => onDuplicateElement?.(selectedElement.id)} type="button">
                <Copy size={14} strokeWidth={2.2} />
              </button>
              <button onClick={() => onDeleteElement?.(selectedElement.id)} type="button">
                <Trash2 size={14} strokeWidth={2.2} />
              </button>
            </div>
          ) : null}
        </div>

        {!selectedElement ? (
          <div className="rewards-designer-empty">
            Select a text, shape, or image layer to edit its styling and positioning.
          </div>
        ) : (
          <>
            <div className="rewards-property-grid">
              <label className="rewards-form-field" htmlFor="element-opacity">
                <span>Opacity</span>
                <input
                  id="element-opacity"
                  max="1"
                  min="0.1"
                  onChange={onPropertyChange}
                  step="0.05"
                  type="range"
                  value={selectedElement.opacity}
                />
              </label>

              <label className="rewards-form-field" htmlFor="element-rotation">
                <span>Rotation</span>
                <input
                  id="element-rotation"
                  max="180"
                  min="-180"
                  name="rotation"
                  onChange={onPropertyChange}
                  step="1"
                  type="range"
                  value={selectedElement.rotation}
                />
              </label>
            </div>

            <div className="rewards-property-grid">
              <label className="rewards-form-field" htmlFor="element-x">
                <span>X Position</span>
                <input
                  id="element-x"
                  name="x"
                  onChange={onPropertyChange}
                  type="number"
                  value={Math.round(selectedElement.x)}
                />
              </label>

              <label className="rewards-form-field" htmlFor="element-y">
                <span>Y Position</span>
                <input
                  id="element-y"
                  name="y"
                  onChange={onPropertyChange}
                  type="number"
                  value={Math.round(selectedElement.y)}
                />
              </label>
            </div>

            <div className="rewards-property-grid">
              <label className="rewards-form-field" htmlFor="element-width">
                <span>Width</span>
                <input
                  id="element-width"
                  name="width"
                  onChange={onPropertyChange}
                  type="number"
                  value={Math.round(selectedElement.width)}
                />
              </label>

              <label className="rewards-form-field" htmlFor="element-height">
                <span>Height</span>
                <input
                  id="element-height"
                  name="height"
                  onChange={onPropertyChange}
                  type="number"
                  value={Math.round(selectedElement.height)}
                />
              </label>
            </div>

            {isTextElement ? (
              <>
                <TextEditorControls
                  onChange={onPropertyChange}
                  onInsertPlaceholder={onInsertPlaceholder}
                  selectedElement={selectedElement}
                />

                <div className="rewards-property-grid">
                  <label className="rewards-form-field" htmlFor="element-font-family">
                    <span>Font Family</span>
                    <select
                      id="element-font-family"
                      name="fontFamily"
                      onChange={onPropertyChange}
                      value={selectedElement.fontFamily}
                    >
                      {FONT_OPTIONS.map((fontOption) => (
                        <option key={fontOption} value={fontOption}>
                          {fontOption}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="rewards-form-field" htmlFor="element-font-size">
                    <span>Font Size</span>
                    <input
                      id="element-font-size"
                      name="fontSize"
                      onChange={onPropertyChange}
                      type="number"
                      value={selectedElement.fontSize}
                    />
                  </label>
                </div>

                <div className="rewards-property-grid">
                  <label className="rewards-color-field" htmlFor="element-font-color">
                    <span>
                      <strong>Font Color</strong>
                    </span>
                    <input
                      id="element-font-color"
                      name="color"
                      onChange={onPropertyChange}
                      type="color"
                      value={selectedElement.color}
                    />
                  </label>

                  <div className="rewards-form-field">
                    <span>Alignment</span>
                    <div className="rewards-alignment-row">
                      <AlignmentButton
                        icon={AlignLeft}
                        isActive={selectedElement.textAlign === 'left'}
                        label="Align left"
                        onClick={() => onPropertyChange({ target: { name: 'textAlign', value: 'left' } })}
                      />
                      <AlignmentButton
                        icon={AlignCenter}
                        isActive={selectedElement.textAlign === 'center'}
                        label="Align center"
                        onClick={() => onPropertyChange({ target: { name: 'textAlign', value: 'center' } })}
                      />
                      <AlignmentButton
                        icon={AlignRight}
                        isActive={selectedElement.textAlign === 'right'}
                        label="Align right"
                        onClick={() => onPropertyChange({ target: { name: 'textAlign', value: 'right' } })}
                      />
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {isShapeElement || isImageElement ? (
              <div className="rewards-property-grid">
                {!isImageElement ? (
                  <label className="rewards-color-field" htmlFor="element-background-color">
                    <span>
                      <strong>Fill Color</strong>
                    </span>
                    <input
                      id="element-background-color"
                      name="backgroundColor"
                      onChange={onPropertyChange}
                      type="color"
                      value={selectedElement.backgroundColor || '#ffffff'}
                    />
                  </label>
                ) : null}

                <label className="rewards-color-field" htmlFor="element-border-color">
                  <span>
                    <strong>Border Color</strong>
                  </span>
                  <input
                    id="element-border-color"
                    name="borderColor"
                    onChange={onPropertyChange}
                    type="color"
                    value={selectedElement.borderColor || '#d7dbe5'}
                  />
                </label>
              </div>
            ) : null}

            {isShapeElement || isImageElement ? (
              <div className="rewards-property-grid">
                <label className="rewards-form-field" htmlFor="element-border-width">
                  <span>Border Width</span>
                  <input
                    id="element-border-width"
                    name="borderWidth"
                    onChange={onPropertyChange}
                    type="number"
                    value={selectedElement.borderWidth || 0}
                  />
                </label>

                <label className="rewards-form-field" htmlFor="element-border-radius">
                  <span>Border Radius</span>
                  <input
                    id="element-border-radius"
                    name="borderRadius"
                    onChange={onPropertyChange}
                    type="number"
                    value={selectedElement.borderRadius || 0}
                  />
                </label>
              </div>
            ) : null}
          </>
        )}
      </section>

      <LayerManager
        elements={design.elements}
        onDelete={onDeleteElement}
        onDuplicate={onDuplicateElement}
        onMoveDown={onMoveLayerDown}
        onMoveUp={onMoveLayerUp}
        onSelect={onSelectElement}
        selectedElementId={selectedElementId}
      />

      <ExportControls
        isAttaching={isAttaching}
        onAttach={onAttach}
        onExportImage={onExportImage}
        onExportPdf={onExportPdf}
      />
    </aside>
  );
}
