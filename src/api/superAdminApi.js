import { apiRequest } from './client';
import { getStoredToken } from '../utils/storage';
const root = '/platform/admin';
export const query = (params = {}) => { const s = new URLSearchParams(Object.entries(params).filter(([,v]) => v !== '' && v != null)); return s.size ? `?${s}` : ''; };
export async function adminGet(path, params) { const r = await apiRequest(root + path + query(params)); return r?.data ?? r; }
export async function adminWrite(path, method, body) { const r = await apiRequest(root + path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); return r?.data ?? r; }
export async function adminExport(path, params) {
  const base = 'https://anandam-backend.vercel.app/api';
  const r = await fetch(base + root + path + '/export' + query(params), { headers: { Authorization: `Bearer ${getStoredToken()}` } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.message || `Export failed (${r.status})`); }
  const url = URL.createObjectURL(await r.blob()); const a = document.createElement('a'); a.href = url; a.download = path.slice(1) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
