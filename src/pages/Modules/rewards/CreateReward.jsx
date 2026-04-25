import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import RewardForm from '../../../components/RewardForm';
import {
  createReward,
  fetchEmployees,
  saveRewardDraft,
} from '../../../services/rewardService';

function createDefaultFormState() {
  return {
    award_date: new Date().toISOString().slice(0, 10),
    category: '',
    description: '',
    employee_id: '',
    reward_title: '',
    reward_type: 'Certificate',
  };
}

export default function CreateReward({ onNavigate }) {
  const [employees, setEmployees] = useState([]);
  const [formData, setFormData] = useState(createDefaultFormState);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadEmployees = async () => {
      const nextEmployees = await fetchEmployees();

      if (isMounted) {
        setEmployees(nextEmployees);
      }
    };

    void loadEmployees();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((currentFormData) => ({
      ...currentFormData,
      [name]: value,
    }));
  };

  const handleGenerateCertificate = async () => {
    await saveRewardDraft(formData);
    onNavigate?.('designer');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const selectedEmployee = employees.find(
        (employee) => String(employee.id) === String(formData.employee_id),
      );

      await createReward({
        ...formData,
        employee: selectedEmployee,
        employee_id: selectedEmployee?.id || formData.employee_id,
        employee_name: selectedEmployee?.full_name || '',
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
        title: 'Reward published successfully.',
        width: '20rem',
      });

      setFormData(createDefaultFormState());
      onNavigate?.('feed');
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to publish the reward right now.',
        title: 'Publish failed',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <RewardForm
        employees={employees}
        formData={formData}
        isSaving={isSaving}
        onChange={handleChange}
        onGenerateCertificate={handleGenerateCertificate}
        onSubmit={handleSubmit}
      />
    </>
  );
}
