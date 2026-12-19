# 6.20

- The silent version check now also runs inside the Android app (WebView). On open and when the app comes back to the front it reads version.json with no cache, and if the published build is newer it clears the old caches, activates the waiting service worker and reloads once — no message, no button, no tap.
- Loop protection: one reload per published build per session, then it stays quiet. Nothing changes in the browser path.
- Web-only change: no new APK is needed for this fix.
