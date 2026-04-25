import { api } from './api';

function buildIdentityParams(user) {
  return {
    email: user?.email || '',
    role: user?.role || '',
    user_id: user?.id || '',
  };
}

function appendFormValue(formData, key, value) {
  if (value === undefined || value === null) {
    return;
  }

  formData.append(key, value);
}

function appendIdentityValues(formData, user) {
  appendFormValue(formData, 'user_id', user?.id || '');
  appendFormValue(formData, 'role', user?.role || '');
  appendFormValue(formData, 'session_email', user?.email || '');
}

export async function fetchMyProfile(user) {
  const response = await api.get('/profile.php', {
    params: buildIdentityParams(user),
  });

  return response.data || {};
}

export async function updateMyProfile(user, profilePayload) {
  const formData = new FormData();

  appendIdentityValues(formData, user);
  appendFormValue(formData, 'address', profilePayload.address || '');
  appendFormValue(formData, 'civil_status', profilePayload.civilStatus || '');
  appendFormValue(formData, 'contact_number', (profilePayload.contactNumber || '').replace(/\D/g, ''));
  appendFormValue(formData, 'current_password', profilePayload.currentPassword || '');
  appendFormValue(formData, 'date_of_birth', profilePayload.dateOfBirth || '');
  appendFormValue(formData, 'education_course', profilePayload.educationCourse || '');
  appendFormValue(formData, 'email', profilePayload.email || '');
  appendFormValue(formData, 'emergency_contact_address', profilePayload.emergencyContactAddress || '');
  appendFormValue(formData, 'emergency_contact_name', profilePayload.emergencyContactName || '');
  appendFormValue(
    formData,
    'emergency_contact_phone',
    (profilePayload.emergencyContactNumber || '').replace(/\D/g, ''),
  );
  appendFormValue(
    formData,
    'emergency_contact_relationship',
    profilePayload.emergencyContactRelationship || '',
  );
  appendFormValue(formData, 'father_name', profilePayload.fatherName || '');
  appendFormValue(formData, 'full_name', profilePayload.fullName || '');
  appendFormValue(formData, 'gender', profilePayload.gender || '');
  appendFormValue(formData, 'highest_education', profilePayload.highestEducation || '');
  appendFormValue(formData, 'mother_name', profilePayload.motherName || '');
  appendFormValue(formData, 'new_password', profilePayload.newPassword || '');
  appendFormValue(formData, 'school_name', profilePayload.schoolName || '');
  appendFormValue(formData, 'spouse_name', profilePayload.spouseName || '');
  appendFormValue(formData, 'spouse_occupation', profilePayload.spouseOccupation || '');
  appendFormValue(formData, 'year_graduated', profilePayload.yearGraduated || '');

  if (profilePayload.profileImageFile instanceof File) {
    formData.append('profile_image_file', profilePayload.profileImageFile);
  }

  const response = await api.post('/profile.php', formData);
  return response.data || {};
}

export async function updateMyServiceRecord(user, serviceRecordPayload = {}) {
  const formData = new FormData();

  appendIdentityValues(formData, user);

  if ('eSignature' in serviceRecordPayload) {
    appendFormValue(formData, 'e_signature', serviceRecordPayload.eSignature || '');
  }

  if (serviceRecordPayload.profileImageFile instanceof File) {
    formData.append('profile_image_file', serviceRecordPayload.profileImageFile);
  }

  const response = await api.post('/profile.php', formData);
  return response.data || {};
}
