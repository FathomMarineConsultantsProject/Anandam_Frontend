export const TOKEN_PRICE_INR = 100;

export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export function formatDateTime(value, timeZone) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
    timeZone,
  }).format(new Date(value));
}

export function formatClock(value, timeZone) {
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(new Date(value));
}

export function dateKey(value, timeZone) {
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(new Date(value));
}

export function formatDay(key, options = { weekday: "short", day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));
}

export const differsInZone = (value, zone, other) => Boolean(value && other) && formatDateTime(value, zone) !== formatDateTime(value, other);

export function formatMoney(value, currency = "INR") {
  if (value === null || value === undefined) return "Price on request";
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: 0 })
      .format(Number(value));
  } catch {
    return `${currency} ${value}`;
  }
}

export function formatTokens(value) {
  const amount = Number(value || 0);
  return `${amount.toLocaleString("en-IN", { maximumFractionDigits: 6 })} ${amount === 1 ? "token" : "tokens"}`;
}

export function formatBoth(tokens, rate = TOKEN_PRICE_INR) {
  return `${formatTokens(tokens)} (${formatMoney(Number(tokens || 0) * Number(rate))})`;
}

export function statusLabel(value) {
  if (!value) return "";
  const text = String(value).replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const BOOKING_STATUS = {
  PENDING: "Awaiting confirmation",
  TIME_PROPOSED: "New time suggested",
  RESCHEDULE_REQUESTED: "Member asked for a new time",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  DECLINED: "Declined",
  EXPIRED: "Expired",
  CLOSED: "Closed",
};

export const bookingStatus = (value) => BOOKING_STATUS[value] || statusLabel(value);

const TONES = {
  PENDING: "wait", TIME_PROPOSED: "wait", RESCHEDULE_REQUESTED: "wait", REQUESTED: "wait", HELD: "wait", PENDING_REVIEW: "wait",
  CONFIRMED: "good", COMPLETED: "good", APPROVED: "good", RELEASED: "good", PAID: "good",
  DECLINED: "bad", REJECTED: "bad", FAILED: "bad", SUSPENDED: "bad", DISPUTED: "bad",
};

export const statusTone = (value) => TONES[value] || "off";

export const initials = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("");

export function waitingText(inquiry) {
  if (!inquiry.waitingOn) return "";
  if (inquiry.needsMyResponse) return "Your reply is needed";
  return `Waiting for ${inquiry.waitingOn === "MEMBER" ? inquiry.sender.name : inquiry.recipient.name}`;
}

export function newKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function notificationPath(notification) {
  const { entityType, entityId } = notification;
  if (!entityId) return null;
  const record = encodeURIComponent(entityId);
  if (entityType === "MARKETPLACE_ENQUIRY" || entityType === "APPOINTMENT") return `/app/inquiries/${record}`;
  if (entityType === "MARKETPLACE_MESSAGE") return `/app/inquiries/${record}#messages`;
  if (entityType === "PAYOUT") return `/app/earnings#${record}`;
  if (entityType === "ADMIN_PAYOUT") return `/admin/platform?view=payouts&id=${record}`;
  if (entityType === "ADMIN_PAYMENT") return `/admin/platform?view=payments&id=${record}`;
  if (entityType === "FAMILY") return "/family";
  if (entityType?.includes("INVITATION")) return "/marketplace?tab=invite";
  return null;
}
