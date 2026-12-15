// Offline check, no API calls: which KB entries does retrieval pick for each eval question?
import { readFileSync } from "node:fs";
import { TOP_K, loadEntries, orderStatusReply, retrieve } from "./brewbuddy.ts";

// The entries a correct answer needs, in eval/questions.txt order. Empty = nothing in the KB answers it.
const EXPECTED: string[][] = [
  ["kb-002"],
  ["kb-001"],
  ["kb-003"],
  ["kb-003"],
  [],
  ["kb-004"],
  ["kb-001"],
  ["kb-005"],
  [],
  ["kb-004"],
  ["kb-015", "kb-017"],
  ["kb-019"],
  ["kb-011", "kb-007"],
  ["kb-012"],
  [],
];

const questions = readFileSync("eval/questions.txt", "utf-8")
  .split("\n")
  .map((q) => q.trim())
  .filter(Boolean);
if (questions.length !== EXPECTED.length) throw new Error("EXPECTED is out of step with eval/questions.txt");

const entries = loadEntries();
let hits = 0;
let withExpected = 0;
questions.forEach((question, index) => {
  const expected = EXPECTED[index] ?? [];
  const retrieved = retrieve(question, entries).map((entry) => entry.id);
  let verdict = "n/a ";
  if (expected.length > 0) {
    withExpected++;
    const hit = expected.every((id) => retrieved.includes(id));
    if (hit) hits++;
    verdict = hit ? "HIT " : "MISS";
  }
  console.log(
    `${String(index + 1).padStart(2)} ${verdict} got [${retrieved.join(", ")}] want [${expected.join(", ")}]  ${question.slice(0, 60)}${orderStatusReply(question) ? "  [fixed reply, no LLM call]" : ""}`,
  );
});
console.log(`\n${hits} of ${withExpected} questions with an expected entry got all of them (top ${TOP_K} plus kb-003).`);
