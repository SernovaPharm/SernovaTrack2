# 2.71

- **Add manager** (Field Force → Managers) no longer shows any window or message. The record saves immediately and the login account is prepared in the background. Nothing blocking, nothing alarming, no credentials pop-up.
- If the code already has a Firebase login, the app now signs in through the same REST path with the password it just generated and **reuses that account** (its uid is attached to the record) instead of stopping with "This code already has a login account".
- If that sign-in fails, the record is still saved and nothing appears on screen. An old password cannot be changed from the browser, so that login keeps its old password.
- New: a small **key** button on each manager row opens the login details (code, login email, and the password behind **Show**). It only opens when pressed, never on its own. The password is stored on the manager record, which only the general manager can read.
- Employees (rep accounts), the Manager accounts page, styling and layout are unchanged. No Firestore rules change is needed for this version.
