# Syrrhēxis Table

A top-down digital table for playing Syrrhēxis: Ancient Battles. Like the list builder, it is plain HTML, CSS and JavaScript: no server, no build step. Open `table/index.html`, or `/table/` on the GitHub Pages site.

It reads the builder's own files (`../data/armies.js`, `../js/rules.js`, `../js/calc.js`), so profiles, points, armor, Health, Unit Strength and Army Morale always match the builder.

## Status: Milestone 0 (foundation)

- 4' × 4' board with 12" deployment zones, a 1" and 6" grid, and edge rulers. Pan by dragging, zoom with the wheel, **F** to fit.
- Import a list saved in the list builder on the same browser, or paste a list's JSON. **Sample game** loads two example armies.
- Exact-size trays (rank × file × base size) and square or rectangular bases for Open Order models, drawn with their front edge marked.
- Light units can switch from Closed to Open Order; the models start where they stood in the tray.
- Free placement and moves for setup: click a unit in the roster to place it, drag to move, **Q** / **E** turn 45°, **R** about-face, **Delete** takes it off the table, **Alt**-drag moves one Open Order model. Overlaps and moves off the board are refused, and placing outside the deployment zone gives a warning.
- Undo / redo (Ctrl+Z, Ctrl+Y), autosave and resume, Save and Load files, and a Debug report.

Movement here is not rule-limited yet. Move allowances, turn costs and the other movement rules come in Milestone 2.

## Files

| File | What it is |
|---|---|
| `index.html`, `css/table.css` | The page |
| `js/geom.js` | Geometry in inches: rectangles, overlap (SAT), distances, rotation |
| `js/rng.js` | Seeded dice (the seed and draw count live in the game state) |
| `js/units.js` | Builds table units from a builder list, using `NHB.summarize` |
| `js/state.js` | Game state, event reducer, undo/redo, save files, debug report |
| `js/render.js` | Canvas drawing and camera |
| `js/app.js` | The interface |
| `js/samples.js` | Two example lists |

## Game state and events

A game is **an initial state plus an ordered list of events**. The current state is always the initial state with every event replayed on top of it. Undo drops the last event and replays. A save file is `{ initial, events }`. Online play later means sending the same events between players.

- Coordinates are in **inches** from the board's top-left corner (x right, y down). Facing is in degrees clockwise from "up": Player 1 deploys on the bottom edge facing 0°, Player 2 on the top edge facing 180°.
- A Closed Order unit stores its tray centre (`x`, `y`) and `facing`. An Open Order unit stores a pose for each model in `models[]`.
- Each unit keeps a snapshot of its stats when it was imported (`stats`), plus `damage` and `tokens`.
- Each event records `seq`, `type`, `payload`, the time, the round and phase, and `h`, a hash of the state after the event. Loading a save replays every event and checks those hashes, so if a rules change or a bug makes a replay come out differently, the report names the first event that diverged.
- Anything random or built from live data (dice, army building) is worked out *before* the event is sent and carried in its payload. That keeps replays exact even after the army data changes.

Current event types: `player/setArmy`, `player/rename`, `unit/place`, `unit/setPose`, `model/setPose`, `unit/unplace`, `unit/setOrder`, `game/note`.

## Debugging

**Debug report** (or Ctrl+Shift+D) downloads one JSON file containing:

- versions (table, schema, army data), the browser, window size and URL
- the full game: initial state, every event, the redo stack and the current state
- every error caught, with stack trace, where it happened, the last event number and the state hash; refused events include their payload
- breadcrumbs: the last 300 clicks and key presses, separate from game events
- UI state: selection, camera and canvas size

You can open a debug report with **Load** to rebuild that exact game. In the browser console, `SYR_TABLE.store` is the live store and `SYR_TABLE.cam` is the camera.
