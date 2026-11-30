import { apiRequest } from './client';
const endpoint = '/invitations';
export const invitationsApi = {
  personalLink: () => apiRequest(`${endpoint}/personal-link`, { method: 'POST', body: '{}' }),
  inbox: () => apiRequest(`${endpoint}/inbox`),
  prepare: data => apiRequest(`${endpoint}/prepare`, { method: 'POST', body: JSON.stringify(data) }),
  bulk: data => apiRequest(`${endpoint}/bulk`, { method: 'POST', body: JSON.stringify(data) }),
  accept: id => apiRequest(`${endpoint}/${encodeURIComponent(id)}/accept`, { method: 'POST', body: '{}' }),
};
