import apiClient, { downloadBlobFile } from './client';

export async function listStaff(params = {}) {
  const response = await apiClient.get('/auth/staff/', { params });
  return response.data;
}

export async function createStaff(payload) {
  const response = await apiClient.post('/auth/staff/', payload);
  return response.data;
}

export async function updateStaff(id, payload) {
  const response = await apiClient.patch(`/auth/staff/${id}/`, payload);
  return response.data;
}

export async function deleteStaff(id) {
  await apiClient.delete(`/auth/staff/${id}/`);
}

export async function activateStaff(id) {
  const response = await apiClient.post(`/auth/staff/${id}/activate/`);
  return response.data;
}

export async function deactivateStaff(id) {
  const response = await apiClient.post(`/auth/staff/${id}/deactivate/`);
  return response.data;
}

export async function bulkDeleteStaff(ids) {
  const response = await apiClient.post('/auth/staff/bulk-delete/', { ids });
  return response.data;
}

export async function listStaffDepartments() {
  const response = await apiClient.get('/auth/staff/departments/');
  return response.data;
}

export async function downloadStaffTemplate() {
  await downloadBlobFile('/auth/staff/template/', 'staff_master_template.xlsx');
}

export async function previewStaffExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/auth/staff/bulk-preview/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function importStaffExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/auth/staff/bulk-import/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}
