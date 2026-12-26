# The app has no framework and no build step

The study app server and the study app client are plain JavaScript, HTML and CSS. They use no framework, no npm dependency and no CDN file. `clasp push` ships the source as it is, and there is no bundler to maintain.

## Consequences

- The client files share global names. `app/client/index.html` includes each one, and `app.html` comes last because it starts the app. A new client file needs its own include line there.
- The server files share one global scope in Apps Script. Each ends with an export guard so that Node can load the same file.
