# A Google Sheet is the app's database, Apps Script its host

The study app keeps all study data in the tabs of a Google Sheet and runs as an Apps Script web app bound to that sheet. This is free and private, there is no server to run, and the study data stays in the user's own sheet.

## Consequences

- The rules in the study app server (`app/server/server.js`) reach tabs, properties, the lock, the clock and random numbers through an adapter object. The same code therefore runs in Node over an in-memory adapter, which is how `scripts/preview_app.js` serves the app.
- Two script properties live outside the tabs: the "set up" mark and the web app URL.
