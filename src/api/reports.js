import apiClient, { downloadBlobFile } from './client';

export async function fetchReportsOverview(params = {}) {
  const response = await apiClient.get('/reports/overview/', { params });
  return response.data;
}

export async function exportReportsExcel(params = {}) {
  await downloadBlobFile('/reports/export/', 'dvs_reports.xlsx', params);
}

export async function exportReportsPdf(params = {}) {
  await downloadBlobFile('/reports/export-pdf/', 'dvs_reports.pdf', params);
}
