# Sernova Track 2.75 — the dashboard on a phone

The whole admin/manager dashboard now works on a phone with a thumb. A manager away from his
laptop opens the same link on his mobile and every screen fits: no sideways scrolling, no cut-off
columns, no buttons he cannot reach. Nothing was removed from the desktop view: at desktop width
the app looks and behaves exactly as it did in 2.74, and the print/A4 layouts are untouched.

## What changed

### Menu
- The sidebar is a drawer on a phone: the ☰ button opens it, a round ✕ closes it, tapping the dark
  area behind it closes it too, and the page behind it does not scroll while it is open.
- The drawer is 86% of the screen (max 320 px), scrolls on its own, and its items are taller so
  they are easy to hit. Groups (Field Force, Planning, Visits…) open in place as before.
- Opening any page closes the drawer automatically.

### Tables
- Every data table (Employees, Managers, Team, Products, Doctors, Visits Plans, Visits Log,
  Movement Log, Expenses, Car Expenses, Customer Request, Events, Reports) turns into a stack of
  cards on a phone instead of a squeezed table.
- Each card starts with the name (doctor, employee, rep, product…), then one line per column:
  the column name on the start side and the value on the end side. Action buttons sit on their own
  row at the bottom of the card, big enough to tap.
- The bulk-select checkbox sits at the top of the card; a selected card gets a gold outline.
- On a desktop the same tables are still tables, with the same columns and the same buttons.

### Filters and search
- Filter bars stack into two columns on a phone; search boxes, rep pickers and quick-range buttons
  take the full width. Long dropdowns take the full width so their text is not cut off.
- Every button in a filter bar is at least 38 px tall.

### Forms, modals, numbers
- Modals fit the screen width and become a sheet with the form scrolling inside it and the
  Save/Cancel buttons full width at the bottom.
- KPI tiles reflow two per row with smaller icons and readable labels; charts resize to the screen.
- The top bar keeps the menu button, the page title, theme, notifications and sign out reachable,
  and the title truncates instead of pushing the buttons off the screen.

## Under the hood
- New file `dash-mobile.js`: labels each table cell with its column name so the card layout works
  for every table in the app without touching each page, and re-labels after sorting, paging and
  live data updates. Added to `sw.js` and the updater list so it downloads with the update.
- All mobile styling lives in `dash.css` inside `@media (max-width:767px)` (drawer from 991 px),
  so the desktop rendering and the A4 print output are unchanged.

## Files removed in this build
Old changelogs (kept only this one), duplicate icon copies, the unused manager web manifest,
the unused icon source images, the stray Arabic-named doctors template, three modules that nothing
imported (`dash-page-audit.js`, `dash-page-doctors.js`, `dash-page-reset.js`), the duplicate
`shared-push-sw.js`, and the superseded `firestore-v1.73-additions.rules`.
