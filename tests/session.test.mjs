// Run: node --test tests/session.test.mjs tests/avatarId.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function createStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    keys: () => [...map.keys()].sort(),
  };
}

globalThis.localStorage = createStorage();
globalThis.sessionStorage = createStorage();

const { clearAuthSession } = await import("../src/utils/storage.js");

test("sign-out removes account state and keeps device preferences", () => {
  const accountKeys = [
    "token", "refreshToken", "user", "anandam_auth_user",
    "anandam_practitioner_onboarding", "anandam_sleep_progress",
  ];
  accountKeys.forEach((key) => localStorage.setItem(key, "x"));
  localStorage.setItem("some-device-preference", "keep");
  sessionStorage.setItem("anandam_post_login_mood_done", "true");
  sessionStorage.setItem("anandam:wellbeing-entry-access", "true");

  clearAuthSession();

  assert.deepEqual(localStorage.keys(), ["some-device-preference"]);
  assert.deepEqual(sessionStorage.keys(), []);
});
