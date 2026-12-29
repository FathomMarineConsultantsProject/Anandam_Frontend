export const DEFAULT_CATEGORIES = ["Light on the water", "Life on board", "Ports at night", "Home and family", "Other"];
export const DEFAULT_TOPICS = ["A port I'll never forget", "The night watch that changed me", "What I miss most", "Advice for a first contract", "Life at home"];
export const AUDIENCES = [["EVERYONE", "Everyone"], ["MY_CREW", "My Crew"], ["MY_FAMILY", "My family"]];
export const listOf = (value, ...keys) => Array.isArray(value) ? value : keys.map((k) => value?.[k]).find(Array.isArray) || [];
export const unwrapStory = (value) => value?.story ?? value?.record ?? value;
export const unwrapEntry = (value) => value?.entry ?? value?.record ?? value;
export function labelsOf(input, fallback = []) {
  const labels = Array.isArray(input) ? input.map(x => typeof x === "string" ? x : x?.label ?? x?.name ?? x?.value).filter(x => typeof x === "string" && x.trim()) : [];
  return labels.length ? [...new Set(labels)] : fallback;
}
export function pageInfo(reply, page, limit) {
  const rows = listOf(reply, "rows", "entries", "stories");
  const p = reply?.pagination || {};
  const totalPages = Number(p.totalPages ?? (p.total == null ? NaN : Math.ceil(Number(p.total)/limit)));
  return { rows, hasNext: typeof p.hasNext === "boolean" ? p.hasNext : typeof p.hasMore === "boolean" ? p.hasMore : Number.isFinite(totalPages) ? page < totalPages : rows.length >= limit };
}
export function timeLeft(contest, now = Date.now()) {
  if (!contest || contest.state === "CLOSED") return 0;
  const end = Date.parse(contest.closesAt);
  return Number.isFinite(end) ? Math.max(0, Math.ceil((end-now)/1000)) : null;
}
export const countdownParts = (seconds) => {
  const n = Math.max(0, Number(seconds) || 0);
  return [Math.floor(n/86400), Math.floor(n%86400/3600), Math.floor(n%3600/60), Math.floor(n%60)];
};
export function contestOpen(contest, now = Date.now()) {
  return contest?.state === "OPEN" && (timeLeft(contest, now) === null || timeLeft(contest, now) > 0);
}
export const number = (value, fallback = 0) => Number.isFinite(Number(value)) && value != null ? Math.max(0, Number(value)) : fallback;
export const dateLabel = (value, year = true) => {
  if (!value) return "";
  // Date-only fields are formatted in UTC to avoid off-by-one celebration dates.
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day:"numeric", month:"long", ...(year ? {year:"numeric"} : {}), ...(/^\d{4}-\d{2}-\d{2}$/.test(value) ? {timeZone:"UTC"} : {}) }).format(date);
};
export function allowedAudience(value, membership) {
  return value === "EVERYONE" || (value === "MY_CREW" && membership?.crew === true) || (value === "MY_FAMILY" && membership?.family === true);
}
export const storyAuthor = (story) => story?.anonymous ? "Anonymous" : (story?.author?.name || "Member");
export const audienceLabel = (value) => AUDIENCES.find(([v]) => v === value)?.[1] || "Private";
export const shareUrl = (story, origin) => story?.audience === "EVERYONE" && story?.shareToken
  ? `${origin}/blog/community/${encodeURIComponent(story.shareToken)}` : null;
export function safePicture(value) {
  if (typeof value !== "string" || !value) return null;
  try { const u = new URL(value); return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password ? u.href : null; }
  catch { return null; }
}
export const clean = (value) => String(value ?? "").trim();
