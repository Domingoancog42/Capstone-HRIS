import React, { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import RewardForm from '../../../components/RewardForm';
import {
  createReward,
  fetchDivisions,
  fetchEmployees,
  fetchRewardTypes,
} from '../../../services/rewardService';

const PHOTO_FILE_MAX_BYTES = 5 * 1024 * 1024;

function createDefaultFormState() {
  return {
    certificate_preview_url: '',
    division: '',
    employee_id: '',
    notes: '',
    reward_type_id: '',
  };
}

export default function CreateReward({ onNavigate }) {
  const [employees, setEmployees] = useState([]);
  const [formData, setFormData] = useState(createDefaultFormState);
  const [isSaving, setIsSaving] = useState(false);
  const [divisions, setDivisions] = useState([]);
  const [rewardTypes, setRewardTypes] = useState([]);
  const divisionNames = useMemo(
    () => divisions.map((division) => String(division.name || '').trim()).filter(Boolean),
    [divisions],
  );

  const filteredEmployees = useMemo(() => {
    if (!formData.division) {
      return [];
    }

    return employees.filter(
      (employee) => String(employee.division || '').trim() === formData.division,
    );
  }, [employees, formData.division]);

  useEffect(() => {
    let isMounted = true;

    const loadFormOptions = async () => {
      const [nextEmployees, nextDivisions, nextRewardTypes] = await Promise.all([
        fetchEmployees(),
        fetchDivisions(),
        fetchRewardTypes(),
      ]);

      if (isMounted) {
        setEmployees(nextEmployees);
        setDivisions(nextDivisions);
        setRewardTypes(
          nextRewardTypes.filter((rewardType) => rewardType.is_active !== false),
        );
      }
    };

    void loadFormOptions();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentFormData) => ({
      ...currentFormData,
      ...(name === 'division'
        ? {
            division: value,
            employee_id: '',
          }
        : {}),
      [name]: value,
    }));
  };

  const handleCertificateSelect = async (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!String(file.type || '').startsWith('image/')) {
      await Swal.fire({
        icon: 'warning',
        text: 'Please choose a JPG, PNG, GIF, or WebP image.',
        title: 'Invalid image file',
      });
      return;
    }

    if (file.size > PHOTO_FILE_MAX_BYTES) {
      await Swal.fire({
        icon: 'warning',
        text: 'Photo file must be smaller than 5 MB.',
        title: 'Image too large',
      });
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';

      if (!result.startsWith('data:image/')) {
        void Swal.fire({
          icon: 'error',
          text: 'The selected file could not be used as a photo.',
          title: 'Upload failed',
        });
        return;
      }

      setFormData((currentFormData) => ({
        ...currentFormData,
        certificate_preview_url: result,
      }));
    };

    reader.onerror = () => {
      void Swal.fire({
        icon: 'error',
        text: 'Unable to read the selected photo file.',
        title: 'Upload failed',
      });
    };

    reader.readAsDataURL(file);
  };

  const handleClearCertificate = () => {
    setFormData((currentFormData) => ({
      ...currentFormData,
      certificate_preview_url: '',
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const selectedEmployee = employees.find(
        (employee) => String(employee.id) === String(formData.employee_id),
      );
      const selectedRewardType = rewardTypes.find(
        (rewardType) => String(rewardType.id) === String(formData.reward_type_id),
      );

      await createReward({
        category: selectedRewardType?.credit_type || 'Recognition',
        certificate_preview_url: formData.certificate_preview_url,
        credit_amount: selectedRewardType?.credit_amount || 0,
        credit_type: selectedRewardType?.credit_type || 'Recognition',
        employee: selectedEmployee,
        employee_id: selectedEmployee?.id || formData.employee_id,
        employee_name: selectedEmployee?.full_name || '',
        employee_photo: selectedEmployee?.profile_image || '',
        notes: formData.notes,
        reward_title: selectedRewardType?.reward_name || '',
        reward_type: selectedRewardType?.reward_name || 'Recognition',
        reward_type_id: selectedRewardType?.id || formData.reward_type_id,
        status: 'published',
      });

      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true,
        toast: true,
        title: 'Reward submitted successfully.',
        width: '20rem',
      });

      setFormData(createDefaultFormState());
      onNavigate?.('feed');
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to submit the reward right now.',
        title: 'Submit failed',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <RewardForm
        divisions={divisionNames}
        employees={filteredEmployees}
        formData={formData}
        hasUploadedCertificate={Boolean(formData.certificate_preview_url)}
        isSaving={isSaving}
        onClearCertificate={handleClearCertificate}
        onChange={handleChange}
        onCertificateSelect={handleCertificateSelect}
        onSubmit={handleSubmit}
        rewardTypes={rewardTypes}
      />
    </>
  );
}
