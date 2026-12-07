import { getProfile } from "../api/profileApi";
import { saveAuthSession } from "./storage";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function photoProblem(file, maxBytes) {
  if (!PHOTO_TYPES.includes(file.type)) return "Choose a JPG, PNG or WEBP image.";
  if (!file.size) return "That file is empty.";
  if (file.size > maxBytes) return `The photo must be ${Math.floor(maxBytes / (1024 * 1024))} MB or smaller.`;
  return "";
}

export async function refreshStoredProfile() {
  const profile = await getProfile();
  saveAuthSession({ user: profile });
  window.dispatchEvent(new CustomEvent("anandam:profile-updated", { detail: profile }));
  return profile;
}
