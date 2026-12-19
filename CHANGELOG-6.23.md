# 6.23 — no more rollback to an older build

- The service worker precache now fetches with `cache: "reload"`, so installing a new worker can no longer store stale bytes (from the 10-minute HTTP cache) under the new cache name.
- Navigation fallback serves the last successful HTML that was actually fetched, never the old precached shell.
- The app detects a rollback by itself: if the page says it is on the published build (`_v=` in the URL) while the running code is older, it performs a forced refresh (unregister the old service worker, delete every cache, reload from the network) once per build instead of giving up silently.
