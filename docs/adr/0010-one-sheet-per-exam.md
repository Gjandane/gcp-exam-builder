# One sheet and one deployment per exam

Each exam gets its own Google Sheet with its own copy of the study app. The app's own tabs, all but `Questions`, have no exam column. The study app server creates them. File > Import replaces the whole `Questions` tab ([ADR 0003](0003-app-never-writes-questions-tab.md)), so one Question bank per sheet stays simple, and the study history of each exam stays apart.

## Consequences

- One code folder, `app/`, serves every sheet. A code change reaches an exam only when the user pushes it to that exam's sheet and updates its deployment.
- Showing two exams together would need an exam column in every app tab.
