import Swal from 'sweetalert2';

export function normalizeEmailValue(value) {
  return String(value || '').trim().toLowerCase();
}

export function isRequestOwnedByUser(request, user) {
  const requestEmail = normalizeEmailValue(request?.employee_email);
  const userEmail = normalizeEmailValue(user?.email);

  return requestEmail !== '' && userEmail !== '' && requestEmail === userEmail;
}

export function getSelfApprovalErrorMessage(resourceLabel = 'request') {
  return `You cannot approve or reject your own ${resourceLabel}. Another user must review it.`;
}

export async function confirmRequestAction(nextStatus, actionVerb, requestCode) {
  let title = 'Update request?';
  let confirmButtonText = 'Confirm';
  let confirmButtonColor = '#cb1747';
  let icon = 'question';

  if (nextStatus === 2) {
    title = 'Approve request?';
    confirmButtonText = 'Approve';
    confirmButtonColor = '#15803d';
  } else if (nextStatus === 3) {
    title = 'Reject request?';
    confirmButtonText = 'Reject';
    icon = 'warning';
  } else if (nextStatus === 4) {
    title = 'Cancel request?';
    confirmButtonText = 'Cancel';
    confirmButtonColor = '#d97706';
    icon = 'warning';
  }

  return Swal.fire({
    cancelButtonText: 'Back',
    confirmButtonColor,
    confirmButtonText,
    icon,
    showCancelButton: true,
    text: `Do you want to ${actionVerb} ${requestCode || 'this request'}?`,
    title,
  });
}

export async function confirmRequestSubmission({
  isEditing = false,
  requestLabel = 'request',
} = {}) {
  const normalizedRequestLabel = String(requestLabel || 'request').trim() || 'request';

  return Swal.fire({
    cancelButtonText: 'Back',
    confirmButtonColor: '#2563eb',
    confirmButtonText: isEditing ? 'Save changes' : 'Submit',
    icon: 'question',
    showCancelButton: true,
    text: isEditing
      ? `Do you want to save changes to this ${normalizedRequestLabel}?`
      : `Do you want to submit this ${normalizedRequestLabel}?`,
    title: isEditing ? 'Save changes?' : `Submit ${normalizedRequestLabel}?`,
  });
}

export async function showRequestSuccessToast(message) {
  return Swal.fire({
    icon: 'success',
    padding: '0.75rem 1rem',
    position: 'top-end',
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
    toast: true,
    title: message || 'Request saved successfully.',
    width: '20rem',
  });
}
