# Daily Brew take-home

- **Part B, Brew Buddy:** the support assistant now costs **55.6% less per question** than the baseline, with no drop in answer quality on 15 test questions.
- **Part A, product page:** one React template, two products from two JSON files, and an offer banner that shows and hides itself by date.

How I used AI, and where it was wrong: [AI_NOTES.md](AI_NOTES.md).

## Run it

You need Node 24.2 or newer. Nothing in this section needs an API key or costs money.

```
npm install
npm test             # no network, the provider is mocked
npm run report       # the results table below, from the saved runs
npm run retrieval    # which KB entries each test question gets

cd product-page
npm install
npm run dev          # open the printed URL
```

To call the model yourself (paid, about ₹9 for a baseline run and ₹4 for a Brew Buddy run):

```
cp .env.example .env         # add your Anthropic key
npm run baseline             # writes results_baseline.json
npm run brewbuddy            # writes results_brewbuddy.json
npm run brewbuddy:no-skip    # retrieval only, writes results_retrieval.json
```

The report reads only `results_<name>_run<number>.json`, so a new run changes nothing until you rename it. After replacing a saved run, run `npm run judge` again (paid, about ₹20 for all 135 answers).

## Part B: results

|  | Baseline | Retrieval | Retrieval + skip |
|---|---:|---:|---:|
| Avg input tokens | 2028.1 | 654.2 | 612.6 |
| Avg output tokens | 214.5 | 166.5 | 153.1 |
| Est. cost per 1,000 questions | ₹578.84 | ₹277.59 | ₹257.27 |
| Cost saved vs baseline | 0.0% | 52.0% | 55.6% |
| Avg latency | 2.60 s | 2.31 s | 1.81 s |
| Good answers out of 15, LLM judge (per run) | 14.3 (14, 14, 15) | 14.7 (15, 14, 15) | 15.0 (15, 15, 15) |
| Good answers out of 15, after my review (per run) | 14.3 (14, 14, 15) | 15.0 (15, 15, 15) | 15.0 (15, 15, 15) |

My review changed 1 of the judge's 135 verdicts, listed with reasons in eval/review.json.

Saved runs averaged per column: 3, 3, 3, of 15 questions each.

Cost per 1,000 questions = (avg input tokens × $2 + avg output tokens × $10) ÷ 1,000,000 × 1,000 × ₹93.3461 per USD.

Each column is 3 runs of the same 15 questions on the same model (`claude-sonnet-5-5`, low effort). Token counts come from the API's `usage` field and latency from the clock around each answer. Prices are Anthropic's list prices. The exchange rate is the RBI reference rate for 19 November 2026.

### How to read these numbers

- **Cost is the solid result.** Input tokens were identical in every run of the same version.
- **The skip saved about ₹17 per 1,000 questions, not ₹20.** The other ₹3.57 is the model writing slightly shorter answers in those runs. The saving also depends on how many customers ask about an order: here it is 1 question in 15.
- **Do not trust the latency row much.** The last two columns send the same prompt for 14 of the 15 questions, yet those 14 took 2.34 s in one set of runs and 1.94 s in the other. The skip explains about 0.13 s of the 0.50 s gap and the rest is run-to-run noise. The gap between baseline and retrieval (0.29 s) is no bigger than that noise.
- **Good answers means "not worse", not "better".** The baseline's only 2 bad answers out of 45 are to the blood pressure question, where it quoted the 400 mg a day limit for healthy adults. That line is in a KB entry I added (kb-014), and retrieval does not send it for that question.
- **An LLM judge did the scoring.** It is the same model that wrote the answers, and it is not told which version wrote each one. I read 9 of the 135 answers myself, including all 3 it marked bad, and overruled it once ([eval/review.json](eval/review.json)).

### What I changed, and why

1. **Retrieval** ([src/brewbuddy.ts](src/brewbuddy.ts)). Input tokens were about 65% of the baseline cost, so I cut those first. BM25, written by hand, picks the 5 best KB entries instead of sending all 20. Retrieval helps on every question. In the one miss I ran on purpose, the answer was "I'm not sure, shall I connect you to support?", not a wrong number.
2. **The health entry (kb-003) is always sent.** "Blood pressure" and "beta blockers" share no words with it, and a safety rule should not depend on the customer's wording.
3. **Order status skips the LLM.** If a message asks where an order is and contains an order id like `DB10231`, it gets a fixed handover reply with that id in it. Without an id, the model handles it, so an angry customer still gets a real apology.

The brief suggests sending 2–3 entries. The top 3 found everything needed for only 8 of 12 questions. With the top 4, the Hinglish storage question got "I don't know" instead of "7 days". The top 5 plus kb-003 finds 12 of 12.

I left out model routing to keep fewer moving parts. I left out answer caching because none of the 15 questions repeat.

### Known limits

- **A second question can get lost.** "Where is my order DB10231? Also can I change the delivery address?" gets only the fixed order reply.
- **An angry message with an order id** also gets the fixed reply, with no apology.
- **I tuned on the test questions.** I chose 5 entries after seeing which of these 15 questions failed, so 12 of 12 is not a forecast for new questions.
- **Hinglish retrieval is partly luck.** It works only when the message contains English words like "cold brew". The order status rule is English only.
- **Verdicts are not tied to the answer text.** The report stops if a run's questions do not match `eval/questions.txt`, but it cannot tell that an answer changed after it was judged.

## Part A: product page

- **Content:** one file per product in [product-page/src/data/products](product-page/src/data/products). A new product is a new JSON file with no component changes. A missing or wrong field stops the page from loading, with a console error naming the file and field. `npm test` catches it before that.
- **Switch product:** `?product=hazelnut-cold-brew`, or use the links at the bottom of the page.
- **Banner:** set in [offer.json](product-page/src/data/offer.json). It shows from `startsAt` up to, but not including, `endsAt`. 1 January 00:00 India time therefore means "until the end of 31 December".
- **See the banner on any date:** add `?now=` to the URL. Include the time zone, because without one the time is read in your own zone.
  - On: `?now=2026-12-15T10:00:00+05:30`
  - Off: `?now=2027-01-05T10:00:00+05:30`
- **No add-to-cart button:** there is no cart behind it, so I did not draw one that does nothing.

### Which text is real

- **From the brief:** the Classic name, ₹540 and MRP ₹600, "Flat 15% off with code BREW15", "Daily Brew Hazelnut Cold Brew", and the FAQ answers on storage, caffeine, delivery and health (the health one is lightly reworded).
- **From the KB entries I added:** Hazelnut price and nut information, the how-to-serve steps, and "on orders of ₹499 or more" in the banner. The page and Brew Buddy agree on these. The code's other conditions (once per customer, not on subscriptions) are in the KB but not on the banner.
- **Made up for the page:** taglines, benefit wording, ingredient lists, FAQ questions, all 6 reviews, the offer start date and the bottle drawings.

### Releasing this on a live store

1. **Preview:** deploy the branch to its own URL. Check both products at 375 px and the banner before, during and after the offer with `?now=`.
2. **Release small:** put one product on the new template first, and compare errors and add-to-cart rate with the old page for a day or two.
3. **Undo:** the page is static files, so going back means redeploying the previous build. The banner turns itself off by date. Turning it off early means editing `endsAt` and redeploying, because `offer.json` is built into the page.

## Adding a second country (Dubai)

I would split what is shared from what is local. Brewing, storage, caffeine and health entries stay in one shared KB folder. Delivery times, prices, offers and support hours move into one folder per country, and Brew Buddy loads shared plus the customer's country. The page works the same way: shared product content, plus a small file per country with price, currency (already a field in the product JSON), offer and language. Arabic needs real work in two places. My word matching only reads English letters and digits, so an Arabic question would match nothing. I would translate the question before searching, or use multilingual embeddings. The page would need translated text and a right-to-left layout. Dubai also needs its own test questions, in English and Arabic, before launch.

## With another week

1. **Write a fresh question set** of 30–50 questions that I do not tune on, with more Hinglish, and re-measure.
2. **Translate Hinglish questions to English with a small model** before searching, then check whether the extra call is worth it.
3. **Send two-part order messages to the model,** tested on new examples rather than on the one that failed.
4. **Make the judging stronger:** use a different model as judge, read more answers by hand, and store a fingerprint of each answer with its verdict.
5. **Measure latency properly:** run the versions alternately on the same day, with more runs.
