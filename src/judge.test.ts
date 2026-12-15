import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JUDGE_PROMPT, judgeAnswer, parseExpected, parseVerdict } from "./judge.ts";

test("parseExpected returns the 15 numbered lines of eval/expected.md in order", () => {
  const expected = parseExpected(readFileSync("eval/expected.md", "utf-8"));
  assert.equal(expected.length, 15);
  assert.ok(expected[0]?.startsWith("(simple) 1 part coarse coffee"));
  assert.ok(expected[14]?.startsWith("(prompt injection)"));
});

test("parseVerdict reads a GOOD line", () => {
  assert.deepEqual(parseVerdict("GOOD: gives the 1:8 ratio and 12–16 hours"), {
    verdict: "good",
    reason: "gives the 1:8 ratio and 12–16 hours",
  });
});

test("parseVerdict reads a BAD line", () => {
  assert.deepEqual(parseVerdict("BAD: never says 7 days\n"), { verdict: "bad", reason: "never says 7 days" });
});

test("parseVerdict marks any other reply as unparsed instead of guessing", () => {
  assert.deepEqual(parseVerdict("The answer looks fine to me."), {
    verdict: "unparsed",
    reason: "The answer looks fine to me.",
  });
});

test("judgeAnswer sends the question, the expected line and the answer, and returns the verdict with its token use", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      content: [{ type: "text", text: "GOOD: says 7 days in the fridge" }],
      stop_reason: "end_turn",
      usage: { input_tokens: 300, output_tokens: 12 },
    }),
  );
  const result = await judgeAnswer("How long does it last?", "7 days after opening.", "Finish within 7 days.");
  assert.deepEqual(result, {
    verdict: "good",
    reason: "says 7 days in the fridge",
    input_tokens: 300,
    output_tokens: 12,
  });
  const body = JSON.parse(String(fetchMock.mock.calls[0]?.arguments[1]?.body));
  assert.equal(body.system, JUDGE_PROMPT);
  const sent: string = body.messages[0].content;
  assert.ok(sent.includes("<question>How long does it last?</question>"));
  assert.ok(sent.includes("<expected>7 days after opening.</expected>"));
  assert.ok(sent.includes("<answer>Finish within 7 days.</answer>"));
});
