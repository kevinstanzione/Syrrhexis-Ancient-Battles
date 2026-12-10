# To do

## Rulebook
- Collision: stays a Strength 5 strike, and a rank missing any models gives no Collision hits (decided 2026-11-03). Ideas not taken for now: count half-full ranks; Strength equal to the rank's width.
- Fleeing from Melee (shelved 2026-11-03, not rejected): Parting Blows (each enemy in contact makes a free front-rank strike at +1 Strength before the Flee move, no Collision, no strike back), or a pursuit move for the winner.
  - Watch in playtesting: Collision applies every round, so deep blocks may grind down Open Order units.
- Ranged Momentum (removed 2026-11-27, shelved): Cavalry and Chariots no longer get +1 Strength on Throwing Weapon shots with no Action Token. Maybe bring it back as a generic Command card instead.
- Missions chapter (after the first playtest, early December). Drafted in Rulebook 1.0 for playtesting: 6 Rounds, Complete Rout loses at once, otherwise the higher Morale % (current Army Morale ÷ Starting Army Morale, not the absolute number) wins. Still to try: an anti-stall center-control rule (from round 3, whoever has more Unit Strength wholly within 12” of the center makes the opponent lose 5% of Starting Army Morale).
- Rulebook 1.1 (2026-12-01) took in rulings #1 to #79 from table/RULINGS.md. New rulings collect there for the next update; don't edit the rulebook until Kevin says so. Maybe: a second Corner Marker per player in Supplies, for a move that needs both a start mark and an About Face (#59).
- From the 2026-11-27 rulebook review, On the Move and the destroyed terminology are now decided (RULINGS #22, #23). Optional: move Pavise out of the weapon rules, and cut duplicated tables.
- **Rules change needed (not just a clarification): divided moves.** The current text (Movement: Standard Move, Open Order turning and the opening paragraph; Game Round: Activation) says “each part of the move is rounded up to the nearest inch” with the 0.8” example, which reads as if every part, including the last, rounds up. Intended rule: the round-up only exists so a part before a turn or ability never has to be measured to a fraction to work out what’s left. Only a part that comes before a turn or ability rounds up; the last part is never rounded (moving 2.3” of 2.5” is fine), and a turn followed by one move (e.g. a Charge after an Alignment turn) rounds nothing. The digital table already plays it this way.
- Clarifications found while building the digital table (2026-11-30), rulings already made:
  - "Within" means any part, everywhere: ending exactly 1” from an enemy counts as within 1”, and a unit is within terrain (Difficult Terrain, the abilities a Stony Plain, Marsh or Woodland negates) if any part of it is in that terrain. Worth one line in Measuring Distances.
  - Reserves: say exactly where a unit arrives. The table requires it to touch its Friendly board edge, or a Neutral (side) edge with the whole unit inside its own half.
  - Initiative bonuses (Commander, Army Musician, Army Standard Bearer, Tactician) count only while that unit is on the battlefield, not while it waits in Reserve.
  - Terrain hazards (Stony Plain hits, Marsh and Woodland Break Tokens, Līlia) apply to every kind of movement, including charges, Pile In, Bumps and Combat Moves. Maybe exempt a defender's Pile In later.
  - Rolling Wagons: the 1” spacing between impassable features applies between the three wagons too (confirmed 2026-11-30, see the 1.1 review queue).
  - Rallying: say that a roll of 1 always fails a Rally test (a Rally is a kind of Break test), as it does for Break and Fear tests.
  - Break test pass: “not Locked in Combat” means not at any point this round (a unit that fought and was pushed apart still removes only 1 token).
  - Fleeing: a Closed Order unit makes a free About Face at the start if that turns it toward its edge (like Feign Retreat); any other turn is paid for as normal out of the flee distance (RULINGS #14). Ruling: a fleeing unit may not end within 1” of an enemy (worth saying in the Fleeing step).
  - Fleeing units take no Break tests (decided 2026-11-30, table/RULINGS.md #20); Break tokens gained while fleeing count against the Rally. Difficult ground limits a Flee to Move, as for a Run (agreed).
  - Muriq-Tidnim and Līlia are placed wholly within 6” of your deployment zone (an exception to “within” meaning any part; say so on the cards); the Fossa “starts in your deployment zone” means only one end is inside it.

## Digital table (table/)
- Graphics clean-up (Kevin, 2026-12-01), first pass done 2026-12-01: ground textures are clipped to each terrain piece's shape; unit names sit just below the unit instead of on its models (full name on hover or selection); all board text is drawn at its real screen size, so token numbers and labels no longer vanish at some zoom levels; textures are drawn once into a cached image and the overlap checks only rerun when the game changes (a full redraw is under 1 ms). Still to look at in play: whether the zoomed-out lag is gone on your machine, and labels of units standing close together overlapping each other.
- Online play: peer-to-peer built 2026-12-01 (PeerJS, host-authoritative, js/net.js). Later: a hosted relay transport (reconnect, spectators, secret hands and dice); seat checks built (2026-12-01). Shared steps need both players' click and defender choices (Skirmish Captain fall back, Bump side) are asked of the defender (2026-12-01).
- Every ruling and open rules question from building the table is collected in table/RULINGS.md, for review.
- **Rules audit (2026-12-02).** Every "may not / cannot / must / only" sentence in the rulebook (257) checked against the table. Found and fixed: no shooting at an enemy Locked in Combat with friendly units, and shooting into a Melee hits a random unit in it (Shooting into Combat); Disciplined units can't be Pushed (only the Bump was blocked), and an Open Order unit is only Disciplined while every model has 3 others within 1"; Open Order Pile In may not touch another enemy unit (only overlap was checked); Light Warriors with a Skirmish Captain deploy in Open Order; Fleeing units may not end on the Fossa (#84); a Charge across the Fossa has half its Move Allowance (#84). War engines (can't be Bumped, Pushed or moved through) built the same day. "No Aim and Volley in the same round" is now checked across the round (2026-12-02). Everything else checked is enforced.
- AI and terrain, built 2026-12-02: the danger an enemy poses is judged along its real Charge path (difficult ground caps it at Move by the table's own rule, impassable terrain blocks it, the Fossa stops mounted units, a wall breaks it), and shooting danger counts enemy shooters that can see the unit, less for Cover. So units now prefer spots that terrain protects. Charges count Bumps: shoving a friendly unit out of line costs, brushing an enemy screen aside helps. Line units and shooters now value standing against a wall that faces the enemy (more when Holding). Impassable terrain as flank cover comes only through the danger score (it blocks Charge paths).
- **2000-point AI vs AI sweep (2026-12-02): fixed the same day.** (1) A Charge's Alignment turn could end on top of its target (the target was left out of the turn's sweep check): now refused. (2) Open Order models turning in place (Feign Retreat move away, goaded chase) could swing long bases into each other, and a Leader that turned toward its Charge target stayed crooked: models now face the way they go, or else line up on the facing most of them have, or else keep their own. (5) The AI could find no deployment spot for a unit in a big army: it now tries every depth in the zone. (3) and (4), overlaps after a placement window, a Flee and in Barbarians v Aztecs, no longer occur in the re-sweep (14 games, all clean); they were probably knock-on effects of (1). Watch for them in later sweeps. Wide sweep the same day (63 games at 2000 points, every army in at least 3 pairings): two more fixed. (6) A Feign Retreat's turn in place could swing a model's base into the enemy it touched: the turn now has to clear every unit, not just the unit's own models. (7) A unit that can't Hold, left within 1" of an enemy without being Locked (e.g. after a Push), had no legal choice and the AI stuck: it now backs off (Standard Move or Run directly away), or as a last resort Charges the nearest enemy. That was also the source of the "would end within 1\"" refusals. After the fixes, the affected games play clean. Final 35-game sweep (2000 points, after the rules audit): three more fixed. (8) A unit left within 1" of an enemy with nowhere legal to go (hemmed in by friends, its target off to the side) could not even stay put: the table now treats a move with no steps as the rulebook's undone move (the unit stays where it began and keeps its action), whatever it began next to. (9) A Flee could end on a wall: it may now end on no Obstacle at all. (10) An Open Order Leader charging an Open Order unit stopped only when it touched the model it aimed at, so it could pass over the model beside it: it now stops at the first model of the target it touches. The three affected games now finish with no refusals. (11) Mirror matches found that a Charge's Alignment turn could swing through a friendly unit with the same name as the target (or one whose name contains it, like "Mešedi Retinue" next to an enemy "Mešedi"): the check left out the target by name, not by unit. It now goes by unit. Mirror matches (each army against itself, 45 games): p1 won 19, p2 26, which is within chance (about 1 in 5); balance runs swap seats anyway.
- AI mode (planned 2026-12-01): scripted opponent with behaviour by unit type. Plan in table/AI-MODE.md. 2026-12-02: a first, simple AI plays whole games (one army, or AI vs AI); first 40-game AI vs AI playtest in AI-MODE.md. Equal-points AI vs AI and AI setup/deployment built the same day (results in AI-MODE.md). Profiles and a move scorer built the same day: games are now real fights (third playtest in AI-MODE.md). The AI plays Command cards (54 easy cards, triage in table/AI-CARDS.md: build AI lists from those). Balance run on the 4-0 pairings in AI-MODE.md (Barbarians 16-1, Rome 14-6, Qin 12-5).  Full 182-game round robin at 2000 points 2026-12-03 (AI-MODE.md, fifth playtest): Assyria and Rome strong, Sumer and Egypt weak, every game went to round 6. Deployment and movement fixed 2026-12-03 (sixth playtest): fewer idle units; 2000 against 1500 points compared for Kevin. Round robin 3 at 2000 and 1500 (eighth playtest, 2026-12-03): Assyria, Mauryans and Qin strong, Alexander and Sumer weak; shooters top the unit tables, Ambush and Scout units are wiped out (AI deploys them inside Charge reach); Assyrian points proposals with Kevin. Light cavalry profile and Feign Retreat as bait built 2026-12-02. AI setup cards built 2026-12-02 (24 of 28: terrain, Scout and Ambush grants and deployment, Spy, Night March, Rolling Wagons; see table/AI-CARDS.md). Next: skirmisher screening, units supporting each other; Flaming Pigs and Fire Oxen release (not automated in the table yet).
  - Decided 2026-12-02 (RULINGS #80): Complete Rout is checked again at the end of round 6, before Morale % is compared. Built in the table; goes into the Missions chapter at the next rulebook update.
- Command cards (Milestone 9, built 2026-11-30): play framework, Weather, Ongoing and 12 automated cards; every battle card is now automated, burning Obstacles included. Hot-seat response windows for reactive cards built (RULINGS #46).
- Automated as of 2026-12-01: every battle Command card (burning Obstacles included, 2026-12-01), every unit rule, Milestone 8 (split attacks, defending walls, Stampede). Closed Order alignment stops at terrain (#53); Open Order Pile In around non-impassable terrain is unchanged (models choose where they go).
- Player choices on screen: built 2026-12-01 (charge Leader and Focus, Bump side, Skirmish Captain redirect, Collision target, Half Strength models). The Leader model for an Open Order shot can be chosen too (2026-12-01). Bumped Open Order models are placed by hand too (2026-12-01): every player choice is on screen.

### Rulebook corrections (Kevin's read-through, 2026-11-04)
Done 2026-11-05: First Blood row, Strength table order, matching Armor Save tables; Walls diagram, Who Attacks Collision labels, Break Tokens visual, Scout and Ambush label; Aim and the Shooting Modifiers rework, "see X" links, Evasion flavour, Unwieldy styling, Activation Phase bold, End of the Round placement, Cohesion note, Stony Plain Strength 6, and the diagram fixes (Battlefield, Turning, Charge Arcs, Path and Bumping, Charge Fails, both Pile In, Firing Angle).

## Army Book
- Army Book 1.0 (on hold, 2026-11-28): give the Army Book its own version number, separate from the builder's `meta.version` (the cover now shows only "Army data version"), and add an Update History at the front like the rulebook's. Then declare that edition Army Book 1.0.

## Tokens and templates
- Penalty tokens done 2026-11-17 (tokens/): cracked clay tablets, stamped lettering, earthen colours (ochre, terracotta, umber), distinct shapes. Action tokens are fine as they are. Splitting a Unit copies the parent's tokens onto every new unit, so a set needs enough of each.
- Corner Marker STL done 2026-11-17 (trays/make_corner_marker.py).
- Initiative token done 2026-11-24 (tokens/make_initiative_token.py): 36 mm brass-style medallion with a sun-star.
- Play tokens done 2026-11-27 (tokens/make_play_tokens.py): Action coins (Run, Charge, Hold, Flee), Order tokens 1–12 and Pass tokens (octagonal bone tesserae), Break shards, Furor shield (SPENT / -1 TRN on the back), Pardon bamboo slip.
- Trays regenerated 2026-11-27 for the newer armies (9 new sizes).
- Token keeper tray (STL): a small tray holding 3–4 tokens or dice to track a unit's wounds and tokens.
- Snap-together trays: try a version of the movement trays with a friction bump (or similar) so the token keeper clips onto a unit's tray, maybe at the back right corner, and comes off again.

## Terrain bases (3D print)
- Generator done: terrain/make_bases.py writes exact-size plates to terrain/stl (Monument 2x2", Watchtower 3x3", wall 8x1/2" or two 4" halves, Rolling Wagons 40x60mm, Flaming Pigs 20x20mm, ʾLpm oxen 25x50mm). Large terrain and Major Terrain use felt, so no bases.
- Monument model: first Meshy image done (stele on stepped plinth with altar). Scale so the plinth fits inside 50.8 mm.
- Meshy models done 2026-11-03: Monument, Muriq-Tidnim wall section, timber Watchtower. Walls are chunky and untextured on the back: mirror the textured front onto the back and thin to about 12 mm deep. Scale each wall section to 4" long. Watchtower footing is rectangular: fit the long side to about 74 mm.
- All terrain models done 2026-11-04 (Phocian Wall, Field Wall, Rolling Wagons, Flaming Pig added). Printing in resin; the slicer adds rafts. Left: mirror wall backs.
- Models for the bases come from ChatGPT images run through Meshy (Monument prompt drafted 2026-11-03: Bronze Age victory stele).

## Playtest watch
- Breaking (changed 2026-11-03): passing removes 1 Break Token, or all if the unit was not Locked in Combat and took no Damage. Watch how often units break, especially at Mass Casualties (2 tokens every Activation Phase).

## Sumerian City-States
- Review changes made 2026-11-03 in the army book draft (tools/army-book/drafts/sumer.json): Eren 2x5, Rear Captain, Šukur Accuracy 6; Šub-lugal characters; Lú-daluš Ranger Captain; Gír removed from Lú-ĝešbu, Eren, Šub-lugal, both vehicles and Martu; Aga-ús Retinue (Army Standard Bearer, Ha-zi-in 4/5/5); Martu Ilar base with Ĝešbu upgrade; new card The God's Steward.
- Points after the review, to playtest: Eren 11 -> 12, Aga-ús Retinue 15 -> 16, Martu 12 -> 11; others unchanged.
- Added 2026-11-03: Gigir-tur Straddle Car rule (1 Unit Strength per Kunga, car = 5); Shields of Lagash Command card (ongoing advance under shields).
- Gigir-tur: gained Feign Retreat 2026-11-03, stays 33 pts (Straddle Car took its shock role; Feign Retreat makes it a harasser).
- Command cards (draft): The God's Steward, Shields of Lagash, Battle Net of Ningirsu, Muriq-Tidnim.
- Eren rule named Guru (Sumerian "shield", ePSD2 guru) on 2026-11-03. Sumer moved into the builder in 0.14.0 (2026-11-04); intro rewritten, waiting on Kevin's read. Renamed from Sumerian Kingdom in 0.18.0. The Sumerian Kingdom Army Plan doc is retired (2026-11-28); the builder and Army Book are the source of truth. Šukur Length 8 confirmed.

## Kingdom of Kush
- Built in 0.28.0 (9 units, 5 Command cards). Playtest pricing, especially the Šmsw Retinue (15, Training 7), Wrrywt (45) and the Horses of Kush Army Morale.
- Names are Egyptian and some are constructed (Ssmtyw from ssmt "horse"); logged in the names doc. Mḏꜣyw (Medjay) is a slightly late term, kept on purpose. Kush names checked and logged in the Reconstructed Names Reference doc on 2026-11-13; Wrrt → Wrrywt in 0.31.3.

## Dynastic Egypt
- Built in 0.29.0 (9 units, New Kingdom c. 1550–1070 BC); 5 Command cards in 0.30.0 (Amun My Father, The Aruna Road, Shoot in Ranks, Snapping the Nine Bows, Trumpets of the Divisions).
- Names checked 2026-11-13 (0.31.2) and logged in the Reconstructed Names Reference doc: Snnw → Snnyw, Ḫrp → Ḥrp (AED: ḥrp "dagger; short sword", Semitic loan; note it is a short sword in the dictionary), mace-axe → Ỉqḥw (jqḥw "battle axe"), Nsjwt → Nsỉwt (Wb 2, 324.17 nswt, variant nsjwt). ꜥb confirmed as the technical term for the composite bow. Styw kept on purpose (constructed from stj "to shoot"; the Nubians are Stjw, with j). Checked 2026-11-17 against the TLA word list (aed-tei dictionary.xml): mnfꜣ.t "infantry" (Wb 2, 80.1-5), nḫt-ꜥ "strong one" (FCD 138), nfr.w "recruits" (Wb 2, 258.1-3), pḥrr "runner" (Wb 1, 541.14-18), bꜣgs.w "dagger" (Wb 1, 432.4-5), mjnb "axe" (Wb 2, 44.7-8), pr-ꜥꜣ "palace; pharaoh" (Wb 1, 516.2-12). All fine; logged in the names doc (Kush has its own Napatan section).
- King of Kings: Mnfꜣt stand in for the Egyptians (added 0.33.0).
- Playtest pricing: Snnw (45), Pr-ꜥꜣ Retinue (55 × 3 chariots, discounted retinue characters), Šrdn (16).
- Šmsw n Ḥm.f Retinue (foot guard) added 0.46.0: šms.w n ḥm⸗f "guard of his majesty" is attested as an 18th Dynasty title (Persons and Names of the Middle Kingdom/PNM title 3170). Logged in the names doc 2026-11-28; playtest at 16.

## Armies of Alexander
- Built in 0.23.0 (13 units); 6 Command cards as of 0.25.0 (Émbolon, Lord of Asia, Oblique Advance, Aristander's Eagle, Ipsus, Synaspismós). Playtest pricing, especially Pezhétairoi (15), Argyráspides (19), Eléphantes (100) and Thureophóroi (12).
- Idea for later: Ptolemaic African forest elephants (smaller, Elephant Strength 7, cheaper). Conflicts with the no-negative-cost rule, so it would need its own profile.

## Neo-Assyrian Empire (added 0.34.0)
- Names done 0.38.0 (Akkadian; checked against Dezső, The Assyrian Army, and the CAD where possible). Logged in the names doc. Attested: Qurādu, kiṣir šarrūti, ša šēpē, ṣāb šarri, Itu'ayu, kallāpu ('light troops'), ša pētḫalli, narkabtu, mugerru, asmarû, ariktu, namṣaru, patru, qaštu, aspu (sling, Landsberger 1957), siriam/sariam, kabābu, adê, abūbu. Constructed or loose: Ṣāb Qašti (phrase), Mugerri Šarri (phrase), Qaštu Itu'ayītu, Kakku (generic 'weapon'), Ḫuṭāru ('staff'), Tappû (not checked in a dictionary).
- Playtest: Gurrāyū (13, Enforcers) added 0.38.0.
- Points to watch: the Royal Spearmen (17) and Royal Spearmen Retinue (16) must take a Lead Captain, so check whole-unit costs.

## Mauryan Empire (added 0.35.0)
- Playtest pricing: Maula Retinue (15 × 10 models), Ratha (70), Hastin (95), Rājahastin Retinue (120 with paired characters).

## Hannibal’s Forces (added 0.36.0)
- Names: logged in the names doc. Attested: Mḥnt (coin legend "the camp"), Mḥšbm ("the paymasters", coin legend), Ksp ("silver"), Ndr ("vow"), ʾlp ("ox"), Rb ("general"), Qrtḥdšt. ʿm Qrtḥdšt appears only in a restored line of KAI 303. Constructed from Hebrew/Aramaic cognates: Lbym, Qdšt, Pršm, Rmḥ, Ḥrb, Mʾklt, Kdn, Plm (low confidence: Aramaic pīlā, Akkadian pīru). Saunion is Greek (the Samnites' name may come from it).
- Playtest pricing: Mḥnt Qdšt Retinue (22 × 8), Pršm hRb Retinue (22 × 4), Plm (75), Ligurēs (13, Heavy Shield with no Move penalty), Equitēs Gallī (24).
- Watch: Mḥšbm with two retinues gives 2 extra mercenary units, plus 3 from Carthaginian Silver. Barcid Lightning capped at +3 (0.45.0).
- Done 2026-11-22: Phalanx Shield/Length 6 negation removed (rulebook 0.3.10); terrain and Half Strength / under 6 models negation kept.

## King of Kings rework (Persia)
- Done 0.35.0: rework complete. 2 units from 8 options: Arabian Camel Riders, Greek Hoplites, Scythian Archers, Cretan Archers (Supplemental Mercenaries) and Pḏtyw, Mnfꜣt, Provincial Levy, Hastin (borrowed lists). Units taken this way gain Mercenary.
- Done 0.35.0: the Mauryan Hastin replace the Pīrū (merc copy hastin-merc, cardOnly); the Pīrū are gone from the Persian list and the Mauryan starter draft is deleted.
- Done 0.34.0: the Assyrian Provincial Levy added as the card-only Assyrian unit (merc copy, cardOnly).
- Done 0.33.0: Mnfꜣt added as the card-only Egyptian unit; the builder gives Mercenary to any unit taken through a card other than Lord of Asia.
- Done 0.28.0: Kushite Archers left the general mercenary pool and became the Kush Pḏtyw; King of Kings still offers them (merc copy marked cardOnly).

## Playtest watch (Unwieldy)
- 0.33.0: Open Order Unwieldy now also gives -X Accuracy when the unit moved or turned that activation. No compensation for anyone (Carduchian bow stays Accuracy 5). Watch the Kush Pḏtyw and Šmsw Retinue, the Pródromoi and the Carduchians.

## Weapon-ability Command cards (built in 0.41.0 with working names: Cut Them Down, Riposte, Close the Distance, Mark the Officers, Bruising Stones, Set the Spears, Storm of Javelins; final names and flavor still to review)
Generic, Limit 2 each. Each targets 2 friendly units within 3” of each other that use the keyword weapon; proximity is checked only when the card is played. Two units of the same profile are a valid pair. A weapon's ability only works while it is the selected weapon (existing rule). Shooting cards are played in the Activation Phase, Melee cards at the start of the Combat Phase; effects last until the end of the round.

- **Cleaving Blade** (Combat Phase): while a chosen unit has a Charge token, its Cleaving Blade attacks gain +1 Accuracy against enemies with Armor 1 or less.
- **Parrying Blade** (Combat Phase): while a chosen unit has a Hold token, place a die on this card for each successful Armor Save it makes in Melee, up to 1 per model in its front rank (track each unit separately). Saves made before the unit strikes add that many attacks to its Parrying Blade strike, at its own Length. Saves made after it strike once more at the end of the Melee, alongside Collision. These attacks use the Parrying Blade's profile.
- **Thrusting Blade** (Combat Phase): while a chosen unit has a Charge token, its Thrusting Blade gains +2 Length.
- **Direct Fire** (Activation Phase): Shooting attacks with the chosen units' Direct Fire weapons gain +1 Accuracy against units that include a Lord, Commander, Army Standard Bearer, Army Musician, Standard Bearer or Musician.
- **Wide Attack** (Activation Phase): Shooting attacks with the chosen units' Wide Attack weapons gain Sunder (2) against targets at Close Range.
- **Reach** (Combat Phase): while a chosen unit has a Hold token, it gains +1 Armor against Melee attacks, but only its front rank attacks with its Reach weapon; its other full ranks add Collision Hits as normal.
- Done (0.43.0): Mark the Officers also targets units with the Tactician special rule.
- **Throwing Weapon** (Activation Phase): if a chosen unit takes the Hold action, it may use Volley with its Throwing Weapon (Volley's -1 Accuracy and -1 Strength still apply), and each Hit from its Throwing Weapon Shooting attacks causes +1 Suppression.

## Maybe

## Future army notes
- Done 0.37.0: **Backstabbers** went to the Sea People Raiders (1 Break Token, 14 pts) instead of Hannibal's Forces.
- Done: **Qin China — two Army Musicians** built as the Drums and Gongs rule (up to 2 Army Musicians in different Rang Trung or Ka Ləngs Retinues; with two, each affects units within 18” and only one adds Initiative).

- Done: **Đông Sơn Axemen** are a Mixed Unit with per-model options to swap the Rìu Xéo for a Qua dagger-axe or a Nỏ crossbow (Braced Shot).

- **Elephantophagoi — Supplemental Mercenaries idea** (2026-11-27, not decided): the Red Sea "elephant-eaters" (Agatharchides, via Strabo 16.4.10), an anti-elephant hunter unit. Going in Supplemental Mercenaries rather than Kush, since they're 2nd-century BC (Ptolemaic elephant hunts), not Napatan, and an elephant counter is most useful when any army can hire it. Signature: a three-man bow (two men hold it, one draws), e.g. 1 Shooting attack per 3 models, high Strength (6+) with Sunder (2), long range, Braced Shot or stricter; snake-gall poisoned arrows. Supplemental Mercenaries get no unique Command cards, so the poison has to be a unit/weapon rule (e.g. damaging Hits give a Break Token, like Viṣa, or Elephants hit auto-fail their next test). Low Training, Skirmishing Warriors, Mercenary. Names, stats and points still to do.

- **Ahhiyawan Warriors (Mycenaeans) — Supplemental Mercenaries idea** (2026-11-28, not decided): Late Bronze Age Greeks, the Ahhiyawa of the Hittite letters. Gives the Hittites and Dynastic Egypt a historically hireable mercenary (the Sea People Raiders are the only other Bronze Age fit). Boar's-tusk helmets in an Amarna papyrus suggest Mycenaeans served Egypt. English unit name, with the in-language name and pronunciation shown beside it. Draft: Warrior, Closed Order, 3×4 or 4×4, Move 6, Training 6, about 14 pts. Énkhos great spear (two-handed thrusting spear, about Length 9) with Cumbersome. Heavy Shield (tower or figure-eight shield) with a unique **Telamon** rule: the shield hangs from a shoulder strap, so the unit keeps it while using a two-handed weapon (maybe -1 Move for the shield). Sword gear: Phásganon, or the Mycenaean form pásganon to set it apart from the Sea People Raiders. Option: Dendra panoply, Medium Armor for +2–3 pts per model. Characters (one pick): Lead Captain (the promachos, about 5 pts) or Lord (an Ahhiyawan prince like Tawagalawa, about 16–17 pts, priced high since it gives +3× Training Army Morale and Noble; the Arabian Camel Riders' Lord is the only other mercenary Lord, at 12). Rules: Mercenary, Telamon. Left off on purpose: Phalanx and Shieldwall (hoplite identity), Disciplined, Guard, Spearhead, Musician, Standard Bearer, Tribal Leader (Lord already gives Noble).

## Siege expansion (future)
- Core of the expansion: destructible terrain and fortifications (walls, gates, towers) that can be damaged and breached.
- Plan: general-purpose siege weapons available to every army, plus a few army-specific ones.
- Add sapper units (undermining walls, digging, fire under the foundations).
- Elephants battering gates and walls (Indian *nagarayanam*) as a siege rule rather than a mounted engine.
- Mauryan Jāmadagnya bolt thrower (named in the Arthashastra; thinly attested). Siege only, no war engines in standard games.
- Qin: traction trebuchets, bed crossbows, linked-crossbow cart, cloud ladders and rams. Siege only, no war engines in standard games; Qin field identity is massed crossbow infantry.
- Neo-Assyrian: wheeled rams with turrets, siege ladders and sappers. Siege only, no war engines in standard games.
- Roman plutei: wheeled mantlets screening siege engines and crews (Pavise-style protection for war engines).
- Baggage Camp (idea, 2026-11-26): a deployed camp marker that costs Army Morale if sacked. A fortified camp works as a small siege objective, which gives light cavalry and Ambush units something to raid.

### Outline notes (2026-12-01)
- **Siege-only units:** some armies gain unique units that exist only for sieges, such as dismounted and light versions of existing troops. Likely listed as variants of the base unit so the builder can swap them in when a siege scenario is selected.
- **Aztec sapper unit (Kevin, 2026-12-10):** siege expansion only; the field army gets no new weapons.
  - Weapon options: axes, and the large two-handed Mācuahuitl (no shield).
  - Gear: the small Mācuāhuitzōctli club instead of the Tecpatl dagger.
  - Axe name: Hassig's list of standard weapons has "Ax, tlateconi" (*War and Society in Ancient Mesoamerica*, 1992, p. 248 n. 6). Molina (1571) glosses tlāximaltepōztli as a hatchet for working wood, which suits sappers. The Codex Mendoza lists copper hatchets as tribute.
  - Two-handed Mācuahuitl: Hassig describes it as "about four inches wide and as tall as a man". Cervera Obregón thinks the Spanish "two-handed" label meant the ordinary 70–80 cm sword. Thinly attested, which is why it stays out of the field army.
  - Mācuāhuitzōctli: about 50 cm. Hassig calls it a "club with four knobs" (blunt, pointed tip); Cervera describes a small Mācuahuitl with about four obsidian blades per side. Pick one reading when the profile is written.
- **General-purpose units:** sappers, engineers and general siege equipment available to every army.
- **Ladders, ropes and climbing:** rules for scaling walls and ramparts.
- **Closed Order to Open Order:** ways to turn normally Closed Order infantry into Open Order, for example so a unit can climb a ladder or rampart.
  - Idea: an obstacle or fortification such as a bell tower or signal tower that can order a Closed Order unit to switch to Open Order.
  - The opposite (Open Order to Closed Order) is fair too, via the same kind of structure.
  - Open question: permanent for the battle, or switchable by an order or card? Consider pricing it as a trade-off (Closed Order loses frontal strength but Open Order gains mobility on ladders, in breaches and in streets).
- **Command cards:** new siege cards, including artillery attacks. Give them a clear limit on how often they fire and what they can hit (units, walls, gates), or fortifications won't matter much.
- **Fortification rules:** wall sections with a durability or breach value, so sappers, engineers, ladders and artillery have something concrete to act on. This section probably decides how much of the rest is needed, so draft it first.
- **Campaign:** a 3-game series ending in a siege battle. The first two games could decide who holds the stronger fortifications, how much siege equipment each side brings, or how many reinforcements arrive.

## Army ideas
- Future armies to try eventually (2026-11-28, not for the 1.0 release): **Republic Rome**, probably the game's biggest gap, and the **Xiongnu**.
- Done: Shieldwall went to the Sumerian Eren and Aga-ús Retinue, and to the European Barbarians through the Wall of Shields Command card.

## Art spreads (future)
- Pencil scene art: 8 army openers done (art/illustrations), Kush portrait added 2026-11-13, plus card art for The Eclipse and Crumbled Ruins in the Army Book's generic cards. Army Book images get a torn-paper edge at build time.
- Mercenary art for the Army Book (units that need showing exactly): Arabian Camel Riders, Đông Sơn Axemen, Lydian Houndsmen. Familiar-looking mercenaries (Cataphracts, maybe Galatians) go in the core rulebook as splash art instead.
- Rulebook spot art (done, 0.3.4): cataphract (Charge Movement), Cretan archer (Shooting), Iberian (Melee Hits), centurion (Commander), Aztec conch player (Musician), Persian standard bearer (Standard Bearer). Square, no background, torn edge without a corner, full column width.
- Next rulebook spot art, for the Special Rules chapter: Carduchian Tribesmen (tall Aġeġn bow; place by Unwieldy (X) or Surefooted) and Thracian Warriors (two-handed rhomphaia; place by Sunder (X)). Prompts not written yet.
- More mercenary spot art ideas for Special Rules: Sea People Raiders by Ambush (leaping from beached ships, Medinet Habu look), Numidian Javelineers by Feign Retreat, Galatian Warriors by Frenzy. Balearic Slingers could go in Unit Types (Skirmishing Warriors).
- Army openers done for every built army (Egypt, Assyria, Mauryan, Hannibal's Forces and European Barbarians added 2026-11-23). Qin China still needs one once its list is built; portrait openers sit at the top of the first text column.
- Deployment section: a wide piece of the Persian army forming up with King of Kings contingents side by side (e.g. Greek hoplite, Arabian camel rider, Scythian horse archer, with a Persian officer directing). Ambitious: keep to 3 or 4 large figures. Landscape, spanning the full page width in the rulebook (not a square column spot).
- Unit Types chapter (Warmachines section): Roman carroballista spot art, after Trajan's Column (mule cart with a bolt thrower and two crew).
- Spears spread done: art/spears/ (21 images, build_spread.py, spears_spread.png/.pdf). Placement in the rulebook still to decide.
- Next spreads: chariots, hand weapons, shields, armor, standards, musical instruments.
- Chariots (empty, strict side profile facing right, pole and yoke but no horses, harness or crew): Anše.Kur.Ra Ḫatti, Anše.Kur.Ra Mittanni, Raθā, Raθā-Dāça, Raθā Retinue (royal), Egyptian, Assyrian (light), Assyrian royal (heavy 4-horse with parasol), Sumerian battle wagon, Sumerian straddle car, Celtic, Qin, Mauryan. Prompts were drafted in chat on 2026-10-28; same style prompt as the spears.
- Style for all spreads: black and white ink, fine pen linework with cross-hatching, plain white background, no text; one item per image; avoid the words "butt" and "shaft" (ChatGPT's filter flags them), use "ferrule"/"end spike" and "pole".

## Notes
- Training 8 is for Retinues. Deliberate exceptions (decided 2026-11-27): Hieròs Lóchos (Sacred Band) and Cuāchicqueh (Aztec sworn no-retreat elite), both kept at 8.
- Hittite unit names: Giš.Ban Ḫatti and Šukur.Tur Ḫatti are constructed ("bows/javelins of Hatti", after the way chariotry is written as "horses"); the others are attested terms or real peoples.
