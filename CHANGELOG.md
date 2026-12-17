# Sernova Track — change history

Earlier versions (1.72 to 2.79) are in the repository history; this file keeps the versions that
matter for the current build.


---

# Sernova Track 3.0: the rep header is one compact row, and the bottom bar moves nicely

He asked for the 2.99 header to come back down: the controls were on two rows and took too much space.

## 1. One row, everything on it

| Row 2.99 | Row 3.0 |
| --- | --- |
| Logo + app name, then a second row with photo, name, code, Online, key and sign out | One row: logo, photo (tap to change it), name, code and area with the status dot, theme, notifications, Change password, Sign out |

The header is roughly half its 2.99 height. On a 360px phone the name, the code and all four controls still fit on that single line: the icons drop to 31px, the gaps to 4px, and the status becomes a dot instead of the word.

## 2. The rest of the screen uses the height that came back

The content starts closer to the header, the refresh strip is tighter, and the first card sits higher on the screen. No content was removed.

## 3. The bottom bar moves

A soft gold pill now slides behind the active tab (280ms, transform only, so it stays light), the icon lifts and grows a little, and the label gains a touch of weight. With reduced motion turned on, everything is still: no sliding, no scaling.

## 4. Everything from 2.99 stays

No install invitation inside the app, no update check or reload at open, branding from the device cache, fonts that do not block the first paint.

---

# Sernova Track 2.99: rep app — account controls in the top bar, nothing over the screen, faster open

Five changes in the rep app, all of them about what he sees in the first two seconds.

## 1. "Updating Sernova Track…" over the screen

That bar is drawn by the **app shell around the page** — Chrome's notice for an installed web app / Trusted
Web Activity while it refreshes itself. It is outside the page: no CSS or JavaScript in the site can paint it
or take it away. What the site was doing is triggering the work that makes it appear, and that is now gone:

| Before | Now |
| --- | --- |
| Every open: fetch `version.json`, compare builds, clear the caches, download every file again, then reload the page | Inside the app shell the update check does not run at all — no fetch, no cache purge, no reload |
| Service worker waits to be told to take over | Already instant: `skipWaiting` on install, `clients.claim` on activate |

The app shell is detected from the native bridge (`SernovaTransport` / `AndroidNative`) and from the WebView
signature in the user agent. In a normal browser the silent update still runs exactly as before, because a
browser install does have to refresh itself.

If that bar still appears, it is the APK opening the site as a Trusted Web Activity: only the APK side can
stop it, by wrapping the site in a plain WebView instead of a TWA.

## 2. No install invitation inside the app

The install bar and the "Install the app on the home screen" button are gone from the app shell. The
detection is now: native bridge present, or `SernovaTrack/` in the user agent, or the WebView signature
(`; wv)` or `Version/x.x Chrome/`), or `AndroidNative`. In a phone browser the invitation still works.

## 3. Account controls are icons in the top bar

The profile sheet is gone. The top bar now carries them:

| Row | What is on it |
| --- | --- |
| Top | Company logo, app name, theme switch, notifications (with the unread badge) |
| Second | Profile photo (tap it to add or change the photo), name, code and area, Online, Change password, Sign out |

One tap for the theme, one for the password, one for signing out. Nothing is hidden behind a menu any more.

## 4. A bigger, calmer header

The header is taller, the name is larger, the photo is 48px with a small camera badge, and the code and area
sit under the name. At 360px wide the Online pill steps aside so nothing crowds; the icons shrink to 34px and
the app name stays readable.

## 5. Faster first paint

- The branding (name and logo) is cached on the device, so the screen paints with the real logo and name
  immediately and refreshes when the server answers.
- The Google Fonts stylesheet no longer blocks the first paint.
- The update check starts after the screen is up instead of competing with it.

---

# Sernova Track 2.98: a new rep can sign in with his code and default password, first time

One bug, one line, plus the numbering decision that was already settled. This build contains both.

## What he saw

He added a rep, wrote down the code and the default password the app showed him, signed in on the
phone, and the app answered: *"The manager changed your login code. Sign in with the new code."*
The code had not changed.

## Why it happened

The rep app keeps the code twice: the record stores it as `r-0006`, the screen shows it as `R-0006`.
The check that runs right after sign-in (and again every minute) compared the two strings **letter by
letter**, so `r-0006` never matched `R-0006` and the app decided the manager had changed the code. It
signed the rep out on his first successful sign-in. Every rep created from **Add employee** hits this,
because that path stores the code in small letters.

The employee numbering from 2.97 is not involved: the code shown in the dialog, the code in the
record, and the address the login is created on are the same code, in different letter case.

## What it does now

The comparison goes through the same normaliser the rest of the app uses (`normCode`), in one shared
helper `codeChanged()` used by both places that can sign a rep out. The message still appears when the
code really changes — a case difference no longer counts as a change.

| Stored code | Shown code | Result |
| --- | --- | --- |
| `r-0006` | `R-0006` | stays signed in |
| `R-0006` | `R-0006` | stays signed in |
| `r-0008` | `R-0006` | signed out with the message |

The record also carries the code exactly as stored (`rawCode`) on both sign-in paths now, so the
requests the app writes keep the stored spelling the rules compare.

## Employee numbering (from 2.97, in the same build)

`nextEmployeeCode()` reads only the current employee records and returns the smallest positive number
no current record uses: R-0002 and R-0003 in the list → R-0001; R-0001 to R-0003 → R-0004; an empty
list → R-0001. A permanently deleted employee gives his number back. Manager and team codes follow the
same rule.

---

# Sernova Track 2.97: the next employee code comes from the employee list itself

One bug, one cause, one fix. Nothing else in the build changed.

## What he saw

The employee table held R-0002 and R-0003. Pressing **Add employee** showed `R-0006` in the
Code (auto) field instead of the first free number.

## Why it happened

The allocator did not count employees. It walked every sign-in account, every entry in the
`accounts` registry, every row in `loginIndex` and every code in the pending-request queue, and took
one past the highest number it found anywhere. A sign-in account left behind by an employee who no
longer exists therefore kept its number alive, and the numbers kept climbing.

## What it does now

`nextEmployeeCode()` reads **only the current employee records** and returns the smallest positive
number that no current record uses. `nextManagerCode()` does the same over the manager records, and
the team allocator over the team records.

| Current employee codes | Code proposed by Add employee |
| --- | --- |
| R-0002, R-0003 | R-0001 |
| R-0001, R-0002, R-0003 | R-0004 |
| R-0001, R-0003 | R-0002 |
| none | R-0001 |

A permanently deleted employee gives his number back: the record is gone, so the number is free on
the next Add. A sign-in account with no employee record no longer holds a number.

---

# Sernova Track 2.80: the guard he did not want is gone, and the clean-up is now provably safe

Two changes he asked for, plus the safety work that has to come with deleting accounts by itself.

## 1. Add manager: no duplicate-code refusal

The check that refused a manager code that another manager already had is removed. The code field is
still filled automatically with the smallest free number from the live records (`M-0001`, `M-0002` …),
and the admin is one person, so a duplicate cannot happen in normal use. Nothing else in the Add
manager window changed: name, code, password, no email anywhere.

## 2. The automatic sweep only deletes what the app itself created

Deleting Firebase sign-in accounts with nobody watching has to be careful, so the sweep now needs two
things before it touches an account:

| Condition | Meaning |
| --- | --- |
| The account is **provably app-created**: it has an entry in the `accounts` registry, or its sign-in address is the internal one the app generates (`…@pharmatrack.local`) | Not "it looks like ours" — one of the two marks the app itself leaves |
| It has **no employee record** (matched by code or by name) | The record was deleted, so the login has nothing to belong to |

An account that is not provably app-created is **never** deleted automatically. It simply does not
appear as a rep anywhere (Employees, Teams, the rep directory and the supervisor team window all read
employee records). If it should go, it is deleted from Login accounts by hand.

The sweep also refuses to run at all when any of these hold:

| Condition | Why |
| --- | --- |
| The session is not the general manager | Only the general manager may delete these documents |
| Any of the four reads (employees, users, profiles, accounts) failed | A failed read is not evidence of an orphan |
| Any read came from the local cache | The sweep reads the server directly, never the cache |
| The `accounts` registry came back empty while login accounts exist | The read is incomplete |
| The employee records came back empty while login accounts exist | The read is incomplete |
| It already ran in this session | Once per session, no loops |

**Deletes are keyed by the account id (`uid`), never by code.** A freed code that a new employee takes
later cannot attach an old visit, plan or notification to him: those records belong to the old id, and
when the old account is removed they are removed with it. When an account is removed, its doctors are
kept and cleared of the rep (id, name, code and employee link), so no doctor keeps pointing at a code
that now belongs to somebody else.

## 3. What the app stores in the accounts registry

The registry entry is now only non-secret identifiers:

```
accounts/{uid} = { email, code, role, createdAt }
```

The refresh token that 2.79 stored there is **gone**. It was a real credential — it could mint a
sign-in token for that account forever, and it was kept in the database. Removing a sign-in account now
goes through the normal route with the password the app knows for that account, which is the same
password the login export shows. When the app does not know the password, the account is not deleted
and stays listed instead of disappearing.

## 4. Login export: every password the app knows

`Export logins` (Field Force → Employees, and Field Force → Managers) writes one sheet per group with
these columns:

| Code | Full name | Role | Job title | Team | Manager | Password | Login state | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

- A password changed **inside the app** (the manager's own screen, or the rep app) is now written to
  the account record, so the export shows the latest one, not the one it started with.
- Before writing the file, the app checks every password it is about to print by signing in with it.
  If the sign-in says the password changed, the row is exported with an empty Password and the Note
  says the password is unknown because it was changed outside the app. A password that cannot be
  confirmed right now (network) is printed with a note saying it was not confirmed.
- The one case that cannot be recovered is a password changed outside the app (a Firebase reset
  email). The app does not pretend to know it. It is marked in the export instead.

## 5. New password from Login accounts

Each row in **Login accounts** now has a key button that sets a new password for that account (rep or
manager). The password is written to the record, so it appears in the export immediately, and the old
one stops working at once. Nothing is lost when a password is unknown: set a new one here and it is
known again.

## 6. Rules: publish the 2.80 file

The owner-side update rule now allows the two new fields the app writes when a password is changed in
the app:

```
&& request.resource.data.diff(resource.data).affectedKeys()
     .hasOnly(['pwDefault','defaultPw','pwChangedAt','pwChangedBy','pwCurrent','pwSource'])
&& request.resource.data.pwSource == 'owner'
&& request.resource.data.pwCurrent is string
&& request.resource.data.pwCurrent.size() >= 6
&& request.resource.data.pwCurrent.size() <= 128
```

Same clause in `profiles/{uid}` (manager) and in `users/{id}` (rep). Everything else is as in 2.79.
Without publishing this file, a password changed in the app cannot be saved to the record, so the
export keeps showing the older one.

## Files touched

| File | Change |
| --- | --- |
| `dash-data.js` | duplicate-code guard removed; sweep rewritten (provenance, server-only reads, fail-closed); registry entry without token; passwords written on create/reset; `resetManagerPassword` |
| `shared-utils.js` | `appCreatedAccount`, `sweepEligible`, `sweepPlan` (pure, tested) |
| `shared-logins.js` | role column, `knownPassword`, unknown marking, export rows |
| `dash-page-ffpeople.js` | export verifies every password before writing |
| `dash-page-acct.js` | new password per row (rep and manager) |
| `dash-app.js`, `rep-data.js` | the owner's new password is saved to the record |
| `rep-data.js` | sign-in deletion only for app-created accounts |
| `version.json`, `sw.js`, `shared-build.js` | 2.80 |

---

# Sernova Track 2.81: "Start fresh" — wipe everything and open like a first install

Everything in 2.80 is unchanged. This build adds one action to Settings.

## What it is

A **Start fresh** card at the bottom of Settings, for the general manager only. It deletes every
document the app stores and leaves the app as if it had just been installed.

## How it protects itself

Nothing happens from a single click:

1. **A full server read first.** Every collection is read from the server before anything is deleted.
   If any read fails, the action stops there and says which part could not be read — no half-deleted
   data.
2. **A warning with the numbers**, shown only after the right code: every collection and exactly how
   many records will be deleted, and that it cannot be undone.
3. **A numeric code.** The screen asks for a confirmation code before it shows anything else. The
   default is `8520`, the general manager can change it in Settings, and it is never written on the
   Start fresh screen. A wrong code deletes nothing.
4. **Batches with a progress bar.** 400 documents per batch, with a live count and the collection
   being cleared, so the page never looks frozen.
5. **A result summary.** What was deleted per collection, and any Firebase sign-in account that could
   not be removed (because the app does not know its password) named by code.

## What it deletes

`employees`, `managers`, `teams`, `products`, `doctors`, `visits`, `plans`, `visitPlans`, `notifs`,
`outbox`, `employeeRequests`, `logs`, `loginIndex`, `accounts`, `perms`, `managerDirectory`,
`profiles`, `users`, `devices`, `settings` — and then the Firebase Authentication accounts the app
created, using the passwords it knows.

**The signed-in general manager's own account stays.** Deleting it would lock him out of the app for
good, because only a manager can create a manager account.

## What he sees afterwards

The app signs out and opens on the sign-in screen. After signing in there are no employees, no
managers, no reps, no doctors, and the numbering starts again at `R-0001` / `M-0001`, because the
codes are computed from the records and there are none.

Company name and logo in Settings go back to their defaults with everything else — they can be set
again in the same screen.

## The confirmation code

Stored in `settings/reset`, readable by the general manager only. Default `8520`, changed from the
Start fresh card in Settings (4–8 digits). After a reset the code returns to the default, because that
document is deleted with the rest of the settings.

## Rules

One change, in `settings/{id}`: the reset code document is readable by the general manager only,
instead of by every manager.

```
allow read: if id == 'branding' || (id == 'reset' ? isFull() : isManager());
```

Every collection the reset reads or deletes already allowed the general manager. **Publish the 2.81
rules file**, otherwise the code cannot be read or changed.

---

# Sernova Track 2.82: no internal address anywhere, and a manager is one record with one login

Everything in 2.81 is unchanged. Two fixes.

## 1. The internal sign-in address never appears

The address the app generates for a login (`m-0002-1788@pharmatrack.local`) is now never rendered in
any screen. Wherever it used to appear, the **code** appears instead.

| Screen | Before | Now |
| --- | --- | --- |
| Managers | the address under the name | the code (`M-0002`) |
| Login accounts | the address in a row | the code |
| Field Force → Employees / Managers | the address in the code column | the code |
| Supervisor team window | the address | the code |
| Permissions list | "Team manager · address" | "Team manager · M-0002" |
| Sidebar account label | the address when the name was empty | the name, or the code |
| Sign-in notices (stopped account, wrong role) | the address | no address at all |
| Rep profile card and rep form | an email field and the rep's email | removed |
| Search boxes | "search by name, code or email" | "search by name or code" |
| Login export | code column | code (a stored address is reduced to its code) |

There is also a guard in the code: if a record's code field ever holds an old internal address, the
app prints the code part only (`m-0002-1788@…` → `M-0002`).

## 2. One manager = one Field Force record + one login

**What was happening:** the Managers screen had its own **Add manager** button that created a login
account with no Field Force record. That is where `M-0001 · yousef garas` came from: a login with no
manager record behind it, so the Field Force screen showed only `Garas M-0002` while Manager accounts
showed two.

**The fix, in four parts:**

1. **Add manager now opens Field Force → Managers.** Saving a manager record there creates his login
   automatically (that path already existed). One action gives one record, one login and one row.
2. **The Managers screen lists only managers who have a Field Force record**, so a login with no
   record can never appear as a second manager.
3. **The automatic sweep now covers manager accounts.** A supervisor login with no Field Force record
   is an orphan and is removed the same way as an orphan rep: profile, directory entry, registry entry
   and the Firebase sign-in account, under the same conditions — server-only reads, fail closed, only
   accounts the app provably created, never the signed-in general manager, never an account with role
   `manager`.
4. **A guard against creating the same person twice:** Add manager refuses a name that already exists
   as a manager and names the existing code, and the Field Force path reuses the existing account
   instead of creating a second one. A failed save now also removes the login account it just created,
   so a retry cannot leave a second one behind. A manager password reset moves his team to the new
   account and removes the old profile, so a code never appears twice.

**Login accounts** marks any supervisor without a Field Force record with a `no record` badge, the
same way it already marks reps, so it is never mistaken for a real second manager.

## Rules

No change from 2.81.

---

# Sernova Track 2.83: the client-handover build

Everything from 2.80, 2.81 and 2.82, plus the fixes found in a full pass over every screen and every
create/edit/delete path. No rules change since 2.81.

## Fixed in this pass

1. **Settings and Permissions were missing from the general manager's menu.** The admin menu had no
   Administration group at all, so Settings — company identity, enabled sections, products, the
   confirmation code and Start fresh — could not be opened by the only role allowed to use it.
   An **Administration** group now holds Settings and Permissions.
2. **A dead menu item removed.** Administration → "Accounts · Soon" was a placeholder page. Gone.
3. **Login accounts opened on a blank screen** until the data arrived. It now shows the page and its
   loading state immediately.
4. **Field Force → Managers carried the wrong explanation** ("these records do not change login
   accounts"), which stopped being true when saving a manager started creating his login. Corrected,
   and its link now opens Login accounts.
5. **The Reps screen showed "Add rep" to supervisors**, who cannot use it. The buttons are now shown
   to the general manager only.
6. **Internal sign-in addresses removed everywhere** (from 2.82): managers, login accounts, employee
   and manager lists, supervisor team window, permissions list, sidebar label, sign-in notices, rep
   card and rep form, search placeholders, and the export. A guard reduces any stored address to its
   code.
7. **One manager = one record + one login** (from 2.82): Add manager opens Field Force → Managers, the
   Managers screen lists only managers with a record, the sweep removes manager logins with no record,
   a duplicate name is refused, a failed save rolls back the login it just created, and a password
   reset moves the team and retires the old profile.

## Checked and found sound

- **Rules coverage:** every collection the app touches is in the rules file for the right role —
  `accounts, devices, doctors, employeeRequests, employees, loginIndex, logs, managerDirectory,
  managers, notifs, outbox, perms, plans, products, profiles, settings, teams, users, visitPlans,
  visits`. Nothing is read or written outside them.
- **Every dashboard screen renders** in an empty state without an error, and every page shows a
  loading state, then an empty state, then data — no endless spinner (a 9-second banner appears if the
  data never arrives).
- **One record per action** on every create/edit/delete path (employees, managers, teams, products,
  doctors, plans, visits, requests, permissions, settings).
- **Numbering** is computed from live records only (smallest free), so codes restart at R-0001 /
  M-0001 / T-01 and a freed code never inherits old visits, plans or notifications, which are keyed by
  account id.
- **Rep app:** shares the same collections and the same rules. It writes its own password change
  (`pwCurrent`), deletes its own account only when the account is provably app-created, and needs no
  change for the manager fixes.

## Known and deliberate (not changed)

- **Start fresh deletes `settings`**, so the company name and logo return to the built-in defaults
  after a reset. This is what "start from a blank app" was asked to mean; removing `settings` from the
  reset list would keep them.
- **A sign-in account whose password the app does not know** cannot be deleted from the app (there is
  no admin route without a service account). It stays listed instead of disappearing; the one console
  step is named in the summary.
- **Passwords are stored on the account records** so the login export can show them, as asked. They
  are readable by the general manager and by a supervisor for his own team, per the rules.
- **Dead files still in the zip:** `dash-page-audit.js`, `dash-page-reset.js`, `dash-page-accounts.js`,
  `dash-page-soon.js` are not routed anywhere. They are not loaded by any screen.
- **`log()` writes nothing** (it is an empty function), so the `logs` collection stays empty. The
  rules allow it if logging is added later.
- **The Reps / rep profile screens read login accounts**, not employee records. Supervisors use them
  as their team view, so they were left as they are.

---

# Sernova Track 2.84: the security pass

2.83 is superseded. This build closes the P0 findings from the independent audit and the numbering and
deletion defects.

## A. No password is stored where a supervisor can read it
- `profiles/{uid}` and `users/{id}` no longer hold any password: only the flag `pwDefault` (still on the
  password the manager set) and `pwChangedAt` / `pwChangedBy`.
- The temporary password the general manager sets lives in `accounts/{uid}` (`tempPw`), a collection the
  rules allow the general manager only to read. It is removed as soon as the owner changes the password
  (the sweep strips it when `pwDefault` is false).
- `managers.loginPw` is no longer written.
- Any old `defaultPw` / `pwCurrent` / `pwSource` / `loginPw` field left on records is stripped by the
  sweep on the first general-manager load.
- Rules: `profiles` get is now `isFull() || request.auth.uid == uid`. The owner-side update clause
  allows only `pwDefault`, `pwChangedAt`, `pwChangedBy`.

## B. No self-registration
- The rep app no longer creates an account for an unknown code. It says "This code is not registered
  yet. Ask the manager to add it from Employees."
- Rules: a self-created `users` or `profiles` document now requires an admin-written
  `loginIndex/{code}` whose `uid` is that same account. The old `repId == uid` shortcut is gone.

## C. Password reset removes the old sign-in account
- `resetPin`, `resetManagerPassword` and the Field Force manager reset remove the previous Firebase
  Authentication account with the temporary password the app holds. When that password is unknown, the
  account is marked `pendingRemoval` in `accounts` instead of being silently left behind.

## D. Numbering
- One allocator per code space: managers from `profiles` + `managers` records, employees from
  `employees` + login accounts, teams and products from their own records.
- Monotonic: the next code is the highest existing number plus one, so a freed number is never handed
  to a new person while any record exists. When the collection is genuinely empty it starts again at
  R-0001 / M-0001 / T-01, as asked.

## F. Doctor records
- Excel import now merges (`merge: true`) and never writes `refLocation`, so a re-import can no longer
  wipe the reference point or the doctor's history fields.

## G. Doctor deletion
- Visits and plan entries are removed first, then the doctor document, and a failure stops the delete
  instead of leaving a plan pointing at a doctor that no longer exists.

## Verified by running
- All 19 dashboard screens mount in a browser with no error, no blank screen and zero console errors.
- The dashboard boots to the sign-in screen; every file passes a syntax check; version 2.84 is in
  version.json, sw.js and shared-build.js; the sweep unit tests pass.

## Not fixed in this build (reason)
- Plan resubmit overwriting a manager's partial approval, `planItems` reading the dead `approvedVisits`
  map, the service worker answering a .js request with HTML, raw Firebase text in a few toasts, and
  approve/reject reporting failure after committing. Each needs its own change and test; they are
  listed so they are not lost.

---

---

# Sernova Track 2.85: the ten fixes from the independent verification

| Item | What changed |
| --- | --- |
| Dashboard did not open | The undefined `ADMIN_SOON` reference is gone from the shell renderer |
| Rules inside the zip | The zip now carries the rules file the code needs, byte for byte |
| The sweep could delete a real person | Auto-delete now needs an app-created account **and** zero linked records (no reps, visits, plans, notifications). Anything with data is listed in one line and removed by hand from Login accounts |
| The password strip destroyed known passwords | The known password is copied to the general-manager-only `accounts` record before the legacy fields are removed |
| A new manager could take another manager's login | The attach step refuses and names the existing manager instead of returning someone else's account |
| Employee codes were always `R-0001` | The case handling is fixed, and one allocator per code space reads every collection that can hold a code |
| Manager codes ignored profiles | The manager allocator reads profiles and Field Force manager records |
| Two managers could not share a name | It warns and asks for a differentiator instead of refusing |
| Login accounts showed every password as unknown | The screen reads the passwords the app actually knows, and the remove dialog tells the truth |
| Dangling module preloads and dead functions | Removed, together with the dead doctors import and its location wipe |

File count also went from 141 to under 100 for the GitHub web upload.

---

---

# Sernova Track 2.86: two silent crashes fixed, and the sweep now says what it kept

Two one-line defects survived 2.85. Both were caught by a linter and by actually calling the functions,
which is now part of every delivery.

## 1. The sweep never ran (fixed)

`autoSweep` declared `busy` inside an inner block and used it outside it, so every call died with
`ReferenceError: busy is not defined`. The error was swallowed by the callers, so the automatic
clean-up never ran at all, and neither did the password backfill, the legacy password-field strip or
the new "kept because they have data" notice, all of which sit after that line.

## 2. Deleting a rep left half a record (fixed)

`deleteRep` referenced a variable that did not exist in its scope. It threw *after* the first commit,
so the rep's `users` document and `loginIndex` entry were already gone: he disappeared from the lists,
could not sign in, and his profile, visits, plans, notifications and sign-in account all stayed
behind. The order is now: read everything first, then the sign-in account, then the documents. If
Firebase refuses to remove the sign-in account, nothing is deleted and the message says so.

## 3. No more pretending code

The rep app no longer tries to create a missing profile by itself. The rules require a code that the
manager wrote in `loginIndex`, so that write was always refused and silently swallowed.

## 4. Codes that are still held are never issued again

Both code allocators now read `loginIndex` and `accounts` as well as the employee and manager
records, so a code still held by an orphan account is never handed to a new person.

---

---

# Sernova Track 2.87: the delete confirmation now tells the truth

The delete window said a deleted rep's visits stay in the records. They do not: the delete removes the
rep, his visits, his plans and his notifications, and his sign-in account as well when the app still
knows his password. Both the line in the account panel and the confirmation dialog now say exactly
that. The delete itself is unchanged.

---

# Sernova Track 2.88: Login accounts is gone, and the sweep now finishes the manager duplicates

The Login accounts screen existed to collect the accounts that had piled up before deletes were real.
Deletes are real now and the sweep is automatic, so the screen only confused things: it is removed
completely - the navigation entry, the route and the page file itself.

## The Team button is back, on the row where it belongs

Field Force → Managers rows carry the Team button again: it opens the supervisor team picker for that
manager, saves to the same place as before, and the row shows how many reps report to him. The
"Login accounts" button is gone from that page header, and the subtitle now says the truth: saving a
manager creates his sign-in account automatically, and his team is set from the Team button on his row.

## What stayed, and where

| Function | Where it lives now |
| --- | --- |
| Password known / unknown | The Employees and Managers rows, as before |
| Export logins | Field Force → Employees / Managers → Export logins |
| Delete, reset password, suspend | The rep's account tab and the manager's row |

Nothing else links to the removed screen: the Field Force → Managers button that pointed at it now
points at Managers, and the Settings card that described it is removed.

## Manager duplicates are cleaned up properly

The sweep removes a manager login that has no Field Force record, as before. What is new: if that
login still has reps, their manager is moved to the real account first - the manager with the same
name, or the only manager that has a Field Force record - and the login is deleted after the move. If
the reps cannot be moved, the login is kept and listed instead, so no rep is ever left without a
manager.

---

# Sernova Track 2.89: leave requests save again, and the manager can see them

A rep submitted a leave from the app and nothing was saved: not in his list, not on the manager side.
Two separate defects, both ours.

## 1. The write was refused because of letter case

Every request form writes one document to `employeeRequests`. The rule that guards it compares the
code in the request with the code stored on the rep's record, character for character:

    d.code == u.code

The app stores rep codes lowercased (`r-0001`) and the rep app sends the code as it displays it
(`R-0001`). The comparison therefore failed on every request, and Firestore refused the write. Visits
were never affected because their rule does not compare the code.

Fixed on both sides: the rep app now sends the code exactly as stored, and the rule compares without
case:

    d.code.lower() == u.code.lower()

## 2. The manager's page could never load

The requests screens read a legacy collection first (`settings`) and then `employeeRequests`. The
`settings` rule depends on the document id, so any list query on it is refused, and because the two
reads were joined the refusal took down the whole page before it read `employeeRequests`. That is the
"The requests did not load" banner. The legacy read is now optional: if it fails, the page still
loads the real requests. Supervisors also get the `managerId` filter in the query itself, which the
rules require before they may read their team's requests.

## 3. A failure is now visible to the rep

If the submit is refused, the form shows the error inside the sheet and keeps what was typed. If the
list of his own requests cannot be loaded, the Leaves screen says so instead of showing an empty list.

---

# Sernova Track 2.90: the refused request now says why, and the rule stops checking the name

2.89 fixed the code comparison, and a leave still did not save. Two more things were wrong, and one of
them is why nobody could see the failure.

## 1. A refused write looked like a success

Firestore answers a write from the phone's local queue first: the call returns, the form closes, the
rep sees "Submitted", and the server refuses the document a moment later in the background. The app
never saw the refusal, so it could not show it. Now every submit is confirmed against the server
before the form closes. If the server did not keep the document, the rep gets the reason, the sheet
stays open with what he typed, and the attempted document and the error code are written to the
console.

## 2. The rule no longer compares names

The create rule required `d.employeeName == u.name` as well as the code. Any edit to the employee
record's name, or any difference in spacing, refused the whole request. The name adds no security:
the request is already tied to the rep's own record and login. Removed. The code is still compared,
without case, and the role and active checks stay.

## 3. The app can tell "wrong data" from "old rules"

On a refusal the app checks everything it can read - profile role, profile repId, the rep record's
status, the code, the name - and names the first thing that does not match. If all of that is correct,
it writes one small document to `ruleProbe/{uid}`. That write is only allowed by the rules in this
build. If it succeeds, the published rules are current and the message says so; if it is refused too,
the message says plainly that the Firestore rules published in Firebase are older than this build, and
names the build to publish.

---

# Sernova Track 2.92: the forced password change sticks, and a broken account says so

A rep signed in with the password the manager set, was asked to choose his own, and was sent back to
the same screen every time. He could not get into the rep app at all.

## 1. The rule that blocked the flag needed the profile it was protecting

After the password itself changes, the app writes one small update to the rep's record so the app knows
the default password is gone:

    users/{repId}: { pwDefault: false, pwChangedAt, pwChangedBy: "owner" }

The rule allowed that update only to `isRep()`, and `isRep()` needs a profile document with the role
`rep` and an active record. When any of that is missing, the write is refused, the flag stays true, and
the next sign-in asks for a new password again. Forever.

The owner of an account can now clear that flag on his own record: the rule keys on
`request.auth.uid == id` instead of `isRep()`, and still allows nothing but those three fields, with
`pwDefault` false and `pwChangedBy` "owner". Nobody can use it to write anything else.

## 2. The refusal is no longer silent

The record update used to be wrapped in a catch that threw the error away. Now the rep is told, in the
form, that his password changed but his record could not be updated, with the error code, and he gets a
Continue button so he is not locked out on that phone. The same failure on the manager's own password
screen now shows a message instead of a clean "Password changed".

## 3. An incomplete account is named

If a rep signs in with no role record, or with a role that is not rep, the app says so once on entry:
his account is not set up, the server will refuse everything he saves, and the manager must save his
record again. That is the same root cause that makes requests fail, and until now nothing said it.

---

# Sernova Track 2.93: no forced password change

The default password is printed on the account screen when the account is made, exported to Excel and
handed to the person. Each person changes it from inside the app whenever he wants. The screen that
forced a change on the first sign-in is removed for both apps.

- Reps: signing in with the default password opens the home screen directly. "Change password" stays in
  the rep menu, always available, never required.
- Managers: signing in with the default password opens the dashboard directly. New: Settings → My
  password changes it at any time.
- The account screens and the Excel export still show the default password, and the notes that used to
  say "the app asks them to set their own password at the first sign-in" now say the truth.
- The 2.92 fix that lets an account owner clear the default-password flag on his own record is kept, so
  a password changed from inside the app is still recorded - it is simply no longer on any critical path.



## 2.94: Android hybrid support

The Android app uses the same rep pages and Firestore data as the web. Android takes the location fix and reports its OS mock flag, targeted known package matches, and basic device details. A browser visit does not add those Android-only fields. Visits and rep work requests stay open until the server confirms the write. Firestore rules are unchanged from 2.93.

---

# Sernova Track 2.95: one delete that removes everything

Deleting an employee asked twice: first "delete the record", then a second question about the login
account. He asked why: a delete should delete. Now there is one confirmation that says exactly what
goes, and then it goes.

- Employee: one confirmation naming the employee record, his visits, his plans and his login account.
  The flow removes the login account, the sign-in record, the visits, the plans and the notifications
  in one pass, then the employee record. Doctors he visited stay in the Doctors screen, unassigned.
  No second question about the login.
- Manager: one confirmation naming the manager record, his team and his login account. The login is
  removed first (profile, accounts entry, loginIndex, code mapping, Firebase sign-in), then the Field
  Force record. A manager who is still named by an employee record is still refused, as before.
- If removing the login fails, the record stays: nothing is half-deleted.
- The old two-step helper is deleted, so no other screen can bring the second question back.

## Codes are reused once nothing carries them

He deleted R-0004 and expected the next employee to be offered R-0004 again. The allocators are back to
the smallest free number, for employees, managers and teams.

The guarantee that makes it safe: a number counts as used while any record still carries that code -
employee and manager records, the sign-in accounts, the accounts registry, the code index, and the
submitted requests (leaves, expenses and the rest all store the rep's code). Since a delete now removes
the record, the login, the visits, the plans, the notifications and the requests together, a freed code
only becomes free when nothing is left that could hand an old visit, plan or request to a new person.

---

# Sernova Track 2.96: one Login button per employee row

The key, the shield and the pause button on an employee row looked like three names for one thing. They
are now one button, labelled Login, and one dialog:

- the code and the password the app knows, with Copy,
- Reset password: it generates a new default password, applies it at once so the old one stops working,
  and shows the new one in the same dialog with Copy so it can be handed over. When the account has no
  login yet the button reads Create the login.
- The dialog shows the account state, and nothing else: the stop / activate control is gone from the row
  and from the dialog. Suspending a rep is still possible from his own account tab in the dashboard.

Edit and Delete stay where they were, and the Team button on manager rows is unchanged. The manager's
own Login dialog already worked this way.

