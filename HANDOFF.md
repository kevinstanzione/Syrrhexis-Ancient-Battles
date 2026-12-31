# Handoff: AI vs AI balance testing (2026-12-05)

This is for a fresh Claude session picking up where the last one stopped. It was last updated on 2026-12-05 after round robin 8. **Start with "Latest state" just below**: the sections further down are older notes, kept for context.

## Update 2026-12-28 (new AI)
- **AI v0.11.121:** units make way for each other, fighters plan their route to an enemy, mounted units fight instead of shooting, and Scouts and Ambushers keep clear and shoot. It beat the old AI in 59% (±4) of 182 games. See the thirteenth playtest in `table/AI-MODE.md`.
- **Fixes v0.11.123 (found by AI vs AI; not played by hand yet):** a Charge that stops at a wall re-plans its Bumps, so it no longer ends on top of the friend it Bumped; a unit that doesn't move is never refused for overlapping another unit or for a corner past the board edge; the Tepoztōpīlli gets its -1 Strength against Armor 3 or Greater; Sunder "against units with a Shield" (Ḫpš) only counts against Shields.
- Known: a Flee move or a Pile In can still leave a corner up to 0.4″ past the edge.
- **AI v0.11.124:** units judge enemies by how well their weapons suit the enemy's armor, and pick their melee weapon and target. It won 392 of 728 games (54% ±2) against v0.11.121. See the fourteenth playtest in `table/AI-MODE.md`.
- **New look v0.11.126 (display only):** the table matches the list builder, with new unit symbols, army colors and a Colorblind mode in the Menu. See the top of the Status section in `table/README.md`.
- **Terrain v0.11.127:** the Major Terrain may go down the center again (#90), and the AI picks its type and location to suit both armies. See the fifteenth playtest in `table/AI-MODE.md`.
- **Points scale, builder 0.57.0 and table v0.11.128 (2026-12-31):** today's 2000 points is what 1500 used to be, and 2v2 is 1650 (was 1250). Point values and "1500-point" results in the notes below and in `tools/balance/` are on the old scale. The sample lists have one version each, without the `-1500` ids.
- 208 scenarios pass.

## Update 2026-12-10 (list builder session)
- Builder 0.53.0 adds the Qin **Nga Tsut**, a Mixed Unit whose two weapon halves alternate by rank (`mixedLayout: "alternate"`, weaponModels kinds `odd`/`even`).
- Table v0.11.101: `rankPartners` in melee.js makes a rank-based Mixed Unit's other part strike alongside the chosen weapon. That changes nothing for the existing front/rest units, whose second part shoots (Ṣāb Qašti, Sparabārā) or has no weapon (Eren's front rank).
- Table v0.11.103 (ruling #97): count-based Mixed Units (Aztec units, Đông Sơn Axemen) track each model's weapons in `m.kit` (units.js `assignKits`; `stats.kitWeapons` lists every weapon in some kit, and the rest are carried by everyone). Default order: most attacks (short weapons in front, Reach behind, then longest first). `unit/arrange` reorders the models while the unit is unplaced, in Reserve or pending in deployment (or with Manual adjust); the unit panel shows the ranks and swaps two models on click. melee.js `kitStrikes`: each model strikes with the chosen weapon if it carries it, else its own longest melee weapon, else a sidearm; Collision counts ranks with no model attacking. shooting.js `modelsWith` counts carriers (Throwing: first 2 ranks). Half Strength in Closed Order: a partly removed rank with mixed kits opens the halfPick window (`ctx.closed`, `choices`, `forced`, `defaultRm`); the AI passes (the table's choice: the rightmost). Games saved before this have no kits and use the older paths (`countAlloc`, weaponModels kinds).
- Table v0.11.104: a per-model option with `with` (builder 0.54.0, the Aztec Atlatls) only goes to models whose kit holds that weapon.
- 181 scenarios pass. `?v=` is `0.11.104`; the table loads armies.js, rules.js and calc.js with `?v=0.54.0`, table.css with `?v=0.5.4`.

## Latest state (2026-12-05, after round robin 8)
- **Since round robin 6:**
  - builder 0.52.5 points (`3423f00`) and the Army Book rebuilt (`aa1ce15`);
  - rulings #94 and #95 (v0.11.96, `ba51484`) and #96 (v0.11.97, `221e9c6`), all built; #85 and #86 ticked;
  - AI v0.11.98 (`bf3dd74`): mounted Scouts wait in Reserve (unless a card gave them Scout); Ambushers wait until round 4 or the first melee; the AI takes the Straight Road's extra 2"; its charge reach counts Move bonuses (`SYR_CHARGE.chargeMove`).
- **Round robin 7** (`tools/balance/bal7-1500.json`, write-up `tools/balance/report-bal7-1500.md`, start there):
  - mounted Scouts in Reserve lose far less (23–38% removed instead of 77–92%);
  - the Ambusher wait changed nothing (71% removed);
  - Styw dropped to break-even at 11 points;
  - Mauryan (81%) and Alexander (23%) are the only armies consistently out of line over three runs.
- **Tests:** 174 scenarios, all pass at v0.11.98. `?v=` is `0.11.98`.
- **Run notes:** the Browser pane allows eight tabs, so round robin 7 ran as `PARTS = 8` (keys `bal7-1500-0` to `-7`), about 40 minutes with the front tab rotated. `stats.py` needs `python -I -X utf8` (`-I` ignores `PYTHONIOENCODING`).
- **With Kevin:**
  - pricing, and Mauryan and Alexander;
  - the rulebook, builder and Army Book text for #87–#96 (RULINGS.md section 4);
  - a points recheck for the Mugerri Šarri Retinue, Centeni and the Kāmboja units;
  - (decided 2026-12-10: the Reserve shooting reading #99, Charge arc ties #98, #90 confirmed; Warmachine Bump/Push #100.)
- **AI v0.11.99 (after round robin 7):** probe games found Ambushers Charging enemy flanks and rears at any odds and losing; a flank or rear Charge now needs 0.9 odds (every unit), Ambush placement only values flanks it could win, and backing off aims a full move away. See the twelfth playtest in `table/AI-MODE.md`.
- **Round robin 8** (v0.11.99; `tools/balance/bal8-1500.json`, write-up `tools/balance/report-bal8-1500.md`): Ambushers removed 71% → 57% and cause 31.2 per 100 points instead of 18.0; 19% fewer Charges overall; Mauryan 69%, Alexander 38%; Kush (27%) and Sumer (31%) fell.
- **AI v0.11.100:** an Open Order unit out of 1" Cohesion no longer tries to Hold (round robin 8's 8 refused moves). 177 scenarios pass; `?v=` is `0.11.100`.
- **Next AI candidates:**
  - foot Scouts (Takabārā, −10.7 a game, 77% removed): probe them the same way;
  - two seeds per pairing.

## Earlier state (2026-12-03, after round robin 6)
- **Commits since round robin 3:**
  - `fc26416`, `b17393d`, `234550a`, `2729ac3` (v0.11.92): rulings #87 (Closed Order sidestep), #88 (one 25% limit for Reserve, Scout and Ambush), #89 (side-edge Reserve arrival), #90 (Major Terrain left or right; the centre behind `window.SYR_VARIANT = { allowCentre: true }`), and the `noHoldShootBonus` variant. AI Reserves.
  - `ea132c6`: round robin 4 at 1500, baseline and the two variants (`tools/balance/bal4-1500-*.json`).
  - `8504026` (v0.11.93): Scouts and Ambushers go for flanks and rears (Kevin's playtests: Major Terrain, a Marsh included, is no barrier to foot Scouts and Ambushers, and flanks come through the terrain because the battle line spans the board). A Closed Order enemy can't Charge a unit off its side or behind it (`chargeThreat`). Foot Ambushers always Ambush. Flank-sensitive line units (`flankSens`: Phalanx, Reach, slow, Unwieldy) deploy in the middle, the least sensitive at the Major Terrain's end.
  - `b774741`: round robin 5 (`bal5-1500.json`), the ninth playtest in `table/AI-MODE.md`.
  - `1872b65` (v0.11.94): rulings #91 (units deploy facing any direction), #92 (Closed Order Reserve arrival on its own edge: rear on the edge, facing in) and #93 (Open Order Reserve arrival: one group in base contact, a model touching the edge, every model within 2"; `SYR_ROUNDS.arrivalBlock` lays it out).
  - `00ca3fd` (v0.11.95): shooting danger in the Scout and Ambush spot score; Closed Order shooters' firing arc in `shotDanger`.
  - The next commit: round robin 6 (`bal6-1500.json`), the tenth playtest, and **`tools/balance/report-bal4-6-1500.md`, the stats write-up for round robins 4 to 6** (start there). `tools/balance/stats.py` makes the tables without numpy (`report.py` needs numpy, which isn't installed on this machine).
- **Points changed (Kevin approved, 2026-12-03):** builder 0.52.5 (`3423f00`) reprices ten units where the round robins and the points model agree (CHANGELOG.md). The Army Book PDF is rebuilt with them (125 pages, as before). Kevin's Windows machine has no node or Pillow, so it was built through a wrapper: data and rules JSON taken from the browser, text widths measured with canvas from tools/fonts, illustrations reused from the previous PDF, and the WeasyPrint 70 Windows build. A normal `python3 tools/army-book/build.py` still needs node, Pillow and weasyprint.
- **Tests:** 165 scenarios, all pass at v0.11.95. `?v=` is now `0.11.95`.
- **Round robins 4 to 6 at 1500 (182 games each):**

  | | RR4 (v0.11.92) | RR5 (v0.11.93) | RR6 (v0.11.95) |
  |---|---|---|---|
  | Refused moves / table errors | 6 / 0 | 3 / 0 | 5 / 0 |
  | Player 1 wins | 87 | 110 | 92 |
  | Units that never shot or fought | 19% | 19% | 19% |
  | Army Morale lost per side | 57% | 54% | 55% |
  | Ambush: units / removed / caused per 100 pts | 26 / 69% / 15.9 | 282 / 76% / 17.5 | 282 / 70% / 18.4 |
  | Scout: removed / caused per 100 pts | 71% / 9.6 | 62% / 12.8 | 66% / 12.6 |
  | Phalanx units: removed / caused per 100 pts | 12% / 7.1 | 12% / 4.9 | 10% / 4.7 |
- **Army win rates swing 15–30 points between runs** with one seed per pairing (Barbarians 31% then 62%, Alexander 44% then 19%). Don't read an army's strength from one run.
- **Best units are still shooters** (Narkabāti, Sparabārā, Styw, Dhanvin, Giš.Ban, Sagittāriī). The worst include mounted Scouts (Pródromoi, Explōrātōrēs, Hippeîs), Persia's Takabārā Scouts, and line infantry such as Nfrw, Hypaspistaí, Śreṇībala and Nam.Ra.
- **How a run is done:** nine tabs of `http://localhost:8765/table/index.html?v=...`, each with `window.PART = 0..8; window.PARTS = 9; window.PTS = 1500; window.KEY = "bal6-1500"`, then `fetch('/tools/balance/runner.js').then(r => r.text()).then(t => (0, eval)(t))`. About 80 minutes with the Browser pane hidden. Collect with `window.COLLECT = [...keys]` and `collect.js`. To save the JSON into the repo, a small local receiver (a Python `http.server` on 127.0.0.1 that writes one allowed file name into `tools/balance/`) takes a `fetch` POST from the tab; stop it afterwards.
- **With Kevin:**
  - pricing: no points are changed without him;
  - the reading that units arriving from Reserve may shoot in their normal activation that round (RULINGS section 2, "Kevin to confirm");
  - the Charge arc-tie reading;
  - #90 was changed on 2026-12-29: left, center or right.
- **Next AI candidates:** Ambushers that strike and get clear, or wait until the enemy is engaged; mounted Scouts (decline Scout, or a safer spot, as for mounted Ambushers); two seeds per pairing to cut the noise; Phalanx units that now meet the enemy later; the Major Terrain choice is random (it could score type and side with `terrainCost`).

## Earlier state (2026-12-03, after round robin 3)
- **Commits since the notes below:**
  - `a52f59a`: AI deployment, order tokens and movement reworked (table v0.11.90). This is the sixth playtest in `table/AI-MODE.md`, with old and new AI at 2000 and the new AI at 1500.
  - `1e31d1b`: `terrainCost` in `table/js/aiplay.js` (v0.11.91). Difficult ground costs each unit what it really loses there: Sand only the Charge and Hold bonuses; a Stony Plain, Woodland or Marsh adds the Move-Value cap and the unit's negated abilities; Chariots, Elephants and war engines pay more; Surefooted units pay nothing. Deployment uses the same cost, with a 0.25 limit. There are two new tests.
  - `20f1cbd`: the seventh playtest in AI-MODE.md (Major Terrain use, old against new, 320 games). Sand is now used: units on it at the start went from 6% to 30%, and units that never fought from 25% to 18%. Stony Plain, Marsh and Woodland barely change. The runner is `tools/balance/terrain.js`.
  - `3a2a721`: round robin 3, run with `tools/balance/runner.js` (v3) and collected by `tools/balance/collect.js`. The results are `tools/balance/bal3-2000.json` and `tools/balance/bal3-1500.json`, 182 games each. `tools/balance/report.py` reads them.
- **Round robin 3 headlines:**

  | | 2000 points | 1500 points |
  |---|---|---|
  | Crashes / table errors | 0 / 0 | 0 / 0 |
  | Refused moves (the AI chose again) | 6 | 10 |
  | Player 1 wins | 90 | 95 |
  | Games ended before round 6 | 0 | 2 |
  | Units that never shot or fought in melee | 25% | 20% |
  | Morale lost per side | 53% | 55% |
- **With Kevin:**
  - the analysis of bal3 and any pricing proposals: points are not to be changed without him;
  - the game size;
  - whether a plain Closed Order line unit should accept a Stony Plain or Woodland at deployment (it costs 0.3, above the 0.25 limit).
- **Next AI candidates:**
  - Retinues held back until round 3;
  - second-line Warriors that never reach a fight;
  - the refused Holds (seeds 1120 and 1140 in round robin 1).

## The project in one paragraph
`table/` is a browser "smart table" for Syrrhēxis (plain HTML/JS, event-sourced: `SYR_STATE.apply`, `store.dispatch`). It automates the full rules. There is an AI that plays whole games headless, `SYR_AIPLAY.playGame(seed, { lists: [A, B] })`, with `SYR_AIPLAY.matchup(a, b, 2000)` building two 2000-point lists of matching cost. Plans and every past playtest live in `table/AI-MODE.md`. Table readings of the rules live in `table/RULINGS.md`, and the to-do list is `TODO.md`. Tests: open `http://localhost:8765/table/tests.html` (the preview server is in `.claude/launch.json`). It runs 152 scenarios, and all 152 passed at commit `1e31d1b`.

## Working rules the user has set
- **Pull first:** `git stash -q && git pull -q --rebase; git stash pop -q`, then check for conflict markers. Another session edits the rulebook and RULINGS.md.
- **Never edit the rulebook** (`rulebook/`). Rule gaps go to the user as a question, with options and a recommendation. Read their rulings literally.
- **Commit and push only tested work.** The user gave standing approval to push what's needed. Commit as `git -c user.name=Claude -c user.email=noreply@anthropic.com commit` and end the message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Debug files** the user sends (`syrrhexis-debug-*.json`) may be copied to `table/zz-debug.json` to replay. Never commit that file, and delete it after use.
- **Cache-busting:** after JS changes, bump `?v=` (now `0.11.95`) in `table/index.html` and `table/tests.html`.
- **Browser limits:** one AI game takes about 60 s, and a JS tool call times out at about 30–60 s. Run games in a loop scheduled with `MessageChannel`, saving to `localStorage` (hidden tabs freeze `setTimeout`), then read the results from another tab.

## Done and pushed
- `23e7633`:
  - rulings #85 (Army Musician skips flanked units, and units charged by a bigger enemy) and #86 (a Closed Order unit engaged on a flank or rear loses Reach);
  - Special Moves end the Movement Step;
  - numbered names for repeated units ("Sparabara 1/2"), and split units lettered ("Raθā-Dāça 1a, 1b");
  - single Open Order models can be selected and turned with Q/E;
  - Charge arc ties only offer sides that a base corner touches.
- `8b9c203`: the fifth playtest (first round robin) is written up in `table/AI-MODE.md`.
- The next commit (after `8b9c203`), table v0.11.90: the AI's deployment, order tokens and movement are reworked, and the results are the sixth playtest in `table/AI-MODE.md`. That section holds the old and new AI at 2000 against the new AI at 1500. **It supersedes the "recommended order" below.** The deployment is fixed and the 1500 comparison has been run. The game-size question is now with Kevin.
  - Next AI candidates: Retinues held back until round 3, and second-line Warriors that never reach a fight.
- A Commander once-per-round limit was built and then fully removed: the user said to match the rulebook.

## Waiting on the user
- Nothing from RULINGS.md: on 2026-12-10 Kevin decided the Charge arc ties (#98), Reserve shooting (#99) and Warmachine Bump/Push (#100), and confirmed #90 (left or right only; changed 2026-12-29 to left, center or right).

## Balance findings so far

### Round robin 1: 182 games, 14 armies × both seats, 2000 points
The full table is in AI-MODE.md, under "Fifth AI vs AI playtest".

| Group | Armies |
|---|---|
| Clearly strong | Neo-Assyrian Empire 20-6 (77%), Imperial Rome 19-7 (73%) |
| Clearly weak | Sumerian City-States 4-22 (15%), Dynastic Egypt 7-19 (27%) |
| Within noise | the other 10 (42–65%) |

- **Seats:** Player 1 won 84 and Player 2 won 98, which is within chance.
- **Every game went the full 6 rounds** and was decided on Morale %. No Break or Rout in any game, and 32 games were decided by less than 5%. Either the AI is too passive to finish fights, or 6 rounds is short. This is unresolved and worth raising with the user.
- **Two refused moves**, both Open Order Holds the table rejected. The AI recovered both times, and they haven't been investigated:
  - Greek Sphendonêtai ending on the Phocian Wall (Greece v Hittites, seed 1120);
  - Pḏtyw breaking 1″ Cohesion (Hittites v Kush, seed 1140).

### What the lists look like
`SYR_AIPLAY.armyList` takes each unit in its base loadout (minimum size, no upgrades):
- one big core Warrior unit (about 45% of the points or less);
- then a cycle of line, shooter, screen and mounted units, at most 2 of each.

So the results measure base profiles against cost, as played by this AI.

| Army | Notable units |
|---|---|
| Rome (strong) | Armour 4 on nearly every unit, Training 7–8, fewer and costlier units (724 Morale) |
| Assyria (strong) | Armour 2–3, Training 6–8, chariots at Armour 3 |
| Sumer (weak) | 15 units: lots of Armour 0, Training 4–5; 336 points of Training 4 chariots (Gigir-tur); 4 Skirmishing Warrior units |
| Egypt (weak) | mostly Armour 0–1; 525 points in 3 chariots (Snnyw, Pr-ꜥꜣ Retinue) |

The early guess is that cheap, unarmoured, low-Training troops are overpriced, or else the AI uses them badly (chariots and skirmishers especially). The per-unit data below should settle which.

### Round robin 2, with per-unit stats: in progress when this was written
- **Where it runs:** two background tabs of the in-app browser at `http://localhost:8765/table/index.html`, each running half the games:
  - results go to `localStorage` keys `bal2-0` and `bal2-1`;
  - 91 games each, about 1 minute per game, started about 2026-12-03 03:00;
  - 6 were done at the time of writing.
- **A fresh sample, not a replay.** The first round robin began before commit `23e7633`, so only 1 of the first 6 games played out the same. Pool both runs for win rates (364 games); only run 2 has unit stats.
- **Reading it:** from any tab on that origin, `localStorage.getItem('bal2-0')`. If a new session's browser doesn't see that storage, rerun it with the script below.
- **One record per game:** `{a, b, seed, winner, m1, m2, refused, errors, units: [...]}`.
- **Per unit:**
  - `army`, `name` (numbering stripped), `type`;
  - `split` (a piece of a split unit: its `pts` and `contrib` are 0, so the parent's cost isn't counted twice);
  - `pts`, `contrib` (its Army Morale value), `hp`;
  - `dealt` (Damage it dealt);
  - `caused` (enemy Army Morale it caused: Suppression plus Morale from its shots, plus its share by damage of Morale a unit lost in a melee it struck in);
  - `taken`, `mlost` (Army Morale it lost);
  - `removed`, `never` (never deployed or arrived);
  - `shot` (volleys fired), `melee` (1 if it fought).

**Interim read at 95 of 182 games (2026-12-03):**
- **The browser pane and server got closed partway through.** The saved games survived in localStorage. The server was restarted with preview_start `table`, and the runners were resumed by fetching this file's script block (`fetch('/HANDOFF.md')`, split out the js block, `(0,eval)`). Do the same if it happens again.
- **Over a third of units never fight.** About 40% of units (by count) never shot or fought in the whole game. That's why no game ends in a Break: main battle lines often never meet. This looks like the biggest AI issue.
- **Skirmishers decide games.** Skirmishing Warriors cause about 2× the average enemy Morale per point, and some 5–8×: Qin Dzen Pong, Greek Sphendonêtai, Aztec Yāōminqueh, Sumerian Lú-daluš, Kush Pḏtyw. Nearly all of it is Suppression from shooting every round while the lines stand off. So it's likely the AI's passivity inflating Suppression, rather than skirmishers simply being underpriced. Still worth asking Kevin whether Suppression is meant to be this strong.
- **Bottom performers:**
  - expensive units that sit idle: Greek Hieròs Lóchos 0.04× (idle 8 of 9), Toxótai, Qin Kwat Trang, Barbarian Marhōz (idle 40 of 50) and Eporedoi, Assyrian Mugerri Šarri Retinue, Mauryan Hastin;
  - units that die without doing much: Aztec Yāōmotlatqueh, Greek Hippeîs, Kush Mḏꜣyw, Rome Explōrātōrēs.
- **Sumer:** the core infantry and chariots mostly never fight:
  - Guruš idle 9 of 14, Šub-lugal 6 of 8, Lú-ĝešpan 7 of 8, Gigir-tur 12 of 14;
  - only the Lú-daluš skirmishers do well.
- **Egypt:** loses Morale fast where it does fight:
  - Nꜥrn lost 153% of its own Morale value, and Pḥrrw lost 93%;
  - the army loses 46% of its contribution, against 24–25% for Rome and Assyria.
- **Takeaway so far:** the per-army win rates probably say more about which lists happen to have good skirmishers and units the AI engages with than about points. Fixing engagement (lines that advance and fight) should come before any pricing conclusions, then rerun.

**Kevin's two suspicions (2026-12-03): AI deployment and movement, and 2000 points too big for 1v1.** Measured so far:
- **Board:** 48″ × 48″, 12″ deployment zones, so the armies start 24″ apart (`state.js` `board`).
- **Army width.** "Frontage" means the total width of every unit side by side (Closed Order tray width; Open Order models plus 0.5″ gaps); auto-built lists, all 14 armies:

  | Points | Units | Avg frontage | Range |
  |---|---|---|---|
  | 2000 | 12.3 | 61″ | 38–99″ |
  | 1500 | 9.6 | 47″ | 30–92″ |
  | 1250 | 7.9 | 39″ | 23–59″ |
  | 1000 | 5.9 | 30″ | 16–51″ |

  At 2000 the average army is wider than the board, so about a fifth of it must stand in a second line. At 1500 it's about one full line.
- **Units starting behind a friend** (another friendly unit directly in front, overlapping in width; 4 pairings, seed 5): 41% at 2000, but still 33% at 1500. So the AI stacks units even when there's room. Some of this is on purpose (shooters 7″ back, line units behind their skirmisher screen).
- **Why it stacks:** in `deployPose` (aiplay.js), line units start at the centre and step out only 3″ per unit already placed, alternating sides. Mounted units go to ±38% of the width, near the side edges. Rows are tried front to back before going wider. So lines bunch in the middle and later units go behind.
- **Recommended order:**
  1. Fix AI deployment so the main line spreads across the width (shooters and screens in front or in gaps, not behind the line). Make sure movement routes units around friends that block them.
  2. Rerun at both 2000 and 1500, and compare: share of units that never fight, games ending in Break or Rout, Suppression's share of Morale lost, and the spread of win rates.
  3. Only then judge the game size.

  Game size is set in the rulebook and the list builder (`js/app.js`). Kevin ruled on 2026-12-29: 1500 is the standard for 1v1 on a 4x4 (it was 2000), 2v2 stays at 1250 each. The table's sample lists have 1500-point versions (`lists1500` in `table/js/samples.js`, v0.11.125), and the rulebook PDF needs rebuilding (WeasyPrint is not installed on Kevin's PC).

**Suggested analysis:**
1. Group by `army + name` over all games and sum each column.
2. Score each unit by `caused / pts` (the main measure), against `mlost / contrib` (how much of its own Morale it gives away) and `removed` rate.
3. Compare each unit to the average for its type, and overall. The over- and under-performers at their price are the answer to "which units over- and under-perform".
4. For Sumer and Egypt, list where their Morale went: which units have high `mlost`, and which have low `caused` or never fight (`melee` 0 and `shot` 0).
5. Before concluding a unit is mispriced, check whether the AI misuses it: look at `never`, a unit that never fights, or chariots and skirmishers dying without dealing damage. Fixes to the AI go in `table/js/aiplay.js` (profiles, `danger`, Charge scoring). Pricing questions go to the user; they own the points.
6. Write the results up as a sixth playtest in `table/AI-MODE.md`, add a line to TODO.md, and push.

### Runner script (paste into a table tab; set `window.PART = 0` or `1` first)
```js
(() => {
  const ids = NHB_DATA.armies.map(a => a.id).sort();
  const jobs = [];
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b, k) => {
    const seed = 1000 + i * 20 + k;
    jobs.push([a, b, seed]); jobs.push([b, a, seed]);
  }));
  const key = "bal2-" + window.PART;
  const done = JSON.parse(localStorage.getItem(key) || "[]");
  const mine = jobs.filter((j, i) => i % 2 === window.PART);
  const later = f => { const c = new MessageChannel(); c.port1.onmessage = () => f(); c.port2.postMessage(0); };
  const unitStats = (s, a, b) => {
    const dealt = {}, caused = {}, shots = {}, melees = {};
    const add = (id, d) => { dealt[id] = (dealt[id] || 0) + (d || 0); };
    const cause = (id, m) => { caused[id] = (caused[id] || 0) + (m || 0); };
    (s.combatLog || []).forEach(e => {
      if (e.kind === "melee") {
        (e.strikes || []).forEach(st => { add(st.unit, st.damage); melees[st.unit] = 1; });
        (e.results || []).forEach(r => {
          if (!r.moraleLost || r.selfDestroyed) return;
          const on = (e.strikes || []).filter(st => st.target === r.unit && st.damage > 0), tot = on.reduce((a, st) => a + st.damage, 0);
          on.forEach(st => cause(st.unit, r.moraleLost * st.damage / tot));
        });
      }
      else if (e.kind === "trample") { add(e.unit, e.damage); melees[e.unit] = 1; }
      else if (e.shooter && !e.failed && !e.feature) {
        add(e.shooter, e.damage); shots[e.shooter] = (shots[e.shooter] || 0) + 1;
        cause(e.shooter, (e.suppression || 0) + (e.whistling || 0) + ((e.result && e.result.moraleLost) || 0));
      }
    });
    return Object.values(s.units).map(u => {
      const split = / \d+[a-z]$/.test(u.name);
      return {
        army: u.owner === "p1" ? a : b, name: (u.baseName || u.name).replace(/ \d+$/, ""), type: u.type, split,
        pts: split ? 0 : u.stats.points, contrib: split ? 0 : u.stats.contribution, hp: u.stats.health.hp,
        dealt: +(dealt[u.id] || 0).toFixed(1), caused: +(caused[u.id] || 0).toFixed(1), taken: u.damage || 0, mlost: u.moraleLost || 0,
        removed: u.status === "removed" ? 1 : 0, never: u.status === "unplaced" || u.status === "reserve" ? 1 : 0,
        shot: shots[u.id] || 0, melee: melees[u.id] || 0
      };
    });
  };
  const run = n => {
    if (n >= mine.length) { window.BALDONE = true; return; }
    const [a, b, seed] = mine[n];
    if (done.some(d => d.a === a && d.b === b)) return run(n + 1);
    let rec;
    try {
      const [A, B] = SYR_AIPLAY.matchup(a, b, 2000);
      const g = SYR_AIPLAY.playGame(seed, { lists: [A, B] });
      const r = g.result || {}, s = g.store.state;
      rec = { a, b, seed, winner: r.winner || null, m1: r.morale ? +r.morale.p1.toFixed(3) : null, m2: r.morale ? +r.morale.p2.toFixed(3) : null,
        refused: g.refused.length, errors: g.errors.length, units: unitStats(s, a, b) };
    } catch (e) { rec = { a, b, seed, crash: String(e.message).slice(0, 200) }; }
    done.push(rec); localStorage.setItem(key, JSON.stringify(done));
    later(() => run(n + 1));
  };
  later(() => run(0));
  return `part ${window.PART}: ${mine.length} games, ${done.length} done already`;
})();
```
It resumes where it left off: games already saved under the key are skipped.

The round 1 results are also in `localStorage` keys `bal1-0` and `bal1-1`. Their records have no unit stats; they add `round`, `why`, `stuck`, `ref1`, `err1` and `ms`.

## Other open items (lower priority)
- **AI follow-ups listed in TODO.md:** skirmisher screening, and units supporting each other.
- **Not automated in the table yet:** Flaming Pigs and Fire Oxen.
