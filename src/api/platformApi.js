import { apiRequest } from "./client";

const post = (path, body = {}) => apiRequest(path, { method: "POST", body: JSON.stringify(body) });
const id = (value) => encodeURIComponent(value);

export const getInquiries = (box, page = 1) => apiRequest(`/inquiries?box=${box}&page=${page}`);
export const getInquiry = (inquiryId) => apiRequest(`/inquiries/${id(inquiryId)}`);
export const getMessages = (inquiryId) => apiRequest(`/inquiries/${id(inquiryId)}/messages`);
export const sendMessage = (inquiryId, body) => post(`/inquiries/${id(inquiryId)}/messages`, { body });
export const payForSession = (inquiryId) => post(`/inquiries/${id(inquiryId)}/pay`);
export const cancelSession = (inquiryId) => post(`/inquiries/${id(inquiryId)}/cancel`);

export const getNotifications = () => apiRequest("/notifications/mine");
export const markNotificationRead = (notificationId) =>
  apiRequest(`/notifications/${id(notificationId)}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () => apiRequest("/notifications/read-all", { method: "PATCH" });

export const getTerms = (practitionerId) =>
  apiRequest(`/platform/terms${practitionerId ? `?practitionerId=${id(practitionerId)}` : ""}`);

export const getPlatformSettings = () => apiRequest("/platform/admin/settings");
export const savePlatformSettings = (payload) =>
  apiRequest("/platform/admin/settings", { method: "PUT", body: JSON.stringify(payload) });
export const getPlatformPayments = () => apiRequest("/platform/admin/payments");
export const resolvePayment = (paymentId, action) => post(`/platform/admin/payments/${id(paymentId)}/${action}`);
