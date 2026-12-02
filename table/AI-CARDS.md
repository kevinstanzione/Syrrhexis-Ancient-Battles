# Command cards and the AI

Triage of all 124 Command cards (2026-12-02) for building AI army lists. The AI plays the **easy** cards itself: each has a rule in `js/aiplay.js` (`CARD_AI`) for when to play it and on whom. The table checks timing and eligible units, so the AI only decides yes or no. Put only easy cards in an AI list's deck.

When it picks its 3-card hand, the AI takes easy cards first. For AI vs AI, `SYR_AIPLAY.matchup` gives each list a 6-card deck: the army's own easy cards first, then War Hymn, Hold the Line, Staggering Impact, Mass Volley, Last Stand, Downpour and Favorable Omens. Cards that need a Special Character the list doesn't have are skipped.

## Easy: the AI plays these (54)

**Fighting buffs:** played when contact is close (one of its units within 8" of an enemy, or Locked in Combat), or when the units the card helps are about to fight.
The God's Steward (Sumer), War Hymn, Hold the Line, Melammu of Aššur (Assyria), Wall of Shields (Barbarians), Othismos (Greece: in the Combat Phase, with a charging Phalanx), Émbolon (Alexander), Snapping the Nine Bows (Egypt: Chariots near a target with Break Tokens), Blood for Huītzilōpōchtli (Aztec), The Thousand Gods of Hatti (Hittite), Chariots of the Storm God (Hittite), Lead from the Front (when the Commander's unit is fighting and Army Morale is above 50%), Purification Before Amun (Kush), Amun, My Father (Egypt), Sweeping Flood (Assyria), Groups of Five (Qin), In the Shade (Greece: against shooting armies), Impetus (Rome), Follow the Eagle, Sound the Advance (rounds 1-2), The Running Stele (Kush: rounds 1-3), Crossing the Orontes (Hittite: when its units are in a Marsh).

**Shooting buffs:** played when its shooters have a target in range.
Shoot in Ranks (Egypt), Blot Out the Sun (Persia), Archers of Aššur (Assyria), Ten Thousand Crossbows (Qin), Ta-Seti (Kush), Mass Volley (its closest shooter), Scythicon Poison (Persia), Forest Poison (Mauryan).

**Recovery:**
- Aristander's Eagle (Alexander): when it has 3 or more Break Tokens in total.
- The Horses of Piye (Kush).
- The Colors Must Not Fall: on units with 2 or more Break Tokens or a Flee token.
- Triplex Aciēs (Rome): on its most damaged Closed Order unit, once it has lost a third of its Health.

**Combat Phase:** played when its units are in a Melee.
Ranks of Merit, Heads for Rank, Changping (Qin), The Crescent (Hannibal).

**Against the enemy:**
- The Words of the Rab-šāqê (Assyria): on the enemy with the most Break Tokens.
- Death Whistle (Aztec): when 2 or more enemies are Holding.
- Bribed Mercenaries: on an enemy Mercenary within 12" of its units.

**Other:**
- Last Stand: below 40% Army Morale and fighting.
- Flower War (Aztec): after 2 enemy units are destroyed.
- Favorable Omens: at the start of the game.
- Barcid Lightning (Hannibal): with 2 or more Hold tokens.
- All of Mankind (Persia), The Four Arms (Mauryan).
- Downpour: when the enemy has more shooting units than it does.

**Reactions** (played whenever the moment comes): Staggering Impact, Trumpeting Charge, Breaking the Ranks (Mauryan), The Golden Spearmen (Hittite), Raid the Baggage, Bow of the Kushite King (Kush).

## Later: the AI doesn't play these yet (36)

Each needs a judgment call or planning the AI doesn't make yet.

**Paired weapon cards** (two units within 3" using the same weapon, a timing that matters): Cut Them Down, Riposte, Close the Distance, Mark the Officers, Bruising Stones, Set the Spears, Storm of Javelins.

**Need planning ahead or a read of the enemy:**
- Moves and positioning: Feigned Flight, Hammer and Anvil, Bodyguard, Local Guides, Change of Orders, Ipsus, Synaspismós (stops its units Charging), Shields of Lagash, Trumpets of the Divisions, Essedon (Reserves).
- Getting units out or Rallying: Disengage, The Hot Gates, Sound the Recall, Rally to the Standard.
- Card-specific choices: Single Combat, Din of Battle, Battle Net of Ningirsu, Fire Brands, Flaming Ammunition, Caltrops, Fulcum, Barditus (a gamble), Druidic Curse.
- Information only: Spies of Kautilya, Paid in Full.

**Weather other than Downpour:** Sandstorm, Scorching Heat, The Eclipse, Trasimene Fog.

## Setup cards: not yet (28)

The AI passes on terrain and doesn't use deployment cards, so leave these out of AI decks for now:
- **Terrain and Obstacles:** Muriq-Tidnim, Monument, Field Wall, Watchtower, Dense Brush, Crumbled Ruins, Flooded Field, Prepared Ground, Fossa, Līlia, Chinampas, The Straight Road, Phocian Wall, Wagon Laager.
- **Released Obstacles:** Rolling Wagons, Flaming Pigs, Fire Oxen.
- **Deployment and scouting:** Night March, Sappers, Hidden Ravine, Vanguard, Spy, Kadesh Ambush, Oblique Advance, The Aruna Road, Battle Array, Mago's Ambush, Teutoburg.

## Army list only (6)

These only change which units the list may take, so they're fine in an AI list: Supplemental Mercenaries, King of Kings, Numerī, Lord of Asia, Treaties of Esarhaddon, Carthaginian Silver.
