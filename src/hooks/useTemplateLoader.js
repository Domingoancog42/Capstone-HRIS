import { useEffect, useState } from 'react';
import {
  createDefaultCertificateDesign,
  loadTemplate,
  loadTemplates,
} from '../services/certificateService';

export default function useTemplateLoader() {
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshTemplates = async () => {
    setIsLoading(true);
    setError('');

    try {
      const nextTemplates = await loadTemplates();
      setTemplates(nextTemplates);
    } catch (loadError) {
      setError(loadError.message || 'Unable to load saved certificate templates.');
      setTemplates([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshTemplates();
  }, []);

  const getTemplateById = async (templateId) => {
    if (!templateId) {
      return null;
    }

    try {
      return await loadTemplate(templateId);
    } catch (loadError) {
      setError(loadError.message || 'Unable to load the selected template.');
      return null;
    }
  };

  const loadDesignIntoCanvas = async (templateId, loadDesign) => {
    const template = await getTemplateById(templateId);

    if (!template) {
      return createDefaultCertificateDesign();
    }

    const design = template.template_design_json || createDefaultCertificateDesign();

    if (typeof loadDesign === 'function') {
      loadDesign(design);
    }

    return design;
  };

  return {
    error,
    getTemplateById,
    isLoading,
    loadDesignIntoCanvas,
    refreshTemplates,
    templates,
  };
}
