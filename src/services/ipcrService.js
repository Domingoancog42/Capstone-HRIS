import { api } from './api';

function resolveResponseData(response) {
  return response?.data || {};
}

export async function fetchIpcrRecords() {
  const response = await api.get('/ipcr.php');
  return resolveResponseData(response);
}

export async function createIpcrRecord(payload) {
  const response = await api.post('/ipcr.php', {
    ...payload,
    mode: 'record',
  });

  return resolveResponseData(response);
}

export async function updateIpcrRecord(recordId, payload) {
  const response = await api.put('/ipcr.php', {
    ...payload,
    mode: 'record',
    record_id: recordId,
  });

  return resolveResponseData(response);
}

export async function deleteIpcrRecord(recordId) {
  const response = await api.delete('/ipcr.php', {
    params: {
      record_id: recordId,
    },
  });

  return resolveResponseData(response);
}

export async function createIpcrItem(recordId, payload) {
  const response = await api.post('/ipcr.php', {
    ...payload,
    mode: 'item',
    record_id: recordId,
  });

  return resolveResponseData(response);
}

export async function updateIpcrItem(itemId, payload) {
  const response = await api.put('/ipcr.php', {
    ...payload,
    item_id: itemId,
    mode: 'item',
  });

  return resolveResponseData(response);
}

export async function deleteIpcrItem(itemId) {
  const response = await api.delete('/ipcr.php', {
    params: {
      item_id: itemId,
    },
  });

  return resolveResponseData(response);
}

export async function updateIpcrStatus(recordId, status) {
  const response = await api.put('/ipcr.php', {
    mode: 'status',
    record_id: recordId,
    status,
  });

  return resolveResponseData(response);
}
