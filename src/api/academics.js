import apiClient, { downloadBlobFile } from './client';

// Courses
export async function listCourses(params = {}) {
  const response = await apiClient.get('/academics/courses/', { params });
  return response.data;
}

export async function createCourse(payload) {
  const response = await apiClient.post('/academics/courses/', payload);
  return response.data;
}

export async function updateCourse(id, payload) {
  const response = await apiClient.patch(`/academics/courses/${id}/`, payload);
  return response.data;
}

export async function deleteCourse(id) {
  await apiClient.delete(`/academics/courses/${id}/`);
}

export async function bulkDeleteCourses(ids) {
  const response = await apiClient.post('/academics/courses/bulk-delete/', { ids });
  return response.data;
}

export async function downloadCourseTemplate() {
  await downloadBlobFile('/academics/courses/template/', 'course_master_template.xlsx');
}

export async function previewCourseExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/academics/courses/bulk-preview/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function importCourseExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/academics/courses/bulk-import/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

// Students
export async function listStudents(params = {}) {
  const response = await apiClient.get('/academics/students/', { params });
  return response.data;
}

export async function createStudent(payload) {
  const response = await apiClient.post('/academics/students/', payload);
  return response.data;
}

export async function updateStudent(id, payload) {
  const response = await apiClient.patch(`/academics/students/${id}/`, payload);
  return response.data;
}

export async function deleteStudent(id) {
  await apiClient.delete(`/academics/students/${id}/`);
}

export async function bulkDeleteStudents(ids) {
  const response = await apiClient.post('/academics/students/bulk-delete/', { ids });
  return response.data;
}

export async function downloadStudentTemplate() {
  await downloadBlobFile('/academics/students/template/', 'student_master_template.xlsx');
}

export async function previewStudentExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/academics/students/bulk-preview/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function importStudentExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/academics/students/bulk-import/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

// Examinations
export async function listExaminations(params = {}) {
  const response = await apiClient.get('/academics/examinations/', { params });
  return response.data;
}

export async function createExamination(payload) {
  const response = await apiClient.post('/academics/examinations/', payload);
  return response.data;
}

export async function updateExamination(id, payload) {
  const response = await apiClient.patch(`/academics/examinations/${id}/`, payload);
  return response.data;
}

export async function deleteExamination(id) {
  await apiClient.delete(`/academics/examinations/${id}/`);
}
