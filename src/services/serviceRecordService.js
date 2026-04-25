import { api } from './api';

export async function fetchMyServiceRecord() {
  const response = await api.get('/service-record.php');
  return response.data || {};
}
