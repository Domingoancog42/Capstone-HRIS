import React, { useEffect, useRef } from 'react';

function renderElementContent(element) {
  if (element.type === 'shape') {
    return (
      <div
        className="rewards-canvas-shape"
        style={{
          background: element.backgroundColor,
          border: `${element.borderWidth}px solid ${element.borderColor}`,
          borderRadius:
            element.shape === 'circle'
              ? `${Math.min(element.width, element.height) / 2}px`
              : `${element.borderRadius}px`,
        }}
      />
    );
  }

  if (element.type === 'image') {
    return element.src ? (
      <img
        alt="Certificate asset"
        className="rewards-canvas-image"
        draggable={false}
        src={element.src}
        style={{
          border:
            Number(element.borderWidth) > 0
              ? `${element.borderWidth}px solid ${element.borderColor}`
              : 'none',
          borderRadius: `${element.borderRadius}px`,
          objectFit: element.objectFit || 'contain',
        }}
      />
    ) : (
      <div
        className="rewards-canvas-image-placeholder"
        style={{
          border: `${element.borderWidth}px dashed ${element.borderColor}`,
          borderRadius: `${element.borderRadius}px`,
        }}
      >
        Upload image
      </div>
    );
  }

  return (
    <div
      className="rewards-canvas-text"
      style={{
        color: element.color,
        fontFamily: element.fontFamily,
        fontSize: `${element.fontSize}px`,
        fontWeight: element.fontWeight,
        letterSpacing: `${element.letterSpacing}px`,
        lineHeight: element.lineHeight,
        textAlign: element.textAlign,
      }}
    >
      {element.content}
    </div>
  );
}

export default function CanvasEditor({
  design,
  guides,
  onApplyElementRect,
  onClearSelection,
  onSelectElement,
  selectedElementId,
}) {
  const stageRef = useRef(null);
  const interactionRef = useRef(null);
  const applyElementRectRef = useRef(onApplyElementRect);
  const selectElementRef = useRef(onSelectElement);

  applyElementRectRef.current = onApplyElementRect;
  selectElementRef.current = onSelectElement;

  useEffect(() => {
    return () => {
      const activeListeners = interactionRef.current?.listeners;

      if (!activeListeners) {
        return;
      }

      window.removeEventListener('pointermove', activeListeners.move);
      window.removeEventListener('pointerup', activeListeners.up);
    };
  }, []);

  const buildNextRect = (interaction, pointer) => {
    const deltaX = pointer.x - interaction.startPointer.x;
    const deltaY = pointer.y - interaction.startPointer.y;

    return interaction.mode === 'resize'
      ? {
          height: Math.max(40, interaction.origin.height + deltaY),
          width: Math.max(60, interaction.origin.width + deltaX),
        }
      : {
          x: interaction.origin.x + deltaX,
          y: interaction.origin.y + deltaY,
        };
  };

  const finishInteraction = (event, commit) => {
    const interaction = interactionRef.current;

    if (!interaction) {
      return;
    }

    const pointer = commit
      ? interaction.lastPointer || {
          x: event.clientX,
          y: event.clientY,
        }
      : {
          x: event.clientX,
          y: event.clientY,
        };
    const nextRect = buildNextRect(interaction, pointer);

    applyElementRectRef.current?.(interaction.id, nextRect, {
      commit,
    });

    if (commit) {
      const activeListeners = interaction.listeners;

      if (activeListeners) {
        window.removeEventListener('pointermove', activeListeners.move);
        window.removeEventListener('pointerup', activeListeners.up);
      }

      interactionRef.current = null;
    }
  };

  const beginInteraction = (event, element, mode) => {
    if (typeof event.button === 'number' && event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    selectElementRef.current?.(element.id);

    const listeners = {
      move: (moveEvent) => {
        moveEvent.preventDefault();

        if (interactionRef.current) {
          interactionRef.current.lastPointer = {
            x: moveEvent.clientX,
            y: moveEvent.clientY,
          };
        }

        finishInteraction(moveEvent, false);
      },
      up: (upEvent) => {
        upEvent.preventDefault();
        finishInteraction(upEvent, true);
      },
    };

    interactionRef.current = {
      id: element.id,
      lastPointer: null,
      listeners,
      mode,
      origin: {
        height: element.height,
        width: element.width,
        x: element.x,
        y: element.y,
      },
      startPointer: {
        x: event.clientX,
        y: event.clientY,
      },
    };
    window.addEventListener('pointermove', listeners.move);
    window.addEventListener('pointerup', listeners.up);
  };

  const sortedElements = [...design.elements].sort(
    (leftElement, rightElement) =>
      Number(leftElement.zIndex || 0) - Number(rightElement.zIndex || 0),
  );

  return (
    <section className="rewards-designer-canvas-shell">
      <div className="rewards-designer-canvas-header">
        <div>
          <p className="dashboard-card-label">Canvas Editor</p>
          <h3>Drag, resize, rotate, and stack certificate elements</h3>
        </div>
        <span>JSON-backed layout</span>
      </div>

      <div className="rewards-canvas-scroller">
        <div
          className="rewards-canvas-stage"
          onClick={onClearSelection}
          onKeyDown={() => {}}
          ref={stageRef}
          role="presentation"
          style={{
            backgroundColor: design.background.color,
            backgroundImage: design.background.image
              ? `url(${design.background.image})`
              : 'none',
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            height: design.height,
            width: design.width,
          }}
        >
          {guides.vertical !== null ? (
            <span
              className="rewards-canvas-guide rewards-canvas-guide-vertical"
              style={{ left: guides.vertical }}
            />
          ) : null}

          {guides.horizontal !== null ? (
            <span
              className="rewards-canvas-guide rewards-canvas-guide-horizontal"
              style={{ top: guides.horizontal }}
            />
          ) : null}

          {sortedElements.map((element) => (
            <article
              className={`rewards-canvas-element${
                selectedElementId === element.id ? ' is-selected' : ''
              }`}
              draggable={false}
              key={element.id}
              onClick={(event) => {
                event.stopPropagation();
                onSelectElement?.(element.id);
              }}
              onDragStart={(event) => event.preventDefault()}
              onPointerDown={(event) => beginInteraction(event, element, 'move')}
              role="presentation"
              style={{
                height: element.height,
                left: element.x,
                opacity: element.opacity,
                top: element.y,
                transform: `rotate(${element.rotation}deg)`,
                width: element.width,
                zIndex: element.zIndex,
              }}
            >
              {renderElementContent(element)}

              {selectedElementId === element.id ? (
                <button
                  aria-label="Resize selected element"
                  className="rewards-canvas-resize-handle"
                  onPointerDown={(event) => beginInteraction(event, element, 'resize')}
                  type="button"
                />
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
