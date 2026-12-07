export function parseTime(text, period) {
  const cleaned = String(text || "").trim();
  const match = cleaned.match(/^(\d{1,2})(?:[:.](\d{2}))?$/) || cleaned.match(/^(\d{1,2})(\d{2})$/);
  if (!match) return "";
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (minute > 59 || hour > 23) return "";
  if (hour >= 1 && hour <= 12) hour = (hour % 12) + (period === "PM" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function splitTime(value, fallbackPeriod = "AM") {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return { text: "", period: fallbackPeriod };
  const hour = Number(match[1]);
  return { text: `${hour % 12 || 12}:${match[2]}`, period: hour < 12 ? "AM" : "PM" };
}

export function formatTimeLabel(value) {
  const { text, period } = splitTime(value);
  return text ? `${text} ${period}` : "";
}
