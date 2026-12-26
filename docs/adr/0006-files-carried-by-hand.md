# The user carries files between the skill and the app

The exam-bank skill and the study app share no API. The exam-bank scripts write a CSV with `eb.py export`, and the user imports it into the `Questions` tab. For a re-check, the user downloads the `Reports` tab as a CSV into `exam-bank/<exam>/reports/` and runs `/exam-bank <exam> recheck`, the exam-bank playbook's route for it. We do not use the Sheets API, so there are no credentials or Cloud project to set up, the app keeps its narrow scopes, and each half works alone.

## Consequences

- The contract is the columns of the two CSV files, plus the `section_weights` line that `export` prints and the user pastes into Settings. The study app server holds its own copy of the 30 bank columns, and the exam-bank scripts hold their own copy of the Reports columns. A column change means editing both sides.
- The app marks a Report resolved only after the user re-checks, exports, imports and reloads.
- The import steps exist as several copies of one text. `scripts/check.py` fails when a copy differs from the skill's template.
