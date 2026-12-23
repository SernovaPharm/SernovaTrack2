# 6.21

- `rep.html` and `dashboard.html` now load the bundle with the build number (`app-rep.js?v=6.21`, `app-dash.js?v=6.21`), so a browser or WebView cache can never serve an older bundle to a fresh page.
- Hidden force refresh: press and hold the logo for 3 seconds. It deletes every app cache, unregisters the old service workers (the notification worker is left alone), drops the updater flags and reloads from the network. Useful on a phone stuck on an old build.
- build.mjs now rewrites the two HTML files as part of every version bump, so this stays correct automatically.
