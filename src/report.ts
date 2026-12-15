// report.ts: prints the README comparison table from the saved runs. No API calls.
import { existsSync, globSync, readFileSync } from "node:fs";

// Sonnet 5.5 list price in USD per 1M tokens, and the RBI reference rate for 19 Nov 2026.
// shortcut: prices are fixed to claude-sonnet-5-5; change them if the runs used another ANTHROPIC_MODEL.
const USD_PER_MILLION_INPUT = 2;
const USD_PER_MILLION_OUTPUT = 10;
const INR_PER_USD = 93.3461;

export const JUDGE_FILE = "results_judge.json";
// Verdicts the human changed after reading the answer. Same shape as the judge file, one entry per override.
const REVIEW_FILE = "eval/review.json";

export type Row = {
  question: string;
  answer: string;
  input_tokens: number;
  output_tokens: number;
  latency_s: number;
};

export type Judgement = {
  version: string;
  run: number;
  question: number;
  verdict: "good" | "bad" | "unparsed";
  reason: string;
};

function isRow(value: unknown): value is Row {
  return (
    typeof value === "object" &&
    value !== null &&
    "question" in value &&
    typeof value.question === "string" &&
    "answer" in value &&
    typeof value.answer === "string" &&
    "input_tokens" in value &&
    typeof value.input_tokens === "number" &&
    "output_tokens" in value &&
    typeof value.output_tokens === "number" &&
    "latency_s" in value &&
    typeof value.latency_s === "number"
  );
}

function isJudgement(value: unknown): value is Judgement {
  return (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    typeof value.version === "string" &&
    "run" in value &&
    typeof value.run === "number" &&
    "question" in value &&
    typeof value.question === "number" &&
    "verdict" in value &&
    (value.verdict === "good" || value.verdict === "bad" || value.verdict === "unparsed") &&
    "reason" in value &&
    typeof value.reason === "string"
  );
}

export function loadRuns(version: string): { run: number; rows: Row[] }[] {
  return globSync(`results_${version}_run*.json`)
    .sort()
    .map((path) => {
      const rows: unknown = JSON.parse(readFileSync(path, "utf-8"));
      if (!Array.isArray(rows) || !rows.every(isRow)) throw new Error(`${path} is not a results file`);
      return { run: Number(path.match(/run(\d+)/)?.[1]), rows };
    });
}

export function loadJudgements(path: string): Judgement[] {
  const judgements: unknown = JSON.parse(readFileSync(path, "utf-8"));
  if (!Array.isArray(judgements) || !judgements.every(isJudgement)) throw new Error(`${path} is not a list of verdicts`);
  return judgements;
}

const sameAnswer = (a: Judgement, b: Judgement) =>
  a.version === b.version && a.run === b.run && a.question === b.question;

export function applyReview(judgements: Judgement[], overrides: Judgement[]): Judgement[] {
  for (const override of overrides) {
    if (!judgements.some((judgement) => sameAnswer(judgement, override))) {
      throw new Error(`Review of ${override.version} run ${override.run} question ${override.question} matches no judged answer`);
    }
  }
  return judgements.map((judgement) => overrides.find((override) => sameAnswer(judgement, override)) ?? judgement);
}

export function summarise(rows: Row[]) {
  const average = (pick: (row: Row) => number) => rows.reduce((sum, row) => sum + pick(row), 0) / rows.length;
  const inputTokens = average((row) => row.input_tokens);
  const outputTokens = average((row) => row.output_tokens);
  return {
    inputTokens,
    outputTokens,
    latencySeconds: average((row) => row.latency_s),
    inrPer1000:
      ((inputTokens * USD_PER_MILLION_INPUT + outputTokens * USD_PER_MILLION_OUTPUT) / 1_000_000) * 1000 * INR_PER_USD,
  };
}

export function goodPerRun(judgements: Judgement[], version: string): number[] {
  const mine = judgements.filter((judgement) => judgement.version === version);
  return [...new Set(mine.map((judgement) => judgement.run))]
    .sort((a, b) => a - b)
    .map((run) => mine.filter((judgement) => judgement.run === run && judgement.verdict === "good").length);
}

if (import.meta.main) {
  const versions = ["baseline", "brewbuddy"];
  const runs = versions.map(loadRuns);
  const summaries = runs.map((versionRuns) => summarise(versionRuns.flatMap((run) => run.rows)));
  const judgements = existsSync(JUDGE_FILE) ? loadJudgements(JUDGE_FILE) : undefined;
  const overrides = existsSync(REVIEW_FILE) ? loadJudgements(REVIEW_FILE) : [];
  const goodCells = (verdicts: Judgement[] | undefined) =>
    versions.map((version) => {
      if (!verdicts) return "not scored";
      const counts = goodPerRun(verdicts, version);
      const average = counts.reduce((sum, count) => sum + count, 0) / counts.length;
      return `${average.toFixed(1)} (${counts.join(", ")})`;
    });
  const judged = goodCells(judgements);
  const reviewed = goodCells(judgements && applyReview(judgements, overrides));
  const [baseline, brewbuddy] = summaries;
  if (!baseline || !brewbuddy || runs.some((versionRuns) => versionRuns.length === 0)) {
    throw new Error("No saved runs found. Run npm run baseline and npm run brewbuddy first.");
  }

  console.log(`| | Baseline | Brewbuddy |
|---|---:|---:|
| Avg input tokens | ${baseline.inputTokens.toFixed(1)} | ${brewbuddy.inputTokens.toFixed(1)} |
| Avg output tokens | ${baseline.outputTokens.toFixed(1)} | ${brewbuddy.outputTokens.toFixed(1)} |
| Est. cost per 1,000 questions | ₹${baseline.inrPer1000.toFixed(2)} | ₹${brewbuddy.inrPer1000.toFixed(2)} |
| Avg latency | ${baseline.latencySeconds.toFixed(2)} s | ${brewbuddy.latencySeconds.toFixed(2)} s |
| Good answers out of 15, LLM judge (per run) | ${judged[0]} | ${judged[1]} |
| Good answers out of 15, after my review (per run) | ${reviewed[0]} | ${reviewed[1]} |

My review changed ${overrides.length} of the judge's ${judgements?.length ?? 0} verdicts, listed with reasons in ${REVIEW_FILE}.
Averages over ${runs[0]?.length} baseline runs and ${runs[1]?.length} brewbuddy runs of ${runs[0]?.[0]?.rows.length} questions each.
Cost per 1,000 questions = (avg input tokens × $${USD_PER_MILLION_INPUT} + avg output tokens × $${USD_PER_MILLION_OUTPUT}) ÷ 1,000,000 × 1,000 × ₹${INR_PER_USD} per USD.`);
}
