# 6.28 — History period filters + Doctors filters

## History: the period tabs now really filter
Before: the range tabs only applied a lower bound (`date >= period start`), so "Today" also showed everything dated in the future and the list looked unchanged. Now each range has a start and an end:
- Today = today only.
- Week = the current work week (Saturday to Friday).
- Month = the current calendar month.
- All = everything.

Leave and time-off requests match by overlap, so a leave from 16 to 22 December appears under Today, Week and Month. Weekly plans match by week overlap. Section tab counters and status counters follow the selected period. The image/print report header shows the real range.

## Doctors: filters by specialty and brick
- Two dropdowns under the search box: All specialties and All bricks.
- They combine with each other and with the search. The count line, the printed report and the Excel export follow the filtered list.

## Build
- `node build.mjs 6.28`, both bundles re-bundled (ESM, firebase from CDN), sw.js / version.json / shared-build.js / `?v=` bumped.
