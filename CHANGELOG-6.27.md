# 6.27 — final batch

## Visit form (single and double)
- Removed "Products presented" and "Samples given". Saved visits carry `products: []`, `samples: []`.
- "The manager who was with you" kept as is.
- "Visit done" is a compact button (min-height 44px, auto width) with a Cancel button beside it in secondary style.

## Today counters
- "Missed" removed from the counter row. The "Missed visits" list below is unchanged.
- "Planned" now counts planned visits actually done today; "Unplanned" counts unplanned visits logged today.
- Each visit counts once: a visit to a doctor who was planned but logged as unplanned counts in Unplanned only. Late visits (plan days caught up today) count with Planned, so the two cards always add up to the "x of y visits today" line.

## Leave no longer blocks anything
- Plan screen: removed the leave alert, the "Leave / Leave?" tab tag, the "Leave day" empty state, and every lock (add doctor, shift, start time, start point, submit) that came from an approved leave day.
- Leave records stay in History > Leaves and in the printed plan report.

## Plan: a doctor is used once per week
- A doctor placed on any day of the week's plan no longer appears in the picker for the other days (or the same day).

## Plan day start: AM optional, PM required
- Two stacked blocks, same fields and layout.
- AM: start time + start point, optional, nothing blocks sending when empty.
- PM: start time + start point, mandatory; submit refuses without them.
- PM is stored separately (`shifts[day].PM`, `startDoctorPM`), so AM data and old plans are untouched. The manager dashboard already reads both shifts. The weekly plan report now shows AM start / AM point / PM start / PM point.

## More module save bug
- Fixed `saveAttempt is not defined` in the shared work-request submit handler. It broke saving for all six More forms (Leaves, Time Off Territory, Expenses, Car Expenses, Customer Request, Events). Retries now reuse the same document reference, so a dropped connection cannot create a duplicate request.

## Cancel and shimmer
- Cancel sits beside the primary button on every form: visit form, all six More forms, Change password, Excel doctor import.
- The calm shimmer sweep now runs on every primary (gold) button in the rep app, 4.2s loop, disabled under prefers-reduced-motion and on disabled buttons. Manager dashboard untouched.

## Build
- `node build.mjs 6.27`, both bundles re-bundled, sw.js / version.json / shared-build.js / `?v=` bumped.
