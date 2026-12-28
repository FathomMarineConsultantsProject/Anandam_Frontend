// Uses the existing authenticated API client. /api is already in the client base.
import { apiRequest } from "./client";
const ROOT = "/creators/me";
const unwrap = (r) => r?.data ?? r;
const call = async (path = "", method = "GET", body) =>
  unwrap(await apiRequest(ROOT + path, {
    method, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
const id = (value) => encodeURIComponent(String(value));
export const getMyCreator = () => call();
export const saveMyCreator = (changes) => call("", "PATCH", changes);
export const submitMyCreator = () => call("/submit", "POST");
export const addFeatured = (body) => call("/featured", "POST", body);
export const updateFeatured = (key, body) => call("/featured/" + id(key), "PATCH", body);
export const deleteFeatured = (key) => call("/featured/" + id(key), "DELETE");
export const addAchievement = (body) => call("/achievements", "POST", body);
export const updateAchievement = (key, body) => call("/achievements/" + id(key), "PATCH", body);
export const deleteAchievement = (key) => call("/achievements/" + id(key), "DELETE");
export const deleteGalleryPhoto = (key) => call("/gallery/" + id(key), "DELETE");

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export function photoProblem(file, kind) {
  if (!["PROFILE_IMAGE", "GALLERY"].includes(kind)) return "Unsupported photo kind.";
  if (!file || !IMAGE_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP photo.";
  if (!Number.isFinite(file.size) || file.size <= 0) return "Choose a non-empty image.";
  const max = kind === "PROFILE_IMAGE" ? 5 : 10;
  return file.size > max * 1024 * 1024 ? `Each photo must be no larger than ${max} MB.` : "";
}
export async function uploadCreatorPhoto(file, kind) {
  const problem = photoProblem(file, kind);
  if (problem) throw new Error(problem);
  const ticket = await call("/uploads/url", "POST", {
    kind, fileName: file.name, contentType: file.type, sizeBytes: file.size,
  });
  if (!ticket?.uploadUrl || typeof ticket.pathname !== "string" || !ticket.pathname) {
    throw new Error("The server did not return a valid upload ticket.");
  }
  const storageUrl = new URL(ticket.uploadUrl);
  if (storageUrl.protocol !== "https:" || storageUrl.username || storageUrl.password) {
    throw new Error("The server did not return a secure storage URL.");
  }
  // Never forward the Anandüm Authorization header or cookies to storage.
  const uploaded = await fetch(storageUrl.href, {
    method: "PUT", headers: { "Content-Type": file.type },
    body: file, credentials: "omit", redirect: "error",
  });
  if (!uploaded.ok) throw new Error(`Photo upload failed (${uploaded.status}). Please retry.`);
  return call("/uploads/confirm", "POST", { kind, pathname: ticket.pathname });
}
export function creatorErrorCode(error) {
  return [error?.code, error?.data?.code, error?.data?.error?.code,
    error?.response?.data?.code, error?.response?.data?.error?.code,
    error?.body?.code, error?.body?.error?.code, error?.details?.code]
    .find(x => typeof x === "string") || "";
}
export function isNotCreator(error) {
  const code = creatorErrorCode(error);
  if (code) return code === "NOT_A_CREATOR";
  const message = String(error?.message || "");
  return /\bNOT_A_CREATOR\b|\bnot a creator\b|only (?:a )?creator accounts?/i.test(message);
}
export function missingCreatorFields(error) {
  return [error?.missing, error?.data?.missing, error?.data?.error?.missing,
    error?.response?.data?.missing, error?.response?.data?.error?.missing,
    error?.body?.missing, error?.details?.missing, error?.data?.details?.missing].find(Array.isArray) || [];
}
