import test from "node:test";
import assert from "node:assert/strict";
import { parseAvatarNumber } from "../src/utils/avatarId.js";
import {
  describePractitionerStatus,
  formatSessionPrice,
  safeExternalUrl,
} from "../src/utils/practitionerDisplay.js";

test("both saved avatar formats resolve", () => {
  assert.equal(parseAvatarNumber("3"), 3);
  assert.equal(parseAvatarNumber(3), 3);
  assert.equal(parseAvatarNumber("avatar-3"), 3);
  assert.equal(parseAvatarNumber("avatar-10"), 10);
  for (const bad of [null, undefined, "", "0", "11", "avatar-", "x3", "photo-3"]) {
    assert.equal(parseAvatarNumber(bad), null, String(bad));
  }
});

test("practitioner status and price text", () => {
  assert.equal(describePractitionerStatus({ approvalStatus: "APPROVED", isVisible: true }), "Live in the marketplace");
  assert.match(describePractitionerStatus({ approvalStatus: "PENDING_REVIEW" }), /Not yet visible/);
  assert.equal(describePractitionerStatus({ approvalStatus: "REJECTED", rejectionReason: "No ID" }), "Changes needed: No ID");
  assert.equal(formatSessionPrice(null, "INR"), null);
  assert.match(formatSessionPrice("1500", "INR"), /1,500/);
  assert.match(formatSessionPrice(40, "USD"), /\$40/);
});

test("only web links become anchors", () => {
  assert.equal(safeExternalUrl("example.com/a"), "https://example.com/a");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "mailto:a@b.com", "two words", ""]) {
    assert.equal(safeExternalUrl(bad), null, bad);
  }
});
