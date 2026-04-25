import { useEffect, useMemo, useState } from 'react';
import {
  CERTIFICATE_CANVAS_DIMENSIONS,
  createDefaultCertificateDesign,
  normalizeDesign,
} from '../services/certificateService';

const SNAP_THRESHOLD = 10;
const HISTORY_LIMIT = 40;

function cloneDesign(design) {
  return JSON.parse(JSON.stringify(design));
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function buildGuideSet(activeElement, elements, canvasWidth, canvasHeight) {
  const verticalGuides = [
    { kind: 'vertical', source: 'canvas', value: 0 },
    { kind: 'vertical', source: 'canvas', value: canvasWidth / 2 },
    { kind: 'vertical', source: 'canvas', value: canvasWidth },
  ];
  const horizontalGuides = [
    { kind: 'horizontal', source: 'canvas', value: 0 },
    { kind: 'horizontal', source: 'canvas', value: canvasHeight / 2 },
    { kind: 'horizontal', source: 'canvas', value: canvasHeight },
  ];

  elements.forEach((element) => {
    if (!activeElement || element.id === activeElement.id) {
      return;
    }

    verticalGuides.push(
      { kind: 'vertical', source: element.id, value: element.x },
      { kind: 'vertical', source: element.id, value: element.x + element.width / 2 },
      { kind: 'vertical', source: element.id, value: element.x + element.width },
    );
    horizontalGuides.push(
      { kind: 'horizontal', source: element.id, value: element.y },
      { kind: 'horizontal', source: element.id, value: element.y + element.height / 2 },
      { kind: 'horizontal', source: element.id, value: element.y + element.height },
    );
  });

  return {
    horizontalGuides,
    verticalGuides,
  };
}

function resolveSnappedRect(rect, activeElement, elements, canvasWidth, canvasHeight) {
  const elementRect = {
    ...rect,
    height: Math.max(36, rect.height),
    width: Math.max(48, rect.width),
  };
  const {
    horizontalGuides,
    verticalGuides,
  } = buildGuideSet(activeElement, elements, canvasWidth, canvasHeight);
  const xPoints = [
    { key: 'start', value: elementRect.x },
    { key: 'center', value: elementRect.x + elementRect.width / 2 },
    { key: 'end', value: elementRect.x + elementRect.width },
  ];
  const yPoints = [
    { key: 'start', value: elementRect.y },
    { key: 'center', value: elementRect.y + elementRect.height / 2 },
    { key: 'end', value: elementRect.y + elementRect.height },
  ];
  let snappedX = elementRect.x;
  let snappedY = elementRect.y;
  let activeVerticalGuide = null;
  let activeHorizontalGuide = null;

  verticalGuides.forEach((guide) => {
    xPoints.forEach((point) => {
      const distance = Math.abs(point.value - guide.value);

      if (distance > SNAP_THRESHOLD) {
        return;
      }

      if (!activeVerticalGuide || distance < activeVerticalGuide.distance) {
        const offset =
          point.key === 'center'
            ? elementRect.width / 2
            : point.key === 'end'
              ? elementRect.width
              : 0;

        activeVerticalGuide = {
          distance,
          value: guide.value,
        };
        snappedX = guide.value - offset;
      }
    });
  });

  horizontalGuides.forEach((guide) => {
    yPoints.forEach((point) => {
      const distance = Math.abs(point.value - guide.value);

      if (distance > SNAP_THRESHOLD) {
        return;
      }

      if (!activeHorizontalGuide || distance < activeHorizontalGuide.distance) {
        const offset =
          point.key === 'center'
            ? elementRect.height / 2
            : point.key === 'end'
              ? elementRect.height
              : 0;

        activeHorizontalGuide = {
          distance,
          value: guide.value,
        };
        snappedY = guide.value - offset;
      }
    });
  });

  return {
    guides: {
      horizontal: activeHorizontalGuide?.value ?? null,
      vertical: activeVerticalGuide?.value ?? null,
    },
    rect: {
      ...elementRect,
      x: clamp(snappedX, 0, Math.max(0, canvasWidth - elementRect.width)),
      y: clamp(snappedY, 0, Math.max(0, canvasHeight - elementRect.height)),
    },
  };
}

function createInitialHistory(initialDesign) {
  const normalizedDesign = normalizeDesign(initialDesign || createDefaultCertificateDesign());

  return {
    entries: [cloneDesign(normalizedDesign)],
    index: 0,
  };
}

export default function useCanvas(initialDesign) {
  const [historyState, setHistoryState] = useState(() =>
    createInitialHistory(initialDesign),
  );
  const [draftDesign, setDraftDesign] = useState(null);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [guides, setGuides] = useState({
    horizontal: null,
    vertical: null,
  });
  const presentDesign = draftDesign || historyState.entries[historyState.index];

  useEffect(() => {
    if (!initialDesign) {
      return;
    }

    const normalizedNextDesign = normalizeDesign(initialDesign);

    setHistoryState({
      entries: [cloneDesign(normalizedNextDesign)],
      index: 0,
    });
    setDraftDesign(null);
    setSelectedElementId(null);
    setGuides({
      horizontal: null,
      vertical: null,
    });
  }, [initialDesign]);

  const selectedElement = useMemo(
    () =>
      presentDesign.elements.find((element) => element.id === selectedElementId) || null,
    [presentDesign.elements, selectedElementId],
  );

  const canUndo = historyState.index > 0;
  const canRedo = historyState.index < historyState.entries.length - 1;

  const commitDesign = (nextDesign) => {
    const normalizedDesign = normalizeDesign(nextDesign);

    setHistoryState((currentHistoryState) => {
      const nextEntries = currentHistoryState.entries
        .slice(0, currentHistoryState.index + 1)
        .concat(cloneDesign(normalizedDesign));

      if (nextEntries.length > HISTORY_LIMIT) {
        nextEntries.shift();
      }

      return {
        entries: nextEntries,
        index: nextEntries.length - 1,
      };
    });
    setDraftDesign(null);
    setGuides({
      horizontal: null,
      vertical: null,
    });
  };

  const previewDesignUpdate = (nextDesign, nextGuides) => {
    setDraftDesign(normalizeDesign(nextDesign));
    setGuides(
      nextGuides || {
        horizontal: null,
        vertical: null,
      },
    );
  };

  const replaceCurrentDesign = (updater, options = {}) => {
    const currentDesign = cloneDesign(presentDesign);
    const nextDesign =
      typeof updater === 'function' ? updater(currentDesign) : cloneDesign(updater);

    if (options.commit === false) {
      previewDesignUpdate(nextDesign, options.guides);
      return normalizeDesign(nextDesign);
    }

    commitDesign(nextDesign);
    return normalizeDesign(nextDesign);
  };

  const loadDesign = (nextDesign) => {
    const normalizedDesign = normalizeDesign(nextDesign);
    setHistoryState({
      entries: [cloneDesign(normalizedDesign)],
      index: 0,
    });
    setDraftDesign(null);
    setSelectedElementId(null);
    setGuides({
      horizontal: null,
      vertical: null,
    });
  };

  const setCanvasBackground = (backgroundPatch) => {
    replaceCurrentDesign((design) => ({
      ...design,
      background: {
        ...design.background,
        ...backgroundPatch,
      },
    }));
  };

  const addElement = (element) => {
    const highestZIndex = Math.max(
      0,
      ...presentDesign.elements.map((currentElement) => Number(currentElement.zIndex || 0)),
    );
    const nextElement = normalizeDesign({
      ...presentDesign,
      elements: [
        ...presentDesign.elements,
        {
          ...element,
          zIndex: highestZIndex + 1,
        },
      ],
    }).elements.at(-1);

    replaceCurrentDesign((design) => ({
      ...design,
      elements: [...design.elements, nextElement],
    }));
    setSelectedElementId(nextElement.id);
    return nextElement;
  };

  const updateElement = (elementId, patch, options = {}) => {
    return replaceCurrentDesign(
      (design) => ({
        ...design,
        elements: design.elements.map((element) =>
          element.id === elementId ? { ...element, ...patch } : element,
        ),
      }),
      options,
    );
  };

  const applyElementRect = (elementId, rectPatch, options = {}) => {
    const activeElement = presentDesign.elements.find((element) => element.id === elementId);

    if (!activeElement) {
      return presentDesign;
    }

    const candidateRect = {
      height: rectPatch.height ?? activeElement.height,
      width: rectPatch.width ?? activeElement.width,
      x: rectPatch.x ?? activeElement.x,
      y: rectPatch.y ?? activeElement.y,
    };
    const snappedRect = resolveSnappedRect(
      candidateRect,
      activeElement,
      presentDesign.elements,
      presentDesign.width || CERTIFICATE_CANVAS_DIMENSIONS.width,
      presentDesign.height || CERTIFICATE_CANVAS_DIMENSIONS.height,
    );

    return updateElement(
      elementId,
      {
        ...rectPatch,
        ...snappedRect.rect,
      },
      {
        commit: options.commit !== false,
        guides: snappedRect.guides,
      },
    );
  };

  const removeElement = (elementId) => {
    replaceCurrentDesign((design) => ({
      ...design,
      elements: design.elements.filter((element) => element.id !== elementId),
    }));

    if (selectedElementId === elementId) {
      setSelectedElementId(null);
    }
  };

  const duplicateElement = (elementId) => {
    const element = presentDesign.elements.find((currentElement) => currentElement.id === elementId);

    if (!element) {
      return null;
    }

    const duplicatedElement = {
      ...element,
      id: `${element.type}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      x: clamp(
        element.x + 20,
        0,
        Math.max(0, presentDesign.width - element.width),
      ),
      y: clamp(
        element.y + 20,
        0,
        Math.max(0, presentDesign.height - element.height),
      ),
      zIndex: Math.max(
        0,
        ...presentDesign.elements.map((currentElement) => Number(currentElement.zIndex || 0)),
      ) + 1,
    };

    replaceCurrentDesign((design) => ({
      ...design,
      elements: [...design.elements, duplicatedElement],
    }));
    setSelectedElementId(duplicatedElement.id);

    return duplicatedElement;
  };

  const reorderElement = (elementId, direction) => {
    const sortedElements = [...presentDesign.elements].sort(
      (leftElement, rightElement) =>
        Number(leftElement.zIndex || 0) - Number(rightElement.zIndex || 0),
    );
    const currentIndex = sortedElements.findIndex((element) => element.id === elementId);

    if (currentIndex === -1) {
      return;
    }

    const nextIndex =
      direction === 'up'
        ? Math.min(sortedElements.length - 1, currentIndex + 1)
        : Math.max(0, currentIndex - 1);

    if (nextIndex === currentIndex) {
      return;
    }

    const reorderedElements = [...sortedElements];
    const [movedElement] = reorderedElements.splice(currentIndex, 1);
    reorderedElements.splice(nextIndex, 0, movedElement);

    replaceCurrentDesign((design) => ({
      ...design,
      elements: reorderedElements.map((element, index) => ({
        ...element,
        zIndex: index + 1,
      })),
    }));
  };

  const setTemplateName = (name) => {
    replaceCurrentDesign((design) => ({
      ...design,
      name,
    }));
  };

  const clearSelection = () => {
    setSelectedElementId(null);
    setGuides({
      horizontal: null,
      vertical: null,
    });
  };

  const undo = () => {
    if (!canUndo) {
      return;
    }

    setHistoryState((currentHistoryState) => ({
      ...currentHistoryState,
      index: currentHistoryState.index - 1,
    }));
    setDraftDesign(null);
    setGuides({
      horizontal: null,
      vertical: null,
    });
  };

  const redo = () => {
    if (!canRedo) {
      return;
    }

    setHistoryState((currentHistoryState) => ({
      ...currentHistoryState,
      index: currentHistoryState.index + 1,
    }));
    setDraftDesign(null);
    setGuides({
      horizontal: null,
      vertical: null,
    });
  };

  const serializedDesign = useMemo(
    () => JSON.stringify(presentDesign, null, 2),
    [presentDesign],
  );

  return {
    addElement,
    applyElementRect,
    canRedo,
    canUndo,
    clearSelection,
    commitDesign,
    design: presentDesign,
    draftDesign,
    duplicateElement,
    guides,
    loadDesign,
    removeElement,
    reorderElement,
    replaceCurrentDesign,
    redo,
    selectedElement,
    selectedElementId,
    selectElement: setSelectedElementId,
    serializedDesign,
    setCanvasBackground,
    setTemplateName,
    undo,
    updateElement,
  };
}
