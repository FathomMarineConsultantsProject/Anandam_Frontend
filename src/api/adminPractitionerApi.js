import { apiRequest } from "./client";

const base = "/admin/practitioners";
const path = (id) => `${base}/${encodeURIComponent(id)}`;

export function listPractitionersForReview({ status, search, page }) {
  const query = new URLSearchParams({ status, page: String(page) });
  if (search) query.set("search", search);
  return apiRequest(`${base}?${query}`);
}

export function getPractitionerForReview(id) {
  return apiRequest(path(id));
}

export function getReviewDocumentUrl(id, documentId) {
  return apiRequest(`${path(id)}/documents/${encodeURIComponent(documentId)}/download-url`);
}

export function moderatePractitioner(id, payload) {
  return apiRequest(`${path(id)}/approval`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
