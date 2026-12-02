export function describePractitionerStatus(profile) {
  const reason = profile?.rejectionReason;

  switch (profile?.approvalStatus) {
    case "PENDING_REVIEW":
      return "Under review. Not yet visible in the marketplace";
    case "APPROVED":
      if (!profile.isVisible) return "Approved but not currently published";
      return profile.acceptingNewClients === false
        ? "Live in the marketplace (not accepting new clients)"
        : "Live in the marketplace";
    case "REJECTED":
      return reason ? `Changes needed: ${reason}` : "Changes needed";
    case "SUSPENDED":
      return reason ? `Suspended: ${reason}` : "Suspended";
    default:
      return "Profile incomplete";
  }
}

export function formatSessionPrice(price, currency) {
  if (price === null || price === undefined || price === "") return null;
  const amount = Number(price);
  if (!Number.isFinite(amount)) return null;
  const code = currency || "INR";

  try {
    return new Intl.NumberFormat(code === "INR" ? "en-IN" : "en", {
      style: "currency",
      currency: code,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${code} ${amount}`;
  }
}

export function formatQualification(item) {
  if (typeof item === "string") return item;
  return [item?.qualificationName, item?.institution, item?.year].filter(Boolean).join(", ");
}

// Only plain web links are ever rendered as anchors.
export function safeExternalUrl(value) {
  const text = String(value ?? "").trim();
  if (!text || /\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text);

  try {
    const url = new URL(hasScheme ? text : `https://${text}`);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (url.username || url.password || !url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}
