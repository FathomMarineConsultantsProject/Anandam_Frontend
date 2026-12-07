import test from "node:test";
import assert from "node:assert/strict";

import { PHOTO_PROMPT_SNOOZE_MS, photoPromptDue, snoozePhotoPrompt } from "../src/utils/photoPrompt.js";

function memory() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test("the photo prompt only appears on home and marketplace pages", () => {
  const storage = memory();
  assert.equal(photoPromptDue("a", "/dashboard", storage, 0), true);
  assert.equal(photoPromptDue("a", "/marketplace/practitioner", storage, 0), true);
  assert.equal(photoPromptDue("a", "/app/inquiries/1/call", storage, 0), false);
  assert.equal(photoPromptDue("a", "/practitioner/onboarding", storage, 0), false);
});

test("dismissing the photo prompt snoozes it for that account only", () => {
  const storage = memory();
  snoozePhotoPrompt("a", storage, 1000);
  assert.equal(photoPromptDue("a", "/dashboard", storage, 1000 + PHOTO_PROMPT_SNOOZE_MS - 1), false);
  assert.equal(photoPromptDue("a", "/dashboard", storage, 1000 + PHOTO_PROMPT_SNOOZE_MS + 1), true);
  assert.equal(photoPromptDue("b", "/dashboard", storage, 1000), true);
});
