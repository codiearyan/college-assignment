import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isOfferActive, parseOffer, resolveNow } from "./offer.ts";

const offer = parseOffer({
  text: "Flat 15% off with code BREW15",
  code: "BREW15",
  startsAt: "2026-12-01T00:00:00+05:30",
  endsAt: "2026-12-31T23:59:59+05:30",
});
const at = (iso: string) => new Date(iso);

test("isOfferActive is false before the start date", () => {
  assert.equal(isOfferActive(offer, at("2026-11-30T23:59:59+05:30")), false);
});

test("isOfferActive is true from the first second of the start date", () => {
  assert.equal(isOfferActive(offer, at("2026-12-01T00:00:00+05:30")), true);
});

test("isOfferActive is true between the dates", () => {
  assert.equal(isOfferActive(offer, at("2026-12-15T12:00:00+05:30")), true);
});

test("isOfferActive is true up to the last second of the end date", () => {
  assert.equal(isOfferActive(offer, at("2026-12-31T23:59:59+05:30")), true);
});

test("isOfferActive is false after the end date", () => {
  assert.equal(isOfferActive(offer, at("2027-01-01T00:00:00+05:30")), false);
});

test("parseOffer accepts the real offer.json", () => {
  const json: unknown = JSON.parse(readFileSync(new URL("../data/offer.json", import.meta.url), "utf-8"));
  assert.equal(parseOffer(json).text, "Flat 15% off with code BREW15");
});

test("parseOffer rejects a missing field, a date without a time zone, and an end before the start", () => {
  const good = { text: "t", code: "c", startsAt: "2026-12-01T00:00:00+05:30", endsAt: "2026-12-31T23:59:59+05:30" };
  assert.throws(() => parseOffer({ ...good, text: "" }), /"text"/);
  assert.throws(() => parseOffer({ ...good, startsAt: "2026-12-01" }), /"startsAt"/);
  assert.throws(() => parseOffer({ ...good, endsAt: "not a date+05:30" }), /"endsAt"/);
  assert.throws(() => parseOffer({ ...good, endsAt: "2026-11-01T00:00:00+05:30" }), /before/);
});

test("resolveNow uses the ?now= date when it is valid and says it is simulated", () => {
  const real = at("2026-12-15T12:00:00+05:30");
  assert.deepEqual(resolveNow("?product=x&now=2027-01-05", real), { now: at("2027-01-05"), simulated: true });
});

test("resolveNow accepts a + offset typed straight into the address bar", () => {
  const real = at("2026-12-15T12:00:00+05:30");
  assert.deepEqual(resolveNow("?now=2027-01-05T10:00:00+05:30", real), {
    now: at("2027-01-05T10:00:00+05:30"),
    simulated: true,
  });
});

test("resolveNow falls back to the real time without ?now= or when it is not a date", () => {
  const real = at("2026-12-15T12:00:00+05:30");
  assert.deepEqual(resolveNow("", real), { now: real, simulated: false });
  assert.deepEqual(resolveNow("?now=banana", real), { now: real, simulated: false });
});
