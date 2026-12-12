# Sernova Track 1.73 — Field Force data screens + 100% zoom fixes

Base: the editable 1.72 project. Nothing was deployed, and no live data was touched.

## What changed
| File | Change |
|---|---|
| `dash-page-ffpeople.js` | **New.** Employees and Managers screens: table + Add/Edit dialog (Full name, auto code R-1000+/M-100+, job title, team, manager, area, hiring date), search by any part of a row, delete with confirmation. Data entry only: no login account is created. |
| `dash-page-ffteams.js` | **New.** Team screen: name, auto code T-01+, products (multi, from Products), specialty (one, searchable list). |
| `dash-page-ffproducts.js` | **New.** Products screen over the existing `products` collection (name only). Add only: it writes the same `{name, createdAt}` document the app already wrote, so plans and visits keep matching by name. No edit or delete on the shared collection. |
| `shared-ff.js` | **New.** Data layer for the three new collections (live `onSnapshot` listeners, auto codes, save/delete) + the three controls: searchable dropdown (Job title, Team, Manager, Specialty), multi-select product picker, and a full calendar date picker that flips above the field and stays inside the viewport. |
| `dash-app.js` | Field Force group is now exactly Employees · Managers · Team · Products. `Line` (which sat inside the old Field Force group, never as a top-level item) is removed. The two account pages keep working as plain items under the group, in their old position: **Medical Reps** (unchanged) and **Manager accounts** — the old "Managers" page, renamed only to tell it apart from the new Managers screen. New pages are admin-only, like the other admin pages. |
| `shared-perms.js` | The four new page keys added to the permissions list so they can be granted/blocked later. Defaults are unchanged (nothing is blocked). |
| `dash.css` | Styles for the Field Force tables, dropdowns, chips, and calendar, built on the existing theme variables. Added the missing Light-mode colours for the admin group header in the sidebar (it had white text on the pale sidebar); no other Light token or legacy page was touched. |
| `dash-page-map.js` | **Bug fix found during the audit.** The page imported the `L()` translation helper from `dash-common.js`, which shadows Leaflet's global `L`, so `L.map(...)` threw `L.map is not a function` and the map never rendered. The Leaflet calls now go through `const Leaflet = window.L`. Verified: map renders with tiles and pins, no console error. |
| `version.json` | 1.72 → 1.73 |

## Firestore rules (needed before the new screens can save)
**`firestore-v1.73-additions.rules`** holds the three new match blocks only. Open Firestore → Rules, paste that block **inside** your existing `match /databases/{database}/documents { ... }` block (next to the products rule), then Publish. Do not replace your whole file.
It grants the full manager (`role = manager`) the same boundary as every other admin page; supervisors and reps get nothing new, and no existing rule is changed.

## What did NOT change
- Login accounts, roles, team assignment, permissions, the rep app, plans/visits/doctors, and the existing `products` behaviour.
- No deployment and no write to the production database.

## Tested
- **Official Firestore emulator** (firebase-tools 13.35.1, Java 11) with the full rules file: 14/14 checks passed — manager allowed to write/read employees, managers, teams; anonymous, supervisor and rep denied on the new collections; existing access unchanged (supervisor still reads only its own reps, rep still reads products and its own record, manager still reads products).
- Demo build with a local Firestore stand-in: add/save/read-back of an employee, a manager, a team with two products and one specialty, and a product; records survived a full page reload.
- Layout checked at 1366×657 and 390×844 with the calendar open; the calendar stayed fully inside the viewport and a last-row day was selected.
- Not tested against the real Firebase project or on a real phone.
