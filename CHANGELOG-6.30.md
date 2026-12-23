# 6.30 — no location data in the rep's reports

Following 6.29 (location state removed from the rep's screens), the reports are cleaned too.

## Reports
- Today report ("Visits you logged today"): the "Location status" column is gone.
- History report ("My visits"): "Location status", "GPS accuracy (m)" and "Distance (m)" columns are gone.
- Visit details report: "Location status", "GPS accuracy (m)" and "Distance from clinic (m)" rows are gone.
- No location label, distance or accuracy value is produced by the rep app's print / Excel / image exports any more.

## Build
- `node build.mjs 6.30`, both bundles re-bundled (ESM), sw.js / version.json / shared-build.js / `?v=` bumped.
