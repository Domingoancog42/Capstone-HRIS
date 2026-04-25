import { api } from './api';

function resolveResponseData(response) {
  return response?.data || {};
}

export async function fetchOpcrRecords() {
  const response = await api.get('/opcr.php');
  return resolveResponseData(response);
}

export async function createOpcrRecord(payload) {
  const response = await api.post('/opcr.php', {
    ...payload,
    mode: 'record',
  });

  return resolveResponseData(response);
}

export async function updateOpcrRecord(recordId, payload) {
  const response = await api.put('/opcr.php', {
    ...payload,
    mode: 'record',
    record_id: recordId,
  });

  return resolveResponseData(response);
}

export async function deleteOpcrRecord(recordId) {
  const response = await api.delete('/opcr.php', {
    params: {
      record_id: recordId,
    },
  });

  return resolveResponseData(response);
}

export async function createOpcrItem(recordId, payload) {
  const response = await api.post('/opcr.php', {
    ...payload,
    mode: 'item',
    record_id: recordId,
  });

  return resolveResponseData(response);
}

export async function updateOpcrItem(itemId, payload) {
  const response = await api.put('/opcr.php', {
    ...payload,
    item_id: itemId,
    mode: 'item',
  });

  return resolveResponseData(response);
}

export async function deleteOpcrItem(itemId) {
  const response = await api.delete('/opcr.php', {
    params: {
      item_id: itemId,
    },
  });

  return resolveResponseData(response);
}

export async function updateOpcrStatus(recordId, status) {
  const response = await api.put('/opcr.php', {
    mode: 'status',
    record_id: recordId,
    status,
  });

  return resolveResponseData(response);
}
