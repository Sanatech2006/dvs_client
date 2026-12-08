import apiClient, { downloadBlobFile, openPdfInNewTab } from './client';

// Question Templates
export async function listQuestionTemplates(params = {}) {
  const response = await apiClient.get('/valuation/templates/', { params });
  return response.data;
}

export async function createQuestionTemplate(payload) {
  const response = await apiClient.post('/valuation/templates/', payload);
  return response.data;
}

export async function updateQuestionTemplate(id, payload) {
  const response = await apiClient.patch(`/valuation/templates/${id}/`, payload);
  return response.data;
}

export async function deleteQuestionTemplate(id) {
  await apiClient.delete(`/valuation/templates/${id}/`);
}

// Packets
export async function listPackets(params = {}) {
  const response = await apiClient.get('/valuation/packets/', { params });
  return response.data;
}

export async function getPacketDetail(id) {
  const response = await apiClient.get(`/valuation/packets/${id}/`);
  return response.data;
}

export async function createPacket(payload) {
  const response = await apiClient.post('/valuation/packets/', payload);
  return response.data;
}

export async function updatePacket(id, payload) {
  const response = await apiClient.patch(`/valuation/packets/${id}/`, payload);
  return response.data;
}

export async function deletePacket(id) {
  await apiClient.delete(`/valuation/packets/${id}/`);
}

export async function downloadPacketTemplate() {
  await downloadBlobFile('/valuation/packets/template/', 'packet_master_template.xlsx');
}

export async function previewPacketExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/valuation/packets/bulk-preview/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function importPacketExcel(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/valuation/packets/bulk-import/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

// Answer Script Uploads
export async function listAnswerScripts(params = {}) {
  const response = await apiClient.get('/valuation/scripts/', { params });
  return response.data;
}

export async function previewAnswerScripts({ packetId, mode, studentId, files, onUploadProgress }) {
  const formData = new FormData();
  formData.append('packet_id', packetId);
  formData.append('mode', mode);
  if (studentId) {
    formData.append('student_id', studentId);
  }
  files.forEach((f) => formData.append('files', f));
  const response = await apiClient.post('/valuation/scripts/preview/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function uploadAnswerScripts({ packetId, mode, studentId, files, onUploadProgress }) {
  const formData = new FormData();
  formData.append('packet_id', packetId);
  formData.append('mode', mode);
  if (studentId) {
    formData.append('student_id', studentId);
  }
  files.forEach((f) => formData.append('files', f));
  const response = await apiClient.post('/valuation/scripts/upload/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function deleteAnswerScript(id) {
  await apiClient.delete(`/valuation/scripts/${id}/`);
}

export async function bulkDeleteAnswerScripts(ids) {
  const response = await apiClient.post('/valuation/scripts/bulk-delete/', { ids });
  return response.data;
}

export async function fetchAnswerScriptPdfBlobUrl(id) {
  const response = await apiClient.get(`/valuation/scripts/${id}/pdf/`, {
    responseType: 'blob',
  });
  return window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
}

export async function openAnswerScriptPdfInNewTab(id, title = 'Answer Script PDF') {
  await openPdfInNewTab(() => fetchAnswerScriptPdfBlobUrl(id), { title });
}

// Examiner Assignments
export async function getEligibleForExaminer(staffId, packetId = '') {
  const params = { staff_id: staffId };
  if (packetId) params.packet_id = packetId;
  const response = await apiClient.get('/valuation/assignments/eligible/', { params });
  return response.data;
}

export async function assignScripts(payload) {
  const response = await apiClient.post('/valuation/assignments/assign/', payload);
  return response.data;
}

export async function unassignScript(assignmentId, remarks = '') {
  const response = await apiClient.post(`/valuation/assignments/${assignmentId}/unassign/`, { remarks });
  return response.data;
}

export async function listAssignmentHistory(params = {}) {
  const response = await apiClient.get('/valuation/assignments/history/', { params });
  return response.data;
}

// Examiner Evaluation Workspace
export async function listExaminerScripts(params = {}) {
  const response = await apiClient.get('/valuation/examiner/scripts/', { params });
  return response.data;
}

export async function getExaminerScriptDetail(scriptId) {
  const response = await apiClient.get(`/valuation/examiner/scripts/${scriptId}/`);
  return response.data;
}

export async function submitExaminerMarks(scriptId, payload) {
  const response = await apiClient.post(`/valuation/examiner/scripts/${scriptId}/`, payload);
  return response.data;
}

// Course Question Papers & Answer Keys
export async function listCourseMaterials(params = {}) {
  const response = await apiClient.get('/valuation/course-materials/', { params });
  return response.data;
}

export async function uploadCourseMaterial({
  courseId,
  questionPaperFile,
  answerKeyFile,
  onUploadProgress,
}) {
  const formData = new FormData();
  formData.append('course', courseId);
  if (questionPaperFile) {
    formData.append('question_paper', questionPaperFile);
  }
  if (answerKeyFile) {
    formData.append('answer_key', answerKeyFile);
  }
  const response = await apiClient.post('/valuation/course-materials/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function deleteCourseMaterial(materialId) {
  await apiClient.delete(`/valuation/course-materials/${materialId}/`);
}

export async function deleteCourseMaterialFile(materialId, docType) {
  const response = await apiClient.delete(`/valuation/course-materials/${materialId}/files/${docType}/`);
  return response.data;
}

export async function listExaminerCourseMaterials(params = {}) {
  const response = await apiClient.get('/valuation/examiner/course-materials/', { params });
  return response.data;
}

export async function fetchCourseMaterialBlobUrl(materialId, docType) {
  const response = await apiClient.get(`/valuation/course-materials/${materialId}/files/${docType}/`, {
    responseType: 'blob',
  });
  return window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
}

export async function openCourseMaterialPdfInNewTab(materialId, docType, title = 'Course Document PDF') {
  await openPdfInNewTab(() => fetchCourseMaterialBlobUrl(materialId, docType), { title });
}

export async function downloadCourseMaterialFile(materialId, docType, defaultFilename) {
  await downloadBlobFile(
    `/valuation/course-materials/${materialId}/files/${docType}/`,
    defaultFilename,
    { download: '1' }
  );
}
