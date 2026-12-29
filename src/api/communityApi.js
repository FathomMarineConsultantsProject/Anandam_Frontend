import { apiRequest } from "./client";

const root = "/community";
const encoded = (id) => encodeURIComponent(String(id));
const unwrap = (response) => response?.data ?? response;
const query = (params = {}) => {
  const qs = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null).map(([key, value]) => [key, String(value)]));
  return qs.size ? `?${qs}` : "";
};
async function get(path = "", params, options = {}) {
  return unwrap(await apiRequest(root + path + query(params), { method: "GET", ...options }));
}
async function write(path, method, body) {
  return unwrap(await apiRequest(root + path, {
    method, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}

export const community = {
  home: () => get(),
  contest: () => get("/contest"),
  leaderboard: (limit = 3) => get("/contest/leaderboard", { limit }),
  entries: (params) => get("/contest/entries", params),
  myEntries: () => get("/contest/entries/mine"),
  enter: (body) => write("/contest/entries", "POST", body),
  removeEntry: (id) => write(`/contest/entries/${encoded(id)}`, "DELETE"),
  vote: (id, active = true) => write(`/contest/entries/${encoded(id)}/vote`, active ? "POST" : "DELETE"),
  myVotes: () => get("/contest/votes/mine"),
  celebrations: () => get("/celebrations"),
  wish: (id, message) => write(`/celebrations/${encoded(id)}/wish`, "POST", message === undefined ? {} : { message }),
  withdrawWish: (id) => write(`/celebrations/${encoded(id)}/wish`, "DELETE"),
  stories: (params) => get("/stories", params),
  storyOptions: () => get("/stories/options"),
  story: (id) => get(`/stories/${encoded(id)}`),
  myStories: () => get("/stories/mine"),
  createStory: (body) => write("/stories", "POST", body),
  editStory: (id, body) => write(`/stories/${encoded(id)}`, "PATCH", body),
  deleteStory: (id) => write(`/stories/${encoded(id)}`, "DELETE"),
  likeStory: (id) => write(`/stories/${encoded(id)}/like`, "POST"),
  sharedStory: (token) => get(`/stories/shared/${encoded(token)}`, undefined, { skipAuth: true, skipAuthRefresh: true }),
};

export const photoLimit = (purpose) => purpose === "ENTRY" ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
export const photoTypes = ["image/jpeg", "image/png", "image/webp"];
export function photoProblem(file, purpose) {
  if (!["ENTRY", "STORY"].includes(purpose)) return "Invalid upload purpose.";
  if (!file || !photoTypes.includes(file.type)) return "Choose a JPG, PNG or WebP image.";
  if (!Number.isFinite(file.size) || file.size <= 0) return "Choose a non-empty image.";
  if (file.size > photoLimit(purpose)) return `The photo must be no larger than ${photoLimit(purpose) / 1024 / 1024} MB.`;
  return "";
}

// Signed upload contract: no confirmation endpoint for Community. Attach only
// the returned pathname in the final entry/story POST/PATCH.
export async function uploadCommunityPhoto(file, purpose) {
  const problem = photoProblem(file, purpose);
  if (problem) throw new Error(problem);
  const ticket = await write("/uploads/url", "POST", { purpose, fileName: file.name, contentType: file.type, sizeBytes: file.size });
  if (!ticket?.uploadUrl || typeof ticket.pathname !== "string" || !ticket.pathname) throw new Error("The server did not return a valid upload ticket.");
  if (Number.isFinite(Number(ticket.maxBytes)) && Number(ticket.maxBytes) > 0 && file.size > Number(ticket.maxBytes)) throw new Error("The photo exceeds the server's upload limit.");
  const url = new URL(ticket.uploadUrl);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("The server did not return a secure upload URL.");
  const response = await fetch(url.href, {
    method: "PUT", headers: { "Content-Type": file.type }, body: file,
    credentials: "omit", redirect: "error",
  });
  if (!response.ok) throw new Error(`Photo upload failed (${response.status}). Please try again.`);
  return ticket.pathname;
}

export function communityError(error) {
  return error?.data?.message || error?.message || "Something went wrong. Please try again.";
}
export const errorCode = (error) => error?.code || error?.data?.code || "";
