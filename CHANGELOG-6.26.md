# 6.26 — visit form cleanup

## Removed from the visit registration form (single and double visit)
- "Products presented" field
- "Samples given" field
- The manager field ("The manager who was with you") is unchanged by instruction.

Saved visits now carry `products: []` and `samples: []`; nothing else in the save payload changed.

## Visit done footer
- "Visit done" is no longer a full-width bar. It is a compact button (min-height 44px, auto width) in its gold colour.
- New "Cancel" button beside it, secondary style, closes the sheet without saving.
- Added a calm shimmer sweep on the Visit done button (4.2s ease-in-out loop), disabled under `prefers-reduced-motion`.

## Build
- `node build.mjs 6.26`, both bundles re-bundled (app-rep.js, app-dash.js), sw.js and version.json bumped.
