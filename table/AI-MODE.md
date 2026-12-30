# AI mode

Status: planned 2026-12-01; Rulebook 1.1 is out, and a first, simple AI plays whole games (2026-12-02): `js/ai.js` (choices) and `js/aiplay.js` (turns). It sets up and deploys too (simple version of the Deployment rules below). Moves are chosen by a profile-weighted scorer, and it plays the Command cards marked easy in AI-CARDS.md (2026-12-02). It judges threats along the real path, so terrain that blocks or slows a Charge, and Cover against shooting, make a spot safer; it weighs Feign Charge and Feign Retreat, strikes first, backs off or flanks when that's better, and counts Bumps.

## What kind of AI
- A scripted opponent built on rules of thumb, not an LLM. Each activation it looks at the legal actions, scores each one by its unit's behaviour profile (below), and picks the best, with a little randomness so it isn't fully predictable.
- It runs in the browser, works offline and costs nothing per game.

## No perfect ranging
- No distance may be measured before a rule calls for it (Golden Rules), and players judge distances by eye. The AI can read every exact distance from the game state, so it must not plan with true distances. It plans with **estimated** distances: true distance plus a random error that grows with distance (for example about ±10%, so ±1” at 10” and ±2.4” at 24”). The error is re-rolled for each decision.
- The error scale can set the difficulty later: a smaller error makes a sharper opponent.
- The real distance is still used to resolve what happens, so a misjudged charge fails or a shot falls short exactly as a player's would.
- This also keeps the "slow down near a faster enemy" behaviour honest: the AI guesses the enemy's charge reach as well.
- Its own unit's Move, ranges and the enemy's profiles are known exactly (they are printed on the cards). Only distances are guessed.
- **Safety margin.** A cautious unit treats a guessed distance as shorter for threats and longer for its own reach. A bold unit does the opposite. This setting comes from the profile.

## Where it plugs in
- The AI takes the place of the other player. Online play already waits on "the other seat". The AI fills that seat in the same place (shared steps, the defender's choices, Command card response windows).
- What the table code needs before then: (1) list every legal action for a unit in a given game state, and (2) apply one action. New table work before AI mode should keep these two separate from the on-screen controls where it's cheap to do so.
- Defender choices need simple defaults (see Choices it must make).

## How a move is chosen
For each unit the AI may activate:
1. **Make candidates.** List legal actions: Standard Move, Run, Charge, Hold, shooting and Command orders. Each movement action gets a handful of end positions, not every possible one: toward the best target, toward the nearest friendly leader, onto the nearest good terrain, the flank of the nearest enemy, straight back, and staying put.
2. **Score each candidate** as a weighted sum of terms. The profile sets the weights.
   - *Damage dealt*: expected hits and wounds from a charge or shot, using the guessed distance to decide whether it can reach.
   - *Damage taken*: the enemy's likely reply before this unit acts again. Can a faster enemy charge it (guessed reach), and with which Action Token will it be caught?
     - **Hold lasts until the unit's next activation**, so it protects through the enemy's turn: +1 to Break and Fear tests, +1 Armor with a Shield or Heavy Shield, and the unit can still throw Throwing Weapons if it ends up Locked in Combat. Holding is the default answer to "I'm in range of an enemy charge and can't get out".
     - **A Run token** lasts until the End of the Round: −1 Strength, no shooting, a Closed Order unit may only turn once, and a Heavy Shield gives −1 Armor. The upside: an Open Order unit with Evasion gets −1 Accuracy against shots aimed at it while Running, so skirmishers can run in the open more safely.
     - **Standard Move** gives no token: no penalty, but no protection either.
   - *Position*: flank or rear on an enemy is good; showing its own flank is bad; good terrain is good; Difficult Terrain on the path is bad.
   - *Cohesion*: distance to friendly units and to the leaders that matter for that unit.
   - *Morale*: the Army Morale at stake (unit value, Lord, Standard Bearer, Musician), weighed against the Army Morale it could take from the enemy.
   - *Objective*: progress toward the mission, such as the center if the anti-stall rule is adopted.
3. **Pick.** Take the best score, but sometimes take a close second (within about 10%) so play varies.

**Activation order:** activate units that can charge or shoot right away first, then units under threat, then the rest. This should be enough for a first version.

## Behaviour by unit type
Profiles are weights for the scorer, not separate AIs. A unit's profile is built from its type (Warrior, Light Warrior, Skirmishing Warrior, Cavalry, Light Cavalry, Skirmishing Cavalry, Chariot, Elephant, Light Warmachine), then adjusted for its weapons and special rules.

**Role from weapons**
- **Melee**: Runs toward the best charge target until it judges it can charge next activation (Charge is up to twice Move). Slows down (a Standard Move, or Hold) when Running would leave it within charge reach of a faster enemy while it carries a Run token. Prefers targets it beats in the fight, and avoids charging into a unit's front when that unit has the advantage. Charge scoring counts the +1 Strength from the Charge token, the Break Tokens a flank or rear charge and Terrify give, and the defender's Hold bonuses (+1 Armor with shields, +1 to Break tests). A failed charge leaves it short and exposed, so a cautious profile only charges when its guess is comfortably inside 2× Move.
- **Ranged**: Runs until it judges it's in range. It weighs every shot as a trade-off, not just "in range or not":
  - **Hold and shoot**: +1 Accuracy (Hold), and no −1 On the Move. That's 2 points better than moving and shooting, so once a target is in range it usually stays put.
  - **Move and shoot** (Standard Move, or any turn): −1 Accuracy On the Move. Only worth it to bring a target into range or line of sight, reach Close Range (+1 Accuracy) or Direct Fire range (+1 Strength), or get out of a threat.
  - **Run**: can't shoot at all (except Chariots and Elephants at −2 Accuracy, Stable Firing), so it's only for closing distance or escaping.
  - **Throwing Weapons** ignore On the Move, so hybrid units with them lose nothing by moving first.
  - **Aim and Volley** both need the Hold action, and a unit can't use both in the same round. Both reduce Cover by one step.
    - *Aim*: another +1 Accuracy, so Hold + Aim is +2 Accuracy. Pick it when the target is already in range.
    - *Volley*: range +50% (a 24” bow reaches 36”) at −1 Accuracy and −1 Strength, and friendly units don't block the shot. Pick it when the target is out of normal range or behind the AI's own line. It suits a unit standing behind the battle line.
  - Keeps away from melee threats and falls back when charged, if it can.
- **Hybrid** (throwing weapons plus melee): Shoots on the way in and charges when the target is weakened or Suppressed. Otherwise it acts as ranged. If it Holds while charged, it uses its Throwing Weapons.

**By unit type**
- **Warriors** (Closed Order): hold the battle line. They advance as a block with neighbours, keep their flanks covered and prefer frontal fights they can win. They are slow to turn, so they avoid ending where an enemy can reach their flank or rear.
- **Light Warriors**: second line and flank guard. They fill gaps, take rough terrain and chase weakened units. They avoid frontal fights with Warriors.
- **Skirmishing Warriors**: screen in front of the line, shoot and get out of the way. They never want a fair melee, and they fall back behind friendly lines before the main lines meet.
- **Cavalry**: hammer. Held back until an enemy flank or rear opens, or a unit is Broken or Suppressed, then they charge. They avoid frontal charges into steady Warriors and keep out of Difficult Terrain.
- **Light Cavalry and Skirmishing Cavalry**: harass and hunt. They shoot from range, threaten flanks to pull enemy units out of line, chase fleeing units and kill skirmishers and Warmachines. Units with Feign Retreat use it to bait: it's a charge at only 1× Move (the enemy must be within Move, judged by guess), the enemy loses Army Morale equal to the unit's Unit Strength and the target may be goaded into chasing. The AI uses it to pull a Closed Order unit out of line, ideally into a flank charge from its own Cavalry. It works best when the unit is **notably faster** than the target. Slow units like pikemen may not even be able to reach a Skirmishing Cavalry unit that Feign Retreats on them, so the bait costs the enemy and risks nothing. So the AI scores Feign Retreat by the speed gap: high when the target's charge reach (guessed) falls well short of where the unit ends up, low or never against a target as fast as it is.
- **Chariots**: shock on open ground. They charge for impact, avoid all terrain, and don't stay in long melee if they can get out.
- **Elephants**: battering ram aimed at the enemy's strongest block. They stay away from their own units when they might Stampede, and from enemies with Fear or anti-elephant tricks.
- **Light Warmachines**: stay back on a good firing line and shoot the biggest target in range. They keep a friendly unit between themselves and fast enemies.

**Modifiers**
- **Heavy vs light** sits on top of the role. Heavy units hold the line, take frontal fights and keep formation. Light units screen, harass, go for flanks and avoid fair frontal fights.
- **Levy and Mercenary units**: they're the first to go when Army Morale drops. At 75% or less they get −1 Training, and at 25% or less they automatically fail Break tests and can't be Rallied.
  - *Mercenary*: can Rally itself, but another unit can only Rally it if that unit is Noble or a Mercenary with greater base Training. So Mercenary units are deployed and kept near a Noble or a higher-Training Mercenary unit where possible, and score staying close to one highly.
  - *Levy*: the core rules give no extra Rally limit, but a Levy unit counts less Unit Strength (the rear rank doesn't count, or half for Open Order). It's a weak unit, so it holds a quiet part of the line or sits in support behind a better unit, near a leader if an army rule rewards that. Check each army's own Levy rules when building this.
- **Units with valuable characters** (Lord, Standard Bearer, Musician, Commander and other Retinue characters): high Army Morale value, so they take fewer risks. The Retinue stays close to the units it buffs (a Commander orders within 6”, or 18” for a unit with a Standard Bearer). It is committed late, to a fight that's already going, or against a breaking unit.
- **Low Training**: more cautious, because Break tests are more likely to fail. It values Hold's +1 to Break and Fear tests more, especially near Fear-causing enemies.
- **Shield or Heavy Shield**: values Hold more (+1 Armor). A Heavy Shield unit avoids Running near enemies (−1 Armor).

## Deployment
Rules of thumb in order, each placement made with guessed distances like everything else:
1. Battle line of Warriors in the center, the strongest blocks opposite the enemy's strongest (or the middle if the enemy hasn't deployed yet).
2. Mercenary units next to the Nobles or higher-Training Mercenaries that can Rally them. Levy units on a quiet stretch of the line or in support behind better units.
3. Retinue behind the center, within its order range of the most units.
4. Cavalry and Chariots on the wings with open ground in front, Light Cavalry on the far flanks.
5. Skirmishers in front of the line, Warmachines behind it with a clear line of fire.
6. Reserves: hold back fast units if the army has any and the mission allows it.

## Choices it must make
- **Defender choices**: Skirmish Captain fall back (away from the charger, toward friends), Bump side (the side away from more enemies), Collision target (the weakest unit in reach), Charge Leader and Focus (the weakest-armoured target), Half Strength models (keep the characters).
- **Break and Rally**: Rally when the unit is out of combat and worth saving. Otherwise let it flee toward a Rally source.
- **Command cards**:
  - *AI army lists* (Kevin, 2026-12-01): for now Kevin writes specific army lists for the AI, with Command decks made of cards the AI can play well. To do before building: go through the Command cards and mark which are easy for the AI (clear trigger, clear best target, e.g. a reactive card that saves a unit) and which to leave out (bluffs, terrain placement, cards that need long-range planning).
  - *Choosing the hand*: with a deck of easy cards, a simple rule is enough: take the 3 cards that suit the terrain and its army best. A smarter pick waits for later.
  - *Playing cards* (first version, obvious plays only): a reactive card when it saves a unit or wins a combat. A Weather card in the End of the Round Phase when it had the Initiative and the weather favours its army more (for example rain against an enemy with more shooting). Ongoing cards when they hurt the enemy more. It holds the rest.

## Build order (after Rulebook 1.1)
1. **Legal actions.** Split "list legal actions" and "apply action" out of the on-screen controls, with tests. **Done differently (2026-12-02):** the reducer already refuses illegal events and `SYR_MOVE.simulate`, `SYR_CHARGE.plan` and `SYR_SHOOT.plan` answer "would this work?" without changing the game, so the AI builds a short list of candidate events, best first, and sends the first one the reducer accepts.
2. **Defender choices.** AI defaults for every choice the defender makes. Small, and it lets you play against a half-AI right away. **Built 2026-12-01** (`js/ai.js`, the "Play vs AI" button): the AI answers the Skirmish Captain fall back (tries to fall back), the Bump side (away from enemies within 24"), Bumped model placement and Half Strength models (the table's default), Mallet and Chisel (keep), Single Combat (accept unless 2+ Training lower), goading (stay), Concursatio (2" away), Runners (the enemy with most Break Tokens), Army Musician (no change), Sound the Recall (Withdraw) and reactive card windows (pass). Still by hand: Order Tokens, activations, Melee weapons and Combat Moves.
3. **Movement and shooting.** Candidate positions, guessed ranges, the scorer and Hold vs move-and-shoot. Melee units just walk forward and charge. **First version built 2026-12-02** (`js/aiplay.js`): Order Tokens (units that can Charge or shoot first); Charges by guessed distance (±15%), checking the path and Alignment turn as a player can see them; melee units advance to Charge, holding back from a faster enemy rather than Running into its reach; ranged units Hold and shoot in range (Aim, or Volley beyond normal range); the winner of a Melee Pushes. No scorer yet: fixed rules of thumb.
4. **Profiles.** Unit-type profiles, Feign Retreat, charge scoring and the Run token look-ahead. **First version built 2026-12-02:** five profiles (line, mounted, screen, shooter, retinue) set the weights for aggression, caution, the odds needed to Charge a front, and the value of a flank. Each candidate (Charge, Hold, Standard Move or Run toward the target or 30° either side of it, half a Standard Move) is scored on: progress toward the enemy, how well placed it ends to Charge next activation, shooting value (Hold +1 Accuracy, moving -1), and danger (each enemy it guesses could Charge it, weighted by how much stronger it is, worse with a Run token, better with Hold), less a cost for ending Closed Order or mounted units in difficult ground. Charges are scored on power odds (Unit Strength x Training x armor x Health left), a flank or rear, Break Tokens and fleeing targets, and need the real allowance (terrain caps a Charge at Move, which a player can see) to cover the guessed distance. Retinues commit from round 3; everyone gets bolder as the rounds run out; Training 4 or less is more careful. Deployment keeps Closed Order and mounted units out of difficult ground when there's room. Not yet: Feign Retreat as bait, screening by skirmishers, holding units back in reserve, and support between units.
5. **Deployment planner.** **First version built 2026-12-02:** the AI takes every setup step (Major Terrain, hand, terrain passes, declarations, who deploys first: the other player) and deploys battle line in the center, Cavalry, Chariots and Elephants on the wings, skirmishers in front and shooters behind, searching outward from those spots for a legal place. No terrain cards, Reserves, Scouts or Ambush yet.
6. **Command cards** from the AI-friendly list. **Built 2026-12-02:** all 124 cards triaged in [AI-CARDS.md](AI-CARDS.md): 54 easy (the AI plays them, each with a when-and-on-whom rule), 36 later, 28 setup cards (not yet: the AI places no terrain), 6 army-list only. It answers reactive windows with an easy card, picks easy cards for its hand, and AI vs AI lists get a 6-card deck of them.
7. **AI vs AI** to tune the weights, then a first playtest against Kevin. **Runner built 2026-12-02:** `SYR_AIPLAY.playGame(seed)` plays a whole Quick battle with no screen (about 0.6 s), and the button's "AI vs AI" setting plays one on the table to watch.

### First AI vs AI playtest (2026-12-02, 40 Quick battles)
- All 40 games finished (36 on Morale % after round 6, 4 by Complete Rout). No stuck games, reducer errors or refused AI moves.
- **Table bug found and fixed:** a defender that turned flush during Pile In (step 3) then slid up to 2" *away* from the charger, could end on top of a friendly unit and out of contact. It now closes in toward the charger and stops before touching anything else (regression test added).
- **Charges:** 20% fail, all from misjudged distance (by design). Before the AI checked the Charge's path and Alignment turn, 53% failed, mostly blocked paths (units that can't be Bumped) and targets not straight ahead.
- **Results:** Classical Greece (Player 1) won 35 of 40, ending with 80% of its Army Morale on average against 44%. The Quick battle armies aren't matched (896 vs 640 points), so this says nothing about army balance yet. Matched lists are needed before AI vs AI results mean anything.
- About 6 Melees and 5 shooting attacks per game.

### Second AI vs AI playtest (2026-12-02, equal points)
`SYR_AIPLAY.matchup(a, b, 1000)` builds two legal lists (no builder warnings) within 3% of each other: the army's biggest Warrior unit that fits in 45% of the points, then line, shooters, skirmishers and mounted units, at most two of each. Seven pairings covering all 14 armies, each played on 2 seeds from both sides (28 games):

| Pairing (points) | Wins |
|---|---|
| Classical Greece 968 v Hittite Empire 964 | Hittite 4-0 |
| Imperial Rome 906 v Hannibal's Forces 920 | 2-2 |
| Dynastic Egypt 944 v Neo-Assyrian Empire 956 | Egypt 3-1 |
| Achaemenid Persia 964 v Armies of Alexander 984 | Persia 3-1 |
| Qin China 935 v Mauryan Empire 924 | Qin 4-0 |
| European Barbarians 998 v Aztec Empire 989 | Barbarians 3-1 |
| Sumerian City-States 984 v Kingdom of Kush 982 | Kush 3-1 |

- All 28 games finished; no errors, stuck games, refused moves or overlapping units.
- **Too few games, and too simple an AI, to say anything about army balance yet.** The lists are also lopsided by construction (the Greek list is 4 big Warrior units, the Hittite one 8 units). Worth watching: Hittite over Greece and Qin over the Mauryans, 4-0 each.
- **The AI is passive:** many games end with both armies above 85% Army Morale, so they barely fought. Unit-type profiles and a scorer should fix that before results mean much.

### Third AI vs AI playtest (2026-12-02, the scorer; same 28 games)
- **Why the old AI was passive:** it Held whenever *any* faster enemy could reach it with a Run token, and nearly every army has fast cavalry or chariots, so whole armies stood 20" apart all game. It also deployed Closed Order units into a Marsh, where they crawl and Charge only their Move.
- With the scorer: losers end on 30% Army Morale on average (was about 85%), winners on 63% (was about 90%), 3 Complete Routs (was 0); Charges fail 24% of the time (misjudged distance). No errors, stuck games, refused moves or overlaps.
- Results: Greece v Hittite 2-2 (was 4-0 to the Hittites: an artefact of the old AI), Egypt v Assyria 2-2, Sumer v Kush 2-2, Persia over Alexander 3-1, and 4-0 for Qin over the Mauryans, Rome over Hannibal, and the Barbarians over the Aztecs. Still only 4 games per pairing with auto-built lists: worth watching, not conclusive.

### Fourth AI vs AI playtest (2026-12-02, Command cards; the three 4-0 pairings, 10 seeds each, both sides)
- **Table bug found and fixed:** when Open Order models Piled In onto a side, a model could land on a squadmate that hadn't moved yet; the unit then couldn't even Hold and the game stuck (3 of 58 games). Every model of the unit is now checked (regression test added).
- After the fix: 54 games, no errors, stuck games or refused moves. The AI played its cards most games (e.g. War Hymn, The Crescent, Impetus in all 20 Rome v Hannibal games).

| Pairing (points) | Wins | Avg Army Morale left |
|---|---|---|
| European Barbarians v Aztec Empire | Barbarians 16-1 | 58% v 33% |
| Imperial Rome v Hannibal's Forces | Rome 14-6 | 68% v 51% |
| Qin China v Mauryan Empire | Qin 12-5 | 58% v 34% |

- **Who does the damage:** the Barbarians' Marhōz (Germanic cavalry) and Harjōz (warband); the Aztec Cuāuhocēlōmeh Retinue (Light Warrior) was destroyed in 16 of 17 games. Qin's Gajs Srə (crossbow cavalry) did 260 damage over 17 games, three times the next unit; the Mauryan Aśvāroha (javelin horsemen) were destroyed in 15 of 17. Rome's Lēgiōnāriī and Veterānī did most of Rome's damage.
- **Light cavalry follow-up (same day):** Light and Skirmishing Cavalry now have a profile of their own (cautious, keeping out of enemy reach and skirmishing at weapon range, Charging only flanks, fleeing units or clearly weaker targets), and units with Feign Retreat use it as bait on enemies at least 2" slower. In Rome v Hannibal light cavalry losses fell from 60% (24 of 40) to 33% (8 of 24). Feign Retreat tested with the Persian Sakā against Greek Hoplîtai: it baited them twice, made contact and survived every game. Only three units in the game have Feign Retreat (Gigir-tur, Sakā, Tarantînoi), none in the auto-built lists.
- **Another table bug found and fixed:** a Push from behind slid the losing unit back into the winner (see RULINGS section 2, Push from behind).
- **Read with care:** one auto-built list per army (the Aztec list is mostly Light Warriors), and the AI still throws light cavalry into fights it shouldn't (Explōrātōrēs and Equitēs Hispānī destroyed in 12 of 20). Worth a look for pricing: Gajs Srə, and the Aztec Light Warriors against heavier infantry.
- **Rules gap found (for Kevin):** Complete Rout is only checked in the Update step at the start of the Morale Phase. Army Morale lost later in that phase (Break tests, Flee moves) counts at the next round's Update, but in round 6 there is none, so an army can end at 0% or less and the game is still decided on Morale % (Aztec v Barbarians, seed 1: the Barbarians ended at -8%). Kevin: yes. It now does (RULINGS #80, built 2026-12-02).

### Fifth AI vs AI playtest (2026-12-02/03, full round robin at 2000 points)
- **Setup:** all 14 armies, every pairing played twice with seats swapped (182 games, about 1 minute each), one auto-built 2000-point list per army (`SYR_AIPLAY.matchup`). This ran after the rules-audit fixes, rulings #85 and #86, and Special Moves ending the move.
- **Clean:** no crashes, stuck games or table errors. Two games had refused moves, both an Open Order unit's Hold that the table turned down: Greek Sphendonêtai would have ended on the Phocian Wall (Greece v Hittites, seed 1120), and Pḏtyw would have broken 1" Cohesion (Hittites v Kush, seed 1140). The AI chose again both times and the games finished. These are AI planning gaps, not rules bugs; they have not been looked into yet.
- **Seats:** Player 1 won 84 games and Player 2 won 98, within chance (about 1 in 3).
- **Every game went the full 6 rounds** and was decided on Morale %. No army Broke or was Routed in any of the 182 games. 32 games were decided by less than 5% Morale. Either the AI is too cautious to finish a fight, or 6 rounds at 2000 points is short. Worth checking against the tabletop.

| Army | W-L | Win % (±95%) | Avg Morale margin |
|---|---|---|---|
| Neo-Assyrian Empire | 20-6 | 77 (±16) | +14.5% |
| Imperial Rome | 19-7 | 73 (±17) | +14.2% |
| Qin China | 17-9 | 65 (±18) | +4.9% |
| Classical Greece | 14-12 | 54 (±19) | +3.7% |
| Kingdom of Kush | 14-12 | 54 (±19) | +3.6% |
| European Barbarians | 14-12 | 54 (±19) | -0.7% |
| Achaemenid Persia | 13-13 | 50 (±19) | -0.9% |
| Hannibal's Forces | 13-13 | 50 (±19) | -4.2% |
| Aztec Empire | 12-14 | 46 (±19) | +1.8% |
| Hittite Empire | 12-14 | 46 (±19) | -0.9% |
| Armies of Alexander | 12-14 | 46 (±19) | -2.7% |
| Mauryan Empire | 11-15 | 42 (±19) | -0.1% |
| Dynastic Egypt | 7-19 | 27 (±17) | -16.1% |
| Sumerian City-States | 4-22 | 15 (±14) | -17.0% |

- **Outliers past chance:** Assyria and Rome on top, Sumer and Egypt at the bottom. The other ten are within noise of 50% at this sample size.
- **Read with care:** this is one AI list per army played by one AI, so it measures "this list in this AI's hands", not the army. A strong showing can come from units the AI plays well (heavy foot that just advances), and a weak one from units it plays badly (chariots, skirmishers). Before touching points, look at which Sumerian and Egyptian units lose the Morale, and replay the outliers with other lists.

### Sixth AI vs AI playtest (2026-12-03, deployment and movement; 2000 against 1500 points)
- **Why:** a per-unit replay of the round robin found about a third of units never fought (no shot, no melee, no damage taken). Units were boxed in by friends: lines deployed 0.8" apart, screens straight in front of their own line, a second line right behind. They also wheeled toward light cavalry on a flank, chose Hold at the edge of enemy reach, and valued shots they could not see.
- **Changes in `aiplay.js`:**
  - **Deployment plan (`deployPlan`):**
    - the main line goes 1.5–4" apart across the widest clear stretch, centre out, and the weakest units drop to a second line when it would not fit;
    - screens go in the gaps in front, and the second line goes behind the gaps;
    - skirmishers and long-range foot shooters (Volley, or 18" or more) deploy in a Stony Plain or Woodland in the zone, and Open Order Warriors and Surefooted units can too;
    - long-range shooters also go into a Marsh unless they have Phalanx, Shieldwall or Pavise;
    - Scouts with missiles look for a harassing spot in fitting terrain about ¾ of their range from the enemy, and avoid a Marsh.
  - **Order tokens:** units that can Charge go first, then front to back from their own edge.
  - **Movement:**
    - a friend in the lane toward the enemy costs score, and so does Closed Order or mounted crowding;
    - a line unit whose lane is blocked can step aside, or advance straight ahead or on the enemy's main line;
    - shots count only with a line of fire;
    - danger counts only enemies at least 0.9× as strong (was 0.7×);
    - line caution 0.35 (was 0.5), retinue caution 0.6 (was 0.8);
    - aggression grows each round from round 3, and more for the side behind on Morale.
- **Setup:** the first 40 pairings of the round robin (same seeds), with the old AI and the new AI at 2000, and the new AI at 1500. No crashes, refused moves or table errors in any of the 120 games.

| | Old AI, 2000 | New AI, 2000 | New AI, 1500 |
|---|---|---|---|
| Units per side | 11.4 | 11.4 | 9.5 |
| Units that never fought | 30% | 25% | 14% |
|  skirmishers / mounted | 8% / 33% | 6% / 9% | 3% / 5% |
|  Light Warriors / Warriors | 41% / 34% | 34% / 40% | 18% / 22% |
| Units removed | 24% | 26% | 32% |
| Morale lost per side | 41% | 46% | 52% |
| Games where the loser fell to 50% Morale or less | 22 | 28 | 33 |
| Skirmisher share of Morale caused | 21% | 16% | 13% |

- **Findings:**
  - The new AI frees the mounted units (idle 33% to 9%) and fights harder.
  - At 2000 points Warriors still often never reach a fight. That is mostly Retinues held back until round 3, plus second-line units.
  - At 1500 the board is less crowded: idleness halves and games end more decisively.
  - Only 18 of the 40 pairings had the same winner at 2000 and at 1500. The lists differ, but single games are also noisy.
- **Game size is Kevin's call.** These numbers say the AI uses a 1500-point army much more fully than a 2000-point one on a 48" board. Whether that holds for people is a tabletop question.

### Seventh AI vs AI playtest (2026-12-03, Major Terrain: what difficult ground costs each unit)
- **Why:** the AI treated all difficult ground the same. Moving a Closed Order or mounted unit into any Difficult Terrain cost a flat 0.6, and a full advance scores about 1.2. Deployment kept those units out of any of it. So Sand, which by the rules only costs the +1 Strength of a Charge token and the +1 Accuracy of a Hold token, was avoided as hard as a Stony Plain.
- **Change (`terrainCost` in `aiplay.js`):** the cost is now what that unit really loses in that ground. The same cost is used in moves and in deployment: a unit deploys where it costs it 0.25 or less if it can, and the line is fitted to ground its strongest Closed Order unit accepts.

  | What the unit loses | Cost |
  |---|---|
  | Any Difficult Terrain (the Charge and Hold bonuses) | 0.1 |
  | Move-Value cap: Stony Plain or Woodland (not Open Order Warriors), or any Marsh | mounted 0.3, line 0.2, skirmishers 0.1, shooters 0.05 |
  | Each ability of its own that the terrain negates: Phalanx, Shieldwall, Pavise, Collision | 0.2 each |
  | Reach, Momentum | 0.15 each |
  | Feign Charge, Feign Retreat | 0.1 each |
  | Evasion in a Marsh | 0.2 |
  | Volley in a Woodland | 0.15 |
  | Chariots, Elephants and war engines in a Stony Plain, Marsh or Woodland | 1.2 (was 0.6) |
  | Surefooted units, in their terrain | 0 |

  - Woodland's Light Cover already counts in play through the shooting danger. In deployment, before the enemy stands anywhere, shooters and skirmishers count it as −0.15.
  - Some examples: a Sand flat costs 0.1. A plain Closed Order line unit in a Stony Plain costs 0.3. Hoplîtai (Phalanx, Collision) cost 0.7, and Open Order foot cost 0.1. Psiloi (Evasion) cost 0.4 in a Marsh.
- **Setup:** the sixth playtest's 40 pairings at 2000 points (same seeds), each Major Terrain type forced in turn (location as the AI chose it: Left 144, Centre 96, Right 80 games), old AI against new AI. 320 games, no crashes, no table errors. Runner: `tools/balance/terrain.js`.
- **Results:** each cell is the share of units in the terrain when the battle starts / ever in it during the battle.

| Terrain | AI | Closed foot | Skirmishers | Cavalry | Chariots | All units | Never fought | Morale lost per side |
|---|---|---|---|---|---|---|---|---|
| Sand | old | 0 / 8% | 26 / 33% | 6 / 9% | 2 / 8% | 6 / 13% | 25% | 47% |
| Sand | new | 29 / 38% | 32 / 44% | 32 / 39% | 34 / 41% | 30 / 40% | 18% | 50% |
| Stony Plain | old | 13 / 20% | 55 / 62% | 4 / 12% | 3 / 5% | 19 / 26% | 20% | 52% |
| Stony Plain | new | 13 / 21% | 55 / 62% | 4 / 12% | 3 / 3% | 19 / 27% | 20% | 53% |
| Marsh | old | 14 / 21% | 4 / 12% | 1 / 7% | 2 / 11% | 9 / 17% | 21% | 52% |
| Marsh | new | 14 / 21% | 4 / 12% | 1 / 8% | 2 / 6% | 9 / 17% | 21% | 51% |
| Woodland | old | 12 / 19% | 54 / 61% | 4 / 7% | 5 / 8% | 19 / 25% | 21% | 46% |
| Woodland | new | 12 / 20% | 54 / 61% | 4 / 10% | 5 / 6% | 19 / 26% | 21% | 47% |

  Each cell covers 538 closed foot, 185 skirmishers, 121–122 cavalry and 64 chariots. Elephants (3) are left out.
- **Findings:**
  - **Sand** is where the AI was wrong, and the fix shows. The line now deploys across it (closed foot 0% to 29%) and fights on it. Units that never fought drop from 25% to 18%, and two refused moves on Sand went away.
  - **Stony Plain, Marsh and Woodland** barely change. Most Closed Order foot lose something real there (their Charges are capped, and many lose Phalanx, Shieldwall or Collision), so their new cost is close to the old 0.6.
  - **Chariots** keep out of those three a little more, as they should.
  - **Skirmishers' use of the terrain** was already set by the deployment plan (sixth playtest).
  - **Open point:** a plain Closed Order line unit in a Stony Plain or Woodland costs 0.3, above the 0.25 it accepts at deployment. So such lines still deploy beside the terrain when there is room. Lower the cap cost for line units if that is too cautious.

Each step leaves the game playable, so work can stop after any of them.

### Eighth AI vs AI playtest (2026-12-03, round robin 3: unit balance at 2000 and 1500 points)
- **Setup:** the full round robin (182 games) at each size, AI v0.11.91 (sixth and seventh playtest changes), run with `tools/balance/runner.js` (v3) and collected in `tools/balance/bal3-2000.json` and `bal3-1500.json`. Full tables: `tools/balance/report-bal3-2000.md` and `report-bal3-1500.md` (made by `tools/balance/report.py`). Units are compared with the points model in `tools/points-model/` (a price formula fitted to the current points; `REPORT.md` there).
- **Health:** no crashes or table errors; 6 and 10 refused moves (the AI chose again). **One unfinished game:** Alexander v Persia, seed 1009, at 2000: no winner, 19 of 20 units never acted and no Army Morale was lost. Replay it.
- **Armies** (win %; 26 games per army at each size, so one standard error is about ±10%):

  | Army | 2000 | 1500 | Both | Round robin 1 (2000, old AI) |
  |---|---|---|---|---|
  | Neo-Assyrian Empire | 69% | 77% | 73% | 77% |
  | Mauryan Empire | 65% | 69% | 67% | |
  | Qin China | 69% | 65% | 67% | |
  | Classical Greece | 54% | 62% | 58% | |
  | Aztec | 62% | 38% | 50% | |
  | Kingdom of Kush | 54% | 42% | 48% | |
  | Hittite Empire | 58% | 35% | 46% | |
  | Imperial Rome | 42% | 50% | 46% | 73% |
  | European Barbarians | 46% | 42% | 44% | |
  | Dynastic Egypt | 35% | 54% | 44% | 27% |
  | Hannibal's Forces | 42% | 42% | 42% | |
  | Achaemenid Persia | 40% | 46% | 43% | |
  | Sumerian City-States | 35% | 38% | 37% | 15% |
  | Armies of Alexander | 28% | 38% | 33% | |

- **Where Army Morale went** (both sizes): damage 34%, Fleeing 27%, failed Break Tests 16%, Suppression 11%, failed Charges 9%, units removed 2%, Feign Charges and Retreats under 1%. Games ended by a Complete Rout: 3% at 2000, 8% at 1500.
- **Findings:**
  - **The AI fixes changed the standings.** Rome fell from 73% to 46% and Egypt rose from 27% to 44%, so much of round robin 1 was the AI. Suppression (11%) no longer decides games.
  - **Assyria has topped every run** (77% in round robin 1, 73% now), and the points model agrees from the other side: three of its best units are cheap for their stats. Narkabāti chariots are a top-10 unit at both sizes and the cheapest chariot but one for their toughness (Armor 3 and 5 Health for 49 points). Ṣāb Qašti (13 points; the formula gives 16.0) is a top-20 unit at both sizes, and Ša Pētḫalli (15; formula 18.6) at 1500.
  - **Shooting wins, as this AI plays.** Nearly every top-20 unit at both sizes shoots: long-range foot archers (Dhanvin, Anušiyā, Sparabārā, Toxótai, Styw, Kwat Trang, Ṣāb Qašti, Giš.Ban), skirmishing archers and slingers (Yāōminqueh, Pḏtyw, Lú-daluš), horse archers (Gajs Srə) and archer chariots. Foot archers lose only 4–17% of their own Morale value. An army's share of points in foot shooters with 12" range or more goes with its win rate (r = +0.40 over the 28 army-sizes). Persia is the exception: the most shooting (36–41% of its points) and 43% wins. The regression of each unit's result per point on its stats says the same (shooting clearly beats its price; Training and armor slightly; Move doesn't). Two cautions: Morale lost to Break Tests and Fleeing (43% of all losses) is credited to no unit, which flatters shooters (their Suppression and Morale from shooting are credited); and archers behind a line keep their Morale because the line in front takes the losses.
  - **The worst units are the Ambush and Scout units, not javelins as such.** At both sizes the bottom of the table is Psiloí, Āṭavika, Mḏꜣyw, Yāōmotlatqueh, Šukur.Tur Ḫatti and Kaška, Brak Kra Ləj, Martu, Explōrātōrēs (all Ambush), Quimichtin and Agriânes (Scout), plus light cavalry. Grouped (result per 100 points; all units average −1.1): Ambush units −6.5, destroyed in 89% of games; Scout units −4.1, destroyed in 64%; javelin foot without Ambush or Scout −0.7, destroyed in 32% (slightly better than average); javelin light cavalry −2.9, destroyed in 70%; foot shooters with 20" or more +1.5, destroyed in 14%. Ambush places a unit within 12" of an enemy, inside nearly every enemy's Charge reach, and the AI always uses it (it is optional), so ambushers are charged before they act: Yāōmotlatqueh are destroyed in 94% of games and never shoot or fight in 90%. They're priced at or below the formula, so cheaper points won't fix them. Feints are rare (27 at 2000, 15 at 1500, about 12 Morale each), too few to judge Feign Charge or Feign Retreat.
  - **Sumer's lines still sit idle:** Guruš 59% of games, Lú-ĝešpan 50%, Eren 47%, Šub-lugal 42%. Only its slingers and chariots do well.
  - **Alexander has no foot shooters** in its list, and its light troops (Pródromoi, Agriânes) and cavalry (Hetaîroi) are among the losers; Pezhétairoi sit idle in 31% of games.
  - **Slow units act later:** the average first round in action is 3.1 for Move 5 or less, 2.6 for Move 6, 2.0 for Move 7–8 and 1.5 for Move 12+. Speed still doesn't beat its price here, because the fast units are mostly the light cavalry that die.
  - **Failed Charges cost 9% of all Morale lost.** The AI declares many Charges that fall short.
- **Points proposals for Kevin (not applied):** Narkabāti 49 → 55 per chariot; Ša Pētḫalli 15 → 17; Ṣāb Qašti 13 → 15. That's about 65 points on a 2000-point Assyrian list. Test before publishing: the runner takes `window.PRICES` (proposed points) and `window.ONLY = ["assyria"]` (just Assyria's 26 games per size).
- **Next:** the AI should decline Ambush (and a forward Scout spot) when that puts the unit inside the Charge reach of several enemies, then re-measure; replay games to see how light cavalry die; why the AI's Charges fail so often; Sumer's idle lines; the unfinished game.

### Ninth AI vs AI playtest (2026-12-03, Scouts and Ambushers on the flanks; round robin 5 at 1500)
Same seeds and runner as round robin 4's baseline (`tools/balance/bal4-1500-baseline.json`), AI v0.11.93 (`bal5-1500.json`). What changed (Kevin's playtests: Major Terrain, even a Marsh, is no barrier to foot Scouts and Ambushers, and the battle line spans nearly the whole board, so flanks come through the terrain):
- **Who can Charge a spot:** a Closed Order unit makes one 45° Alignment turn in a Charge and can't About Face, so the AI no longer counts it as able to Charge a unit standing well off its side or behind it.
- **Scout and Ambush spots are scored** (all of them, not just shooting Scouts): safety from who can really Charge it, the flank or rear of Closed Order enemies (more for a Phalanx, pikes, slow and Unwieldy units), shooting distance, and ground (Major Terrain costs foot units little here). Foot Ambushers always Ambush now; mounted ones only when at most one enemy could reach them.
- **Moves** value standing in an enemy's flank or rear.
- **Deployment:** the line units a flank attack hurts most take the middle of the line, the least sensitive the end on the Major Terrain's side.

| (182 games each) | Round robin 4 | Round robin 5 |
|---|---|---|
| Ambush: units / removed / caused per 100 pts | 26 / 69% / 15.9 | 282 / 76% / 17.5 |
| Scout: removed / never fought / caused per 100 pts | 71% / 8% / 9.6 | 62% / 14% / 12.8 |
| Scout and Ambush: Morale value lost (of their own) | 101% / 96% | 89% / 112% |
| Deployed normally: removed / caused per 100 pts | 30% / 11.6 | 26% / 10.7 |
| Phalanx units: removed / Morale lost / caused per 100 pts | 12% / 19% / 7.1 | 12% / 19% / 4.9 |
| Army Morale lost per side, idle units, refused moves | 58%, 19%, 8 | 55%, 19%, 3 |

- **Ambush is now used (26 units to 282) and hits hardest** of any mode per point, but 76% of Ambushers are still removed. Probe games show two ways they die: Ambushers placed right behind the enemy line (6–8" from the rear of the Pezhétairoi, out of Charge reach when placed) are caught in melee by round 3–4 once the enemy turns or its second line reaches them; and an Ambusher placed in front of Roman archers was shot dead in round 2. The spot scoring weighs Charges, not shooting.
- **Scouts survive more often** (removed 71% to 62%) and cause a third more.
- **Win rates moved most for the Ambush and Scout armies:** Hittites 54% to 69%, Kush 54% to 65%, Alexander and Persia 35% to 42%, Carthage 27% to 38%; Rome fell 65% to 38% and the Aztecs 42% to 27%. With one seed per pairing and side, a few games swing these.
- **Phalanx units lose no more than before but deal less** (7.1 to 4.9 per 100 points): in the middle of the line they may meet the enemy later.
- **Next:** shooting danger in the Scout and Ambush spot scoring; Ambushers that strike and then get clear (or wait for the enemy to be engaged); why Rome and the Aztecs fell.

### Tenth AI vs AI playtest (2026-12-03, round robin 6 at 1500: shooting danger for Scouts and Ambushers)
AI v0.11.95 (`tools/balance/bal6-1500.json`), same 182 games. New since the ninth: #91 (the AI's Scouts and Ambushers face the nearest enemy), shooting danger in the Scout and Ambush spot score, and the AI's shooting danger now knows a Closed Order shooter must turn to shoot outside its front arc. The full write-up, with round robins 4 to 6 side by side, is `tools/balance/report-bal4-6-1500.md`.
- **Ambushers:** removed 76% to 70%, never fought 8% to 2%, and they cause the most per point of any mode (18.4 per 100 points).
- **Scouts:** removed 66% (62% in round robin 5, 71% in 4). The worst are mounted (Pródromoi, Explōrātōrēs, Hippeîs) and Persia's Takabārā, removed in 71–92% of games.
- **Army win rates jump 15–30 points between runs** (Barbarians 31% then 62%, Alexander 44% then 19%; Player 1 won 87, 110, then 92 games): one seed per pairing is too few to read an army's rate from one run.
- **Next:** Ambushers that strike and get clear, or wait until the enemy is engaged; mounted Scouts (decline Scout or a safer spot); two seeds per pairing.

### Eleventh AI vs AI playtest (2026-12-05, round robin 7 at 1500: mounted Scouts in Reserve, Ambushers wait)
AI v0.11.98, builder data 0.52.5 (`tools/balance/bal7-1500.json`), same 182 games. New since the tenth: the ten repriced units; rulings #94 to #96; the AI's charge reach counts Move bonuses; mounted Scouts wait in Reserve; Ambushers wait until round 4 or the first melee; the AI takes the Straight Road's extra 2". Write-up: `tools/balance/report-bal7-1500.md`.
- **Mounted Scouts in Reserve work:** Pródromoi, Explōrātōrēs and Hippeîs went from 77–92% removed to 23–38%, and from about −8 to −3 swing per game.
- **The Ambusher wait did nothing:** still 71% removed, 18.0 caused per 100 points. The first melee (usually round 2) ends the wait.
- **Styw** (9 → 11 points) went from one of the best units to break-even; Narkabāti is still near the top.
- **Mauryan** wins 69%, 69% then 81%, and **Alexander** 44%, 19% then 23%: the only armies consistently out of line.
- **Next:** probe what removes Ambushers, then try strike-and-get-clear; foot Scouts (Takabārā); Mauryan and Alexander with Kevin.

### Twelfth AI vs AI playtest (2026-12-05, probe games: what removes Ambushers)
AI v0.11.99. The same 32 games (8 Ambush armies × 4 opponents, 1500 points), logging every Ambush unit (66 a run), before and after each fix; and 12 games replayed to read the odds at every Charge.
- **The cause:** 49 of 66 Ambushers opened with a Charge into an enemy flank or rear in round 1 or 2, and lost 56 of those 91 Melees. A flank or rear Charge skipped the odds check entirely, so a 6-model skirmish unit would Charge a 20-model block's rear and break. The wait (eleventh playtest) never applied, since a flank Charge was always allowed.
- **The odds predict it:** below 0.9 power odds, flank and rear Charges won 7 Melees of 27; at 0.9 or more, 24 of 27.
- **Fix 1:** a flank or rear Charge now needs 0.9 odds (0.7 if the target is already Locked); fleeing targets are still free. This applies to every unit, not only Ambushers.
- **Fix 2:** Ambush placement only values an enemy's flank the unit could win a Charge into.
- **Fix 3:** backing off from a threat aimed at the mirror of the enemy's centre, so a unit 1" from an enemy could only back off 0.4". It now aims a full move away.
- **Result (same 32 games):** removed 43 → 36 of 66 (65% → 55%); Charged by the enemy in round 2 as its first event 14 → 5 (after fix 1 alone); damage dealt the same (about 4.8 per unit). 0 refused moves, 0 errors.
- Strike-and-get-clear as such wasn't needed: the losses came from bad Charges and the broken back-off, not from staying in contact after a win.
- **Round robin 8** (`tools/balance/bal8-1500.json`, write-up `tools/balance/report-bal8-1500.md`), same 182 games as round robin 7:
  - Ambushers: removed 71% → 57%, Army Morale caused per 100 points 18.0 → 31.2; most Ambush units are now near break-even (Martu still −6.3 a game);
  - 19% fewer Charges by all armies; Kush and Sumer (Ambusher armies) won less, Alexander more;
  - 8 refused moves, all a skirmish unit out of 1" Cohesion trying to Hold (the table lets it only move). Fixed in v0.11.100: the AI offers no Hold then.
- **Next:** foot Scouts (Takabārā: −10.7 a game, 77% removed) with the same probe approach.

### Thirteenth AI vs AI playtest (2026-12-28, getting units into the fight; new AI against old at 2000 points)
AI v0.11.121, builder data before the 0.55.3 bow prices. One player used the new AI and the other the old one (v0.11.119), on 91 pairings of the sample lists, each played with the new AI on both sides.
- **Result:** the new AI won 107 of 182 games (59%, ±4), with an Army Morale lead of 6.7 points (±3.1). No crashes, stuck games or refused moves.
- **What changed:**
  - *Making way:* whoever stands in a unit's way ahead gets the earlier Order Token, and shooters and skirmishers step aside for fighting units.
  - *Fighters pick a quarry* (`quarry`, `eta`): the enemy worth fighting, weighed by how many activations it takes to reach it, turns included. Closed Order fighters plan turn, advance, turn again (`routes`).
  - *Mounted units fight:* Elephants, Chariots and Cavalry that aren't Light or Skirmishing no longer count as shooters. The exception (Kevin): a Chariot whose only long weapon is a bow or crossbow is a missile platform.
  - *Open Order shooters* find a way round friends and impassable terrain to a place they can shoot from (`lightRoutes`).
  - *Scouts and Ambushers* (Kevin's way of playing them): a safe spot beside or behind a slow enemy, missiles from outside its Charge reach, a step away when it turns, and a flank or rear Charge only when it should win. Every choice is weighed in Army Morale (`raidWorth`). Light Warriors that Scout or Ambush go in Open Order. A foot Scout with no missile weapon deploys with the line.
- **Units** (182 games, 1830 units a side):

  | | Fought in melee, old → new | Removed, old → new | Army Morale caused per 100 pts, old → new |
  |---|---|---|---|
  | All units | 57% → 56% | 34% → 28% | 13.5 → 14.9 |
  | Scouts and Ambushers | 79% → 51% | 57% → 41% | 20.7 → 38.4 |
  | Mounted | 49% → 60% | 32% → 30% | 15.0 → 13.8 |
  | Closed Order foot | 60% → 59% | 31% → 27% | 10.4 → 11.6 |
  | Other Open Order foot | 42% → 36% | 32% → 20% | 33.7 → 30.8 |

- **Findings:** most of the gain is Scouts and Ambushers, who shoot more and cause nearly twice as much. Mounted units reach melee more often but cause no more per point. 13% of units still neither fight nor shoot, the same as before.
- Army Morale caused leaves out Break Tests and Fleeing, so it flatters shooters.

### Fourteenth AI vs AI playtest (2026-12-29, v0.11.124: preferred targets)
- **What changed** (Kevin: units should have preferred targets that suit their weapons):
  - `edge`: how well a unit's melee weapons suit an enemy, from Accuracy, Strength and saves (Cleaving Blade, Sunder and so on), the ranks its Reach adds and its Collision Hits. An enemy hit on its flank or rear loses both (#86). `odds2` adds this to size, Training and armor wherever the AI judges a fight.
  - `meleeChoices`: each unit picks the weapon and target worth the most Army Morale, counting Damage, Melee Suppression, striking first and a Parrying Blade on Hold. Against a person, the AI's picks are filled in on the Melee panel.
- **Result:** 199 of 364 games on the first half of the round robin, then 193 of 364 on the other half: 392 of 728 (54% ±2). Army Morale lead +1.5 (±1.4). A small gain.
- **Simpler versions** that ignored Reach, Collision, flanks and Suppression won 53% and 51% (±3) of 364 games.

### Fifteenth AI vs AI playtest (2026-12-29, v0.11.127: choosing the Major Terrain)
All at 1500 points, with the 1500-point sample lists.
- **Center or side** (819 games: 91 pairings, each type at the side and in the center, and no terrain): about the same Charges landed, Army Morale lost and close games either way, so #90 allows the center again. Chariots and Elephants lost 33% of their own Army Morale with no terrain, 36% in Sand and 42 to 54% in the other types.
- **What changed:** the AI picked the type and location at random. Now `majorValue` compares what the ground costs each army, and `majorChoice` picks the best (the First Player allows for the opponent's best answer; near-equal picks are random). Kevin: ground that is bad for the AI goes to the side, and it leans toward types its units are Surefooted in.
- **Result:** 390 of 728 games (54% ±2) against the same AI picking at random; 381 of 728 (52% ±2) without Kevin's two additions. A small gain that could still be luck.
- Against an army with far more points in Chariots and Elephants it won 38% (±4), whether it chose the type or the location: terrain alone doesn't stop them.
- **Retinues:** the same armies with their Retinue won 53% (±4) of 168 games against themselves with it swapped for melee units of about the same points. Playing Retinues more boldly made no clear difference (51 to 52% ±4), so that AI was not kept.

## First version scope
- One difficulty level. The AI plays one side and uses a premade army list written for it, with an AI-friendly Command deck.
- Later: building its own list, more difficulty levels (range error, less randomness, deeper look-ahead), two AI players (useful for automated test games), and better Command card play.

## Open questions
- Is the unit type enough to set the profile, or should the Army Book data carry an AI hint per unit (for example "anchor", "flanker", "screen")?
- How far ahead should it look? Probably one activation, plus a check on the enemy's likely reply (the Run token case above).
- Starting weights will need tuning in AI-vs-AI test games. Two AI players would make that much faster, so they may be worth building early.
