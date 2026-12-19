const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  constructor(status, code, message, details = null, setupGuide = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.setupGuide = setupGuide;
  }
}

export async function apiRequest(path, { method = 'GET', body, token, organizationId, isFormData = false } = {}) {
  const headers = {};
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  if (organizationId) headers['x-organization-id'] = organizationId;

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (response.headers.get('content-type')?.includes('text/csv')) {
    if (!response.ok) throw new ApiError(response.status, 'EXPORT_FAILED', 'Export failed.');
    return response.blob();
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = data?.error || {};
    throw new ApiError(
      response.status,
      err.code || 'REQUEST_FAILED',
      err.message || `Request failed with status ${response.status}.`,
      err.details || null,
      err.setupGuide || null
    );
  }
  return data;
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
