/**
 * uws-backend API client.
 *
 * Base URL: VITE_UWS_BACKEND_URL (default http://localhost:4100 — the uws-backend service).
 * Every call has a timeout; callers fall back to the demo logic when the backend fails.
 */
const BACKEND_URL = (import.meta.env.VITE_UWS_BACKEND_URL || 'http://localhost:4100').replace(/\/$/, '');

async function request(endpoint, { timeout = 20000, ...options } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${BACKEND_URL}${endpoint}`, { ...options, signal: controller.signal });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const anprApi = {
  /** Rescan: backend picks a sample image, runs ANPR and returns the first vehicle plate. */
  scan() {
    return request('/api/anpr/scan');
  },

  /** Recognise a real camera frame (Blob/File). */
  recognize(imageBlob, filename = 'frame.jpg') {
    const form = new FormData();
    form.append('image', imageBlob, filename);
    return request('/api/anpr/recognize', { method: 'POST', body: form });
  },

  health() {
    return request('/api/health', { timeout: 3000 });
  },
};
