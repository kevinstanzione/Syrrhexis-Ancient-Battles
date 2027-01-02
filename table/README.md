# Syrrhēxis Table

A top-down digital table for playing Syrrhēxis: Ancient Battles. Like the list builder, it is plain HTML, CSS and JavaScript: no server, no build step. Open `table/index.html`, or `/table/` on the GitHub Pages site.

It reads the builder's own files (`../data/armies.js`, `../js/rules.js`, `../js/calc.js`), so profiles, points, armor, Health, Unit Strength, Army Morale and Command card text always match the builder.

Every rules question and ruling from building the table is listed in [RULINGS.md](RULINGS.md).

## Status: Milestone 9 (battle Command cards)

**New look (2026-12-29, v0.11.126).** The table uses the list builder's fonts and colors and follows the device's light or dark setting. The board is drawn in code (no image files); footprints, facing, terrain borders and distances are unchanged.
- **Unit symbols.** One per model, pointing to the unit's front: a triangle (foot), a chevron (Skirmishers), a double chevron (Cavalry), a spoked wheel (Chariots), a shield with tusks (Elephants) and an X (war engines). A block too small on screen shows one large symbol.
- **Army colors.** Player 1 is red and Player 2 blue. In 2v2, Team 1 is red and gold, and Team 2 blue and purple. They are set in `render.js` (`ARMY`), not in the saved game.
- **Colorblind mode** (Menu, off by default, remembered in this browser) adds a pattern to each army: solid, cross-hatched, speckled or striped. In 2v2, players with red-green color blindness need it to tell blue from purple.
- Names and tokens move to free space beside their unit. Overlap warnings and the line of a shot have light dashes, so they show on a red army.

**2v2 games (2026-12-28, v0.11.114).** Two teams of two play a whole game on one screen: **New Game**, then **Empty 2v2** (import four lists) or **Sample 2v2** (four ready 1650-point lists; every army has one in the Import dialog). The board is 4' × 6', and a side in the rules and the code (`p1`, `p2`) is a team, with two members, `a` and `b`. Each player has their own hand, Order Tokens and board colour; the team shares its zone, Byes, Passes, Initiative roll and Army Morale. On a team's turn both teammates flip a token, and the team picks which unit activates first. Not available in 2v2 yet: online play, the AI and Quick battle. How it works, the open rules questions and what is left are in [2V2-PLAN.md](2V2-PLAN.md).

**Quick battle (2026-12-10).** The Quick battle button now picks two sample lists at random (from different armies) and lets the AI do every setup step for both players: the Major Terrain type and its location (each side picks what suits its army), hands, terrain cards, Scout, Ambush and Reserve declarations, and deployment. It ends ready for Round 1 and takes a few seconds. The old fixed Quick battle (two small armies, the Stony Plain in the centre) stays in `samples.js` as `quickBattle`, because the scenario tests and the AI vs AI runs are built on that board.

**Screen sizes (2026-12-10, [LAYOUT-PLAN.md](LAYOUT-PLAN.md) step 1).** The side columns grow and shrink with the window, and each can be hidden to a thin strip with its ‹ › handle (or keys 1 and 2) so the board gets the room. The top bar never clips: buttons that don't fit move into the Menu, which also has a Text size setting (Auto makes everything larger on screens 2000px and wider, board labels included). In windows narrower than 1150px the Unit and Game log column is a drawer over the right of the board. **Touch (step 2):** pinch to zoom and pan with two fingers; a finger near a unit or model picks it. An action bar over the board has buttons for what the keys do (turn, Fine for Shift's smaller steps, About Face, Remove, wall length, Single model for Alt-drag, Move group for Shift-drag, and Forward / Undo step / Finish while planning a move); it shows for mouse users too and can be turned off in the Menu. On a touch screen, tapping a rule tag, weapon ability or deck card shows its hover text, and buttons are bigger. **Tablet (step 3):** on a touch screen up to 1150px wide the Battle panel stays on the left (it can be hidden to a strip), and Unit, Rosters and Game log are tabs in a drawer over the right of the board: it opens on the Unit tab when you select a unit and closes when you tap empty board. **Phone (step 4, experimental):** under 700px wide or 500px tall, the board sits on top (on the left in landscape) and the panels are tabs below it (Battle, Unit, Rosters, Log). Selecting a unit shows the Unit tab, and anything that happens in the game brings back the Battle tab. Dragging single Open Order models stays fiddly on a phone.

**Sample lists (2026-12-10).** Two ready-made lists for every army, each with a 6-card Command deck, for quick games and playtesting. Since v0.11.128 (2026-12-30) each is 2000 points on the new points scale (builder 0.57.0), the standard size for a 4x4, and the 2v2 ones are 1650. v0.11.129 rebuilt the four lists that lost most in AI vs AI games ("Eagles and Jaguars", "Divisions of Amun", "The Thousand Gods" and "Ten Thousand Crossbows"): fewer levies and slow foot, more shooters and fast units. Pick them in the Import dialog under "Sample lists", grouped by army; each shows a one-line description and its points. A scenario test checks every list against the builder's rules (no warnings, 1970 to 2000 points, 6 cards), so a points change that breaks one shows up in `tests.html`.

**Play vs AI (2026-12-02).** **New Game**, then **Play vs AI** starts a game with the AI as Player 2. **AI plays** in the Menu's settings changes that at any time: Player 2's army, Player 1's, both (AI vs AI, to watch), or nobody. Sample game and Quick battle keep that setting. The AI places its Order Tokens, activates its units (moves, Runs, Holds, Charges), shoots, makes its Combat Moves and answers every choice the table asks of its player (defender choices, card windows, Half Strength models and so on), after a short pause, with a message saying what it did. Against a person, starting each round and the Melee and Morale steps stay with the person; in AI vs AI the AI does those too. It judges distances by eye (about ±15%), so some of its Charges fall short. It also takes its setup steps and deploys its own army (battle line in the center, mounted units on the wings, skirmishers in front, shooters behind), and plays the Command cards it knows how to use (the easy ones in [AI-CARDS.md](AI-CARDS.md)), but doesn't place terrain or use Reserves, Scouts or Ambush yet. After an Undo it waits until the game moves on. Offline only; the setting belongs to this browser, not the saved game. How it works and what's next: [AI-MODE.md](AI-MODE.md).

**Flaming Pigs and Fire Oxen (2026-12-02).** Once per game each, at the start of an Activation Phase (a button in the Command cards panel, like the Rolling Wagons), set them alight. Each pig (#83) looks all round, sees past units (only terrain that blocks lines of fire blocks it) and runs up to 12" straight at the nearest point of the closest enemy unit it can see, or is removed if it sees none; each ox runs up to 12" straight at the closest enemy unit (choosing another direction per ox is not on screen yet: use Manual adjust). They stop at the first unit or impassable terrain. An enemy unit reached takes a Fear Test: a pig gives a Break Token on a fail (Elephants fail automatically and take 2); an ox, on a fail, takes its Hold token, gives a Break Token and stops it Charging this round. A Flammable Obstacle reached burns. Then the marker is removed.

**Rulebook 1.1 rulings built (2026-12-02).** Fleeing goes one unit at a time, the player with Initiative first, in the order they click (#69). A fleeing Open Order unit moves as one body; the table puts stray models back into Cohesion and the opponent may drag them elsewhere (#70). A Skirmish Captain's unit falls back as far as its player chooses, up to its Move (#71). After a Stampede split, the owner assigns the leftover Health and the Special Characters (#75). Complete Rout is checked again at the end of round 6 (#80).

**Fix found by AI vs AI (2026-12-02).** A charged Closed Order unit that turned flush in its Pile In (step 3) then slid up to 2″ away from the charger, so it could end out of contact and on top of a friendly unit. It now closes in toward the charger and stops before touching anything else.

**Scout and Ambush lock (2027-01-01, v0.11.137).** Placing, dragging or turning a Scouting or Ambushing unit (or one of its models) slides it to the nearest spot that keeps its distances, as the deployment zone already did. Overlaps and Cohesion are still checked when you drop and confirm the unit.

**Rosters in the battle (2027-01-01, v0.11.136).** From Round 1 each roster row shows the unit's tokens, as on the board (Order Tokens stay face down until flipped), and its Health left out of its total, colored once it is Weakened or worse. Destroyed units are crossed out.

**Order Tokens and hand-over screens (2027-01-01, v0.11.132).** View battlefield on the Order Tokens screen folds it into a small bar over the board and keeps the order set so far. Against the AI, as online, there is no "Pass the device" screen, and the other side's hand and Order Tokens can't be opened.

**Cards that bring mercenaries (2027-01-01, v0.11.132).** When a list has mercenary units, the cards it took them through (each card's note: it "must be one of the 3 cards in your hand") start picked in the hand screen and can't be unpicked; the AI picks them too. They show as "In effect", with nothing to play. Games saved before this version replay as they were.

**Playing cards in the battle.** The Battle panel has a button for each player's hand: it opens the same pass-the-device screen as in setup. A card can be played when its own text allows (start of the Activation, Combat, Orders or Morale Phase, start of a round, end of the Orders Phase, during a phase) or, if it says nothing, at the start or end of any Phase except the End of the Round, or between two unit activations (never while a unit is mid-activation, a Melee's Combat Move is pending, or a goading choice is open). "Requires your Army Standard Bearer's / Army Musician's / Commander's unit" is checked. Cards for building the army (Supplemental Mercenaries and the like) can't be played.

**Weather** cards are played only during the End of the Round by the player who had the Initiative that round, last through the next round, and replace any Weather in play. **Ongoing** cards stay in play (shown in the panel) until a player discards them when their own condition ends them.

**Automated so far:** God's Steward, Feigned Flight, Bodyguard, Mass Volley, Hold the Line, Local Guides, Last Stand and Wall of Shields (units gain the rule until the End of the Round, then lose the copy the card gave); Words of the Rab-shaqe (3 Break Tokens to an enemy within 12" of your Commander's unit); Aristander's Eagle; The Colors Must Not Fall; Chariots of the Storm-God (+1 Accuracy). Also: **Weather** (Downpour: -1 Accuracy to all shots, no Direct Fire, Chariots in Difficult Terrain; Sandstorm and Trasimene Fog: no line of fire or Charge beyond 12", Sandstorm's hits near Sand, the Fog halves the Commander's and Musician-related ranges; Scorching Heat: Army Morale for each Run, Flee and Charge; The Eclipse: Initiative bonuses become penalties), War Hymn, Bribed Mercenaries, Rally to the Standard, Follow the Eagle, Sound the Advance, Din of Battle, Lead from the Front, Hammer and Anvil, Change of Orders, Mark the Officers, Cut Them Down, Close the Distance, Impenetrable Formation, Thundering Barrage, Helm-Splitters, and the faction cards Shoot in Ranks, Trampling the Nine Bows, Archers of Assur, Ta-Seti, Blot Out the Sun, Running Stele, Purification before Amun, Melammu of Assur, Ten Thousand Crossbows, Ndr, Ranks of Merit, Heads for Rank, The Crescent, Death Whistle, Kutayuddha, Flower War, Groups of Five and In the Shade (Ongoing cards discard themselves when their own condition happens). **Every other card** can still be played: the panel shows its text and says the players resolve it (Manual adjust can set tokens and positions). Third pass: Single Combat (the opponent accepts or refuses on screen), Fire Brands (against Chariots and Warmachines; burning Obstacles came later, below), the Initiative cards (Brq, Caturanga, All of Mankind) with the end-of-Orders pause before Initiative (#50), Favorable Omens, The Eclipse's Retinue Fear tests, Embolon, Blood for Huitzilopochtli, Barditus, Druidic Curse, Battle Net of Ningirsu, Ipsus and Horses of Piye. Fourth pass: Triplex Acies, Synaspismos, Scythicon Poison and Sweeping Flood. Also Othismos and Crossing the Orontes. Also Bow of the Kushite King (the nearest Pḏtyw units shoot back at -2) and Visa. Also the **Inspiring** unit rule (in the Combat Phase, give up a Hold token for +1 Accuracy to a friendly unit within 12"; a button in the Combat panel), Amun My Father, and Thousand Gods of Hatti. Also Fulcum (Phalanx and the Pīlum in Melee for Testūdō units; Testūdō itself was built later, below), Flaming Ammunition and Shields of Lagash. Also Caltrops (a 1" strip of Difficult Terrain along the unit's front; Cavalry, Chariots and Elephants moving into it lose their Charge Strength bonus and take Strength 4 hits) and Sound the Recall (after the winner's Combat Move, the loser's units within 30" of its Army Musician may Withdraw). Also Riposte, Changping (#51) and Trumpets of the Divisions (#52). Also the **Testūdō** unit rule (a "Testūdō" action: Hold and move up to half the Move, keeping the Hold token; shots at it take -2 Accuracy until its next activation; on Hold its Pīlum can be used in Melee; not in a Marsh), **Iacite Pīla** (a tick-box in the Charge panel: a Pīlum shot at the target at -2 before the charge), and Impetus. Every battle Command card is now automated, burning included (2026-12-01): Fire Brands burns any Flammable Obstacle the chosen unit touches, and a unit with Flaming Ammunition may shoot a Flammable Obstacle in range instead of a unit (a Burn button in the Shooting panel). A burning Obstacle blocks every line of fire until the end of the next round, then is removed; a Rolling Wagon is simply removed. **Abandoned war engines**: when a Warmachine's Engineers are all destroyed or Fleeing, its engine stays on the board as a Flammable Obstacle (Light Cover, blocks movement) until burnt or recovered by 2 Engineers of an engine-less unit. **Rolling Wagons** can be released once per game at the start of an Activation Phase (a button in the Command cards panel).

Also built: rulings #41 (a Stampeding Elephant tramples a friendly unit one-sided, then is placed 1" away) and the Feign rule for Stampede. The schema is now `syrrhexis-table/10`.

**Unit rules written as text** (first batch): Enforcers, Guild Bonds, Sons of Mars, The Ten Thousand, Sacred Band, Fickle, Hastyadhyakṣa, Crimisus, Hammer of Cannae, Sworn Companions, Naked Fury, Leading from the Front, Chariot Runners, Footed Bow and Dogs of War, plus Elephants' Anxious (only Elephants can Rally Elephants), which was missing. Second batch: Furor (face-up token, +1 Strength in melee; flips after the unit charges for -1 Training; lost if charged first), Cuneus, Horse Runners, Kāmboja Horses, Javelins then Steel (the Iacite Pīla tick-box, with the Iaculum at -1), Backstabbers, Pardon, Runners (bonus attacks before Combat, target chosen on screen), Fidēlitās' Disciplined, Mallet and Chisel (the choice is offered on screen), Syrízousa Molybdís and Pýrgos. Third batch: Kikkuli's Horses, Rhombus (its first turn each activation, and its Charge's Alignment turn, are free; two Alignment turns were added later, below), Right Wheel, Mule Cart, Panoplía, Concursatio (a 2" move away after shooting the Soliferreum) and Little Mouse. Last batch: **Guru** and every unit whose 1st Rank carries the shields (Pavise units too): attacks from a flank or the rear use the other ranks' Armor, as the builder works it out; Guru's Half Strength removes the front rank first (then it loses Shieldwall), and its front rank counts for Collision. **Rhombus** may make two Alignment turns (up to 90°, the first free). **Fidēlitās**: once per game, a button in the Command cards panel (1 Damage, the Commander leaves, a played card returns to the hand). Tappû only describes the unit's make-up, which the builder handles. All unit rules written as text are now in the table. Rules that only change the army list (Unit Strength, Army Morale, which units may be taken) are already in the stats the table reads.

**Fixes from play (2026-12-01).** Musician and Commander turns can be trimmed, and their 1″ shifts shortened (#54). Q / E turn 45° and Shift+Q / E turn 5° (adding to or taking off the last turn); −5° / +5° buttons do the same. The Charge panel's Alignment turn shows on the board as a ghost while you trim it. A Closed Order turn may end partly off the board if the rest of the move or Charge brings the unit back on (#39, changed). Charged Open Order models no longer pile into the charger's tray, and a unit that overlaps an enemy (an older save) can still flee instead of being destroyed. Charge alignment stops at terrain (#53), and units that don't move take no terrain hazards. Open Order models piling onto a side split by another unit already in contact no longer run round to the far gap and break Cohesion.

**Player choices on screen.** The Charge panel now lets the charging player pick the Leader of an Open Order charge and the Focus model of an Open Order target (closest by default), which way a unit in the path is Bumped (left, right or back; the shortest way if the choice doesn't fit), and, against a Skirmish Captain, whether to charge the first enemy in the path if the target falls back out of reach. In a Melee, a Closed Order unit with several enemies on its front picks its Collision target. At Half Strength, an Open Order unit's owner picks which models are removed (the rearmost are offered first). When an Open Order unit shoots, its player may pick the Leader model that traces the line of fire (the table picks the best line by default). When a Charge Bumps an Open Order unit, its player may drag the Bumped models to new spots (each within its Move, in Cohesion, not touching the charger) or keep the table's placement. Weapon abilities in the unit panel show their rule text on hover. Fixed along the way: a Closed Order unit in a charge's path was often refused a Bump ("no room") when it had room, because the table stopped looking at the first spot clear of the path.

## Milestone 8 (split attacks, walls, Stampede)

**Dividing attacks.** A unit in base contact with several enemies may divide its attacks between them: the Melee panel shows how many attacks its main weapon has and a box for each enemy (they must add up). Weapons used in conjunction (Horses) follow the same split in proportion. Collision still goes to one enemy in front.

**Defending a Wall.** A unit may Charge an enemy on the other side of a wall if it could reach it were the wall not there. The charger stops when it touches the wall; the defender, unless it already touches the wall, is drawn up to it (a Closed Order unit straight forward, each Open Order model straight toward the wall, up to its Move), keeping its Hold token. If it can't reach the wall the Charge fails. The two units are then Locked in Combat across the wall for as long as both touch it. The wall breaks the Charge: no +1 Strength, no Collision, no on-Charge weapons.

**Stampede** (was Run Them Down, ruling #40). The first time a unit with Stampede charges or is charged, at the end of that Combat Phase it splits into one-model Open Order units, sharing its remaining Health and Contribution, each keeping its tokens and penalties. From then on each must Charge the closest enemy it has a line of fire to when it activates, or Run straight toward it if it can't reach (no Army Morale lost); they can't Hold, pass Break tests automatically, and take no forced action while Locked in Combat. **Furious**: an Elephant unit that reaches Half Strength gains Stampede and Suicidal. (The army data still calls it Run Them Down; the table reads either name.)

The schema was `syrrhexis-table/9`. Not automated in Milestone 8: the Mallet and Chisel option; a Pile In where terrain other than impassable pieces is in the way; unit rules written as text that change Break tests (e.g. Sons of Mars, Guild Bonds, Enforcers, The Ten Thousand); battle Command cards.

## Milestone 7 (unit special rules)

**Feign Charge and Feign Retreat.** When a unit with either rule Charges, the panel offers it before measuring (greyed out where terrain negates it). The allowance is the unit's Move, so the enemy must be within its Move or the Charge fails as normal. On contact the enemy loses Army Morale equal to the unit's Unit Strength and takes the size and Terrify Break Tokens (and a Phalanx still gives its Break Token); there is no Pile In, no flank tokens, and the defender keeps its Action Token. Then the unit moves away up to its Move, stopping more than 1" from every enemy: a Closed Order unit makes an About Face and goes straight forward, an Open Order unit goes directly away from the defender. It gets a Run token.

**Goading** (after a Feign Retreat). The defender takes a Fear test (Disciplined passes automatically; a unit Locked in Combat can't be goaded). On a fail it chases; on a pass its player chooses whether to chase anyway. A chasing Closed Order unit turns toward the goader as far as it can (up to 45°) and goes straight forward; an Open Order unit moves toward it; either way its full Move, stopping more than 1" from enemies, and it gets a Charge token. If it hasn't activated yet, it can't move or Run when it does, and may only throw Throwing Weapons.

**Parthian Shot.** After a Feign Retreat that makes contact, the unit gets a Shooting Step despite its Run token, only at the unit it feigned from, at -2 Accuracy.

**Skirmish Captain.** When a unit with one is charged, its player chooses (in the Charge panel) whether to fall back before the charge is measured. On a passed Fear test it moves directly away from the charger, up to its Move, through friendly units but not ending on or touching them, nor within 1" of an enemy, and gets a Run token. If the charger can no longer reach it, it charges the first enemy unit in its straight path if that Charge would succeed; otherwise it moves as far as it can and loses no Army Morale.

**Throwing while Locked in Combat.** A Locked unit with a Hold token gets a Shooting Step for Throwing Weapons, only at an enemy it is Locked with, at -3 Accuracy, no Aim or Volley; the Hold token is then removed (it is also removed if it doesn't throw).

**Fleeing.** A Fleeing Chariot or Elephant that doesn't Rally itself may still shoot, at -2 (Stable Firing). A Fleeing unit that wins a Melee must Withdraw as far as possible (up to 2"); that is the winner's Combat Move.

**Characters.** When a unit with a Lord, Musician, Standard Bearer, Army Standard Bearer, Army Musician or Commander is eliminated, the opponent gains Army Morale equal to its Training.

**Suicidal.** An Eradicated Suicidal unit stays on the table until the end of the Combat Phase.

**Guard.** A unit with Guard that activates with a Hold token can swap Order Tokens with a friendly unit within 12" that hasn't activated; it loses the Hold token and activates later on the other token.

**Army Musician.** At the start of the Combat Phase, each player with an Army Musician on the table (in Initiative order) may turn all their Hold tokens into Charge tokens, or all Charge tokens into Hold tokens (not Chariots or Elephants).

**Rulings from the rulebook review (#14 to #39), built after Milestone 7.** A fleeing Closed Order unit makes a free About Face only if that turns it toward its edge; every other turn is a normal Turn Template turn paid out of the flee distance, and the tray never slides sideways (the route is the best the table can find; on a real table it is judged by eye, #38). Any fleeing unit may end touching a friendly unit (never within 1" of an enemy). Fleeing units take no Break tests. Closed Order Cavalry and Chariots shoot at anything outside their rear arc (Mounted Fire) and Elephants ignore Firing Angle (Elevated Crew); Parthian Shot ignores Firing Angle and its -2 replaces On the Move. Shooting Platform removes On the Move within half range, and lets a goaded unit shoot there. A Fleeing Chariot or Elephant chooses each activation between trying to Rally and shooting. Characters' Army Morale for the opponent is capped at its Starting Army Morale. Terrain hazards now also apply to an About Face and to Commander and Musician special moves. No path may slip between the models of an enemy Open Order unit. War engines stand on 40×40, 60×60 or 60×80 mm bases by class (Carroballista 40×60). A turn may swing part of a tray or model past the board edge as long as it ends wholly on the board (#39).

The schema is now `syrrhexis-table/8`; earlier saves are refused with a message. Choices the table makes where the rules are silent, and the open questions, are in [RULINGS.md](RULINGS.md).

Not automated in Milestone 7 (Stampede, walls and split attacks came in Milestone 8): a Pile In where terrain other than impassable pieces is in the way; unit rules written as text that change Break tests (e.g. Sons of Mars, Guild Bonds, Enforcers, The Ten Thousand); battle Command cards.

## Milestone 6 (psychology)

**Morale Phase.** After the Combat Phase the panel walks through the steps, in Initiative order:

1. **Cohesion**: Open Order units out of Cohesion gain a Flee token.
2. **Update**: Morale % and category, as before; a Complete Rout ends the game.
3. **Breaking**: press **Take the Break tests**. Each unit with Break Tokens rolls 1d6 + Training, -1 for each token after the first, +1 with a Hold token, +1 Rear Captain, +2 within 6" of its own Monument, +1 within 12" of its own Wagon Laager (also for Fear tests); 7 or more passes, a 1 always fails. Mercenary and Levy units fail automatically in Mass Panic. A pass removes 1 token, or all of them if the unit wasn't Locked in Combat at any point this round and took no Damage (ruling, 2026-11-30). A fail removes its Action and Break Tokens, gives it a Flee token, and costs 25% of its Contribution. A Taskmaster's unit takes 1 Damage when it passes.
4. **Fleeing**: press **Make the Flee moves**. Each Fleeing unit costs 25% of its Contribution and moves up to twice its Move toward its board edge, as far as it can, by the shortest route around enemies and terrain it can't cross (walls included). A Closed Order unit first makes a free About Face if that turns it toward its edge (ruling, 2026-11-30). It may run through friendly units (each gains a Break Token) but not end on one. It is destroyed if it can't move 1" or can't stop clear of every unit, and removed if it reaches its edge; either way the rest of its Contribution is lost.

**Rallying.** A Fleeing unit tries to Rally itself when it activates (1d6 + Training - its Break Tokens, +1 Rear Captain) and takes no other action; units at Half Strength or worse can't. A unit that Holds may instead of shooting try to Rally a Fleeing friendly unit within 12" (its own Training, +2 Noble, minus the target's Break Tokens). A 1 always fails (ruling: a Rally is a Break test). Mercenaries can only be Rallied by a Noble or a better-trained Mercenary, and only Rally Mercenaries; in Mass Panic, Mercenary and Levy units can only be Rallied with a Noble within 24".

**Fear tests** (1d6 + Training - every Break Token, +1 Hold) are ready for the effects that call for them (Goading, Skirmish Captain), which come later.

**Manual adjust** can now set a unit's Action Token and Break Tokens.

Choices the table makes for now (tell us if they should change):
- Fleeing units still take Break tests; failing one costs 25% again.
- Difficult ground on a Flee route limits it to the unit's Move, as for a Run, and terrain hazards apply.
- Open Order models flee keeping their formation; stray models flee toward the edge and must end within 1" of the main group, or the unit runs off the board.
- Units flee one at a time in Initiative order, then roster order.
- Ruling: a fleeing unit may not end within 1" of an enemy (inclusive), nor touching any unit. If it can't find such a place to stop it is destroyed. (`FLEE_KEEP_1IN` in `js/psych.js`.)

Not automated in Milestone 6 (done in Milestone 7): a Fleeing winner's Withdraw, Fleeing Chariots and Elephants shooting, characters' Army Morale for the opponent.

## Milestone 5 (charges and melee)

**Charges.** When a unit activates, choose **Charge**, pick the enemy (click it or choose it in the panel), and optionally make one Alignment turn first. Nothing is measured until you press **Charge!**. The table then runs the five steps:

1. **Destination**: against a Closed Order unit, the side whose arc holds most of the attacker's models (lines through the tray's opposite corners; on a tie you pick). Against an Open Order unit, the nearest model is the Focus.
2. **Prepare**: the Alignment turn (1" plus Unwieldy), or for Open Order the model closest to the target leads.
3. **Measure**: a Closed Order unit goes straight ahead and must reach the charged side; an Open Order Leader goes in a straight line. Up to twice the Move (+ Spearhead), limited to Move by Stony Plain, Marsh or Woodland, with the usual exemptions.
4. **Path**: terrain in the way stops it (charges can't cross walls; the Fossa breaks the Charge). One unit in the way can be **Bumped** aside (by the Unit Strength rules; never Disciplined or Locked units): a Closed Order unit slides sideways the least it can (else backwards), an Open Order unit's models step out of the attacker's end spot.
5. **Move**, then **Charge Results**: Break Tokens for size (2×, 3×... the defender's Unit Strength) and Terrify X, Exposed Flanks (1 on a flank, 2 in the rear, and the defender loses its Charge token), the defender loses its Charge token to a larger attacker, a Break Token for charging a Phalanx's front with a shorter weapon, and the Houndmaster's Army Morale loss. Frenzy ignores the Terrify tokens.
6. **Pile In**: Closed against Closed follows the rulebook and Appendix I in order: the attacker turns flush with the charged side, then slides to its middle; if it can't get flush, the defender turns to meet it; if they're flush but not centred, the defender slides to centre itself. Each movement goes only as far as it can without touching another enemy unit, and the defender only moves if it touches no other enemy. Open Order models line up along the side they charged, pile onto the attacker's front, or go into contact model to model. A model that can't reach contact moves as close as it can while staying within 1" of a model that has already moved (or repeats its neighbour's move), so the unit keeps Cohesion, and no model moves more than twice its Move.

A **failed Charge** still moves as far as it can (stopping 1" from enemies), turns its Charge token into a Run token, and costs Army Morale equal to its Unit Strength. Units arriving from Reserve, Locked in Combat or Warmachines can't Charge.

**Melee.** In the Combat Phase, every group of units in base contact is a Melee, resolved from the largest total Unit Strength down. For each Melee, pick each unit's weapon (longest first) and, if it touches more than one enemy, its target; then **Resolve**:

- Attacks: Closed Order units attack with the front rank plus Reach (X) ranks behind it (only models carrying the weapon), Open Order units with models in base contact; per-model attacks from the ability text (including "extra attacks on Charge"); Lead Captain and Tribal Leader add one. Weapons used "in conjunction" (Horses) strike as their own group at their own Length; only the best group Gains or Loses dice.
- Strikes in Length order, longest first; equal Lengths strike together. **First Blood**: one fewer attack per model's worth of Damage already taken in this Melee, at most half; a unit with several weapon groups loses each attack once, from its highest-Accuracy group that hasn't struck yet.
- Modifiers: Health penalties, Hold (+1 Accuracy, not in Difficult Terrain), Shieldwall, Run (-1 Strength), Fleeing targets, the Charge (+1 Strength, plus Momentum for Cavalry, Chariots and Elephants; not in Difficult Terrain, across the Fossa, or into a planted Pavise's front), Cleaving Blade, Thrusting Blade, Hooking, Sunder, Parrying Blade (+1 Armor on Hold), Phalanx (-1 per hit die), Melee Suppression.
- **Collision**: a Strength 5 strike at Length 0 for each full rank not attacking (every full rank without a weapon), with the Charge and Momentum bonuses; lost on a flank or rear engagement, after a broken Charge, or in Stony Plain, Marsh and Woodland.
- **Resolution**: Damage comes off Health (categories, model removal, Army Morale). The side with less Damage wins (tie: first in Initiative). The winner may make one **Combat Move** with a Closed Order unit, choosing the distance (½" to 2") and whether to follow up: **Push** (the enemy goes back; 2 Break Tokens only if it *can't* go 1"; follow up to stay in contact if it was in front), **Withdraw** (back), or **Pull** (Training higher than every enemy: back, and the enemy follows into contact).
- A unit Locked in Combat takes no action when its Order Token is flipped.

**"Within" terrain means any part** (ruling, 2026-11-30): a unit with any part in a terrain counts as in it, for Difficult Terrain (no Hold or Charge bonus) and for the abilities a Stony Plain, Marsh or Woodland negates (Phalanx, Shieldwall, Pavise, Reach, Collision, Momentum; Evasion in a Marsh). Surefooted units keep Evasion, Feign Charge and Feign Retreat where they are Surefooted.

**Placement** (ruling, 2026-11-30): Muriq-Tidnim and Līlia must be wholly within 6" of your deployment zone; the Fossa, worded "starts in your deployment zone", needs only one end inside it.

**Divided moves** (ruling, 2026-11-30): a part of the move that comes before a turn rounds up to the inch (so players needn't measure it to a fraction to know what's left); the last part is never rounded, it only has to fit in what's left. So a turn followed by one move, like a Charge after an Alignment turn, rounds nothing. Open Order models: a part ends when the model turns or changes direction.

**Terrain hazards on every move** (ruling, 2026-11-30): Chariots, Elephants and Warmachines take their Stony Plain, Marsh and Woodland effects, and mounted units their Līlia hits, for any movement through that terrain: activations, charges, failed charges, Bumps, Pile In and Combat Moves.

Not automated in Milestone 5 (Feign Charge/Retreat, Parthian Shot, Goading, Suicidal, the Skirmish Captain and Throwing Weapons while Locked came in Milestone 7): Run Them Down; charging units defending a wall; splitting a unit's attacks between several enemies (each unit attacks one); a Pile In where terrain other than impassable pieces is in the way.

The schema is now `syrrhexis-table/5`.

## Milestone 4 (shooting and dice)

After a unit moves (or Holds), it gets a **Shooting Step** if it has a ranged weapon it can use. Pick a weapon and a target (click the enemy, or choose it in the panel), with Aim or Volley if the unit Held and has those rules. Nothing is measured until you press **Shoot**: a shot that turns out to be out of range, outside the firing arc or blocked is lost, as in the rulebook. The panel and log then show every die.

- **Weapons**: a Length/Range like `24″` is ranged; `6 / 8″` is Length 6 in melee and Range 8. Attacks per model come from the ability text (`2 Attacks`, `1 Attack Melee, 2 Attacks Shooting`, `1 attack per Crewman, plus 1 if Shooting`...). Only models that carry the weapon shoot (Mixed Units by rank, per-model options by count). Throwing Weapons in Closed Order shoot from the front two ranks. Lead Captain, Bowmaster, Volleymaster and Tribal Leader add an attack.
- **Range** is model to model, ignoring trays. **Firing arc**: Closed Order units only shoot at targets at least partly inside 45° lines from their front corners.
- **Line of fire** from the tray centre (or the best Leader model of an Open Order unit) to the target's tray centre (or its closest reachable model). Blocked by terrain that blocks lines of fire, more than 6" of Woodland, any Closed Order unit, or any friendly unit unless using Volley. Open Order enemies in the way give Light Cover; walls, the Watchtower, wagons and the Muriq-Tidnim give their Cover (not to a unit touching the wall); Crumbled Ruins and Woodland give Light Cover to units in them. Pavise adds a step from the front; Aim and Volley take one away.
- **Accuracy**: On the Move, Braced Shot, Open Order Unwieldy, Close Range, Hold (not in Difficult Terrain), Aim, Volley, Stable Firing, Cover, Evasion (and Cumbersome), Shieldwall, Health penalties. **Strength**: Volley, Health penalties, Fleeing target, Direct Fire (Recurve Bow at half range). Phalanx is -1 to each hit die unless negated. Heavy Cover halves the attacks.
- **Dice**: the Hitting and Wounding Tables with Gain / Lose (Warmachines never Gain or Lose), Sunder, Hooking, Piercing Shot, Massive Suppression, the Atlatl and Kamanda Suppression bonuses, double Suppression on Elephants. Saves use the target's Armor at that moment: Hold and Run/Flee changes, armor that is better against Shooting, armor that is worse against Strength 6+ or 7+, Elephants always 3.
- **Damage & Health**: Damage comes off Health at once. Entering Weakened, Half Strength or Mass Casualties gives Break Tokens and Accuracy/Strength penalties and costs 25% of the unit's Contribution each; Half Strength removes half the models (rear ranks of a tray first; the rearmost models of an Open Order unit); Eradicated units are removed and cost the rest of their Contribution. Mass Casualties units gain 2 Break Tokens at the start of every Activation Phase. Suppression costs Army Morale per hit.
- **Terrain hits** (Stony Plain, Līlia) are now rolled as soon as they happen.

Weapon abilities written as free text are automated too (2026-12-01): the Kamanda (no Wound roll; each hit gives a bonus Akīnakah Kamna attack at -1 Accuracy), the Dāça (each enemy unit in the Melee takes a Fear Test first, Accuracy 5 against those that pass, and the chariots that used it are destroyed afterwards), and the Hittite Šukur's "With Shield equipped: -1 Accuracy and Unwieldy (1)" (neither applies without a shield). choosing which Open Order models to remove (the table removes the rearmost). Rallying instead of shooting came with Milestone 6.



## Milestone 3 (rounds)

The game now runs in real rounds (chapters 11 to 13), up to 6, in the **Battle** panel:

1. **Reserves Phase** (from round 2): in Initiative order, each player may bring units on. Pick one in your roster, place it touching your board edge (or a side edge within your half), then make its Standard Move. A unit arriving this way can't Run or Charge, and gets an Order Token as normal. Reserve units that haven't arrived by the Reserves Phase of round 4 are destroyed, costing the rest of their Contribution.
2. **Orders Phase**: each player secretly orders their units on a pass-the-device screen (▲ ▼, token 1 first). The player with fewer units gets Pass Tokens for the difference. The rulebook has players place tokens one at a time, alternating. Here each player places them all at once, which works out the same: every unit gets exactly one face-down token, so alternating only reveals which units already have one, and it would mean passing the device once per token.
3. **Activation Phase**: Initiative is 1d6 each, +1 each for an Army Standard Bearer, Army Musician and Commander on the table, and +1 (once) for a Tactician unit on Hold. Ties roll again. Players then take turns: flip your lowest Order Token and activate that unit (Standard Move, Run or Hold), or use a Pass. A flipped unit that is gone or Fleeing uses its token without acting. Order Tokens show on the board face down until flipped.
4. **Combat Phase**: passes through for now (melee comes with Milestones 4 and 5).
5. **Morale Phase**, Update step: each army's Morale % and category (Holding Strong, Unease, Panic, Mass Panic, Complete Rout), with Training penalties to Mercenary and Levy units or the whole army. A Complete Rout, or having no units left on the table, ends the game at once. Break tests and Fleeing came with Milestone 6.
6. **End of the Round**: Run, Charge and Order Tokens are cleared; Hold and Flee stay. After round 6, the higher Morale % wins.

The schema is now `syrrhexis-table/3`; saves from earlier versions are refused with a message.

## Milestone 2 (movement)

Units move under the Movement rules (chapter 15) when they activate. **Quick battle** under **New Game** loads two armies already deployed, so you can try movement at once.

Select a unit and choose **Standard Move**, **Run** or **Hold**. The move is planned step by step with a live preview, then sent as one event that the reducer checks again.

- **Closed Order**: drag the tray straight forward, or **W** to go forward the full amount left (stopping at the furthest legal point if the full move would be illegal) and **Shift+W** for ½" more (both extend the current forward step, so the rounding applies once); **Q** / **E** wheel 45° on the Turn Template (pivot on the front-right corner to turn left, the front-left corner to turn right); **Shift+Q** / **E** trims the last turn in 5° steps; **R** is About Face; **Backspace** undoes a step; **Enter** finishes; **Esc** cancels.
- Costs: each part of a divided move before a turn rounds up to the inch, the last part is exact (see above); a turn costs 1" plus Unwieldy (X) from the unit's weapons, Heavy Armor and rules; About Face costs half the Move, rounded up. A Run allows one turn. A turn the other way needs at least 1" forward first. Chariots need 1" or 2" between turns (2" or 3" with 3+ animals). Phalanx is -1 Move.
- **Open Order**: drag a model to move it, **Shift**-drag to move them all, **Q** / **E** turn every model in place for free. Each model has its own allowance and must end in 1" Cohesion. **Light units** can leave their tray for half the allowance, then move on as Open Order.
- Everywhere: no moving through or ending on another unit, no leaving the board, no ending within 1" of an enemy, impassable terrain blocks.
- **Terrain**: moving into Stony Plain, Marsh or Woodland limits the whole move to the unit's Move value. Exemptions: Open Order Warriors in Stony Plain and Woodland, Surefooted units, Prepared Ground, the Straight Road, and a player's own Chinampas for that player's non-Mercenary units. Chariots, Elephants and Warmachines gain Break Tokens, and take Strength 6 hits in a Stony Plain. Elephants, Chariots and Warmachines that start wholly in a Marsh suffer its penalties. Warrior and Cavalry units cross walls at half allowance and must end clear; other types can't cross. The Fossa works the same way, and Līlia hurt mounted units.
- **Musician** and **Commander** special moves after a Standard Move: 1" forward, back, left or right, or one turn (Chariots and Elephants only forward or back; Open Order 1" toward or away from the enemy side). A Commander order beyond 6" (18" with a Standard Bearer) fails and gives a Run token.
- Hits from terrain are listed as **Hits to resolve**: dice arrive with Milestone 4.

Not in this milestone: Charges (Milestone 5), Flee moves (Milestone 6), the Straight Road's +2" bonus, and a measuring tape (premeasuring is against the Golden Rules; the move preview shows only your own spent and remaining inches). For the same reason the grid, the edge rulers, the zone bands, the centre line and the pointer's position in inches show only until Round 1 starts (v0.11.132).

## Milestone 1 (setup and deployment)

Two players share one screen. Secret information (Command hands, cards revealed by Spy or a Birdmaster) is shown only behind a "pass the device" screen.

**Setting Up** follows rulebook chapter 9, step by step, in the Setup panel:

1. **Armies**: import one of the sample lists (two per army, under "Sample lists" in the Import dialog), a list saved in the list builder on the same browser, or paste a list's JSON. **New Game**, then **Sample game** loads two of the sample lists (Kadesh against The Spartan Line). **Begin setup** locks the lists.
2. **First Player** from the points bids (up to 25), with a roll-off on a tie.
3. **Major Terrain**: the First Player picks its type or its location, and the other player picks the rest. The 1' × 4' strip is drawn on the board.
4. **Command hands**: each player secretly picks 3 of their 6 cards.
5. **Terrain features**: starting with the First Player, players take turns playing terrain cards or passing until both pass in a row. Each card's feature has its exact size and placement rule: own zone, neutral zone, within 6", flush with the board edge, and so on. Layering rules are enforced: non-ground features may not touch, and impassable features must be 1" apart. Walls and the Fossa have adjustable length (**[** **]**). **Sappers** can answer any Obstacle card, cancelling it and costing 10% of Starting Army Morale. **Spy** and **Night March** can be played before deployment.
6. **Declarations**: each unit deploys normally, waits in Reserve (25% points limit enforced), or uses Scout or Ambush. Hidden Ravine, Vanguard, Kadesh Ambush, The Aruna Road, Teutoburg and Wagon Laager are played here. Teutoburg needs an army with no Celtic unit and only targets Germanic units. A Barbarian unit's people comes from its "Tribe" rule text (Celtic, Germanic, or neither for the Agrestēs). Byes go to the player with fewer units to deploy.
7. **Deployment**: the First Player picks who goes first, then players alternate one unit (or a Bye) at a time. A unit deploying normally is held inside its zone: aim or drag past the front line and it stops exactly on it (Scouts, Ambushers and Manual adjust are free; v0.11.132). Each unit is checked before it can be confirmed: wholly in its zone, Closed Order facing straight ahead, Open Order in 1" Cohesion, no overlaps, Houndmaster 12", a held Watchtower 18", no Warmachines in Woodland.
8. **Scouts**, then **Ambushers**: outside their own zone; Scouts more than 12" from every enemy; Ambushers within 12" of an enemy (or Mago's 3" / Teutoburg's touching rule) and more than 1" away from every enemy; Muriq-Tidnim's 12". A Birdmaster reveals 2 of the opponent's unpicked cards.
9. **After deployment**: Oblique Advance (each Closed Order unit slides up to 3" left or right) and The Serpent Array (swap two units of the same type). Then both players are ready, and Reserve units wait off the table.

**Manual adjust** (top bar) lets you move or place anything freely, for situations the table doesn't handle yet. Every such move is marked "manual" in the log. Overlaps and leaving the board are always refused.

Rounds (Orders, Activation, Combat, Morale) come in Milestone 3; movement rules in Milestone 2.

### Not automated yet in setup
- Essedon is checked for an all-Celtic army, but its effect comes with the Reserves Phase (Milestone 3). Druidic Curse and Barditus are battle cards for later milestones.
- Night March is recorded as in play; its 12" shooting limit applies once shooting exists.

## Files

| File | What it is |
|---|---|
| `index.html`, `css/table.css` | The page |
| `js/geom.js` | Geometry in inches: rectangles, overlap (SAT), distances, rotation |
| `js/rng.js` | Seeded dice (the seed and draw count live in the game state) |
| `js/units.js` | Builds table units from a builder list, using `NHB.summarize`; Open Order layouts |
| `js/terrain.js` | Major Terrain and the terrain-feature catalog (sizes and placement rules from each card) |
| `js/setup.js` | Setting Up rules: zones, terrain and deployment checks, turn order, setup event handlers |
| `js/movement.js` | Movement rules: the move simulation (paths, costs, terrain, special moves) and activation events |
| `js/moveui.js` | Movement panel and board input for planning a move |
| `js/combat.js` | Dice: Hitting and Wounding Tables, Armor Saves, Suppression, Damage and Health categories |
| `js/shooting.js` | Shooting: weapons, range, firing arc, line of fire and Cover, modifiers, Shooting Step events |
| `js/charge.js` | Charges: the five steps, Bump, Charge Fails, Charge Results, Pile In |
| `js/melee.js` | Melee: finding Melees, strikes, First Blood, Collision, Resolution, Combat Moves |
| `js/psych.js` | Psychology: Break tests, Flee moves, Rallying, Fear tests, the Morale Phase steps |
| `js/cards.js` | Battle Command cards: timing, Ongoing and Weather, and the automated card effects |
| `js/special.js` | Unit special rules: Feign moves, Goading, Skirmish Captain, Guard, Army Musician, Suicidal, Stampede, characters' Army Morale |
| `js/rounds.js` | The Game Round: Reserves, Orders, Initiative, Activation, Morale update, End of the Round, game end |
| `js/roundui.js` | Battle panel and the secret Order Token screen |
| `js/state.js` | Game state, event reducer, undo/redo, save files, debug report |
| `js/render.js` | Canvas drawing and camera |
| `js/setupui.js` | Setup panel and the pass-the-device screens for Command cards |
| `js/app.js` | The rest of the interface |
| `js/samples.js` | The sample lists (two per army, 2000 points each; 1650 for 2v2) and the Quick battle setup |

## Game state and events

**Reference menu** (top bar): the Rulebook and Army Book PDFs, the Rulebook's Quick Reference, the Army Book's Rules Reference, and the list builder, each in a new tab.

### Online play (peer-to-peer)

**Play online** (under **New Game**; while a game is on, its status button is in the top bar) connects two browsers. The host clicks Host, picks their seat, and gives the other player the 5-character code; the other player types it under Join and takes the other seat. The host's current game is kept and sent to the guest.

- The browsers find each other through the free PeerJS service (loaded only when you use Play online), then talk directly; nothing is stored on a server. Some strict networks block direct connections.
- The host's browser is the authority: every action, the guest's included, is applied there and sent to the guest, so the two copies can't drift apart (each event carries a hash the guest checks; a mismatch asks the host for the whole game again). The guest checks each action against the rules first, so refusals show at once.
- Undo and Redo work for both players and go through the host. Only the host can start or load a game; doing so sends it to the guest.
- Seat checks: each player can only act for their own side. An action that names a player (a card, an Order Token, a deployment, a response window) belongs to that player; an action on a unit belongs to its owner; Manual adjust is open to both. The host checks the guest's actions too.
- Shared steps (starting a round, going on to the next phase, resolving a Melee, the Morale steps, beginning setup) go ahead only when both players have clicked them; the top-bar button shows who is waiting. For a Melee, each player's choices for their own units (weapon, Collision target, dividing attacks) are used.
- Defender choices are asked of the defender, online and in hot-seat play alike: whether a unit with a Skirmish Captain falls back when charged, and which way the defender's Closed Order unit is Bumped (the rulebook gives that choice to the Bumped unit's controlling player). The charging player's panel only sets the Bump side for their own units.
- Each player can open only their own hand of Command cards. Both browsers hold the whole game (both hands, the dice seed), so this keeps honest players honest rather than stopping a determined cheat.
- If the guest drops out, the host keeps hosting with the same code and the guest can rejoin. If the host drops out, the guest keeps trying for about half a minute; after a reload, the Play online panel offers "Host again with code …" or "Rejoin game …", so the same code works. The host's copy of the game is sent again on every rejoin.
- Online, there are no hand-over screens: each player opens their own hand and places their own Order Tokens, and the other side shows "Waiting for …".
- The connection is one "transport" in `js/net.js` (open, send, receive, close), so a hosted relay server can be added later as another transport, for reconnecting, spectators or secret hands and dice.

A game is **an initial state plus an ordered list of events**. The current state is always the initial state with every event replayed on top of it. Undo drops the last event and replays. A save file is `{ initial, events }`. Online play later means sending the same events between players.

- Coordinates are in **inches** from the board's top-left corner (x right, y down). Facing is in degrees clockwise from "up": the bottom player's units face 0°, the top player's 180°.
- A Closed Order unit stores its tray centre (`x`, `y`) and `facing`. An Open Order unit stores a pose for each model in `models[]`.
- Each unit keeps a snapshot of its stats when it was imported (`stats`), plus `damage`, `tokens`, and any rules granted by cards (`grants`).
- `setup` holds the setup step and its bookkeeping. `terrain` holds the Major Terrain and every placed feature. `moraleLog` records every Army Morale change with its reason. Each player's `cards` holds their deck, hand (deck positions), played cards and revealed cards.
- Each event records `seq`, `type`, `payload`, the time, the round and phase, and `h`, a hash of the state after the event. Loading a save replays every event and checks those hashes, so if a rules change or a bug makes a replay come out differently, the report names the first event that diverged.
- Army building is worked out before the event is sent and carried in its payload, so replays stay exact after the army data changes. Dice and random picks come from the seeded generator in the state, so they replay exactly too.
- The reducer enforces the rules itself (using `setup.js`), not just the UI. A move the rules forbid is refused with a reason, even if it gets past the interface.

Event types: `player/setArmy`, `player/rename`, `setup/begin`, `setup/major`, `cards/pickHand`, `cards/play`, `cards/respond`, `terrain/place`, `terrain/pass`, `deploy/declare`, `setup/ready`, `deploy/chooseFirst`, `deploy/bye`, `deploy/reserve` (#109), `deploy/confirm`, `setup/oblique`, `unit/activate`, `round/start`, `reserve/arrive`, `reserve/done`, `orders/assign`, `activation/flip`, `activation/begin` (2v2: which flipped unit goes next), `activation/pass`, `round/advance`, `unit/shoot`, `unit/holdFire`, `unit/charge`, `melee/resolve`, `melee/move`, `unit/place`, `unit/setPose`, `model/setPose`, `unit/unplace`, `unit/setOrder`, `game/note`.

Saves from older schemas are refused with a message instead of crashing.

## Scenario tests

Open `tests.html` (next to `index.html`) to run the scenario tests: each builds a small battle with ordinary events (Quick battle plus Manual adjust to set the scene), plays it through the real rules, and checks the result. They cover charges of every Closed/Open Order combination, angled charges into a corner, both Appendix I blocked-slide cases, the defender turning to meet an attacker that can't get flush, a strung-out skirmish line piling in, turning skirmishers in place into each other, a chariot charging through a Stony Plain, Pile In with other units in the way, Bumps, failed charges, flank charges, a three-unit Melee, Push (including into a unit behind), Withdraw, Pull, pushing Open Order units, and exact replays. Every check also looks for overlapping units, overlapping models and Open Order units out of Cohesion. Test games are never saved. Add `?only=2v2` to run only the scenarios with that text in their name, or `?part=1/3` to run a third of them (open the parts in separate tabs to run them side by side).

## Debugging

**Debug report** (or Ctrl+Shift+D) downloads one JSON file containing:

- versions (table, schema, army data), the browser, window size and URL
- the full game: initial state, every event, the redo stack and the current state
- `errors`: every bug caught, with stack trace, where it happened, the last event number and the state hash (the red badge counts these)
- `rejected`: every move the rules refused, with its payload and reason (not bugs, so not on the badge)
- breadcrumbs: the last 300 clicks and key presses, separate from game events
- UI state: selection, placement, Manual adjust, camera and canvas size

The report contains both players' secret hands, so read it as a developer, not as an opponent. You can open a debug report with **Load** to rebuild that exact game. In the browser console, `SYR_TABLE.store` is the live store and `SYR_TABLE.cam` is the camera.
