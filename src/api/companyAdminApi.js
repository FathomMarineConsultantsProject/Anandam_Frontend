import { apiRequest } from './client';
import { getStoredAuthUser } from './authApi';
import { getStoredToken } from '../utils/storage';

const ROOT = '/company/admin';
// Keep authentication and JSON error handling in the existing client.
export function previewCompanyId() {
  if (getStoredAuthUser()?.role !== "SUPER_ADMIN" || window.location.pathname !== "/admin/company") return null;
  return new URLSearchParams(window.location.search).get("companyId");
}
const query = (params = {}) => {
  const q = new URLSearchParams();
  const { companyId: ignored, ...filters } = params;
  const scope = previewCompanyId();
  Object.entries({ ...filters, ...(scope ? { companyId: scope } : {}) }).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  });
  return q.size ? `?${q}` : '';
};
const id = value => encodeURIComponent(String(value));
const unwrap = response => response?.data ?? response;
async function get(path, params) { return unwrap(await apiRequest(ROOT + path + query(params))); }
async function write(path, method, body) {
  if (previewCompanyId()) throw new Error("Company preview is read-only.");
  return unwrap(await apiRequest(ROOT + path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
}
// Only a signed-in super admin on the preview route can specify companyId.
export const companyAdmin = {
  overview: params => get('/overview', params),
  users: params => get('/users', params),
  user: userId => get(`/users/${id(userId)}`),
  suspend: userId => write(`/users/${id(userId)}/suspend`, 'POST'),
  reactivate: userId => write(`/users/${id(userId)}/reactivate`, 'POST'),
  remove: userId => write(`/users/${id(userId)}`, 'DELETE'),
  reports: params => get('/reports', params),
  history: params => get('/reports/history', params),
  pastReport: period => get(`/reports/${id(period)}`),
  tokens: () => get('/tokens'),
  allocations: params => get('/tokens/allocations', params),
  allocation: allocationId => get(`/tokens/allocations/${id(allocationId)}`),
  allocate: (userIds, amount) => write('/tokens/allocate', 'POST', { userIds, amount }),
  requests: () => get('/tokens/requests'),
  requestTokens: (tokens, note) => write('/tokens/requests', 'POST', { tokens, note }),
  plan: () => get('/plan'),
  invites: params => get('/invites', params),
  invite: inviteId => get(`/invites/${id(inviteId)}`),
  resendInvite: inviteId => write(`/invites/${id(inviteId)}/resend`, 'POST'),
  cancelInvite: inviteId => write(`/invites/${id(inviteId)}/cancel`, 'POST'),
  inviteLink: () => get('/invite-link'),
};
// Binary responses must not go through the JSON parser in apiRequest.
// Match the documented API base and the existing admin export implementation.
const BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'https://anandam-backend.vercel.app/api').replace(/\/$/, '');
async function download(path, params, filename, mime) {
  const token = getStoredToken();
  if (!token) throw new Error('Please sign in again.');
  const response = await fetch(BASE + ROOT + path + query(params), { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Download failed (${response.status}).`);
  }
  const blob = await response.blob();
  if (blob.type.includes('json') || blob.type.includes('html') || !blob.size) throw new Error('The server did not return a downloadable file.');
  if (mime === 'application/pdf' && !(await blob.slice(0, 5).text()).startsWith('%PDF-')) throw new Error('The server did not return a PDF.');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export const downloadReport = params => download('/reports/download', params, 'fleet-wellbeing-report.pdf', 'application/pdf');
export const downloadPastReport = period => download(`/reports/${id(period)}/download`, {}, `fleet-wellbeing-${period}.pdf`, 'application/pdf');
export const exportAllocations = params => download('/tokens/allocations/export', params, 'token-allocations.csv', 'text/csv');
