# Syrrhēxis Table: screen-size and touch plan

Hand-off plan for a Claude Code session. Repo: `kevinstanzione/Syrrhexis-Ancient-Battles`, folder `table/`.
Scope: layout, scaling and input only. **Do not change rules code** (`movement.js`, `charge.js`, `melee.js`, `shooting.js`, `psych.js`, `cards.js`, `rounds.js`, `ai*.js`), so the AI and `tests.js` stay valid.

Repo conventions to keep: bump the `?v=` cache-busting versions in `table/index.html` for every changed CSS/JS file; add a short status note in `table/README.md`; **commit each step, and push to GitHub when the whole plan is done** (Kevin approved pushing for this work).

---

## 1. What's wrong today (measured 2026-12-07, Quick battle loaded)

The canvas itself is fine: `app.js` `resize()` handles `devicePixelRatio`, and a `ResizeObserver` refits the board. The problems are the frame around it.

| Window (CSS px) | Board area | Problem |
|---|---|---|
| 1920×1080 | 1310×1035 | OK |
| 1440×900 | 830×855 | OK, but side panels take ~40% |
| 1366×768 | 756×723 | Tight |
| 1280×720 (1080p laptop at 150%) | 670×635 | Side panels take half the screen; phase pill `#phase` wraps into a 4-line bubble |
| 1100×700 (half-screen window) | 490×615 | Phase pill and **Debug report** button are pushed off screen and unreachable |
| 2560×1440 | 1950×1395 | Panel text stays 12–14px, looks tiny; board labels drawn at fixed pixel sizes |
| Phone 390×844 | ~0–230 wide | The page needs ≥1232px, so the browser zooms the whole page out |

Causes (in `table/css/table.css` and `table/index.html`):

- `.layout { grid-template-columns: 290px 1fr 320px; }`: fixed side columns.
- `.bar` is a non-wrapping flex row of ~16 controls (`white-space: nowrap` on buttons) needing about 1230px; `body { overflow: hidden }` hides whatever spills over.
- All sizes are in `px`, so there's no single place to scale the UI.
- `.net-panel { top: 52px }` assumes the top bar is one row.
- Board text in `render.js` uses fixed screen sizes (`text(..., px, 9/10/11/16)`, unit labels in `label()`).

Touch gaps (in `app.js`, `moveui.js`):

- Pointer events already work for one finger (tap to select, drag a unit, drag empty board to pan).
- No pinch zoom (only the `wheel` handler) and no two-finger pan. Right/middle-button pan has no touch equivalent.
- Keyboard-only actions:
  - `app.js` keydown: Q/E/R turn while deploying/placing or for a selected unit; Shift for 15°; `[` `]` wall/Fossa length; Delete to unplace; F fit; Ctrl+Z/Y.
  - `app.js` pointerdown: **Alt+drag** moves a single Open Order model.
  - `moveui.js`: **Shift+drag** moves a group of models in an Open Order move. Turn, About Face, Sidestep, Finish, Undo step and Cancel already have buttons in the move panel.
- Hover-only information: `title=` tooltips (weapon ability rule text, `.tags span { cursor: help }`, deck card text), and the reason a disabled **Finish** is greyed out lives only in its `title` (`moveui.js`, around the `data-mv="finish"` button). Touch users can't see it.
- Hint text says "Drag the board to pan, scroll to zoom."

The board is always 48″×48″ (`state.js`), which is square. That helps a phone in portrait.

---

## 2. Plan

Do the steps in order. Each step should be its own commit.

### Step 1: Desktop scaling (the main fix)

1. **Responsive side columns.** Replace the fixed columns with something like
   `grid-template-columns: clamp(240px, 18vw, 340px) 1fr clamp(260px, 20vw, 380px)`.
2. **Collapsible side panels.** A small collapse handle on each side column (and a key, e.g. `[`/`]` are taken, so use `1`/`2` or `\`). A collapsed column shrinks to a thin strip and the board takes the space. Remember the state in `localStorage` (wrapped in try/catch, like other per-browser settings). The board must refit after toggling, unless the camera was touched (`cam.touched`).
3. **Top bar never clips.**
   - Keep primary controls visible: Undo, Redo, Fit, Manual adjust, the phase pill. (Play vs AI moved to New Game and the Menu's settings, v0.11.137.)
   - Move the rest (New, Sample game, Quick battle, Save, Load, Reference, Play online, Debug report) into a "Menu ▾" `<details>` dropdown, like the existing `.refmenu`, when the window is narrower than ~1300px. Above that, show them inline as now.
   - `#phase` gets `white-space: nowrap; text-overflow: ellipsis` with a max-width, so it can't turn into a bubble.
   - Keep the error-count badge visible when Debug report is inside the menu: show the badge on the Menu button.
   - Position `.net-panel` from the bar's real height (CSS variable set from JS, or put it in normal flow under the bar), not `top: 52px`.
4. **UI scale.**
   - Convert `table.css` sizes from `px` to `rem` (font sizes, paddings, radii and the column clamps), with `html { font-size: var(--ui-scale) }`.
   - Add a "Text size" setting (Small / Normal / Large / Auto) in the Menu. Auto: Normal under 2000px wide, Large at 2000px and up. Store in `localStorage`.
   - Pass the same scale factor into `render.js` (via the `view` object) and multiply the fixed text sizes and label widths by it, so board labels grow with the UI.
5. **Smaller desktop windows (900–1150px).** Fold the right column (Unit + Game log) into a drawer that opens over the board's right side. The left column (Battle panel + rosters) stays, because it holds the controls you need every turn.

**Done when:** at 1920×1080, 1440×900, 1366×768, 1280×720 and 1100×700, every top-bar control is reachable, nothing overflows the window, and the board area is at least 55% of the window width with both panels open. At 2560×1440 with Auto, panel text is visibly larger.

### Step 2: Touch input (tablets and touchscreen laptops)

1. **Pinch zoom and two-finger pan** in `app.js`: track active pointers in a `Map` by `pointerId`. With two pointers down, zoom with `R.zoomAt` around the midpoint by the change in distance, and pan by the midpoint's movement. When a second finger lands, cancel any one-finger unit/model drag in progress without committing it. Keep `touch-action: none` on the canvas.
2. **On-board action bar.** A small floating toolbar over the board (bottom centre, above `.hint`), shown when it's useful:
   - Placing a unit, or a deploy-phase selected unit: ⟲ 45°, ⟳ 45°, Fine (toggles 15°/5° steps, replacing Shift), About Face (180°, replacing R), Remove (replacing Delete).
   - Placing a wall/Fossa: Length − / + (replacing `[` `]`).
   - Selected Open Order unit outside a move: "Single model" toggle (replaces Alt+drag).
   - During an Open Order move in `moveui.js`: "Move group" toggle (replaces Shift+drag).
   - Each button calls the same function the key does (`turnSelected`, `changeLength`, `SYR_MOVEUI.key`-equivalent helpers). Don't duplicate logic.
   - Show it on all devices (it helps mouse users too), but it can be hidden with a Menu toggle on desktop.
3. **No hover-only information.**
   - Disabled Finish: show the `sim.errors` text as a visible line in the move panel (e.g. a `.pending` box), keeping the `title` too.
   - Tags, weapon abilities and deck cards with `title=`: tapping toggles a small popover with the same text. Do it once with a delegated handler for any `[title]` element inside `#info`, `#setup` and `#players` on coarse pointers. It should be generic, not per element.
4. **Bigger touch targets.** Under `@media (pointer: coarse)`: buttons at least 40px tall, `button.small` at least 34px, more spacing in `.choice` rows and roster rows.
5. **Hit tolerance.** In `hitTest`, when the last pointer was touch (`e.pointerType === "touch"`), accept a hit within ~10 screen px (`10 / cam.zoom` inches) of a model or tray if nothing is directly under the finger.
6. **Hint text by input:** "Pinch to zoom, drag to pan" on touch.

**Done when:** on an iPad-sized viewport with touch emulation, a full Quick battle round (place, move, turn, charge, melee, morale) can be played without a keyboard or mouse.

### Step 3: Tablet layout (about 700–1150px wide, touch)

- The board fills the area under the top bar.
- The Battle panel (`#setup`) is a left drawer pinned open by default and collapsible to a strip.
- Rosters (`#players`), Unit info (`#info`) and the Game log open as drawers or tabs over the board. They're closed by default, open Unit info automatically when a unit is selected, and close with a tap on the board.
- Drawers overlay the board rather than shrinking it, so the board doesn't refit every time one opens.
- The pass-the-device `#screen` and the `dialog` already use viewport units. Just check they fit.

### Step 4: Phone (trial; mark it experimental in the README)

- **Portrait:** the top bar shrinks to title, phase pill and Menu. The square board takes the top of the screen (full width). Below it is a sheet with tabs: Battle | Unit | Rosters | Log. The Battle tab is the default and switches automatically when the table needs a choice.
- **Landscape:** board on the left (full height), the same tabbed sheet on the right.
- Uses the Step 2 action bar and gestures.
- Intended uses: playing vs AI, watching AI vs AI, joining an online game (`net.js` guest) from a phone, and pass-the-device hot seat. Precise Open Order model dragging will stay fiddly. That's accepted.

**Done when:** at 390×844 and 844×390, the page has no horizontal overflow, nothing is zoomed out, and a Quick battle vs AI can be played through round 1.

---

## 3. Layout check script

Add `tools/layout-check.py` (Playwright, Chromium; open `table/index.html` over `file://` or a local server):

- Viewports: 1920×1080, 1440×900, 1366×768, 1280×720, 1100×700, 2560×1440, iPad 1180×820 (touch), phone 390×844 and 844×390 (touch, `is_mobile`).
- For each viewport: load, click **Quick battle**, then:
  - fail if `document.documentElement.scrollWidth > innerWidth`;
  - fail if any top-bar control is outside the viewport;
  - report the `#board` size and fail below a minimum per class (desktop ≥55% of width with panels open; phone board ≥ 90% of width);
  - save a screenshot to a git-ignored folder.
- Mention it in `MAINTAINING.md` and run it after each step above.

---

## 4. Out of scope

- Any rules or AI change.
- A native app or PWA install.
- Redrawing units or terrain art.
