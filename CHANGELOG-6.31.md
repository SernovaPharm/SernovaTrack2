# 6.31 — button colours, done tick, and a report on every admin tab

## Rep app: buttons keep their colour
- Gold (primary) buttons no longer darken on hover, focus, press or active: they stay the same gold in every state. Only the shimmer moves.
- Navy and soft (secondary) buttons behave the same way; a focus ring appears for keyboard use instead of a colour change.

## Rep app: a proper "visit done" mark
- The plain green check circle is replaced by a polished rounded badge: green gradient, soft inner ring and shadow, bold white tick.
- A slow, low-contrast sheen sweeps across the tick (6.5s loop) so a done visit reads at a glance. Disabled under prefers-reduced-motion.
- Used on Today's visits, the "other visits you logged today" list and the plan's logged visits.
- The "Not done" chip is gone from Today's rows; "Overdue" stays.

## Admin dashboard: print + Excel on every tab
- Every tab with data now carries the same pair of buttons as the Doctors screen: Print / PDF (A4, black-and-white tables) and Excel.
- New: Field Force → Employees (print added), Managers, Team, Products; Planning → Visits Plans, Leaves, Time Off Territory; Visits → Movement Log; Expenses, Car Expenses; Marketing → Customer Requests, Events; Administration → App sign-ins.
- Reports and Overview already had both.
- Each report is scoped to that tab's data and follows the tab's current search/status filters. Table-based tabs build the report from the same column definitions the screen uses, so the report columns match the screen and are not cut off by pagination.

## Build
- `node build.mjs 6.31`, both bundles re-bundled (ESM), sw.js / version.json / shared-build.js / `?v=` bumped.
