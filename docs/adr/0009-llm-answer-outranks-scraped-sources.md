# An LLM answer outranks every scraped source

When `eb.py merge` in the exam-bank scripts settles a question's stored answer, it takes the first of these that exists:

1. the user's ticks from `given/*.md`, not marked `unsure`
2. an LLM answer already in the bank
3. the user's ticks marked `unsure`
4. the answer of a trusted source
5. the answer of any other source

The user's sure ticks are deliberate. The LLM has already weighed the sources against the docs, so a later scrape must not undo its answer.

## Consequences

- The user's sure ticks in `given/*.md` can replace an LLM answer, and so can a Report re-check. When ticks change the stored answer, merge clears the LLM-written explanations.
- `answers_trusted` in the exam config orders the scraped sources, and an answer that only an untrusted source gives becomes an Uncertain answer. It never lets a source replace an LLM answer.
