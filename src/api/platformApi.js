import { apiRequest } from "./client";

const post = (path, body = {}) => apiRequest(path, { method: "POST", body: JSON.stringify(body) });
const put = (path, body) => apiRequest(path, { method: "PUT", body: JSON.stringify(body) });
const id = (value) => encodeURIComponent(value);
const query = (params) => {
  const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""));
  return search.size ? `?${search}` : "";
};

export const getInquiries = (box, page = 1) => apiRequest(`/inquiries${query({ box, page })}`);
export const getInquiry = (inquiryId) => apiRequest(`/inquiries/${id(inquiryId)}`);
export const getMessages = (inquiryId) => apiRequest(`/inquiries/${id(inquiryId)}/messages`);
export const sendMessage = (inquiryId, body) => post(`/inquiries/${id(inquiryId)}/messages`, { body });
export const payForSession = (inquiryId) => post(`/inquiries/${id(inquiryId)}/pay`);
export const cancelSession = (inquiryId) => post(`/inquiries/${id(inquiryId)}/cancel`);
export const acceptBooking = (inquiryId, payload) => post(`/inquiries/${id(inquiryId)}/accept`, payload);
export const proposeTime = (inquiryId, payload) => post(`/inquiries/${id(inquiryId)}/proposals`, payload);
export const declineProposal = (inquiryId, proposalId) => post(`/inquiries/${id(inquiryId)}/proposals/${id(proposalId)}/decline`);
export const declineRequest = (inquiryId, reason) => post(`/inquiries/${id(inquiryId)}/decline`, { reason });
export const confirmSession = (inquiryId) => post(`/inquiries/${id(inquiryId)}/confirm`);
export const reportProblem = (inquiryId, reason) => post(`/inquiries/${id(inquiryId)}/dispute`, { reason });

export const getQuote = (practitionerId) => apiRequest(`/bookings/quote${query({ practitionerId })}`);
export const getSlots = (params) => apiRequest(`/bookings/slots${query(params)}`);
export const createBooking = (payload) => post("/bookings", payload);

export const getAvailability = () => apiRequest("/practitioner/availability");
export const saveAvailability = (schedule) => put("/practitioner/availability", schedule);
export const saveServices = (services) => put("/practitioner/services", { services });
export const getAvailabilityMonth = (month) => apiRequest(`/practitioner/availability/month${query({ month })}`);

export const getEarnings = () => apiRequest("/earnings");
export const requestPayout = (payload) => post("/earnings/payouts", payload);

export const getNotifications = () => apiRequest("/notifications/mine");
export const markNotificationRead = (notificationId) =>
  apiRequest(`/notifications/${id(notificationId)}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () => apiRequest("/notifications/read-all", { method: "PATCH" });

export const sendPresence = () => post("/presence");

export const getTerms = (practitionerId) => apiRequest(`/platform/terms${query({ practitionerId })}`);

export const getPlatformSettings = () => apiRequest("/platform/admin/settings");
export const savePlatformSettings = (payload) => put("/platform/admin/settings", payload);
export const getAdminOverview = () => apiRequest("/platform/admin/overview");
export const getAdminAnalytics = (params) => apiRequest(`/platform/admin/analytics${query(params)}`);
export const grantTokens = (userId, payload) => post(`/platform/admin/users/${id(userId)}/tokens`, payload);
export const getAdminList = (view, params) => apiRequest(`/platform/admin/${view}${query(params)}`);
export const getAdminRecord = (view, recordId) => apiRequest(`/platform/admin/${view}/${id(recordId)}`);
export const adminAction = (view, recordId, action, payload) => post(`/platform/admin/${view}/${id(recordId)}/${action}`, payload);
