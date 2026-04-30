import { api } from './api';

function buildEmployeeRecordConfig(employeeRecordId, extraParams = {}) {
  const params = { ...extraParams };
  const normalizedEmployeeRecordId = String(employeeRecordId ?? '').trim();

  if (normalizedEmployeeRecordId) {
    params.employee_record_id = normalizedEmployeeRecordId;
  }

  return Object.keys(params).length > 0 ? { params } : undefined;
}

export async function fetchServiceRecordEmployees() {
  const response = await api.get('/employees.php');
  return Array.isArray(response.data?.employees) ? response.data.employees : [];
}

export async function fetchMyServiceRecord(employeeRecordId = '') {
  const response = await api.get('/service-record.php', buildEmployeeRecordConfig(employeeRecordId));
  return response.data || {};
}

export async function createServiceRecordEntry(serviceRecordEntry, employeeRecordId = '') {
  const response = await api.post(
    '/service-record.php',
    serviceRecordEntry,
    buildEmployeeRecordConfig(employeeRecordId),
  );
  return response.data || {};
}

export async function updateServiceRecordEntry(
  serviceRecordEntryId,
  serviceRecordEntry,
  employeeRecordId = '',
) {
  const response = await api.put(
    '/service-record.php',
    serviceRecordEntry,
    buildEmployeeRecordConfig(employeeRecordId, {
      id: serviceRecordEntryId,
    }),
  );
  return response.data || {};
}

export async function deleteServiceRecordEntry(serviceRecordEntryId, employeeRecordId = '') {
  const response = await api.delete(
    '/service-record.php',
    buildEmployeeRecordConfig(employeeRecordId, {
      id: serviceRecordEntryId,
    }),
  );
  return response.data || {};
}
