# Daily Brew take-home

Take-home assignment for a made-up D2C coffee brand. Two parts:
- Part B (root): "Brew Buddy" support assistant, a naive baseline vs a cheaper version, measured.
- Part A (`product-page/`): product page template + offer banner, React + TypeScript.

Graded on: does it run, honest numbers, understandable code. Small and correct beats big and half done.

## Structure

```
kb/                    one KB entry per file (id, topic, text). kb-001..005 are given, do not reword them
eval/questions.txt     15 test questions, one per line
eval/expected.md       one line per question: what a good answer contains
eval/review.json       judge verdicts I overrode by hand, with my reason. Read by the report
src/baseline.ts        function-for-function port of the assignment's baseline.py. Frozen,
                       except callLlm, which is the only function that talks to a provider
src/brewbuddy.ts       the cheaper version: hand-written BM25, top 5 KB entries plus kb-003 (health) always, and a
                       fixed reply with no LLM call for order status questions that carry an order id.
                       Imports callLlm, SYSTEM_PROMPT and loadKb from baseline.ts
src/retrieval-check.ts offline check of which KB ids are retrieved per eval question. No API calls
src/judge.ts           LLM judge: marks every saved answer good or bad against eval/expected.md with a
                       one-line reason. Writes results_judge.json. Costs API money
src/report.ts          reads the saved runs and results_judge.json, prints the README table with one column
                       per change: baseline, retrieval, retrieval + skip. No API calls
results_<name>_run{1,2,3}.json  three saved runs each of baseline, retrieval and brewbuddy. Each script writes
                       results_<name>.json, renamed after the run. Generated, committed.
                       "retrieval" is brewbuddy.ts with the order status skip off (--no-skip)
product-page/          Part A, separate Vite app with its own package.json
  src/data/products/   one JSON file per product
  src/data/offer.json  banner config (text, code, startsAt, endsAt)
  src/lib/             JSON validation, banner date check, `?now=` preview date. Plain .ts, tested with node:test
  src/components/      presentational components, props in, JSX out
ai-logs/               exported AI session transcripts
README.md, AI_NOTES.md, .env.example
```

## Conventions

TypeScript / Node
- Node 24.2+, ESM, run .ts files directly with `node` (no build step, no ts-node/tsx).
- `strict: true`. No `any`, no `as` casts to silence errors, no `@ts-ignore`.
- Type the shape of every JSON file once and validate it where it is loaded.
- Named exports, small pure functions, async/await. Anything time-dependent takes `now` as a parameter.
- Minimal comments: only the why the code cannot show.

LLM
- Anthropic Messages API over `fetch`, no SDK (my decision). Key in `ANTHROPIC_API_KEY`.
- Default model `claude-sonnet-5-5`, override with `ANTHROPIC_MODEL`. Baseline and mine must use the same model.
- Effort is `low` for both baseline and mine (my decision), so simple questions skip most thinking.
- No `temperature` / `top_p` / `top_k`: Sonnet 5.5 rejects them with a 400.
- No fallback model. A refusal is saved as an empty answer with a warning, so cost stays single-model.
- Part B is a script only, no HTTP server.

Packages
- npm, lockfile committed. Ask before adding any dependency.
- Prefer the platform: `fetch`, `node:fs`, `node:test`. No dependency for a few lines of code.

React (product-page/)
- Function components, `.tsx`, Tailwind CSS utility classes written mobile-first
  (unprefixed classes target 375 px, `sm:` / `md:` scale up).
- All product copy, prices, FAQs and reviews come from JSON. Components contain no product-specific text.
- A new product = a new JSON file, zero component changes.
- Semantic HTML, alt text on images, FAQs keyboard accessible.

## How to run

Part B
```
cp .env.example .env      # add API key
npm install
npm run baseline          # writes results_baseline.json
npm run retrieval         # free: retrieved KB ids per question, hit count
npm run brewbuddy         # writes results_brewbuddy.json
npm run brewbuddy:no-skip # paid: same without the order status skip, writes results_retrieval.json
npm run judge             # paid: LLM judge over every saved run, writes results_judge.json
npm run report            # free: prints the comparison table
npm test                  # no network, fetch is mocked
npm run typecheck
```

Part A
```
cd product-page && npm install && npm run dev
npm test                  # in product-page: banner dates and product JSON, no browser
```

## Don't

- Don't invent, round favourably, or hand-edit any number. Token counts come from the provider's
  usage field, latency from the clock, cost from the formula in the README.
- Don't change baseline behaviour (whole KB in every prompt, same system prompt) to make "mine" look better.
- Don't change the model, questions or expected answers between the baseline run and my run.
- Don't edit eval/expected.md after seeing model answers to make them pass.
- Don't mark an answer good/bad on my behalf. Scoring is the human's call unless the LLM judge is asked for.
- Don't commit .env or any key. Don't log keys.
- Don't make real API calls in tests, and don't re-run the full eval without asking (spend cap is ₹200 total).
- Don't hard-code product content, prices or offer dates in components.
- Don't add features, abstractions or config the assignment does not ask for.
- Don't start Part C.
- Don't write code before the approach is agreed. Ask when unsure, never guess.
- Don't commit unless asked. Commits use `feat(scope): ...` / `fix(scope): ...` / `chore: ...`, no co-author trailer.
