import apiClient from './client';

export async function fetchHealthStatus() {
  const response = await apiClient.get('/health/');
  return response.data;
}
