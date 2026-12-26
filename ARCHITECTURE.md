# Architecture

A Claude Code skill builds a **Question bank** for a Google Cloud certification exam, and a Google Sheets study app runs **Review mode** and **Mock Tests** from it.

- Kind of repo: monorepo, two deliverables with separate toolchains and no workspace manifest
- Decisions: `docs/adr/`
- Specs: `docs/specs/README.md`
- Terms: `GLOSSARY.md`
- Last updated: Brownfield bootstrap (no spec)

## Shape

```
 question sites      given/*.md (user)      subagents (Claude Code)
       |                  |                     ^           |
       |                  |          input file |           | result file
       v                  v                     |           v
 +----------------------------------------------------------------+
 | exam-bank skill                                                |
 | exam-bank playbook  --runs-->  exam-bank scripts (eb.py)       |
 +----------------------------------------------------------------+
       ^                                        |
       |                            reads, writes exam-bank/<exam>/
       |                            (bank.jsonl, state.json, gitignored)
       |                                        |
  Reports CSV                               bank CSV
  (user downloads)                       (user imports)
       |                                        |
       |                                        v
 +----------------------------------------------------------------+
 | Google Sheet: Questions tab, app tabs                          |
 +----------------------------------------------------------------+
                              ^
                              v
 +----------------------------------------------------------------+
 | study app                                                      |
 | study app server  <--google.script.run-->  study app client    |
 +----------------------------------------------------------------+

 dev scripts --> check the repo, serve the study app over the Demo bank
```

## Packages

- exam-bank skill, `.claude/skills/exam-bank/`: Markdown instructions and Python scripts, run from Claude Code. Modules: exam-bank playbook, exam-bank scripts.
- study app, `app/`: an Apps Script web app bound to one Google Sheet. Modules: study app server, study app client.
- dev tooling, `scripts/`: Python and Node tools for this repo only. Module: dev scripts.

## Modules

### exam-bank playbook

- Does: tells the Claude Code session how to run one step, and each subagent what to write for its **Batch**.
- Lives in: `.claude/skills/exam-bank/` (all but `scripts/`), `.claude/agents/`
- Interface: `.claude/skills/exam-bank/SKILL.md` (`/exam-bank <exam> [step]`, `/exam-bank <exam> study-guide`, `/exam-bank <exam> recheck`)
- Uses: exam-bank scripts
- ADRs: [0004 A script fetches the page; the LLM only extracts](docs/adr/0004-script-fetches-llm-scrape-pages.md), [0006 The user carries files between the skill and the app](docs/adr/0006-files-carried-by-hand.md), [0007 LLM work runs in Claude Code subagents, not API calls](docs/adr/0007-llm-work-in-claude-code-subagents.md)
- Specs: [0001 exam-bank skill](docs/specs/0001-exam-bank-skill.md), [0002 study app](docs/specs/0002-study-app.md)

### exam-bank scripts

- Does: scrapes, parses and merges questions into the **Question bank**, forms and applies **Batches**, tracks state, exports the CSV.
- Lives in: `.claude/skills/exam-bank/scripts/`
- Interface: `.claude/skills/exam-bank/scripts/eb.py` (`state`, `setup`, `scrape`, `fetch`, `intake`, `merge`, `batches`, `apply`, `augment-plan`, `export`, `study-guide-plan`, `study-guide-check`)
- Uses: exam-bank playbook (prints its step and worker paths, reads `templates/import-steps.txt`)
- ADRs: [0001 Question ID is frozen at first merge](docs/adr/0001-question-id-frozen-at-first-merge.md), [0002 A script rebuilds state.md from the files](docs/adr/0002-state-md-rebuilt-from-files.md), [0004 A script fetches the page; the LLM only extracts](docs/adr/0004-script-fetches-llm-scrape-pages.md), [0006 The user carries files between the skill and the app](docs/adr/0006-files-carried-by-hand.md), [0007 LLM work runs in Claude Code subagents, not API calls](docs/adr/0007-llm-work-in-claude-code-subagents.md), [0009 An LLM answer outranks every scraped source](docs/adr/0009-llm-answer-outranks-scraped-sources.md)
- Specs: [0001 exam-bank skill](docs/specs/0001-exam-bank-skill.md), [0002 study app](docs/specs/0002-study-app.md)

### study app server

- Does: checks the imported bank, grades answers, samples and scores **Mock Tests**, schedules reviews, resolves **Reports**, and keeps it all in sheet tabs.
- Lives in: `app/server/`, `app/appsscript.json`
- Interface: `app/server/main.js` (`doGet`, the `onOpen` menu, and 15 page functions such as `load`, `answerReview`, `startMockTest`, `submitMockTest`, `saveReport`)
- Uses: study app client (serves its page)
- ADRs: [0003 The app never writes to the Questions tab](docs/adr/0003-app-never-writes-questions-tab.md), [0005 The client holds the answers, also during a Mock Test](docs/adr/0005-client-holds-the-answer-key.md), [0006 The user carries files between the skill and the app](docs/adr/0006-files-carried-by-hand.md), [0008 A Google Sheet is the app's database, Apps Script its host](docs/adr/0008-google-sheet-as-database.md), [0010 One sheet and one deployment per exam](docs/adr/0010-one-sheet-per-exam.md), [0011 The app has no framework and no build step](docs/adr/0011-app-has-no-build-step.md)
- Specs: [0002 study app](docs/specs/0002-study-app.md)

### study app client

- Does: draws every screen, holds the bank and the current run in memory, runs the **Mock Test** clock, builds the Copy prompt text.
- Lives in: `app/client/`
- Interface: `app/client/index.html` (includes the other eight files; `app.html` calls `load()` last)
- Uses: study app server
- ADRs: [0005 The client holds the answers, also during a Mock Test](docs/adr/0005-client-holds-the-answer-key.md), [0011 The app has no framework and no build step](docs/adr/0011-app-has-no-build-step.md)
- Specs: [0002 study app](docs/specs/0002-study-app.md)

### dev scripts

- Does: runs the repo's checks, builds the **Demo bank**, serves the study app over it, and makes the README images.
- Lives in: `scripts/`, `.github/workflows/check.yml`
- Interface: `scripts/check.py`, `scripts/build_demo_bank.py`, `scripts/preview_app.js`, `scripts/capture_readme.py`, `scripts/render_export_summary.py`, `scripts/build_social_preview.py`
- Uses: exam-bank playbook, exam-bank scripts, study app server, study app client
- ADRs: [0006 The user carries files between the skill and the app](docs/adr/0006-files-carried-by-hand.md), [0008 A Google Sheet is the app's database, Apps Script its host](docs/adr/0008-google-sheet-as-database.md)
- Specs: [0002 study app](docs/specs/0002-study-app.md)

## Flows

### One dispatched step

Steps `llm-scrape`, `tag`, `answers`, `explanations` and `augment`, and the `recheck` route.

1. exam-bank playbook: the user types `/exam-bank <exam>`, and `SKILL.md` runs `eb.py state`.
2. exam-bank scripts: `state.py` rebuilds `state.md`, picks the first step that is not done or skipped, and prints its step file.
3. exam-bank scripts: `eb.py batches` picks the pending questions and writes one input file per **Batch** and the manifest.
4. exam-bank playbook: the session starts one wave of subagents. Each follows its file in `workers/` and writes one result file.
5. exam-bank scripts: `eb.py apply` validates each question, writes `bank.jsonl`, and requeues what it rejected. For `llm-scrape` it writes `sources/<name>.jsonl` instead.
6. exam-bank playbook: the session repeats 4 and 5 until the list is empty, runs `eb.py state` again and stops.

### Sources to bank

1. exam-bank scripts: `scrape.py` runs one scraper per **Curated site**. The user logs in where a site asks for it.
2. exam-bank scripts: `fetch.py` saves each LLM-scrape page, a subagent extracts its questions, and `llm_scrape.py` rejects text that is not on the page.
3. exam-bank scripts: `intake.py` parses the user's `given/*.md`.
4. exam-bank scripts: `merge.py` reads every `sources/*.jsonl`, drops duplicates, assigns IDs, settles answers, and writes `bank.jsonl`.
5. exam-bank scripts: `augment.py` later adds `created` questions through the same merge.

### Bank to app

1. exam-bank scripts: `export.py` refuses an incomplete bank, else writes the CSV and prints the import steps and a `section_weights` line.
2. The user imports the CSV into the `Questions` tab, pastes the `section_weights` line into Settings, and reloads the app.
3. study app client: `app.html` calls `load()` once.
4. study app server: `load()` checks its tabs, the bank and the Settings, finishes a submit that was cut off, and resolves **Reports**.
5. study app client: draws the home screen, or the screen that names what to fix.

### Report re-check

1. study app server: `saveReport` adds or edits an open row in the `Reports` tab.
2. The user downloads that tab into `exam-bank/<exam>/reports/` and runs `/exam-bank <exam> recheck`.
3. exam-bank scripts: `recheck.py` takes the open rows of the newest CSV, and the dispatched step above runs on their questions.
4. exam-bank scripts: `eb.py apply` sets `rechecked_at` and `recheck_note` on each question.
5. The user exports, imports and reloads.
6. study app server: `load()` resolves each **Report** whose question has `rechecked_at` later than `reported_at`.

### Mock Test

1. study app server: `startMockTest` lets `sampler.js` pick the questions and writes `MockTests` and `MockTestItems`.
2. study app client: `testscreen.html` runs the clock and sends each change to `saveMockTest`, one call at a time.
3. study app server: `submitMockTest` appends `Attempts`, then updates `QuestionState`, marks the test submitted and clears its items, in that order.
4. study app client: `results.html` calls `getResults`, which rebuilds the result from `Attempts`.
5. study app server: when a submit stops after the `Attempts` append, the next `load()` finishes it.

## External services

- Question sites, by exam-bank scripts: a headed Chromium with a saved profile, or plain HTTP. The scripts read `robots.txt` first.
- Claude models, by exam-bank playbook: subagents only, with model and effort per task from `exam-bank/config/models.yaml`.
- Web search and fetch, by the exam-bank-researcher subagents: Google Cloud docs.
- Google Apps Script, by study app server: the sheet, script properties, the script lock and the page host.
- Chromium and ffmpeg, by dev scripts: README images.

## Rules across modules

- A question keeps the ID from its first merge, and the skill and the app both key on it. [0001](docs/adr/0001-question-id-frozen-at-first-merge.md)
- Only scripts write state files. No session or subagent edits them. [0002](docs/adr/0002-state-md-rebuilt-from-files.md)
- The app never writes to the `Questions` tab, and `Attempts` is append-only. [0003](docs/adr/0003-app-never-writes-questions-tab.md)
- Question and **Report** data cross between the skill and the app only as two CSV files, both carried by the user. [0006](docs/adr/0006-files-carried-by-hand.md)
- Scripts never call an LLM, and subagents never touch `bank.jsonl`. [0007](docs/adr/0007-llm-work-in-claude-code-subagents.md)
- One sheet holds one exam. [0010](docs/adr/0010-one-sheet-per-exam.md)
