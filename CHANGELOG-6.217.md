# 6.217 - Offline data snapshot, no Firestore cache

- Offline: after a successful load the dashboard writes a compact copy of what it already has in memory (reps, doctors, plans, visits in the window, products, managers, branding) into the browser's own database, under one key. Nothing comes from Firestore's cache; it is the app's own copy.
- On start: if there is no internet, that copy is loaded into the screen immediately. If there is internet but nothing has arrived after 8 seconds, the same copy is drawn and the server continues on top of it.
- The copy belongs to one account. If a different account signs in, the old copy is ignored and overwritten.
- No buttons, no settings, nothing for the rep to do.
- Status light in the header: green only when a snapshot has really arrived from the server in this session, orange when offline or still waiting.
- Firestore runs on the plain in-memory cache, exactly like 6.202/6.214.
- Build rule: the APP_BUILD inside classic/app-rep.js always equals classic/version.json. The service worker cache name is bumped with every release.
