# Sernova Track — v1.79

## Admin header and sidebar layout
- The theme control is now a single icon button directly beside the notifications bell. Each click switches straight between Light and Dark: no menu, no separate Auto option. The icon shows what the next click will do (sun = go light, moon = go dark), the choice is saved on the device like before, and Enter or Space on the focused button switches once.
- A saved "Auto" preference from an earlier version still resolves normally on load (it follows the device), and the first click then switches to the opposite of what is actually showing and saves an explicit Light or Dark.
- The signed-in account and Sign out moved from the sidebar footer to the top bar, beside the bell. On narrow screens the email is hidden and Sign out shows as an icon only, so nothing overflows.
- The sidebar footer is gone for the admin, so the menu uses the full height of the sidebar and scrolls inside itself when the expanded groups are taller than the screen; the last entry (Reports) stays reachable on short laptops and on phones.

## Admin sidebar (exactly the numbered map, no numbers shown)
Field Force (Employees · Managers · Team · Products) → Customers (Doctors · Hospitals · Pharmacies) → Planning (Visits Plans · Leaves · Time Off Territory) → Visits (Visits Log · Movement Log) → Expenses → Marketing (Customer Request · Events) → Reports.

Only the four Field Force screens and Customers › Doctors work. Every other entry opens a genuinely blank screen: no inner title, no placeholder, no sample data, no buttons. Old pages, routes, data and permissions are all still in the build and still open by their own links.

## Field Force
- Edit and Delete on every row of all four screens; delete always asks first and names the record.
- **Reference protection (no dangling links).** Before a delete or a rename, the app reads the current records from the server and refuses the action if anything still points at the record, naming the count:
  - team used by employees → delete and rename refused;
  - manager record named by employees → delete and rename refused;
  - product used by a team → delete and rename refused (a team carries product names live);
  - recorded visits are history: they keep the product name they recorded, so deleting or renaming a product never rewrites a past visit. The confirmation says so, and nothing asks anyone to edit history.
- Assigning an employee to a team or manager that does not exist is refused ("does not exist. Pick it from the list"), so a new dangling link cannot be created from this screen.
- If the check cannot run (no connection, no permission), the action is refused rather than allowed.

**Limit, stated plainly:** this is a fresh server read taken immediately before the write, not a transactional guarantee. Firestore security rules cannot query other collections, so a write that lands in the same instant could still race. With a single admin operator that window is milliseconds. If a hard guarantee is required, the delete/rename of teams, managers and products has to be switched off (or moved to a server function).

## Customers › Doctors (paper spec)
- Columns: Name · Type · Specialty · Area · Governorate · Brick · Address · Frequency.
- Toolbar: **Import Excel · Export Excel · Ready Excel template · Print / PDF**. There is no Add button: new records come in through the Excel import only. Row Edit and Delete stay on every row.
- Same `doctors` collection; new fields are optional; phone, assigned rep and supervisor ownership are never sent by this screen.
- Delete removes that record only, and only when nothing references it: visits and plans are read from the server first. A linked record is refused with the counts. Changing the record's name or area (they form its key) is refused while it is linked; other fields stay editable.
- Import matches by name + area; existing records are skipped and left untouched; repeated rows and rows without Name/Area are skipped; the preview shows each row's status.
- **Print / PDF: A4 portrait**, English column order left to right (Name → Frequency), fixed column widths with wrapped cells so all eight columns are readable on one page, and Arabic names still render right-to-left inside their cells.
- The print changes are **scoped to Doctors only**: the report passes page/dir/widths, which add a `pr-doc` class and its own print rules. The app's other reports keep their original sheet width (186mm/277mm) and fit height (273mm/190mm) exactly as before; verified by generating a legacy-style report in the same session (no pr-doc, no pr-ltr, width 186mm).

## Files
- **New:** `dash-page-customers.js`, `dash-page-blank.js`, `CHANGELOG-1.79.md`
- **Changed:** `dash-app.js`, `dash-data.js`, `shared-ff.js`, `dash-page-ffpeople.js`, `dash-page-ffteams.js`, `dash-page-ffproducts.js`, `dash-ui.js`, `shared-reportkit.js`, `shared-perms.js`, `version.json`
- No new Firestore rules. `firestore-v1.73-additions.rules` is still required if it has not been published yet.
