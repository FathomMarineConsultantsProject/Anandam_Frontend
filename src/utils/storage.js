const TOKEN_KEY = "token";
const REFRESH_TOKEN_KEY = "refreshToken";
const USER_KEY = "user";
const MOOD_GATE_KEY = "anandam_post_login_mood_done";

export function saveAuthSession(session) {
  const token =
    session?.token ??
    session?.accessToken ??
    null;

  /*
    Partial update is intentional.

    Example:
    When access token refreshes we only pass:
    { token: "new-token" }

    Existing refreshToken and user remain untouched.
  */
  if (token) {
    localStorage.setItem(
      TOKEN_KEY,
      token
    );
  }

  if (session?.refreshToken) {
    localStorage.setItem(
      REFRESH_TOKEN_KEY,
      session.refreshToken
    );
  }

  if (session?.user) {
    localStorage.setItem(
      USER_KEY,
      JSON.stringify(session.user)
    );
  }
}

// Account-scoped state. Device preferences (reminder settings,
// word-search progress) are deliberately not listed.
const ACCOUNT_LOCAL_KEYS = [
  TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  USER_KEY,
  "anandam_auth_user",
  "anandam_practitioner_onboarding",
  "anandam_sleep_progress",
];

const ACCOUNT_SESSION_KEYS = [
  MOOD_GATE_KEY,
  "anandam:wellbeing-entry-access",
];

export function clearAccountSessionState() {
  ACCOUNT_SESSION_KEYS.forEach((key) =>
    sessionStorage.removeItem(key)
  );
}

export function clearAuthSession() {
  ACCOUNT_LOCAL_KEYS.forEach((key) =>
    localStorage.removeItem(key)
  );

  clearAccountSessionState();
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredRefreshToken() {
  return localStorage.getItem(
    REFRESH_TOKEN_KEY
  );
}

export function getStoredUser() {
  try {
    const raw =
      localStorage.getItem(USER_KEY);

    return raw
      ? JSON.parse(raw)
      : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getStoredToken());
}

export function resetMoodGate() {
  sessionStorage.setItem(
    MOOD_GATE_KEY,
    "false"
  );
}

export function completeMoodGate() {
  sessionStorage.setItem(
    MOOD_GATE_KEY,
    "true"
  );
}

export function hasCompletedMoodGate() {
  return (
    sessionStorage.getItem(
      MOOD_GATE_KEY
    ) === "true"
  );
}