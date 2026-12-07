const KEY_PREFIX = "anandam_mood_prompt:";
const MAX_WAIT_MS = 4 * 60 * 60 * 1000;
const PROMPT_AREAS = ["/dashboard", "/app", "/marketplace", "/admin"];
const QUIET_PATHS = [/^\/app\/emergency/, /^\/app\/mood/, /\/(join|call)\/?$/, /^\/practitioner\/onboarding/];

export function moodPromptKey(userId) {
  return `${KEY_PREFIX}${userId}`;
}

export function promptAllowedOn(pathname) {
  const inApp = PROMPT_AREAS.some((area) => pathname === area || pathname.startsWith(`${area}/`));
  return inApp && !QUIET_PATHS.some((pattern) => pattern.test(pathname));
}

export function waitingUntil(storedValue, now = Date.now()) {
  const until = Date.parse(storedValue || "");
  return Number.isFinite(until) && until > now && until - now <= MAX_WAIT_MS ? until : 0;
}

export function rememberNextPrompt(userId, nextEligibleAt = new Date(Date.now() + MAX_WAIT_MS)) {
  if (!userId) return;
  try {
    localStorage.setItem(moodPromptKey(userId), new Date(nextEligibleAt).toISOString());
  } catch {
    return;
  }
}
