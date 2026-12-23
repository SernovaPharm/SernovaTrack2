# Sernova Track 2.76 — sign in with the plain code

The login code is the record code again: a manager types **M-0001** and his password, a rep types
**R-0001** and his password. The extra letters 2.73 added to the login code (M-0001-7F3A) are gone
from every screen: the login-ready window, the manager key dialog, the Employees table and the rep
app.

## Sign-in

- Dashboard: a manager or supervisor types his code and password. The general admin can still use
  his email.
- Rep app: the rep types his code and password.
- Before signing in, the app resolves the code to the account behind it. Order: the code map,
  then the plain `code@pharmatrack.local` address, then the older login addresses. Records made
  before this build keep working, including anyone who still types his old code with the extra
  letters.
- A wrong password gives one message ("Rep code or password is incorrect"). No second account is
  ever created for a code that already has a login.

## The code → account map

- It lives in the already-public `settings/branding` document under a `logins` map, so no new
  Firestore rules are needed.
- The general manager's dashboard writes it: when a record is created, when a password is reset,
  and once when the dashboard opens (so records made in 2.73–2.75 get mapped automatically).
- A brand-new record uses the plain address. The internal suffix is only the fallback when that
  address is already taken by an old account nobody uses, and it is never shown.

## Screens

- Login-ready window: code and password only. The login email line is gone.
- Manager key dialog: code and password, Reset password, Stop / Activate. No email line.
- Employees table: the second line under the code (the old suffixed login code) is gone, and the
  search no longer matches it.
- Rep app: the code box placeholder is `e.g. R-0001`.
- Reset password keeps the same code and only changes the password. An old suffixed login code is
  removed from the record when it is reset or prepared.

## Under the hood

- New module `shared-login-map.js`, added to `sw.js` and the updater list.
- The forced first password change from 2.74 is unchanged.

## After uploading

Open the dashboard once with the general manager account and stay on it for a few seconds. That
maps every existing manager and rep record to its account, so people who were given a suffixed
login code can sign in with the plain one. Records created in 2.76 do not need it.

Publishing `firestore.rules` from this zip is still the right step if it was never published after
the Field Force rebuild: without it the Employees, Managers and Team screens cannot be read at all.
The rules file is the complete set, not an addition.

## Files

- Added: `shared-login-map.js`, `CHANGELOG-2.76.md`.
- Removed: `CHANGELOG-2.75.md` (only the current changelog is kept).
