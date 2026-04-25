import React from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, Image, Trash2, Type } from 'lucide-react';

function getLayerIcon(element) {
  if (element.type === 'shape') {
    return Eye;
  }

  if (element.type === 'image') {
    return Image;
  }

  return Type;
}

export default function LayerManager({
  elements = [],
  onDelete,
  onDuplicate,
  onMoveDown,
  onMoveUp,
  onSelect,
  selectedElementId,
}) {
  const sortedElements = [...elements].sort(
    (leftElement, rightElement) =>
      Number(rightElement.zIndex || 0) - Number(leftElement.zIndex || 0),
  );

  return (
    <section className="rewards-designer-panel-block">
      <div className="rewards-designer-panel-head">
        <p className="dashboard-card-label">Layers</p>
      </div>

      {sortedElements.length === 0 ? (
        <div className="rewards-designer-empty">Add an element to start layering.</div>
      ) : (
        <div className="rewards-layer-list">
          {sortedElements.map((element) => {
            const Icon = getLayerIcon(element);
            const label =
              element.type === 'text'
                ? element.content.slice(0, 28) || 'Text'
                : element.type === 'image'
                  ? 'Image Asset'
                  : `${element.shape === 'circle' ? 'Circle' : 'Shape'} Layer`;

            return (
              <article
                className={`rewards-layer-card${
                  selectedElementId === element.id ? ' is-active' : ''
                }`}
                key={element.id}
              >
                <button
                  className="rewards-layer-select"
                  onClick={() => onSelect?.(element.id)}
                  type="button"
                >
                  <span className="rewards-layer-icon">
                    <Icon size={15} strokeWidth={2.2} />
                  </span>
                  <span className="rewards-layer-copy">
                    <strong>{label}</strong>
                    <small>{element.type}</small>
                  </span>
                </button>

                <div className="rewards-layer-actions">
                  <button onClick={() => onMoveUp?.(element.id)} type="button">
                    <ArrowUp size={14} strokeWidth={2.2} />
                  </button>
                  <button onClick={() => onMoveDown?.(element.id)} type="button">
                    <ArrowDown size={14} strokeWidth={2.2} />
                  </button>
                  <button onClick={() => onDuplicate?.(element.id)} type="button">
                    <Copy size={14} strokeWidth={2.2} />
                  </button>
                  <button onClick={() => onDelete?.(element.id)} type="button">
                    <Trash2 size={14} strokeWidth={2.2} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
