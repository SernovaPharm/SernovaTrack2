# Sernova Track — v1.81

Built on 1.80 (Overview restored as the landing screen, Customers holding Doctors only). Overview is untouched in this version.

## 1. Manager field removed from the Managers screen
The Managers screen no longer shows a "Manager" column in the table, and its Add/Edit dialog no longer asks for a manager. A manager record reports to nobody.

## 2. Specialty can hold more than one value
Team and Doctors both use a multi-select for Specialty: pick as many as needed, each shows as its own chip in the table.
Stored as a `specialties` array plus the old `specialty` text (joined with " · "), so older records and the rep app keep working.

## 3. Hospitals and Pharmacies are gone from the menu
Already removed in 1.80; Customers contains Doctors only.

## 4. Import / Export arrows corrected
Import Excel now carries the "into the app" arrow (down) and Export Excel the "out" arrow (up). The handlers were already correct.

## 5. Import assigns doctors to an employee
The Import Excel dialog has an **Assign to employee** picker at the top: a searchable list built from the Employees screen (name + code + area). Everything imported in that run is stored with that employee's id, name and code, and the Doctors table shows a new **Employee** column.

## 6. Default password on new Employees and Managers
Creating a new Employee or Manager record now also creates the person's login and shows a **Login ready** box with the credentials the manager hands over:
- Employee → rep login with the auto-generated code and PIN **12345678**
- Manager → dashboard login `<code>@pharmatrack.local` with password **123456**
The user changes the password/PIN after the first sign-in. If the account cannot be created, the record is still saved and the error is shown.

**Deviation to know about:** the rep app requires an 8-digit PIN, so employees get **12345678**, not 123456. Managers get 123456 as asked. Making the rep PIN 6 digits means relaxing that rule in the app and its validation; say the word.

## 7. Select all + delete a group on every screen
Employees, Managers, Team, Products and Doctors each have a bar above the table: **Select all** (or tick individual rows) and **Delete selected (n)**. Deletion respects the same safety rules as the single-row delete — a record that is still referenced (or whose reference check fails) is skipped, and the toast reports how many were deleted and how many were skipped.

## Files
- **New:** `shared-bulk.js`, `CHANGELOG-1.81.md`
- **Changed:** `dash-page-ffpeople.js`, `dash-page-ffteams.js`, `dash-page-ffproducts.js`, `dash-page-customers.js`, `shared-ff.js`, `dash-data.js`, `dash.css`, `version.json`
- No new Firestore rules. `firestore-v1.73-additions.rules` is still required if it has not been published yet.
