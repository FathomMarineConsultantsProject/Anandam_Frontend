import { apiRequest } from "./client";
import {
  saveAuthSession,
  clearAuthSession,
  getStoredRefreshToken,
  getStoredToken,
} from "../utils/storage";

const AUTH_USER_KEY = "anandam_auth_user";
const PRACTITIONER_ONBOARDING_KEY = "anandam_practitioner_onboarding";

export const needsCode = (data) => data?.status === "otp_required";

function persistAuthPayload(data) {
  // Nothing from a previous account may survive a new sign-in.
  if (data?.accessToken) {
    clearAuthSession();
  }

  saveAuthSession({
    token: data.accessToken,
    refreshToken: data.refreshToken,
    accessTokenExpiresInSeconds: data.accessTokenExpiresInSeconds,
    refreshTokenExpiresInSeconds: data.refreshTokenExpiresInSeconds,
    sessionExpiresAt: data.sessionExpiresAt,
  });

  if (data.user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
  }

  if (data.practitionerOnboarding) {
    localStorage.setItem(
      PRACTITIONER_ONBOARDING_KEY,
      JSON.stringify(data.practitionerOnboarding)
    );
  } else {
    localStorage.removeItem(PRACTITIONER_ONBOARDING_KEY);
  }

  return data;
}

export function getStoredAuthUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || "null");
  } catch {
    return null;
  }
}

// NEW: Refresh authenticated user information from the backend.
export async function refreshAuthUser() {
  if (!getStoredToken()) return null;

  const previousUser = getStoredAuthUser();

  if (!previousUser?.id) return null;

  const response = await apiRequest("/profile", {
    method: "GET",
  });

  const data = response?.data ?? response;

  // Support common authenticated profile response structures.
  const candidates = [
    data?.user,
    data?.profile?.user,
    data?.profile,
    data,
  ];

  const serverUser = candidates.find(
    (item) =>
      item &&
      typeof item === "object" &&
      typeof item.role === "string" &&
      (
        item.id === previousUser.id ||
        item.userId === previousUser.id ||
        (item.id == null && item.userId == null)
      )
  );

  // Do not infer or manually grant an admin role.
  if (!serverUser) {
    return getStoredAuthUser();
  }

  const currentUser = getStoredAuthUser();

  // Prevent an old request from overwriting a different account.
  if (
    !getStoredToken() ||
    !currentUser ||
    currentUser.id !== previousUser.id
  ) {
    return currentUser;
  }

  const updatedUser = {
    ...currentUser,
    role: serverUser.role,
  };

  if (currentUser.role !== updatedUser.role) {
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify(updatedUser)
    );

    window.dispatchEvent(
      new CustomEvent("anandam:profile-updated")
    );
  }

  return updatedUser;
}

export function getStoredPractitionerOnboarding() {
  try {
    return JSON.parse(localStorage.getItem(PRACTITIONER_ONBOARDING_KEY) || "null");
  } catch {
    return null;
  }
}

export function updateStoredPractitionerOnboarding(nextValue) {
  if (!nextValue) {
    localStorage.removeItem(PRACTITIONER_ONBOARDING_KEY);
    return;
  }
  localStorage.setItem(PRACTITIONER_ONBOARDING_KEY, JSON.stringify(nextValue));
}

const publicPost = (path, payload) =>
  apiRequest(path, {
    method: "POST",
    skipAuth: true,
    skipAuthRefresh: true,
    body: JSON.stringify(payload),
  });

export async function registerUser(payload) {
  const data = await publicPost("/auth/register", payload);
  return needsCode(data) ? data : persistAuthPayload(data);
}

// Creator invitation reference must survive email verification.
// Existing callers without ref send exactly the same body as before.
export async function verifyRegistrationCode({ challengeId, code, ref }) {
  return persistAuthPayload(await publicPost("/auth/register/verify", {
    challengeId,
    code,
    ...(ref ? { ref } : {}),
  }));
}

export async function loginUser(payload) {
  const data = await publicPost("/auth/login", payload);
  return needsCode(data) ? data : persistAuthPayload(data);
}

export async function verifyLoginCode({ challengeId, code }) {
  return persistAuthPayload(await publicPost("/auth/login/verify", { challengeId, code }));
}

export const resendCode = (challengeId) => publicPost("/auth/otp/resend", { challengeId });

export async function logoutUser() {
  const refreshToken = getStoredRefreshToken();
  try {
    if (refreshToken) {
      await apiRequest("/auth/logout", {
        method: "POST",
        skipAuthRefresh: true,
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearAuthSession();
  }
}

// Backward-friendly aliases.
export const register = registerUser;
export const login = loginUser;
export const logout = logoutUser;
