# Digital table: rulings and open questions

Every rules question that came up while building the digital table (`table/`), in one place for review. Each entry says what the rule question was, what was decided, and what the table does. Section 1 is decided by Kevin. Kevin is collecting rulings here and the rulebook is not edited until he says so; section 2 lists choices the table made where the rulebook is silent, which still need a yes or a change; section 3 is still open; section 4 lists the rulebook text that should change as a result.

Last updated 2026-11-30 (Milestone 7, unit special rules; rulings #6, #14, #15, #19 to #54 from Kevin's rulebook review).

**For the table session: rulings decided but not built into the table yet.** All built 2026-11-30 (58 scenarios pass); see the notes on each. Kevin wants every decided ruling used by the table now, even before it reaches the rulebook (Rulebook 1.1 will collect them later). Build these, then tick them off here:

- [x] #54 Musician and Commander Special Moves: up to 1" (not exactly 1"), and the turn up to 45°. Built: after a Musician or Commander shift, −¼″ / +¼″ buttons trim it (up to 2″ with Trumpets of the Divisions); its turn is trimmed with −5° / +5° or Shift+Q / E.
- [x] #53 Closed Order alignment (Charge steps 1 to 4) stops at any terrain feature the unit isn't already in, attacker and defender alike; alignment never triggers terrain hazards. Built: hazards for a Closed Order versus Closed Order Charge count the Charge move only. Also fixed: a unit that doesn't move (a defender others pile onto) no longer takes terrain hazards.
- [x] #51 Changping lasts until the end of the Morale Phase (check contact at each Break test or Rally). Built: played at the start of the Combat Phase, it lasts until the end of the Morale Phase; contact is checked at each Break test and Rally.
- [x] #52 Trumpets of the Divisions: the unit keeps its Hold token. Built: on Hold, a unit with a Musician can make its Special Move (up to 2") from the move panel and keeps its Hold token.
- [x] Bow of the Kushite King: the player picks the (up to 2) Pḏtyw units, not the table. Built: the player picks them in the window.
- [x] #49 Bribed Mercenaries: no Collision Hits; Rally to the Standard and Ndr do not lift Mass Panic (the table currently does both the other way). Built: a bribed unit makes no Collision Hits; Rally to the Standard and Ndr no longer lift Mass Panic.
- [x] #48 Scorching Heat: Elephants count as Armor Value 1. Built.
- [x] #41 Stampede: Feign moves don't trigger the split; an Elephant charging a friendly unit tramples it one-sided (attacks and Collision Hits, Break tokens, no strikes back, Army Morale lost as normal), then is placed 1" away; no Melee. Built: Feign moves never mark a unit for Stampede; a Stampeding Elephant targets the closest unit it can see, friend or foe, and on a friend makes its attacks (and any Collision Hits) one-sided with the Break tokens of a charge, then is placed 1" back the way it came. #42 and #43 already matched the table; #44 waits for the card.
- [x] #40 Rename Run Them Down to Stampede in the table (rule name and messages). Built with Milestone 8, which also automates Stampede and Furious. The army data (data/armies.js) and js/rules.js still say Run Them Down, so the table reads either name and always shows Stampede.
- [x] #14 Fleeing: keep the table's free About Face at the start (when it turns the unit toward its edge). Any other turn costs Move as normal (Turn Template, 1" each) out of the flee distance; check that the route never slides a Closed Order tray sideways or turns it for free. Built: a Closed Order flee route is now made only of straight-forward legs and Turn Template turns (45° at most, 1" + Unwieldy each, the normal turning rules incl. Wheeled Vehicle), paid out of the flee distance, with the divided-move rounding (#5). The free About Face happens only if it turns the unit toward its edge. (The Milestone 6 route used to slide trays diagonally; that is gone.)
- [x] #15 Fleeing: may end touching a friendly unit, never overlapping one, never within 1" of an enemy; destroyed only if there is no such place. Built.
- [x] #20 A unit with a Flee token takes no Break test; Break tokens gained while fleeing count against its Rally. Built.
- [x] #23 On the Move: an Open Order unit that only turns takes no penalty. Already so: turning only counts as moving for Closed Order units (Unwieldy still counts an Open Order turn, as its own rule says).
- [x] #24 Open Order turning may not leave a model out of Cohesion or overlapping another model. Already so: Cohesion and models overlapping are checked where every move ends, Hold included.
- [x] #25 Terrain hazards on every forced move (Flee, Bump, Push, Withdraw, Feign Retreat, Commander and Musician moves) and on a Closed Order turn in place; Stony Plain, Marsh, Woodland and terrain following their rules. Built: an About Face and Commander or Musician special moves now count too; Flee, Bump, Push, Withdraw and the Feign move away already did.
- [x] #26 Open Order models may pass through models of their own unit (not end overlapping). Already so.
- [x] #27 The 1" from enemies is checked only where a move ends; no path through an enemy unit, including between the models of an enemy Open Order unit. Built: an enemy Open Order unit blocks paths across the whole area its models cover (for moves, charges, Bumps, Flees and Feign moves). The 1" was already checked only at the end.
- [x] #28 War engine bases by class: Light 40×40, Heavy 60×60, Massive 60×80 mm; Carroballista 40×60 mm. Built.
- [x] #29 An Open Order model may pass through a gap between impassable features if its base fits; a Closed Order tray may not. Already so: the geometry lets a base through any gap it fits.
- [x] #30 Firing arcs: Mounted Fire (Cavalry, Chariots in Closed Order shoot at anything outside the rear arc, the front arc mirrored) and Elevated Crew (Elephants ignore Firing Angle). Built: the Shooting Step names the rule that applies.
- [x] #31 Parthian Shot ignores Firing Angle; its -2 replaces On the Move. Built.
- [x] #34 A goaded unit may also shoot Shooting Platform weapons at targets within half range. Built, and Shooting Platform's own rule (no On the Move within half range) is now applied everywhere; it was missing.
- [x] #35 A Fleeing Chariot or Elephant that attempted a Rally (failed or not) may not shoot that activation. Built: a Fleeing Chariot or Elephant that can shoot gets a Shooting Step with a "Try to Rally itself" button; any attempt ends its activation. Other Fleeing units still try to Rally automatically.
- [x] #39 A Closed Order turn may swing past the board edge mid-turn if the unit ends wholly on the board (only the board edge: not through units or impassable terrain). An Open Order model may poke past the edge while turning only if it moves back wholly onto the board in the same move; nothing may end partly off the board (a Hold turn must stay on it). Built: Closed Order turns (activation moves, Commander and Musician turns, a Charge's Alignment turn, a goaded unit's turn, flee turns) may swing past the edge mid-turn but must end the turn on the board; an Open Order model that turned with a corner past the edge may move back on; ending partly off the board is refused, Hold included.
- [x] #37 Character Army Morale for the opponent: each character counts, capped at the opponent's Starting Army Morale. Built.

Already matching the table: #21, #22, #32, #33, #36, #38 (the table works out the route exactly). Also built: #47 (Running Stele is a flat +1 Move for Warrior, Light Warrior and Skirmishing Warrior units) and #50 (the end-of-Orders pause, shown like a response window).

## 1. Decided

| # | Question | Ruling | Date |
|---|---|---|---|
| 1 | Does "within X inches" include exactly X? | Yes, inclusive everywhere. Ending exactly 1" from an enemy counts as within 1" and is illegal. | 2026-11-29 |
| 2 | Is a unit "within" something if only part of it is? | Yes, any part counts, everywhere, including terrain: a unit with any part in a Stony Plain, Marsh or Woodland is in Difficult Terrain and loses the abilities that terrain negates. | 2026-11-30 |
| 3 | Muriq-Tidnim and Līlia: placed "within 6" of your deployment zone". Any part or wholly? | Wholly within 6", an exception to #2. The cards should say so. | 2026-11-30 |
| 4 | The Fossa "starts in your deployment zone". | Only one end has to be in the zone (because of its special wording). | 2026-11-30 |
| 5 | Divided moves: "each part of the move is rounded up to the nearest inch". Does the last part round up too? | No. The round-up exists only so a part before a turn or ability never has to be measured to a fraction to know what's left. Only a part *before* a turn or ability rounds up; the last part is exact (2.3" of a 2.5" move is fine). A turn followed by one move, e.g. a Charge after an Alignment turn, rounds nothing. **Needs a rulebook change** (see section 4). | 2026-11-30 |
| 6 | Rolling Wagons: does the 1" spacing between impassable features apply between the three wagons themselves? | Yes, confirmed 2026-11-30 (see #29): skirmishers can slip between the wagons; the Wagon Laager is the sealed option. | 2026-11-29 |
| 7 | Do terrain hazards (Stony Plain hits, Marsh and Woodland Break Tokens, Līlia) apply to charges, Pile In, Bumps and Combat Moves, or only to activation moves? | Every kind of movement. A defender's Pile In might be exempted later. | 2026-11-30 |
| 8 | An angled charge whose corner touches the charged side's corner: has it reached the charged side? | Yes, corner contact counts (Appendix I covers it). | 2026-11-30 |
| 9 | Open Order Pile In: how do models that can't reach contact keep Cohesion? | They follow a neighbour's move (no extra movement allowed). | 2026-11-30 |
| 10 | A failed Open Order Charge: may all the models move by the same vector? | Yes. | 2026-11-30 |
| 11 | Orders Phase: the rulebook alternates placing Order Tokens one at a time. | The table lets each player place all their tokens at once on a secret screen. It works out the same (every unit gets one face-down token) and avoids passing the device for each token. A deliberate deviation for hotseat play. | 2026-11-29 |
| 12 | Break test: "if the unit was not Locked in Combat" removes all tokens. Locked when? | At any point this round. A unit that fought and was pushed apart still removes only 1 token. | 2026-11-30 |
| 13 | Does a natural 1 fail a Rally test? | Yes: a Rally is a kind of Break test. The rulebook should say so. | 2026-11-30 |
| 14 | Fleeing: does a Closed Order unit pay to turn toward its edge or around obstacles? | Before it moves, a fleeing Closed Order unit makes a free About Face if that turns it toward its Friendly board edge (as for Feign Retreat). Every other turn follows the normal turning rules (Turn Template, 1" each) and its cost comes out of the flee distance. (Corrected 2026-11-30: an interim version gave free turns along the whole route, about the tray's centre. Kevin never asked for that, and a tray can't be turned accurately about its centre at an arbitrary angle on a real table.) | 2026-11-30 |
| 15 | May a fleeing unit end within 1" of an enemy, or only not touching it? | It may not end within 1" of an enemy (inclusive, per #1). It may end touching a friendly unit, but not overlapping one. A unit that can't find such a place to stop is destroyed. (Amended 2026-11-30: touching a friendly unit is fine.) | 2026-11-30 |
| 16 | Initiative bonuses (Commander, Army Musician, Army Standard Bearer, Tactician): do they count while the unit waits in Reserve? | No, only while it is on the battlefield. | 2026-11-30 |
| 17 | Reserves: exactly where does an arriving unit go? | It touches its friendly board edge, or a side edge with the whole unit inside its own half. | 2026-11-30 |
| 18 | A Barbarian unit's people (Celtic or Germanic) for Essedon and Teutoburg. | Read from each unit's "Tribe" rule text; the Agrestēs are neither. | 2026-11-29 |
| 19 | Open Order bases. | Table only: the table uses the listed square or rectangular base for now. The rulebook still allows round bases for Open Order units. | 2026-11-29 |
| 20 | Do fleeing units take Break tests? | No. A unit with a Flee token takes no Break test. It lost its Break tokens when it broke; any it gains while fleeing (Mass Casualties, terrain hazards, cards) count against its Rally test. | 2026-11-30 |
| 21 | A Rally is a Break test (#13): do Break test bonuses (Monument, Wagon Laager, Hold) apply to it? | No. A Rally uses only its own modifiers; it follows the Break test rules only for the natural 1. | 2026-11-30 |
| 22 | One term for eliminated / destroyed / Eradicated / removed from play. | "Eradicated" stays the name of the 0% Health category. "Destroyed" means removed from play for any reason (Eradicated, running off the board, trapped while fleeing) and replaces "eliminated" and "removed from play", so a unit's Special Character Army Morale is given up however it dies. | 2026-11-30 |
| 23 | On the Move (-1 Accuracy after moving, "including turning"): does an Open Order unit that only turns its models take it? | No. Turning does not count as moving for Open Order units; On the Move should say "including turning, for Closed Order units". | 2026-11-30 |
| 24 | Square and rectangular bases reach farther at the corners, so turning an Open Order model in place can take it out of Cohesion (20 mm squares 0.9" apart corner to corner end up about 1.06" apart after a 45° turn) or into another base. Turning is free and allowed during Hold, so nothing checks it. | A model may not turn if that leaves it out of Cohesion or overlapping another model: turn it less, or move it closer first during a move. Add an appendix diagram: in Cohesion corner to corner, the 45° turn that breaks it, the legal options, and a 25×50 cavalry base swinging into a neighbour. | 2026-11-30 |
| 25 | Do terrain hazards apply to forced moves and to turning? (extends #7) | Yes, every kind of movement: Fleeing, Bump, Push, Withdraw, Feign Retreat, Commander and Musician Special Moves, and a Closed Order turn in place (turning counts as moving for Closed Order). Same for every terrain effect: Stony Plain (Break token and Strength 6 hits), Marsh (2 Break tokens), Woodland (2 Break tokens), and terrain that follows their rules (Crumbled Ruins, Flooded Fields, Chinampas). | 2026-11-30 |
| 26 | May Open Order models move through other models of their own unit? | Yes. "No unit may move through another unit" is about other units. They may not end overlapping. | 2026-11-30 |
| 27 | Is the 1" from enemies checked along the move or only at its end? | Only where the move ends, not along the way or at a pause to turn or use an ability. A move still cannot pass through an enemy unit, and slipping between the models of an enemy Open Order unit counts as passing through it (the Bump rule treats a loose formation as one body). | 2026-11-30 |
| 28 | War engine bases ("As Needed" in the base size table). | By class: Light 40×40 mm, Heavy 60×60 mm, Massive 60×80 mm (the elephant base). A profile may override it for an unusual model: Carroballista 40×60 mm (mule cart). | 2026-11-30 |
| 29 | Is the 1" gap between impassable features meant to be passable? | Yes, deliberately: an Open Order model may pass through any gap its base fits through (20 mm infantry, 25 mm round, or a cavalry base lengthwise), and a Closed Order tray cannot. | 2026-11-30 |
| 30 | Firing arcs for Closed Order Cavalry, Chariots and Elephants (all Closed Order units shot only into the front arc). | Two new named unit-type rules, listed with the type like Evasion and Toughness. **Mounted Fire** (Cavalry and Chariots): in Closed Order the unit may shoot at any target outside its rear arc, the area behind its tray between lines at 45° from its rear corners (the front arc mirrored). **Elevated Crew** (Elephants): the unit ignores Firing Angle. Formed infantry keep the front arc. A modest buff to chariot archers, Closed Order cavalry shooters and elephants: watch in playtesting before repricing. Names to confirm. | 2026-11-30 |
| 31 | Parthian Shot on a Closed Order unit: after Feign Retreat the target is behind the unit, outside any firing arc. | Parthian Shot's attacks ignore Firing Angle, so with Mounted Fire (#30) the rear arc is exactly what it adds. Its -2 Accuracy does not stack with On the Move's -1: the -2 is the penalty for shooting while running away. | 2026-11-30 |
| 32 | Feign Charge / Retreat by an Open Order unit (no Pile In): what do the models other than the Leader do? (was E) | They move with the Leader as a block, by the same vector (as #10), then all move away. | 2026-11-30 |
| 33 | A Feign move away that can't get clear: does the unit stay in contact? (was F) | Yes: the feint went wrong and it stays in the Melee. It can't be ruled out in advance, since a Charge is declared without measuring. | 2026-11-30 |
| 34 | A goaded unit that hasn't activated "cannot move or Run": may it still Hold or Charge? (was G) | No action at all; it keeps its Charge token. It may shoot only weapons it can use without penalty while moving: Throwing Weapons, and Shooting Platform units at targets within half range (not only Throwing Weapons, as the table first had it). | 2026-11-30 |
| 35 | Does a failed or attempted Rally stop a fleeing Chariot or Elephant from shooting (Stable Firing)? (was H) | Yes, any attempt stops it, as Psychology says ("a unit that attempted to Rally ... may not Shoot"). Rallying is optional, so each activation the player chooses: try to Rally, or shoot. Shooting's "Rallied itself or another unit" should say "attempted to Rally". | 2026-11-30 |
| 36 | A Fleeing unit that wins "must Withdraw as far back as possible": is that the winner's one Combat Move? (was I) | Yes. Every Fleeing unit on the winning side withdraws and no other Combat Move is made: the rout wastes the win. | 2026-11-30 |
| 37 | Characters whose loss gives the opponent Army Morale (Lord, Musician, Standard Bearer, Army Standard Bearer, Army Musician, Commander): several on one unit, and can it go above Starting Army Morale? (was J) | Each character counts, but the opponent's Army Morale can't rise above its Starting Army Morale (with the draft 6-round ending, Morale % decides the game). | 2026-11-30 |
| 38 | Fleeing takes "the shortest route" to the edge: how exact must players be? | A judgment by eye, not a calculation. The controlling player moves the unit along what looks like the shortest way to its Friendly board edge, around anything it can't cross. If the players disagree, roll off and the winner picks the route. The table computes the route exactly, which is fine. | 2026-11-30 |
| 39 | A Closed Order unit near a board edge turns with the Turn Template, and part of the tray would swing past the edge during the turn. | Allowed, as long as the unit ends the turn wholly on the board. Swinging past the edge mid-turn isn't moving off the board (Movement, rule 3: no unit may willingly move off the board). Only the board edge gets this leeway: a turn still may not swing through another unit or impassable terrain. The same goes for an Open Order model turning in place: a corner may poke past the edge only if the model then moves back wholly onto the board in the same move. No model or unit may end a turn or a move partly off the board, so a model that turns without moving (during a Hold, for example) may turn only as far as keeps it wholly on the board. **Changed 2026-12-01 (Kevin):** a Closed Order turn may also *finish* partly off the board if the rest of the same move (or Charge) brings the unit wholly back on, as for Open Order models. A straight move may not step off the board, and the move or Charge must end wholly on it (a Charge that would fail partly off the board is refused). | 2026-11-30 |
| 40 | Rename Run Them Down: it is only used by scythed chariots (Raθā-Dāça) and by Elephants through Furious at Half Strength. | Renamed **Stampede**: after its first charge each model becomes its own unit and must charge the closest enemy every activation or Run toward it. Furious reads "gains Stampede and Suicidal". Update the rulebook (Special Rules, Action Tokens' Locked in Combat note, Elephants: Furious), js/rules.js, the Raθā-Dāça's rules in data/armies.js, and the table. | 2026-11-30 |
| 41 | Stampede (was N): does a Feign Charge or Feign Retreat count as "charges or is charged"? How does an Elephant's charge into a friendly unit ("friend or foe") resolve? | Feign moves don't count. A Stampeding Elephant that charges a friendly unit tramples it, one-sided, with no Melee: the Elephant makes its attacks and Collision Hits, the friendly unit gains Break tokens as for any charge and does not strike back, its controller loses Army Morale for the Damage as normal, and the Elephant is then placed 1" away. No winner or Combat Move. Historically troops scattered or opened lanes rather than fight their own elephants; the counter was the mahout's chisel (Mallet and Chisel). | 2026-11-30 |
| 42 | Dividing attacks between enemies in base contact (was L). | Freely, by number of attacks, among all the enemies the unit touches, not model by model; an Open Order model may attack any enemy its unit touches. Weapons used in conjunction follow the split in proportion; character bonus attacks count with the main weapon. | 2026-11-30 |
| 43 | Defending a Wall (was M): Collision across the wall, and an Open Order defender whose models can't all reach it. | Neither unit gets Collision across a wall. Open Order models that can't reach the wall still move their full Move toward it; the Charge fails only if no model reaches it. | 2026-11-30 |
| 44 | Mallet and Chisel (was O) says "would gain Run Them Down and Suicidal". | Reword it to Stampede with #40. The table will offer the choice when the card is built. | 2026-11-30 |
| 45 | The Straight Road (Qin): does it have to stay in your deployment zone? | No, like the Fossa (#4): it is anchored at your board edge and runs 24" toward the opposite edge, so its far 12" lies outside your 12" zone, as its card already says. The pattern: features a card anchors in your zone (Fossa, Straight Road) may run out of it; area markers placed "within X" (Līlia, Muriq-Tidnim) must be wholly within (#3). | 2026-11-30 |
| 46 | Hot-seat play and reactive cards (was P): cards that answer something ("Play when...", "Play after...") need a moment to be played, without a pause giving away the hand. | A response window opens whenever the deciding player's deck (shown before the game, so public) still has an unplayed copy of a card that answers what just happened; the game waits while that player checks their hand on the pass screen and plays it or declines, so the pause reveals nothing new. Decided by Kevin in the table session; built. | 2026-11-30 |
| 47 | Cards that give "+1 Move" (was Q): does a Run or Charge (twice the Move) gain +1 or +2? | +2: the card raises the Move value. Reword The Running Stele: "friendly Warrior, Light Warrior and Skirmishing Warrior units gain +1 Move" (its "+2 Move while they have a Run Action Token" would have given +4 to a Run, and it left out Skirmishing Warriors). | 2026-11-30 |
| 48 | Downpour and Scorching Heat (was R). | Downpour: Chariots get only the Difficult Terrain effects (no Hold or Charge bonus), not the Move limit, which belongs to Stony Plain, Marsh and Woodland. Scorching Heat: reword "Elephants count their crew's armor instead" to "Elephants count as Armor Value 1" (no profile records crew armor). | 2026-11-30 |
| 49 | Bribed Mercenaries and Collision; Rally to the Standard, Ndr and Mass Panic (was S). | A bribed unit causes no Collision Hits: they are attacks, and it "makes no melee attacks". "May be Rallied by any of your units" does not lift Mass Panic's ban: only a Noble does that. | 2026-11-30 |
| 50 | Change of Orders ("at the end of the Orders Phase") and Brq ("before the Initiative roll") in hot-seat play (was T). | A short end-of-Orders-Phase step before the Initiative roll, offered only when a deck (public) still has such a card, like the response windows (#46). | 2026-11-30 |
| 51 | Changping (was U) lasts "until the end of the phase", the Combat Phase, where no Break tests or Rallies happen. | It lasts until the end of the Morale Phase; reword the card. Contact with 2 or more friendly units is checked at each Break test or Rally, since Combat Moves may have separated the units. | 2026-11-30 |
| 52 | Trumpets of the Divisions (was V): does a unit that makes its Musician Special Move while holding keep its Hold token? | Yes, as Shields of Lagash says; reword the card to say "It keeps its Hold Action Token". | 2026-11-30 |
| 53 | Closed Order alignment after a Charge can slide or rotate a unit into terrain: a wide chariot unit centring on a narrower target parked beside a Stony Plain is pushed into it, taking the hazard (#25) and counting as in Difficult Terrain (#2). | Terrain stops alignment, as enemy units already do: no rotation or slide in the four alignment steps may carry a unit into a terrain feature it isn't already in. If the attacker can't centre, it stays off-centre; step 4 may still slide the defender to centre if it isn't touching another enemy unit (and the defender can't be slid into terrain either). The Melee happens either way, and alignment never deals terrain hazards. Open Order pile-ins are unchanged, since those models choose where they go. | 2026-12-01 |
| 54 | Musician and Commander Special Moves: forced 1" or up to 1"? And the "turn once"? | Optional, and up to 1" (Trumpets of the Divisions already says "up to 2” instead of 1”"). The turn is up to 45°, like any Turn Template turn. The same for the Commander's Special Move. | 2026-12-01 |

## 2. Choices the table makes: to confirm or change

The rulebook doesn't say, so the table picked the reading below. Each one is easy to change.

**Weapon text (2026-12-01)**
- Dāça: the enemy units in the Melee take one Fear Test for each unit using it, before its attacks; failing has no other effect. The chariots that attacked with it are destroyed after the Melee's Damage is worked out, and that loss doesn't count as Damage in deciding who won the Melee.
- Kamanda: the bonus Akīnakah Kamna attacks use only the weapon's own profile at -1 Accuracy (no Hold, Charge or other Melee modifiers), and their Damage is added to the shot's.

**Bumped Open Order models (2026-12-01)**
- The controlling player places each Bumped model by hand (the table offers its own placement first). Limits the table checks: each model ends within its unit's Move of where it stood, the unit stays in Cohesion, nothing overlaps, no model touches the charger, and no model ends within 1" of another enemy unit. These limits are the table's reading: the rulebook only says the player places the models.

**Psychology (Milestone 6)**
- Difficult ground on a Flee route limits it to the unit's Move, as for a Run, and terrain hazards apply.
- Open Order models flee keeping their formation. Stray models (out of Cohesion) flee toward the edge too and must end within 1" of the main group, or the unit runs off the board.
- Units flee one at a time in Initiative order, then roster order.
- A fleeing unit takes the shortest route around enemies and terrain it can't cross, toward its own board edge, as far as it can.
- Mass Panic: Mercenary and Levy units fail Break tests automatically (no roll).
- Monument (+2) and Wagon Laager (+1) apply to Break tests; the Wagon Laager also to Fear tests. See the open question in section 3 about Rally tests.

**Charges and melee (Milestone 5)**
- Each unit attacks one enemy (no splitting attacks between several). Note: the rulebook does let a unit divide its attacks between all the enemy units in base contact with it (Melee, opening paragraph and Attack Rolls), so this is a deviation to list like #11 or to fix, not a gap in the rules, and the table picks the Collision target when several enemies touch the front.
- The table picks the Leader for an Open Order charge or shot, the Focus model when charging Open Order, and which side a Closed Order unit is Bumped to. Bumped Open Order models all step to one side.
- A Pile In where non-impassable terrain is in the way isn't handled.

**Unit special rules (Milestone 7)**
- Feign Charge / Feign Retreat, Open Order: with no Pile In, the Leader alone would be in contact and the rest left behind, so the rest of the unit moves with the Leader by the same vector (as in ruling #10) if it has room. Otherwise the unit can end out of Cohesion. See question E.
- Feign move away: if the unit can't get clear at all it stays where it is, still in contact (so it is in the Melee). See question F.
- Goading: the chasing unit's turn toward the goader is free, at most 45° (an Alignment turn). A goaded unit that hasn't activated takes no action when it does (keeps its Charge token, no Hold). It may shoot only weapons usable without penalty while moving (#34): Throwing Weapons, and Shooting Platform units at targets within half range.
- Skirmish Captain: the fall back is always as far as possible (up to its Move), directly away from the charging unit's centre. If the charger can no longer reach it, the table always takes the "may charge the first enemy in its path" option when that Charge would succeed. Later: make it the charging player's choice.
- Throwing while Locked: the Hold token is removed at the unit's activation whether or not it throws (a Hold token lasts until the next activation).
- A Fleeing Chariot or Elephant chooses each activation: try to Rally itself, or shoot (Stable Firing) (#35).
- A Fleeing winner's forced Withdraw is that Melee's Combat Move: every Fleeing unit on the winning side withdraws, and no other Combat Move is made. Open Order units withdraw directly away from the enemies they touch. See question I.
- Characters' Army Morale for the opponent: each such character on the unit gives its Training, capped so the opponent never rises above its Starting Army Morale (#37). Any removal counts, as #22 says.
- Suicidal: a unit Eradicated after the Combat Phase (for example by terrain while Fleeing) stays until the end of the next Combat Phase.
- Army Musician: offered at the start of the Combat Phase even when there are no Melees (it still changes Hold tokens for the next round).
- A unit Locked in Combat can't Rally another unit (it "takes no action").

**Split attacks, walls, Stampede (Milestone 8)**
- Dividing attacks: the player gives how many of the main weapon's attacks go to each enemy in base contact; weapons used in conjunction (Horses) follow the same split in proportion; character bonus attacks are part of the main weapon's count. An Open Order unit's attacks may go to any enemy the unit touches, not only the one each model touches. See question L.
- Defending a Wall, Open Order defender: each model moves straight toward the nearest point of the wall, up to its Move; models that can't reach it still move their full Move toward it (possibly out of Cohesion), and the Charge fails only if no model reaches the wall. See question M.
- Across a wall neither unit gets Collision (no side of either unit touches the other). See question M.
- Stampede: the unit splits at the end of the Combat Phase in which it first charged or was charged (a Feign Charge or Feign Retreat doesn't count). Any Health remainder goes to the first new units (the rules let the player assign it); Special Characters stay with the first new unit. A new unit with no enemy in sight activates as normal but can't Hold. A new unit that is Locked in Combat takes no forced action (as Action Tokens says). See question N.
- Furious: an Elephant unit gains Stampede and Suicidal the moment it reaches Half Strength, so Suicidal already applies to the Damage that took it there or beyond.

**Command cards (Milestone 9)**
- A card that names no timing may be played between two unit activations, or at the start or end of any Phase except the End of the Round: the table allows it whenever nothing is half done (no unit mid-activation or in its Shooting Step, no Combat Move or goading choice pending, no Reserve unit mid-move).
- "Play before the Initiative roll" (Brq) is treated as the end of the Orders Phase, since the table rolls Initiative as the Activation Phase starts.
- "At the start of a round" means its first phase (Reserves, or Orders) before any unit has arrived or any Order Token is placed.
- A rule granted "until the end of the round" is removed at the End of the Round Phase (only the copy the card gave: a unit that has the rule of its own keeps it).
- Hold the Line and Wall of Shields apply to the units that qualify when the card is played.
- The Colors Must Not Fall: the 1 Damage goes through the Health table as normal (Army Morale for a lower category).

**Response windows (#46)**
- The windows and their moments: Trumpeting Charge when an Elephant declares a Charge (before anything is measured); Staggering Impact (target had a Hold token and Unit Strength allows) and Breaking the Ranks (Elephant into Closed Order) right after the charge makes contact, which gives the same result as before Collision and Break Tokens since neither depends on the Hold token; Bow of the Kushite King after a resolved Shooting attack; Golden Spearmen when a Mešedi unit enters Half Strength (the removed models and its 2 Break Tokens are restored); Raid the Baggage when a unit's move or charge ends touching the enemy's board edge; Disengage and Flaming Ammunition at the start of the unit's activation.
- Reactive cards can only be played in their window. Bow of the Kushite King and Flaming Ammunition are played as text for the players to resolve.
- Disengage moves a Closed Order unit straight back up to 2" (an Open Order model directly away from the closest enemy it touches), as far as it can end clear of every unit.

**Command cards, second pass**
- Scorching Heat: Armor Value without the unit type's bonus (Elephants: 1, #48).
- Single Combat: the challenged player answers on the shared screen (accepting or refusing is not secret). The +1 Accuracy applies to the winner's melee attacks for the rest of the round.
- Fire Brands: the Hits ignore Shield armor by lowering the save by the Shield's Armor bonus; Models in base contact: an Open Order unit's touching models, or a Closed Order unit's front rank. Burning Obstacles are not automated.
- Druidic Curse: the enemy units are tested in the order the player picks them.
- Bow of the Kushite King: the player picks the Pḏtyw units (up to 2); each shoots with its first ranged weapon, ignoring its own Action Token, only at the attacker.
- Riposte: the extra attacks at the end of the Melee go to the unit's chosen target (or the first enemy it touches); a unit that never struck with its Parrying Blade makes all its Riposte attacks then.
- Visa: "each Hit that causes damage" is counted as each point of Damage (each unsaved wound).
- Thousand Gods of Hatti: which units are within 18" of a Mešedi Retinue is decided when the card is played; Levy units pass their next Break test this round.
- Inspiring: the +1 Accuracy is for melee attacks in that Combat Phase.
- Fulcum: the Pīlum's Melee profile is added for the round (Length 6, -1 Strength, no Sunder) to every unit with Testūdō, whether or not it Held.
- Shields of Lagash: "a Shield or Heavy Shield" is any armor piece with Shield in its name; the advance happens as the End of the Round begins, and the card is discarded instead if a friendly shielded unit is Locked in Combat then.
- Caltrops: "each of its models in contact with the strip" is counted as a Closed Order unit's front rank, or every model of an Open Order unit, that moves into the strip.
- Sound the Recall: the losing units Withdraw after the winner's Combat Move, each up to 2" (straight back, or directly away from the enemies for Open Order).
- Hammer of Cannae: "an enemy unit that was already Locked in Combat when this unit declared its Charge" is any enemy unit Locked in Combat at that moment.
- Dogs of War: the -1 applies to every enemy unit in base contact with the Houndsmen while they have a Hold token, against any target.
- Sacred Band: it gains Frenzy and Suicidal on reaching Half Strength and keeps them.
- Furor: a failed Charge still counts as the unit Charging (its token flips after Combat); a Feign Charge or Retreat doesn't.
- Runners: the bonus attacks are offered as the Combat Phase starts, before the Army Musician's choice; the player picks the target or none.
- Fidēlitās: its once-per-game sacrifice (1 Damage and losing the Commander to recover a used Command card) is not automated.
- Fidēlitās: "lose the Army Morale the Commander added" is three times the unit's Training; the opponent gains nothing (it isn't destroyed). Played when a card could be played (between activations, or at the start or end of a Phase).
- Guru: after Half Strength removes its front rank, the next rank's spearmen still don't count as a new front rank for attacks.
- Ipsus: an enemy Cavalry or Chariot move that would end within 6" of the chosen Elephant is refused, unless it is a Charge against it.
- The Eclipse: each Retinue unit's Fear test happens as the round starts; a unit that fails can't give Commander orders or the Army Musician's choice this round, and doesn't count for cards that require its Special Character's unit.
- Paired weapon cards (Mark the Officers, Cut Them Down and the others): both chosen units must use the weapon and be within 3" of each other when the card is played.

**Shooting (Milestone 4)**
- The table removes the rearmost Open Order models at Half Strength (the rules let the player choose).
- Line of fire runs from the tray centre (or the best Leader model of an Open Order unit) to the target's tray centre (or its closest reachable model).

## 3. Open questions

(D was answered by #30 and #31, K by the #15 amendment, E to J by #32 to #37, P by #46, Q to T by #47 to #50, U and V by #51 and #52.)

None right now. Add new ones as a table: | # | Question | Options | Recommendation |

## 4. Rulebook text that should change

- **Divided moves** (#5), a rules change, not just a clarification. Movement: Standard Move, Open Order turning and the opening paragraph; Game Round: Activation. Today's text ("each part of the move is rounded up to the nearest inch", with the 0.8" example) reads as if every part, including the last, rounds up.
- Measuring Distances: one line that "within" is inclusive and means any part (#1, #2), with the Muriq-Tidnim and Līlia exception on their cards (#3).
- Rallying: a roll of 1 always fails (#13); a Rally uses only its own modifiers (#21). Shooting, Cannot shoot: "attempted to Rally" instead of "Rallied" (#35).
- Feign Charge and Feign Retreat: Open Order models move with the Leader (#32); a blocked feint stays in contact (#33). Goading: which weapons a goaded unit may shoot (#34). Fleeing winner's Withdraw is the Combat Move (#36). Special Characters: each counts, capped at Starting Army Morale (#37).
- Breaking step: a unit with a Flee token takes no Break test; Break tokens it gains while fleeing count against its Rally (#20).
- Use "destroyed" for any removal and keep "Eradicated" as the Health category (#22): Special Characters (Musician, Standard Bearers and others say "eliminated"), Fleeing.
- Break test: "Locked in Combat" means at any point this round (#12).
- Fleeing step: a free About Face at the start if it turns the unit toward its edge, any other turn paid for as normal out of the flee distance (#14); the shortest route is judged by eye, with a roll-off if players disagree (#38); not ending within 1" of an enemy (#15). The Fleeing and Rallying diagram's caption still says a fleeing unit loses Army Morale equal to its Unit Strength (now 25% of its Contribution each Fleeing Step, and whatever is left when it runs off the board).
- Shooting: On the Move applies to turning only for Closed Order units (#23).
- Open Order Turning: a turn may not break Cohesion or overlap another model, with a new appendix diagram (#24).
- Terrain: hazards apply on forced moves and Closed Order turns, listed (#25); Placing Terrain says the 1" gap is meant for Open Order models (#29).
- Movement: Open Order models may pass through their own unit (#26); the 1" from enemies is checked only at the end of a move, and a move may not slip between an enemy Open Order unit's models (#27).
- Movement, rule 3, and both Turning sections: a turn may swing part of a tray or model past the board edge if it ends the move wholly on the board; nothing may end partly off the board, so a turn without a move must stay on it (#39).
- Rename Run Them Down to Stampede everywhere, including Elephants: Furious (#40).
- Stampede: Feign moves don't trigger it; a friendly unit charged by a Stampeding Elephant is trampled one-sided (#41).
- Melee: dividing attacks freely among the enemies the unit touches (#42). Walls: no Collision across a wall; Open Order defenders (#43). Mallet and Chisel card: say Stampede (#44).
- Command cards (builder data and Army Book): The Running Stele "friendly Warrior, Light Warrior and Skirmishing Warrior units gain +1 Move" (#47); Scorching Heat "Elephants count as Armor Value 1" (#48).
- Cover: "Core Rules · Version 0.3.18" should say the current version (COVER_VERSION in tools/rulebook-pdf/build.py; the Update History already says 1.0).
- Command cards: Changping "until the end of the Morale Phase" (#51); Trumpets of the Divisions "It keeps its Hold Action Token" (#52).
- Movement, Closed Order Versus Closed Order: "Each movement goes only as far as it can without touching any other enemy unit" or entering a terrain feature the unit isn't already in (#53).
- Special Characters, Musician and Commander: the Special Move is "up to 1”" and the turn "up to 45°" (#54).
- Model Characteristics: war engine base sizes by class, with the Carroballista override shown on its profile (#28).
- Unit Types and Shooting (Firing Angle): new Mounted Fire (Cavalry, Chariots) and Elevated Crew (Elephants) rules (#30), also in the builder's rule glossary (js/rules.js) and the Army Book Quick Reference; Parthian Shot ignores Firing Angle and its -2 replaces On the Move (#31). Maybe a Firing Angle diagram showing the three arcs.
- Reserves: where an arriving unit is placed (#17); Initiative bonuses only count on the battlefield (#16).
- Terrain hazards apply to all movement (#7).
