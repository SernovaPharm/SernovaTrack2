# 6.215 - Fewer live listeners + safe offline

## Fewer listeners
- The dashboard now keeps one live subscription per query instead of opening a second one wherever the same data is asked for twice. The branding document was subscribed twice on every start; now it is one subscription that feeds both places. Any screen that asks for data another screen already listens to reuses that subscription.
- Every place still gets the same live updates: a new listener receives the newest snapshot the moment it subscribes.
- Nothing waits on anything in the read path, and no data, permission or report figure changes.

## Offline
- The dashboard keeps a copy of its data in the browser so it can open and show the last data without internet. The copy uses a single-tab cache, so two tabs can never fight over it.
- Safety net: if the first live snapshot does not arrive within 8 seconds while online, the app switches itself to the plain in-memory mode and reloads once, then works normally. The switch is remembered, so it does not repeat.
- Escape hatch: open the dashboard with ?nocache=1 and it runs in the plain in-memory mode with no browser copy at all. No new upload needed if anything looks wrong.
- The offline indicator in the app is unchanged.
