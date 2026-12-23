# 6.29 — softer shimmer + no location state on the rep's screens

## Shimmer (every primary button, rep app)
- Softer, slower and lower contrast: 7.5s loop (was 4.2s), wider feathered gradient, peak highlight dropped from 45% to 24% white, gentler skew.
- Reads as a slow sheen passing over the button instead of a hard band. Still switched off under prefers-reduced-motion and on disabled buttons.

## Location state removed from what the rep sees
- No location chip on any row: Today's visits, other visits logged today, History entries, plan day list.
- Visit detail sheet: no location chip, and the "Distance from the clinic" and "GPS accuracy" rows are gone.
- Plan, visits logged on this day: the "N km from the previous visit" note is gone.
- Visit form: the "accuracy is weak" line no longer appears after capturing (the mock-location warning stays).
- Reports (image / print / Excel) keep their location columns: they are the manager's record, not the rep's screen.
- "Not done" / "Overdue" chips on Today rows stay, as asked.

## Build
- `node build.mjs 6.29`, both bundles re-bundled (ESM), sw.js / version.json / shared-build.js / `?v=` bumped.
