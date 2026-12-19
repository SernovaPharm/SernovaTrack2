# 6.10 — My requests removed, Visits tab removed, app-window aware print/save

- The rep app: the "My requests" list under every request form is gone. Everything the rep sends is in History.
- History: the Visits tab is removed. Tabs are now Plans, Leaves, Time off, Expenses, Car expenses, Customer requests, Events.
- Print and Excel now work out what kind of window they run in:
  - normal browser / installed web app: the phone's print dialog (Print or Save as PDF) and a real file download;
  - app window (WebView): tries the app bridge (saveFile / shareFile / printPage) first, then the share sheet, and if the window supports none of them it shows a clear panel with "Open in Chrome" and the link instead of doing nothing silently.
- Print also checks that the print dialog actually opened (beforeprint) and falls back to that panel when it did not.
