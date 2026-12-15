// brewbuddy.ts: the cheaper version. Sends only the top 5 KB entries, picked with BM25, plus the health entry.
import { readFileSync, writeFileSync } from "node:fs";
import { SYSTEM_PROMPT, callLlm, loadKb } from "./baseline.ts";

export const TOP_K = 5;
// The health entry goes into every prompt: a safety rule must not depend on the customer's wording.
const ALWAYS_SEND = "kb-003";
// Standard BM25 constants: K1 caps how much a repeated word can add, B is how strongly long entries are penalised.
const K1 = 1.5;
const B = 0.75;

export type Entry = { id: string; raw: string; tokens: string[] };

// NLTK's English stop word list, run through the tokenizer below (so "don't" is covered by "don" and "t").
const STOP_WORDS = new Set(
  (
    "a about above after again against ain all am an and any are aren as at be because been before being below " +
    "between both but by can couldn d did didn do does doesn doing don down during each few for from further had " +
    "hadn has hasn have haven having he her here hers herself him himself his how i if in into is isn it its " +
    "itself just ll m ma me mightn more most mustn my myself needn no nor not now o of off on once only or other " +
    "our ours ourselves out over own re s same shan she should shouldn so some such t than that the their theirs " +
    "them themselves then there these they this those through to too under until up ve very was wasn we were " +
    "weren what when where which while who whom why will with won wouldn y you your yours yourself yourselves"
  ).split(" "),
);

// shortcut: only a trailing "s" is stripped, so "boxes" and "box" stay different words; use a real stemmer if that starts to matter.
function stripPlural(token: string): string {
  return token.length > 3 && token.endsWith("s") && !token.endsWith("ss") ? token.slice(0, -1) : token;
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((token) => !STOP_WORDS.has(token)).map(stripPlural);
}

export function loadEntries(): Entry[] {
  const entries = loadKb()
    .split(/\n+(?=- id: )/)
    .map((block) => {
      const raw = block.trim();
      const id = raw.match(/^- id: (\S+)/)?.[1];
      const topic = raw.match(/^\s*topic: (.+)$/m)?.[1];
      const text = raw.match(/^\s*text: (.+)$/m)?.[1];
      if (!id || !topic || !text) throw new Error(`Malformed KB entry: ${raw.slice(0, 60)}`);
      return { id, raw, tokens: tokenize(`${topic} ${text}`) };
    });
  if (!entries.some((entry) => entry.id === ALWAYS_SEND)) throw new Error(`KB is missing ${ALWAYS_SEND}`);
  return entries;
}

// shortcut: document frequency is recounted for every question, fine for 20 entries; build an index once if the KB reaches thousands.
export function rank(question: string, entries: Entry[]): { entry: Entry; score: number }[] {
  const averageLength = entries.reduce((sum, entry) => sum + entry.tokens.length, 0) / entries.length;
  const idf = new Map<string, number>();
  for (const term of new Set(tokenize(question))) {
    const entriesWithTerm = entries.filter((entry) => entry.tokens.includes(term)).length;
    idf.set(term, Math.log(1 + (entries.length - entriesWithTerm + 0.5) / (entriesWithTerm + 0.5)));
  }

  return entries
    .map((entry) => {
      let score = 0;
      for (const [term, termIdf] of idf) {
        const frequency = entry.tokens.filter((token) => token === term).length;
        const lengthPenalty = 1 - B + (B * entry.tokens.length) / averageLength;
        score += (termIdf * frequency * (K1 + 1)) / (frequency + K1 * lengthPenalty);
      }
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);
}

export function retrieve(question: string, entries: Entry[]): Entry[] {
  const top = rank(question, entries)
    .filter((ranked) => ranked.score > 0)
    .slice(0, TOP_K)
    .map((ranked) => ranked.entry);
  const pinned = entries.find((entry) => entry.id === ALWAYS_SEND);
  return !pinned || top.includes(pinned) ? top : [...top, pinned];
}

export async function answer(question: string) {
  const entries = loadEntries();
  const start = Date.now();
  const retrieved = retrieve(question, entries);
  const kb = retrieved.map((entry) => entry.raw + "\n").join("\n");
  const [text, tokIn, tokOut] = await callLlm(SYSTEM_PROMPT.replace("{kb}", () => kb), question);
  return {
    question,
    answer: text,
    input_tokens: tokIn,
    output_tokens: tokOut,
    latency_s: Math.round((Date.now() - start) / 10) / 100,
    kb_ids: retrieved.map((entry) => entry.id),
  };
}

if (import.meta.main) {
  const questions = readFileSync("eval/questions.txt", "utf-8")
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean);
  const results = [];
  for (const q of questions) results.push(await answer(q));
  writeFileSync("results_brewbuddy.json", JSON.stringify(results, null, 2));
  console.log("done:", results.length, "questions");
}
