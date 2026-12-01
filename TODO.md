# To do

## Rulebook
- Collision: stays a Strength 5 strike, and a rank missing any models gives no Collision hits (decided 2026-11-03). Ideas not taken for now: count half-full ranks; Strength equal to the rank's width.
- Fleeing from Melee (shelved 2026-11-03, not rejected): Parting Blows (each enemy in contact makes a free front-rank strike at +1 Strength before the Flee move, no Collision, no strike back), or a pursuit move for the winner.
  - Watch in playtesting: Collision applies every round, so deep blocks may grind down Open Order units.
- Ranged Momentum (removed 2026-11-27, shelved): Cavalry and Chariots no longer get +1 Strength on Throwing Weapon shots with no Action Token. Maybe bring it back as a generic Command card instead.
- Missions chapter (after the first playtest, early December). Drafted in Rulebook 1.0 for playtesting: 6 Rounds, Complete Rout loses at once, otherwise the higher Morale % (current Army Morale ÷ Starting Army Morale, not the absolute number) wins. Still to try: an anti-stall center-control rule (from round 3, whoever has more Unit Strength wholly within 12” of the center makes the opponent lose 5% of Starting Army Morale).
- Kevin's 1.1 review queue (2026-11-30), decide together before writing any of it:
  - Fleeing units ending near enemies: "clear of every other unit" is ambiguous. Suggested: cannot end within 1” of an enemy unit or on top of a friendly one; stops at the farthest point along its route where it can; destroyed only if it cannot move 1” or there is no such point.
  - Open Order turning can break Cohesion: square and rectangular bases reach farther at the corners, so turning a model in place can push it more than 1” from a diagonal neighbour (20 mm squares 0.9” apart corner to corner end up about 1.06” apart after a 45° turn). Turning is free, isn't movement and is allowed during Hold, so nothing checks it until the Morale Phase. AGREED: a model may not turn if that leaves it out of Cohesion or overlapping another model. Add an appendix diagram (Appendix I or a new Appendix II): in Cohesion corner to corner, the 45° turn that breaks it, and the legal options (turn less, or step closer first during a move). Cavalry 25×50 bases swinging into neighbours as a second example.
  - Proposed clarifications (2026-11-30, matching the current text): (a) Open Order models may move through other models of their own unit, just not end overlapping; "no unit may move through another unit" is about other units. (b) The 1” from enemies limit is checked only where the move ends, not along the way or at a pause to turn or use an ability. A move still cannot pass through an enemy unit, and slipping between the models of an enemy Open Order unit counts as passing through it (the Bump rule treats a loose formation as one body). Kevin's tabletop simulator already checks the 1” at the final position.
  - War engine bases (AGREED 2026-11-30): set by class instead of "As Needed" in the base size table: Light 40×40 mm, Heavy 60×60 mm, Massive 60×80 mm (the elephant base). A profile may override it for an unusual model: Carroballista 40×60 mm (mule cart, the chariot base). Needs: the base size table, the Warmachines section, an override field in the data shown on the profile, and Light/Heavy/Massive base STLs if bases get printable files.
  - Impassable gaps (AGREED 2026-11-30): say in Placing Terrain that the 1” gap between impassable features is deliberate: an Open Order model may pass through any gap its base fits through (20 mm infantry, 25 mm round or a cavalry base lengthwise all fit), and a Closed Order tray cannot. The three Rolling Wagons stay 1” apart from each other, so skirmishers can slip between them; the Wagon Laager is the sealed option.
  - Forced moves in terrain (AGREED, including the turn-in-place case: yes, it counts): Stony Plain already says "any movement", but spell out that Chariots, Elephants and Warmachines take the Break token and Strength 6 hits on forced moves too: Fleeing, Bump, Push, Withdraw, Feign Retreat, Commander and Musician Special Moves. A Closed Order turn in place inside a Stony Plain counts (turning counts as moving for Closed Order). Rule every terrain effect the same way: Marsh (2 Break tokens for Chariots, Elephants, Warmachines), Woodland (2 Break tokens for Chariots, Elephants), and terrain that follows their rules (Crumbled Ruins as Stony Plain; Flooded Fields and Chinampas as Marsh). Consequence to confirm: the Move Allowance cap ("any part of a unit's move enters or crosses...") then also limits a Flee move through that terrain to the unit's Move Value instead of twice it.
- Open rulings from the 2026-11-27 rulebook review: whether On the Move applies to an Open Order unit that only turns; one term and definition for eliminated / destroyed / Eradicated / removed from play. Optional: move Pavise out of the weapon rules, and cut duplicated tables.
- **Rules change needed (not just a clarification): divided moves.** The current text (Movement: Standard Move, Open Order turning and the opening paragraph; Game Round: Activation) says “each part of the move is rounded up to the nearest inch” with the 0.8” example, which reads as if every part, including the last, rounds up. Intended rule: the round-up only exists so a part before a turn or ability never has to be measured to a fraction to work out what’s left. Only a part that comes before a turn or ability rounds up; the last part is never rounded (moving 2.3” of 2.5” is fine), and a turn followed by one move (e.g. a Charge after an Alignment turn) rounds nothing. The digital table already plays it this way.
- Clarifications found while building the digital table (2026-11-30), rulings already made:
  - "Within" means any part, everywhere: ending exactly 1” from an enemy counts as within 1”, and a unit is within terrain (Difficult Terrain, the abilities a Stony Plain, Marsh or Woodland negates) if any part of it is in that terrain. Worth one line in Measuring Distances.
  - Reserves: say exactly where a unit arrives. The table requires it to touch its Friendly board edge, or a Neutral (side) edge with the whole unit inside its own half.
  - Initiative bonuses (Commander, Army Musician, Army Standard Bearer, Tactician) count only while that unit is on the battlefield, not while it waits in Reserve.
  - Terrain hazards (Stony Plain hits, Marsh and Woodland Break Tokens, Līlia) apply to every kind of movement, including charges, Pile In, Bumps and Combat Moves. Maybe exempt a defender's Pile In later.
  - Rolling Wagons: the 1” spacing between impassable features applies between the three wagons too (confirmed 2026-11-30, see the 1.1 review queue).
  - Rallying: say that a roll of 1 always fails a Rally test (a Rally is a kind of Break test), as it does for Break and Fear tests.
  - Break test pass: “not Locked in Combat” means not at any point this round (a unit that fought and was pushed apart still removes only 1 token).
  - Fleeing: a Closed Order unit makes a free About Face before it flees (like Feign Retreat). Ruling: a fleeing unit may not end within 1” of an enemy (worth saying in the Fleeing step).
  - Fleeing units take no Break tests (decided 2026-11-30, table/RULINGS.md #20); Break tokens gained while fleeing count against the Rally. Difficult ground limits a Flee to Move, as for a Run (agreed).
  - Muriq-Tidnim and Līlia are placed wholly within 6” of your deployment zone (an exception to “within” meaning any part; say so on the cards); the Fossa “starts in your deployment zone” means only one end is inside it.

## Digital table (table/)
- Every ruling and open rules question from building the table is collected in table/RULINGS.md, for review.
- Bumped Open Order units: the rules let the controlling player place each model. The table moves them all to one side for now; add a way for the player to choose.
- Psychology not automated yet: a Fleeing unit that wins a Melee must Withdraw as far as possible; Fleeing Chariots/Elephants shooting at -2; text rules that change Break tests (Sons of Mars, Guild Bonds, Enforcers, The Ten Thousand); opponent's Army Morale gain when a Lord (or similar) is eliminated.
- Other choices the table makes for the player that should become choices on screen: the Leader for an Open Order charge or shot, the Focus model when charging Open Order, which side a Closed Order unit is Bumped to, which Open Order models are removed at Half Strength, the Collision target when several enemies touch the front.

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
