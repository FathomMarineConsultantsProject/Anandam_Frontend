export const PHOTO_PROMPT_SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

const PATHS = ["/dashboard", "/marketplace"];

export const photoPromptKey = (userId) => `anandam_photo_prompt:${userId}`;

export function photoPromptAllowedOn(pathname) {
  return PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function photoPromptDue(userId, pathname, storage = globalThis.localStorage, now = Date.now()) {
  return photoPromptAllowedOn(pathname) && !(Number(storage.getItem(photoPromptKey(userId))) > now);
}

export function snoozePhotoPrompt(userId, storage = globalThis.localStorage, now = Date.now()) {
  storage.setItem(photoPromptKey(userId), String(now + PHOTO_PROMPT_SNOOZE_MS));
}
