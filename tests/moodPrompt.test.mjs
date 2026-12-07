import test from "node:test";
import assert from "node:assert/strict";

import { promptAllowedOn, waitingUntil } from "../src/utils/moodPrompt.js";

test("prompts only inside the app, away from calls, emergencies and mood pages", () => {
  ["/dashboard", "/marketplace", "/app/profile", "/admin/platform"].forEach((path) => assert.equal(promptAllowedOn(path), true, path));
  ["/", "/login", "/welcome", "/mood", "/mood-quick", "/app/emergency", "/marketplace/appointments/1/join", "/marketplace/appointments/1/call", "/practitioner/onboarding", "/blog/abc"]
    .forEach((path) => assert.equal(promptAllowedOn(path), false, path));
});

test("only a plausible stored time delays the next prompt", () => {
  const now = Date.parse("2026-12-05T10:00:00Z");
  assert.equal(waitingUntil("2026-12-05T12:00:00Z", now), Date.parse("2026-12-05T12:00:00Z"));
  ["2026-12-05T09:00:00Z", "2027-01-01T00:00:00Z", "junk", null].forEach((value) => assert.equal(waitingUntil(value, now), 0, String(value)));
});
