// Uses Anandam's existing authenticated client and token-refresh logic.
import { apiRequest } from "./client";
const q = (data) => { const u = new URLSearchParams(); Object.entries(data || {}).forEach(([k,v]) => { if (v !== undefined && v !== null && v !== "") u.set(k, String(v)); }); return u.toString(); };
const config = (method, payload) => ({ method, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
const base = "/experiences";
const ident = (id) => encodeURIComponent(id);
const MAX_FILE = 5 * 1024 * 1024;
export const experiencesApi = {
  list: (filters = {}) => apiRequest(`${base}?${q(filters)}`),
  mine: () => apiRequest(`${base}/mine`),
  one: (id) => apiRequest(`${base}/${ident(id)}`),
  create: (data) => apiRequest(base, config("POST", data)),
  update: (id, data) => apiRequest(`${base}/${ident(id)}`, config("PATCH", data)),
  publish: (id) => apiRequest(`${base}/${ident(id)}/publish`, config("POST", {})),
  remove: (id) => apiRequest(`${base}/${ident(id)}`, { method: "DELETE" }),
  like: (id) => apiRequest(`${base}/${ident(id)}/like`, config("POST", {})),
  async upload(id, file, kind = "GALLERY") {
    if (!(file instanceof File) || !["image/png", "image/jpeg", "image/webp"].includes(file.type) || !file.size || file.size > MAX_FILE) {
      throw new Error("Choose a JPG, PNG or WebP photo smaller than 5 MB.");
    }
    const url = `${base}/${ident(id)}/images`;
    const signed = await apiRequest(`${url}/presign`, config("POST", {
      kind, fileName: file.name, contentType: file.type, sizeBytes: file.size,
    }));
    // Upload raw binary directly to Blob, without Anandam's Bearer token.
    const uploaded = await fetch(signed.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
    if (!uploaded.ok) throw new Error(`Photo upload failed (${uploaded.status}).`);
    return apiRequest(`${url}/confirm`, config("POST", { kind, pathname: signed.pathname }));
  },
  deletePhoto: (id, imageId) => apiRequest(`${base}/${ident(id)}/images/${ident(imageId)}`, { method: "DELETE" }),
};
