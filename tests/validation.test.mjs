import test from "node:test";
import assert from "node:assert/strict";

import { emailProblem, passwordChecks, passwordProblem } from "../src/utils/validation.js";

test("accepts ordinary addresses, subdomains, plus tags and long TLDs", () => {
  for (const email of ["a@example.com", "first.last+tag@mail.eng.example.co.uk", "A@Sub-Domain.Example.ORG", "x@xn--bcher-kva.example", "name@example.photography"]) {
    assert.equal(emailProblem(email), null, email);
  }
});

test("rejects malformed addresses and domains", () => {
  for (const email of ["", "plain", "a@b", "a@@b.com", "a b@b.com", "a@-b.com", "a@b-.com", "a@b..com", ".a@b.com", "a.@b.com", "a@b.c", "a@b.123", "a@b_c.com", "a@b.com.", `${"x".repeat(65)}@b.com`, `a@${"x".repeat(64)}.com`]) {
    assert.notEqual(emailProblem(email), null, email);
  }
});

test("passwords need length, upper, lower, number and a symbol", () => {
  assert.equal(passwordProblem("Strong#Pass1"), null);
  assert.match(passwordProblem("Sh0rt!a"), /8/);
  assert.match(passwordProblem("alllowercase1!"), /uppercase/);
  assert.match(passwordProblem("ALLUPPERCASE1!"), /lowercase/);
  assert.match(passwordProblem("NoNumbers!!"), /number/);
  assert.match(passwordProblem("NoSymbols123"), /symbol/);
  assert.match(passwordProblem("Has Space1"), /symbol/);
  assert.match(passwordProblem(""), /required/);
});

test("the checklist reports each rule separately", () => {
  const met = Object.fromEntries(passwordChecks("abcdefgh1").map((rule) => [rule.id, rule.met]));
  assert.deepEqual(met, { length: true, upper: false, lower: true, number: true, symbol: false });
});
