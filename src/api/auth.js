import apiClient from './client';

export async function loginWithCredentials(username, password) {
  const response = await apiClient.post('/auth/token/', { username, password });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me/');
  return response.data;
}
