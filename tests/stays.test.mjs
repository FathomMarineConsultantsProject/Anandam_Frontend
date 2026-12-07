import test from "node:test";
import assert from "node:assert/strict";

import { enquiryMailto, eventPrice, eventQuery, nightlyPrice, readFilters, stayQuery } from "../src/utils/stays.js";

const params = (query) => new URLSearchParams(query);

test("reads only usable filters and maps old tab links", () => {
  assert.equal(readFilters(params("tab=programmes")).category, "retreats");
  assert.equal(readFilters(params("tab=families")).category, "all");
  const filters = readFilters(params("category=nope&guests=-2&max=abc&date=tomorrow&amenities=WIFI,FAKE&basis=X"));
  assert.deepEqual(filters, { category: "all", q: "", date: "", guests: 0, max: 0, amenities: ["WIFI"], basis: "", included: false });
});

test("builds stay and retreat queries for a category", () => {
  assert.equal(stayQuery(readFilters(params("category=homes&guests=2"))).types, "HOME");
  assert.equal(eventQuery(readFilters(params("category=experiences&included=1"))).types, "DAY_PROGRAMME,EVENT");
  assert.equal(stayQuery(readFilters(params("category=retreats"))).types, "");
});

test("keeps per night, per person and per package prices apart", () => {
  const rooms = [{ basePrice: "9000", currency: "INR", maxAdults: 4 }, { basePrice: "3000", currency: "INR", maxAdults: 2 }];
  assert.deepEqual(nightlyPrice(rooms), { prefix: "From", amount: "\u20b93,000", unit: "night" });
  assert.equal(nightlyPrice(rooms, 3).amount, "\u20b99,000");
  assert.deepEqual(nightlyPrice([]), { amount: "Price on request" });
  assert.equal(eventPrice({ pricingType: "PER_PERSON", price: "500" }).unit, "person");
  assert.equal(eventPrice({ pricingType: "PER_PACKAGE", price: "500" }).unit, "package");
  assert.equal(eventPrice({ pricingType: "FREE" }).amount, "Free");
  assert.equal(eventPrice({ pricingType: "PER_PERSON", price: null }).amount, "Price on request");
});

test("availability email is encoded", () => {
  const link = enquiryMailto({ email: "host@example.com", listing: "A & B", details: [["Guests", 2], ["Room", ""]] });
  assert.ok(link.startsWith("mailto:host@example.com?subject=Availability%20request%3A%20A%20%26%20B&body="));
  assert.ok(decodeURIComponent(link).includes("Guests: 2"));
  assert.ok(!decodeURIComponent(link).includes("Room:"));
});
