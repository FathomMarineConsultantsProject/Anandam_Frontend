import { apiRequest } from "./client";

const send = (method, path, body) => apiRequest(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) });
const id = (value) => encodeURIComponent(value);

export const getMyFamily = () => apiRequest("/family/me");
export const createFamily = (name) => send("POST", "/family", { name });
export const renameFamily = (name) => send("PATCH", "/family", { name });
export const deleteFamily = () => send("DELETE", "/family");
export const inviteToFamily = (payload) => send("POST", "/family/invites", payload);
export const cancelFamilyInvite = (inviteId) => send("DELETE", `/family/invites/${id(inviteId)}`);
export const removeFamilyMember = (memberId) => send("DELETE", `/family/members/${id(memberId)}`);
export const previewFamilyInvite = (token) => apiRequest(`/family/join/${id(token)}`);
export const joinFamily = (token) => send("POST", `/family/join/${id(token)}`);
export const setMemberPermissions = (memberId, permissions) => send("PATCH", `/family/members/${id(memberId)}/permissions`, permissions);
export const sendFamilyTokens = (payload) => send("POST", "/family/tokens/send", payload);
export const getReceivedTokens = () => send("GET", "/family/tokens/received");
