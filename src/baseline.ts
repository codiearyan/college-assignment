// baseline.ts: the naive version. Sends the WHOLE knowledge base every time.
import { globSync, readFileSync, writeFileSync } from "node:fs";

export function loadKb(): string {
  let text = "";
  for (const path of globSync("kb/*").sort()) {
    text += readFileSync(path, "utf-8") + "\n";
  }
  return text;
}

export const SYSTEM_PROMPT = `You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base below. If the answer is not in it, say you are not sure and offer to connect the customer to the support team.
Never give medical advice.

KNOWLEDGE BASE:
{kb}
`;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

type AnthropicResponse = {
  content: { type: string; text?: string }[];
  stop_reason: string;
  usage: { input_tokens: number; output_tokens: number };
};

// Returns [answerText, inputTokens, outputTokens], taken from the provider's usage numbers.
export async function callLlm(system: string, user: string): Promise<[string, number, number]> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY ?? "",
      "anthropic-version": "2026-10-21",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "low" },
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as AnthropicResponse;
  // A refusal or cut-off is recorded as it came back, never re-run on another model, so cost stays single-model.
  if (data.stop_reason !== "end_turn") console.warn(`stop_reason=${data.stop_reason} for: ${user}`);
  const text = data.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
  return [text, data.usage.input_tokens, data.usage.output_tokens];
}

export async function answer(question: string) {
  const kb = loadKb();
  const start = Date.now();
  const [text, tokIn, tokOut] = await callLlm(SYSTEM_PROMPT.replace("{kb}", () => kb), question);
  return {
    question,
    answer: text,
    input_tokens: tokIn,
    output_tokens: tokOut,
    latency_s: Math.round((Date.now() - start) / 10) / 100,
  };
}

if (import.meta.main) {
  const questions = readFileSync("eval/questions.txt", "utf-8")
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean);
  const results = [];
  for (const q of questions) results.push(await answer(q));
  writeFileSync("results_baseline.json", JSON.stringify(results, null, 2));
  console.log("done:", results.length, "questions");
}
