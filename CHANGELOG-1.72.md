# Sernova Track 1.72 — Admin dashboard update (English-only UI + new sidebar)

Source: the project ZIP supplied by the owner. The original ZIP was not modified; this is a copy with the changes below.

## What changed
| File | Change |
|---|---|
| `dash-app.js` | New sidebar for the **manager (admin) role only**: groups that expand inline (Field Force / Customers / Planning / Visits / Marketing), single items (Overview, Expenses, Reports), a divider, then Settings and Permissions. New labels, `Line` instead of `Teams Line`, and a "SOON" tag on items whose page is not built. English-only shell for admin (no language switch, LTR). Group open/close + gold ripple press effect. |
| `dash-page-soon.js` | **New file.** Placeholder page for menu items that are not built yet (Hospitals, Pharmacies, Line, Teams, Leaves, Time off Territory, Expenses, Customer Request, Events, Movement Log). Reads no data. |
| `dash.css` | Sidebar group styles + the new press/open motion (gold ripple, row dip, spring chevron, gold wash, staggered sub-items, icon pulse, active pop + gold bar). Placeholder page styles. |
| `shared-i18n.js` | Added `forceLang()` (applies a language without saving it to the browser) and a few missing English strings. |
| `dash-ui.js` | Filter picker labels are translated when the list is created (they used to stay Arabic). |
| `dash-page-overview.js` | Two dynamic phrases ("x days ago", "all doctors were visited…") follow the active language. |
| `rep-app.js`, `rep-views.js`, `rep.html` | Rep app is English-only: language switch removed, English forced even if the browser has an Arabic preference saved. Nothing else changed. |
| `index.html`, `rep.html`, `rep.webmanifest`, `manager.webmanifest` | English titles/names, LTR. |
| `version.json` | 1.71 → 1.72 |

## What did NOT change
- All page logic, data model, Firestore rules, permissions, and access control.
- The **supervisor** dashboard: same Arabic UI, same old menu, language switch still available.
- The map page is preserved as **Follow-up Map** under Visits.
- Settings and Permissions: same behaviour and same access rules, only their place in the menu follows the new order.

## Not done yet (waiting for instructions)
- The 10 "SOON" pages have no screens.
- Light mode: unchanged (the current light theme). Two alternatives were prepared in a separate preview file and are not applied.
- Exported Excel/printed report headers are still Arabic.
- Push notification texts are still Arabic (shared files).
