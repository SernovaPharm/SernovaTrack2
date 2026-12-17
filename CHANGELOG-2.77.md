# Sernova Track 2.77: rep submissions reach the admin, login export, the key shows the password

Three items from the company owner.

## 1. What a rep sends now reaches the admin screen

The cause was in the Firestore rules that were published, not in the admin screen: the admin was
already reading the right collection (`employeeRequests` plus the older `settings` rows), but the
rules refused a big part of what the rep app writes.

| What the rep sent | What the rules did in 2.76 |
| --- | --- |
| Car expense | Refused **every time**: the app also writes the two trip points as numbers (`fromLat`, `fromLng`, `toLat`, `toLng`) and the rules only allowed the text fields |
| Expense: Fuel, Parking, Accommodation, Phone / Internet, Sample delivery | Refused: the rules only listed Meal, Public Transport, Misc. |
| Time off: Conference, Field work, Other | Refused: the rules only listed 8 of the 11 types in the app |
| Leave (Annual, Sick, …), Meal expense, Customer request, Event | Accepted |

So a rep pressing Submit got "You do not have permission", and nothing was ever written for the
admin to read. A refused write leaves no record at all, so the admin screen was empty, not broken.

- The rules now accept every type and field the app actually sends (same lists, character for
  character), the two trip points as numbers, and `managerId` on the request.
- Approve / Reject now works for car expenses, customer requests and events too (it was limited to
  leaves, time off and expenses, so those rows stayed Pending forever).
- A team manager (supervisor) can now read and decide the requests of his own team.
- The app writes `managerId` on every request. If the published rules are still the older set, the
  app retries once with the older shape (without `managerId` and the numeric points) so the
  request still lands, and the map still reads the points from the `from` / `to` text.
- A refused submission now says plainly: "The server refused this request (Firestore rules). Tell
  the admin to publish the firestore.rules file from the latest build."
- The Leaves, Time off, Expenses, Car Expenses, Customer Request and Events screens now update
  live: a request sent from a rep phone appears without a refresh. Each screen also has a Refresh
  button, and if the lists cannot be read the screen says so instead of showing "No requests".

## 2. Export logins (Excel)

`Export logins` on the Employees and Managers screens writes one workbook with two sheets,
Employees and Managers: Code, Full name, Job title, Team, Manager, Password, Login state, Note.

- The Password column is filled only where the app really knows the password (the login is still
  on the password the admin set). Where the owner changed his own password the cell is empty and
  the Note column says so, so no cell is left blank without a reason.
- Login state says Active, Stopped or No login yet. A stopped account still exports its password.
- A real .xlsx is written by the bundled Excel library; if it cannot load, a CSV is downloaded
  instead and the toast says so.

## 3. The key button shows the current password

On a manager row the key button now opens Login details with the password already in the field and
a Copy button, no Reset needed. On an employee row there is now the same key button.

- If the person still has the password the admin set, it is shown.
- If he changed it himself, the dialog says so in one line and offers Reset password. The app never
  shows a password it does not know.

## Under the hood

- New module `shared-logins.js` (login rows, states and notes), added to `sw.js` and the updater.
- `firestore.rules` changed. **Publish it** (Firebase, Firestore, Rules, select all, paste the whole
  file, Publish). Without publishing, the app still works through the compatibility retry, but Fuel
  and the other expense types stay refused and supervisors still cannot see their team's requests.
- No changes to sign-in, to the plain code, or to the forced first password change.

## Files

- Added: `shared-logins.js`, `CHANGELOG-2.77.md`.
- Removed: `CHANGELOG-2.76.md` (only the current changelog is kept).
