# LLM work runs in Claude Code subagents, not API calls

The exam-bank scripts never call an LLM. For a step that needs one, they write Batch input files. The Claude Code session follows the exam-bank playbook and starts one subagent per Batch, and each subagent writes one result file. `eb.py apply` validates the results and stores them. This runs on the user's Claude Code plan with no API key, and the files on disk let a new session resume ([ADR 0002](0002-state-md-rebuilt-from-files.md)).

## Consequences

- A step that needs an LLM runs only inside a Claude Code session. The scripts cannot finish it alone.
- No subagent reads or writes `bank.jsonl`.
