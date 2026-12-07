import test from "node:test";
import assert from "node:assert/strict";

import { loginPathFor, safeNextPath, withNext } from "../src/utils/authRedirect.js";

test("keeps in-app destinations with their query and hash", () => {
  assert.equal(safeNextPath("/marketplace?tab=care#top"), "/marketplace?tab=care#top");
  assert.equal(
    loginPathFor({ pathname: "/app/profile", search: "?a=1", hash: "" }),
    "/login?next=%2Fapp%2Fprofile%3Fa%3D1"
  );
});

test("rejects external, auth and malformed destinations", () => {
  ["https://example.com", "//example.com", "/\\example.com","/\t/example.com", "/", "/login", "/signup?x=1", "/welcome", "/forgot-password", "dashboard", "", null, undefined]
    .forEach((value) => assert.equal(safeNextPath(value), null, String(value)));
});

test("withNext drops unusable destinations", () => {
  assert.equal(withNext("/signup", "//example.com"), "/signup");
  assert.equal(withNext("/signup", "/dashboard"), "/signup?next=%2Fdashboard");
});
