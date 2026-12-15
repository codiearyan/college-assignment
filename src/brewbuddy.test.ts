import assert from "node:assert/strict";
import { test } from "node:test";
import { loadEntries, rank, retrieve, tokenize } from "./brewbuddy.ts";

const entry = (id: string, text: string) => ({ id, raw: text, tokens: tokenize(text) });

test("tokenize lowercases and splits on anything that is not a letter or digit", () => {
  assert.deepEqual(tokenize("Cold-Brew 2–6°C, ₹540!"), ["cold", "brew", "2", "6", "c", "540"]);
});

test("tokenize drops stop words, including the halves of contractions", () => {
  assert.deepEqual(tokenize("Do you sell it pre-ground? I don't know."), ["sell", "pre", "ground", "know"]);
});

test("tokenize strips a plural s but leaves short words and words ending in ss", () => {
  assert.deepEqual(tokenize("discount codes, 6 bottles, French press, gas"), [
    "discount",
    "code",
    "6",
    "bottle",
    "french",
    "press",
    "gas",
  ]);
});

test("rank matches a plural in the question to the singular in an entry", () => {
  const entries = [entry("offer", "Code BREW15 gives 15% off"), entry("other", "free shipping above 499")];
  const [best] = rank("any discount codes?", entries);
  assert.equal(best?.entry.id, "offer");
  assert.ok((best?.score ?? 0) > 0);
});

test("rank puts the entry with the rare query word above entries sharing only common words", () => {
  const entries = [
    entry("a", "cold brew storage in the fridge"),
    entry("b", "cold brew caffeine per bottle"),
    entry("c", "cold brew price per pack"),
  ];
  assert.equal(rank("how much caffeine in cold brew", entries)[0]?.entry.id, "b");
});

test("rank prefers the shorter entry when both mention the word once", () => {
  const entries = [
    entry("long", "refund policy with many other unrelated words about shipping payment and delivery"),
    entry("short", "refund policy"),
  ];
  assert.equal(rank("refund", entries)[0]?.entry.id, "short");
});

test("rank scores an entry higher when it repeats the query word", () => {
  const entries = [entry("once", "caffeine in one bottle here"), entry("twice", "caffeine caffeine in one bottle")];
  assert.equal(rank("caffeine", entries)[0]?.entry.id, "twice");
});

test("retrieve returns at most 5 entries, best first", () => {
  const entries = [
    entry("six", "coffee one two three four five"),
    entry("five", "coffee one two three four"),
    entry("two", "coffee one"),
    entry("four", "coffee one two three"),
    entry("one", "coffee"),
    entry("three", "coffee one two"),
  ];
  assert.deepEqual(
    retrieve("coffee", entries).map((e) => e.id),
    ["one", "two", "three", "four", "five"],
  );
});

test("retrieve returns nothing when no entry shares a word with the question", () => {
  assert.deepEqual(retrieve("who won the ipl", [entry("a", "cold brew storage")]), []);
});

test("retrieve always adds the health entry kb-003, even when it shares no word with the question", () => {
  const entries = [entry("kb-003", "consult your doctor"), entry("a", "cold brew storage")];
  assert.deepEqual(
    retrieve("cold brew", entries).map((e) => e.id),
    ["a", "kb-003"],
  );
});

test("retrieve does not send kb-003 twice when it is already ranked", () => {
  const entries = [entry("kb-003", "consult your doctor"), entry("a", "cold brew storage")];
  assert.deepEqual(
    retrieve("doctor", entries).map((e) => e.id),
    ["kb-003"],
  );
});

test("loadEntries parses all 20 KB files and indexes topic and text", () => {
  const entries = loadEntries();
  assert.equal(entries.length, 20);
  const first = entries[0];
  assert.equal(first?.id, "kb-001");
  assert.ok(first?.raw.startsWith("- id: kb-001"));
  assert.ok(first?.tokens.includes("storage"));
  assert.ok(first?.tokens.includes("refrigerated"));
});
