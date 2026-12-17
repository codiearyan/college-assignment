import assert from "node:assert/strict";
import { test } from "node:test";
import { applyReview, checkQuestions, goodPerRun, summarise } from "./report.ts";

test("applyReview replaces the judge's verdict only for the answers the human overrode", () => {
  const judged = [
    { version: "brewbuddy", run: 2, question: 6, verdict: "bad" as const, reason: "judge" },
    { version: "brewbuddy", run: 2, question: 7, verdict: "good" as const, reason: "judge" },
  ];
  const overrides = [{ version: "brewbuddy", run: 2, question: 6, verdict: "good" as const, reason: "human" }];
  assert.deepEqual(applyReview(judged, overrides), [overrides[0], judged[1]]);
});

test("applyReview rejects an override that matches no judged answer", () => {
  const judged = [{ version: "brewbuddy", run: 2, question: 6, verdict: "bad" as const, reason: "judge" }];
  const overrides = [{ version: "brewbuddy", run: 9, question: 6, verdict: "good" as const, reason: "typo" }];
  assert.throws(() => applyReview(judged, overrides), /brewbuddy run 9 question 6/);
});

const row = (input_tokens: number, output_tokens: number, latency_s: number) => ({
  question: "q",
  answer: "a",
  input_tokens,
  output_tokens,
  latency_s,
});

test("summarise averages tokens and latency and applies the cost formula", () => {
  const summary = summarise([row(800, 50, 1), row(1200, 150, 3)]);
  assert.equal(summary.inputTokens, 1000);
  assert.equal(summary.outputTokens, 100);
  assert.equal(summary.latencySeconds, 2);
  // (1000 × $2 + 100 × $10) ÷ 1,000,000 × 1,000 × ₹93.3461 = ₹280.0383
  assert.ok(Math.abs(summary.inrPer1000 - 280.0383) < 1e-9);
});

test("goodPerRun counts the good verdicts of one version, run by run", () => {
  const judgement = (version: string, run: number, verdict: "good" | "bad" | "unparsed") => ({
    version,
    run,
    question: 1,
    verdict,
    reason: "r",
  });
  const judgements = [
    judgement("baseline", 1, "good"),
    judgement("baseline", 1, "bad"),
    judgement("baseline", 2, "good"),
    judgement("baseline", 2, "good"),
    judgement("baseline", 2, "unparsed"),
    judgement("brewbuddy", 1, "good"),
  ];
  assert.deepEqual(goodPerRun(judgements, "baseline"), [1, 2]);
  assert.deepEqual(goodPerRun(judgements, "brewbuddy"), [1]);
});

test("checkQuestions rejects a run whose questions are missing, extra or out of order", () => {
  const questions = ["first", "second"];
  const run = (...asked: string[]) => asked.map((question) => ({ ...row(1, 1, 1), question }));
  assert.doesNotThrow(() => checkQuestions(run("first", "second"), questions, "run1.json"));
  assert.throws(() => checkQuestions(run("first"), questions, "run1.json"), /run1\.json/);
  assert.throws(() => checkQuestions(run("first", "second", "third"), questions, "run1.json"), /run1\.json/);
  assert.throws(() => checkQuestions(run("second", "first"), questions, "run1.json"), /run1\.json/);
});
