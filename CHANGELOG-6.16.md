# 6.16

## History: status counters follow the selected tab
- All / Approved / Pending / Rejected were counted over every request type at once. They now count only the requests of the open tab, inside the chosen date range (Today / Week / Month / All).
- The count line under the buttons ("1 car expenses") always equals the highlighted status counter.
- Checked on all six tabs: Leaves, Time off, Expenses, Car expenses, Customer requests, Events.

## Change password: no more "server refused to update your record (unknown)"
- Cause: the app tried to clear the "default password" flag without knowing which record to update (the record id was empty in memory), so no write was ever sent and the message printed "(unknown)".
- The record id is now resolved from the session, the record, the profile, then the account id.
- The flag write retries once, then falls back to the account document, and if it still fails it is retried silently on every app open. The rep never sees a warning and can always sign in.
