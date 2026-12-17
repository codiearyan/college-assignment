# AI notes

I used Claude Code for the whole project. Full transcripts are in [ai-logs](ai-logs).

## 3 mistakes

**1. The AI judge failed a good answer.**
- **Wrong:** the judge marked a reply to the angry customer as bad because it "doesn't clearly ask for" the order number or hand over.
- **Caught:** I had asked to see every answer marked bad. This one apologised, said the order number was needed and gave the support contacts. That is a handover.
- **Fixed:** I overruled it in `eval/review.json`. The report shows the judge's score and my score as separate rows, so the change is visible.

**2. The first retrieval version missed 4 of 12 questions, and the AI's fix did not help.**
- **Wrong:** BM25 with the top 3 entries missed an entry needed for questions 4, 7, 11 and 13. The AI said 11 and 13 "look fixable" with stop words and plural stripping. After that change the score was still 8 of 12.
- **Caught:** I had asked for a free check of the retrieved entries before any paid run.
- **Fixed:** top 5 entries, plus the health entry always sent. Before choosing 5, I had question 7 run with 4 and with 5: with 4 it could not say how long the cold brew lasts, and with 5 it said 7 days.

**3. The latency gain was credited to the wrong thing.**
- **Wrong:** the report showed 2.31 s falling to 1.81 s when the order skip was added, and the AI presented it without a warning.
- **Caught:** I asked a second AI session to review the whole repo and list problems before fixing anything. It noticed that 14 of the 15 questions send the same prompt in both versions, yet they ran 0.4 s faster in the second.
- **Fixed:** the README says the skip explains about 0.13 s of the 0.50 s and the rest is noise.

## 1 decision against the AI

**The baseline in TypeScript.**
I wanted the project in TypeScript. The AI planned a port of the baseline but warned that keeping `baseline.py` in Python was "the safer reading" of the brief, and that a port was one more thing to defend. I went with the port, line by line and function by function, so the whole project is in one language.
