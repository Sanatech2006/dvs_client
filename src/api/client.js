import axios from 'axios';
import { ENV } from '../config/env';
import { tokenStorage } from '../utils/storage';

const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !originalRequest?.url?.includes('/auth/token/')
    ) {
      const refresh = tokenStorage.getRefreshToken();
      if (!refresh) {
        tokenStorage.clear();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${ENV.API_BASE_URL}/auth/token/refresh/`, {
          refresh,
        });
        const newAccess = res.data?.access;
        const newRefresh = res.data?.refresh || refresh;
        tokenStorage.setTokens({ access: newAccess, refresh: newRefresh });
        processQueue(null, newAccess);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        tokenStorage.clear();
        window.dispatchEvent(new Event('dvs:auth-expired'));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'An unexpected error occurred.') {
  const data = error?.response?.data;
  if (!data) {
    return error?.message || fallback;
  }
  if (typeof data === 'string') {
    return data;
  }
  if (data.detail) {
    return Array.isArray(data.detail) ? data.detail.join(' ') : String(data.detail);
  }
  if (typeof data === 'object') {
    const messages = [];
    for (const [key, val] of Object.entries(data)) {
      if (Array.isArray(val)) {
        messages.push(...val.map(String));
      } else if (typeof val === 'string') {
        messages.push(val);
      } else if (key === 'non_field_errors' && val) {
        messages.push(String(val));
      }
    }
    if (messages.length > 0) {
      return messages.join(' ');
    }
  }
  return fallback;
}

export function extractFieldErrors(error) {
  const data = error?.response?.data;
  const fieldMap = {};
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [key, val] of Object.entries(data)) {
      if (key === 'detail') continue;
      if (Array.isArray(val)) {
        fieldMap[key] = val.join(' ');
      } else if (typeof val === 'string') {
        fieldMap[key] = val;
      }
    }
  }
  return fieldMap;
}

const openedPdfBlobUrls = new Set();

function revokeOpenedPdfBlobUrls() {
  openedPdfBlobUrls.forEach((url) => window.URL.revokeObjectURL(url));
  openedPdfBlobUrls.clear();
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', revokeOpenedPdfBlobUrls);
  window.addEventListener('dvs:auth-expired', revokeOpenedPdfBlobUrls);
}

export async function openPdfInNewTab(fetchBlobUrl, { title = 'PDF Document' } = {}) {
  const previewTab = window.open('', '_blank');
  if (previewTab) {
    try {
      previewTab.opener = null;
      previewTab.document.title = String(title || 'PDF Document');
      if (previewTab.document.body) {
        previewTab.document.body.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        previewTab.document.body.style.padding = '32px';
        previewTab.document.body.style.backgroundColor = '#F5F6FB';
        previewTab.document.body.style.color = '#12131A';
        previewTab.document.body.style.fontSize = '14px';
        previewTab.document.body.textContent = 'Loading PDF document...';
      }
    } catch {
      // Ignore cross-window document restriction if browser enforces it
    }
  }

  let blobUrl = '';
  try {
    blobUrl = await fetchBlobUrl();
    openedPdfBlobUrls.add(blobUrl);
  } catch (err) {
    if (previewTab && !previewTab.closed) {
      previewTab.close();
    }
    throw err;
  }

  if (previewTab && !previewTab.closed) {
    previewTab.location.replace(blobUrl);
    return;
  }

  const fallbackTab = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!fallbackTab) {
    openedPdfBlobUrls.delete(blobUrl);
    window.URL.revokeObjectURL(blobUrl);
    throw new Error('Popup blocked by browser. Please allow popups for this site to view PDFs in a new tab.');
  }
}

export async function downloadBlobFile(url, defaultFilename, params = {}) {
  const response = await apiClient.get(url, {
    params,
    responseType: 'blob',
  });
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || defaultFilename;
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export default apiClient;
