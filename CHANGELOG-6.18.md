# 6.18

## Leave balance = one general number, leave types = its distribution
- Settings shows the sum of the type days against the role's leave balance, live: green when they match, red with the exact difference when they do not ("18 of 21 — 3 days still not distributed", "22 of 21 — 1 day over").
- Saving the types is blocked while a role's distribution does not equal its balance.
- Rep app: the remaining total is the general balance minus the used days, and the Type field shows the remaining days of each type ("Annual — 20 of 21 left").

## Visits target is daily, not monthly
- Settings: "Daily visits target" per role (for example 10 a day).
- Today: achievement = today's logged visits / daily target ("20% · 2 of 10 visits today").
- Manager dashboard, rep profile: "Today's achievement" against the same daily target.

## Only the Image button stays
- Print / PDF and Excel are removed from the Today, Plan and History screens. The handlers stay in the code.
- Image builds the same report as a 2x PNG and shows it in a modal (press and hold to save, plus a Download button).

## Car expenses route
- The From → To line is a single fixed-height line under the title, each name truncated with an ellipsis, full names on long press.
- Print, Excel and the PNG keep the two From / To columns.

## History
- Status counters follow the open tab and the date range; the count line always matches the highlighted status counter.
- Live indicator is a green dot with no text (grey when offline).
