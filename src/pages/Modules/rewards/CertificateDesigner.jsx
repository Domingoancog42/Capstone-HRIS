import React, { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import CertificatePreviewModal from '../../../components/CertificatePreviewModal';
import CanvasEditor from '../../../components/certificate/CanvasEditor';
import LeftSidebar from '../../../components/certificate/LeftSidebar';
import RightPropertiesPanel from '../../../components/certificate/RightPropertiesPanel';
import Toolbar from '../../../components/certificate/Toolbar';
import useCanvas from '../../../hooks/useCanvas';
import useTemplateLoader from '../../../hooks/useTemplateLoader';
import {
  createDefaultCertificateDesign,
  downloadCertificate,
  saveTemplate,
} from '../../../services/certificateService';
import {
  attachCertificateToReward,
  clearRewardDraft,
  fetchEmployees,
  getRewardDraft,
} from '../../../services/rewardService';

const NUMERIC_FIELDS = new Set([
  'borderRadius',
  'borderWidth',
  'fontSize',
  'height',
  'letterSpacing',
  'lineHeight',
  'opacity',
  'rotation',
  'width',
  'x',
  'y',
]);

function buildTextElement() {
  return {
    color: '#1f2937',
    content: '{{employee_name}}',
    fontFamily: `'Georgia', 'Times New Roman', serif`,
    fontSize: 34,
    fontWeight: 700,
    height: 72,
    letterSpacing: 0,
    lineHeight: 1.2,
    opacity: 1,
    rotation: 0,
    textAlign: 'center',
    type: 'text',
    width: 460,
    x: 300,
    y: 320,
  };
}

function buildShapeElement() {
  return {
    backgroundColor: '#dbe7ff',
    borderColor: '#7d9ce6',
    borderRadius: 24,
    borderWidth: 2,
    height: 130,
    opacity: 0.9,
    rotation: 0,
    shape: 'rectangle',
    type: 'shape',
    width: 260,
    x: 110,
    y: 110,
  };
}

function buildImageElement({ src }) {
  return {
    borderColor: '#d7dbe5',
    borderRadius: 0,
    borderWidth: 0,
    height: 120,
    objectFit: 'contain',
    opacity: 1,
    rotation: 0,
    src,
    type: 'image',
    width: 120,
    x: 95,
    y: 92,
  };
}

export default function CertificateDesigner({ onNavigate, user }) {
  const [initialDesign] = useState(() => createDefaultCertificateDesign());
  const {
    error: templatesError,
    loadDesignIntoCanvas,
    refreshTemplates,
    templates,
    isLoading: templatesLoading,
  } = useTemplateLoader();
  const {
    addElement,
    applyElementRect,
    canRedo,
    canUndo,
    clearSelection,
    design,
    duplicateElement,
    guides,
    loadDesign,
    removeElement,
    reorderElement,
    redo,
    selectedElement,
    selectedElementId,
    selectElement,
    setCanvasBackground,
    setTemplateName,
    undo,
    updateElement,
  } = useCanvas(initialDesign);
  const [employees, setEmployees] = useState([]);
  const [draftReward, setDraftReward] = useState(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isAttaching, setIsAttaching] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadDesignerData = async () => {
      const [nextEmployees, nextDraftReward] = await Promise.all([
        fetchEmployees(),
        getRewardDraft(),
      ]);

      if (!isMounted) {
        return;
      }

      setEmployees(nextEmployees);
      setDraftReward(nextDraftReward);
    };

    void loadDesignerData();

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedEmployee = useMemo(
    () =>
      employees.find(
        (employee) => String(employee.id) === String(draftReward?.employee_id),
      ) || null,
    [draftReward?.employee_id, employees],
  );

  const handlePropertyChange = (event) => {
    if (!selectedElementId) {
      return;
    }

    const { name, value } = event.target;
    const nextValue = NUMERIC_FIELDS.has(name) ? Number(value) : value;

    updateElement(selectedElementId, {
      [name]: nextValue,
    });
  };

  const handleInsertPlaceholder = (placeholder) => {
    if (!selectedElement || selectedElement.type !== 'text') {
      return;
    }

    updateElement(selectedElement.id, {
      content: `${selectedElement.content}${placeholder}`,
    });
  };

  const handleSaveTemplate = async (isPublishing = false) => {
    try {
      const savedTemplate = await saveTemplate({
        createdBy: user?.username || user?.role || 'Admin',
        design,
        id: selectedTemplateId || undefined,
        templateName: design.name,
      });

      setSelectedTemplateId(savedTemplate.id);
      await refreshTemplates();

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: isPublishing ? 'Template published.' : 'Template saved.',
        width: '18rem',
      });

      return savedTemplate;
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to save the template right now.',
        title: 'Save failed',
      });

      return null;
    }
  };

  const handleExport = async (format) => {
    try {
      await downloadCertificate({
        employee: selectedEmployee || undefined,
        fileName: design.name || 'recognition-certificate',
        format,
        reward: draftReward || undefined,
        templateDesign: design,
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to export the certificate right now.',
        title: 'Export failed',
      });
    }
  };

  const handleAttachToReward = async () => {
    if (!draftReward || !selectedEmployee) {
      await Swal.fire({
        icon: 'info',
        text: 'Start from Create Reward first so the designer knows which employee and award details to bind.',
        title: 'Reward Details Needed',
      });
      onNavigate?.('create');
      return;
    }

    setIsAttaching(true);

    try {
      const savedTemplate = await handleSaveTemplate(false);

      await attachCertificateToReward({
        employee: selectedEmployee,
        reward: {
          ...draftReward,
          employee_name: selectedEmployee.full_name,
        },
        templateDesign: design,
        templateId: savedTemplate?.id || selectedTemplateId || null,
      });
      await clearRewardDraft();

      await Swal.fire({
        icon: 'success',
        text: 'The certificate has been attached and the recognition was published to the feed.',
        title: 'Reward published',
      });

      setDraftReward(null);
      onNavigate?.('feed');
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to attach this certificate to the reward.',
        title: 'Attach failed',
      });
    } finally {
      setIsAttaching(false);
    }
  };

  const handleTemplateSelect = async (template) => {
    setSelectedTemplateId(template.id);
    await loadDesignIntoCanvas(template.id, loadDesign);
  };

  return (
    <section className="rewards-designer-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Certificate Designer</p>
          <h2>Canva-like certificate workspace</h2>
        </div>
      </div>
      {draftReward ? (
        <div className="rewards-designer-context">
          <strong>Auto-fill context:</strong>
          <span>
            {selectedEmployee?.full_name || 'Employee'} •{' '}
            {draftReward.reward_title || 'Recognition Award'}
          </span>
        </div>
      ) : (
        <div className="rewards-designer-context is-muted">
          <strong>No reward draft loaded.</strong>
          <span>You can still design a template, then attach it later from the reward flow.</span>
        </div>
      )}

      <Toolbar
        canRedo={canRedo}
        canUndo={canUndo}
        onDownloadImage={() => handleExport('png')}
        onDownloadPdf={() => handleExport('pdf')}
        onNameChange={setTemplateName}
        onPreview={() => setIsPreviewOpen(true)}
        onPublishTemplate={() => handleSaveTemplate(true)}
        onRedo={redo}
        onSaveTemplate={() => handleSaveTemplate(false)}
        onUndo={undo}
        templateName={design.name}
      />

      <div className="rewards-designer-layout">
        <LeftSidebar
          backgroundColor={design.background.color}
          onAddCircle={() => addElement(buildShapeElement())}
          onAddImage={(asset) => addElement(buildImageElement(asset))}
          onAddText={() => addElement(buildTextElement())}
          onBackgroundColorChange={(value) => setCanvasBackground({ color: value })}
          onBackgroundImageChange={(value) => setCanvasBackground({ image: value })}
          onTemplateSelect={handleTemplateSelect}
          selectedTemplateId={selectedTemplateId}
          templates={templates}
          templatesError={templatesError}
          templatesLoading={templatesLoading}
        />

        <CanvasEditor
          design={design}
          guides={guides}
          onApplyElementRect={applyElementRect}
          onClearSelection={clearSelection}
          onSelectElement={selectElement}
          selectedElementId={selectedElementId}
        />

        <RightPropertiesPanel
          design={design}
          isAttaching={isAttaching}
          onAttach={handleAttachToReward}
          onDeleteElement={removeElement}
          onDuplicateElement={duplicateElement}
          onExportImage={() => handleExport('png')}
          onExportPdf={() => handleExport('pdf')}
          onInsertPlaceholder={handleInsertPlaceholder}
          onMoveLayerDown={(elementId) => reorderElement(elementId, 'down')}
          onMoveLayerUp={(elementId) => reorderElement(elementId, 'up')}
          onPropertyChange={handlePropertyChange}
          onSelectElement={selectElement}
          selectedElement={selectedElement}
          selectedElementId={selectedElementId}
        />
      </div>

      <CertificatePreviewModal
        design={design}
        employee={selectedEmployee}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        reward={draftReward}
        title={design.name}
      />
    </section>
  );
}
