# 6.11 — Real Android bridge for saving files and printing

- The web app now talks to the hybrid Android app's own bridge (`SernovaTransport`, the JSON message channel the 3.x APK injects) for the two things it could never do inside the app window:
  - `{type:"saveFile", name, mime, base64}` — the app saves the Excel file to the phone's Downloads;
  - `{type:"print", html}` — the app opens the Android print dialog with the report.
- If the installed APK does not answer those two messages (version 3.0.6 does not), the app falls back within 3 seconds to the share sheet, then to a normal download, and finally to a clear panel with the link and "Open in Chrome". It remembers the answer, so it does not wait again on every click.
- Nothing else changes: the browser and the installed web app keep printing with the phone's print dialog and downloading the file directly.
