import assert from "node:assert/strict";
import { test } from "node:test";
import { callLlm, loadKb } from "./baseline.ts";

test("loadKb returns all 20 entries in id order", () => {
  const ids = [...loadKb().matchAll(/^- id: (kb-\d{3})$/gm)].map((m) => m[1]);
  assert.equal(ids.length, 20);
  assert.deepEqual(ids, [...ids].sort());
  assert.equal(ids[0], "kb-001");
});
//this text could be optimized
test("callLlm sends system + user and returns [text, inputTokens, outputTokens]", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      content: [
        { type: "thinking", thinking: "" },
        { type: "text", text: "7 days" },
      ],
      stop_reason: "end_turn",
      usage: { input_tokens: 1200, output_tokens: 30 },
    }),
  );
  assert.deepEqual(await callLlm("sys", "how long?"), ["7 days", 1200, 30]);
  const body = JSON.parse(String(fetchMock.mock.calls[0]?.arguments[1]?.body));
  assert.equal(body.system, "sys");
  assert.deepEqual(body.output_config, { effort: "low" });
  assert.deepEqual(body.messages, [{ role: "user", content: "how long?" }]);
});

test("callLlm records a refusal as an empty answer with its real token counts", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      content: [],
      stop_reason: "refusal",
      usage: { input_tokens: 1200, output_tokens: 0 },
    }),
  );
  const warn = t.mock.method(console, "warn", () => {});
  assert.deepEqual(await callLlm("sys", "q"), ["", 1200, 0]);
  assert.equal(warn.mock.callCount(), 1);
});

test("callLlm throws on a non-200 response instead of returning a fake answer", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("rate limited", { status: 429 }),
  );
  await assert.rejects(callLlm("sys", "q"), /Anthropic 429/);
});
