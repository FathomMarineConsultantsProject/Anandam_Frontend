export function formatDateTime(value) {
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
  }).format(new Date(value));
}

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

export function statusLabel(value) {
  if (!value) return "";
  const text = value.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function notificationPath(notification) {
  const { entityType, entityId } = notification;
  if (!entityId) return null;
  if (entityType === "MARKETPLACE_ENQUIRY" || entityType === "APPOINTMENT") return `/app/inquiries/${entityId}`;
  if (entityType === "MARKETPLACE_MESSAGE") return `/app/inquiries/${entityId}#messages`;
  if (entityType?.includes("INVITATION")) return "/marketplace?tab=invite";
  return null;
}
