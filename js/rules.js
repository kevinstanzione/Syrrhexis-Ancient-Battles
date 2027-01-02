// Rules text from the Syrrhēxis rulebook, condensed for the list printout.
window.NHB_RULES = {
  model: {
    "Aim": "If the unit takes the Hold action, it may use Aim: +1 to its Shooting attacks this round, and Cover against them is one step lower (Heavy → Cover → Light → none). Cannot be used in the same round as Volley.",
    "Ambush": "Deployed after all other units, including Scouts, and after all Byes. Optional. Deploy anywhere outside your Deployment Zone, within 12” of an enemy unit and more than 1” from every enemy unit. The First Player chooses who deploys Ambushers first.",
    "Collision": "While in Closed Order, gains bonus Melee Hits equal to its ranks not contributing attacks (e.g. 4 ranks: +3; with Reach (1): +2). They are a Strength 5 strike at Length 0, after every weapon, using the unit's Melee Strength modifiers (Charge, Momentum and so on) but no weapon rules; never reduced by First Blood. A unit with no melee weapon gets a Collision Hit for every full rank, front rank included. Lost while engaged on a flank or rear side.",
    "Disciplined": "Cannot be Bumped or Pushed, so a Charge whose path it blocks fails. Automatically passes the Fear Test to resist being goaded, though it may still choose to be goaded. Open Order units only gain this while every model is within 1” of at least 3 others in the unit.",
    "Evasion": "While this unit is in Open Order and has a Run Action Token, Shooting attacks against it suffer -1 Accuracy. All Skirmishing and Light Warriors and Cavalry have Evasion.",
    "Exposed Flanks": "While in Closed Order: charged in a flank, gain 1 Break Token; charged in the rear, gain 2 (on top of Terrify). Also loses its Charge Action Token and its Collision bonus while engaged on a flank or rear side.",
    "Feign Charge": "Declared instead of a Charge, before measuring; the target must be within the unit's Move, or it fails like any Charge. Charge with 1× Move. On contact the enemy loses Army Morale equal to the attacker's Unit Strength, and gains Break Tokens for Terrify or size, as for a normal Charge; nothing else from a normal Charge applies. The attacker then turns about (Closed Order) and moves directly forward up to its full Move, staying 1” from enemies, and takes a Run token.",
    "Feign Retreat": "Declared instead of a Charge, before measuring; the target must be within the unit's Move, or it fails like any Charge. Charge with 1× Move. On contact the enemy loses Army Morale equal to the attacker's Unit Strength, and gains Break Tokens for Terrify or size, as for a normal Charge. Nothing else from a normal Charge applies (no Pile In, no flank or rear Break Tokens, no Houndmaster). The attacker then turns about (Closed Order) and moves directly forward up to its full Move, staying 1” from enemies, and takes a Run token. The enemy takes a Fear Test (not if Locked in Combat): on a fail it is goaded, and on a pass it may choose to be goaded. A goaded unit (Closed Order: after one Alignment turn toward the attacker) moves its full Move toward the attacker, staying 1” from enemies, and takes a Charge token; if it has not yet activated this round, it cannot move or Run during its activation, and may only shoot weapons with no penalty for moving.",
    "Frenzy": "Does not lose its Charge token when charged by a unit with greater Unit Strength. Gains no Break Tokens from Terrify, including from a much larger unit's charge.",
    "Guard": "When this unit would begin activation with a Hold token, it may instead swap its Order Token with another unit within 12” that has not activated this round. If it does, remove its Hold token.",
    "Levy": "Closed Order: the rear rank does not count for Unit Strength. Open Order: Unit Strength is halved, rounded up. During Mass Panic, automatically fails Break Tests and cannot be Rallied.",
    "Mercenary": "May Rally itself, but cannot be Rallied by other units except Noble units or Mercenary units with greater base Training. Can only Rally other Mercenaries. During Mass Panic, automatically fails Break Tests and cannot be Rallied.",
    "Mixed Unit": "Models may have different Equipment and Gear as the profile allows. If models have different Armor Saves, use the most common save, or the weaker if tied. Collision: a rank counts as attacking if any of its models attacks.",
    "Noble": "+2 when Rallying other units, and may Rally Mercenary units. Mercenary and Levy units within 24” can be Rallied during Mass Panic.",
    "Parthian Shot": "After a Feign Retreat, may make Shooting attacks despite the Run token, only against the unit it Feign Retreated from, at -2 Accuracy (instead of On the Move), ignoring Firing Angle.",
    "Phalanx": "Rolls to hit this unit in Shooting and Melee are at -1 (to the roll, not Accuracy). -1 Move. Units charging its front (Feign Charges and Feign Retreats included) gain a Break Token unless they have a melee weapon longer than the Phalanx unit's longest. Negated by certain terrain, or at Half Strength or under 6 models.",
    "Stampede": "The first time this unit charges or is charged, at the end of that Combat Phase each model becomes its own Open Order unit. Each must then Charge the closest visible enemy unit every activation, or Run toward it (no Army Morale is lost for these forced Charges failing). Feign moves don't trigger the split. The player assigns leftover Health and Special Characters. Elephants target the closest unit, friend or foe, and trample a friendly unit one-sided (no Melee, no strikes back), then are placed 1” away. These models cannot Hold, Flee or Rally and auto-pass Break Tests.",
    "Scout": "Deployed after units without Scout or Ambush and after all Byes. Optional. Deploy outside your Deployment Zone, not within 12” of an enemy unit. The First Player chooses who deploys Scouts first.",
    "Shield Bearer": "If any model or Chariot crewman in this unit carries a Shield, every model and crewman counts as carrying it (for Mixed Unit saves and Protected Platform).",
    "Shieldwall": "While this unit has a Hold Action Token, attacks against it suffer -1 Accuracy.",
    "Spearhead": "While this unit has a Charge token, friendly units that begin their activation within 12” and declare a Charge gain +1 Move.",
    "Suicidal": "Not removed due to Damage until the end of the Combat Phase, even if the Unit Health Table would remove it. One Eradicated outside the Combat Phase stays until the end of that round's Combat Phase.",
    "Surefooted": "Ignores Difficult Terrain penalties. In a Stony Plain, is exempt from the Move cap, like Open Order Warriors. In a Marsh, Move Allowance is still limited to Move but it gains no Break Tokens for moving there. In a Woodland, is exempt from the Move cap, like Open Order Warriors. Keeps Evasion, Feign Charge and Feign Retreat in terrain it is Surefooted in.",
    "Tactician": "+1 to Initiative rolls while the unit has a Hold token. Does not stack.",
    "Surefooted (X)": "As Surefooted, but only within the listed terrain types (Sand, Stony Plain, Marsh or Woodland). Terrain that follows a type's rules counts as that type: Crumbled Ruins as Stony Plain; Flooded Field and Chinampas as Marsh.",
    "Terrify X": "When this unit charges or is charged by a unit of type X, that unit gains a Break Token. So does a unit of type X it successfully Bumps during a Charge. Terrify All affects every unit type.",
    "Volley": "If the unit takes the Hold action, it may use Volley: its Shooting attacks this round have their range increased by half, at -1 Accuracy and -1 Strength. Friendly units do not prevent it from shooting, and Cover against its attacks is one step lighter (Heavy → Cover → Light → none). Cannot be used in the same round as Aim."
  },
  weapon: {
    "Braced Shot": "-1 additional Accuracy if the unit moved or turned this activation.",
    "Cleaving Blade (X)": "+2 Strength unless the target's Armor Value is X or greater. Always +2 Strength against Elephants.",
    "Cumbersome": "Against a unit whose Evasion applies, this weapon suffers an additional -1 Accuracy. This stacks with Evasion and with any effects that increase it.",
    "Direct Fire": "+1 Strength against targets within a quarter of the printed range.",
    "Hooking": "Cavalry, Light Cavalry, Skirmishing Cavalry and Chariot units roll Armor Saves at -1 against attacks with this weapon.",
    "Massive Suppression (X)": "Each Hit causes X Army Morale loss from Suppression instead of 1.",
    "Melee Suppression": "Each Hit with this weapon in Melee costs the defending player 1 Army Morale from Suppression, just as a Shooting Hit does. Effects that increase, reduce or negate Suppression also apply.",
    "Parrying Blade": "+1 Armor in Melee while the unit has a Hold Action Token.",
    "Pavise": "On Hold, the unit may plant its Pavise: Shooting from its front arc treats it as one cover level better, and units charging its front gain no Charge Strength bonus. Picked up when the unit moves (except an Alignment turn). Attacks from its front arc always use the 1st Rank's Armor.",
    "Piercing Shot (X)": "Against Closed Order, each Hit causes X additional Hits on the same unit. The extra Hits do not cause Suppression.",
    "Reach (X)": "Models up to X ranks behind the front rank of a Closed Order unit also attack in Melee.",
    "Recurve Bow": "This weapon's Direct Fire applies to targets within half of the printed range, instead of a quarter.",
    "Sunder (X)": "Enemies roll Armor Saves at a -X penalty against attacks with this weapon.",
    "Throwing Weapon": "In Closed Order, only the front two ranks throw. Ignores the On the Move penalty. While Locked in Combat with a Hold token, may shoot units it is fighting at -3 Accuracy, without Aim or Volley.",
    "Thrusting Blade": "Enemies roll Armor Saves at -1 while the unit has no Flee, Charge, or Run token.",
    "Unwieldy (X)": "Closed Order: each turn costs an additional X” of Move Allowance, including an About Face and the Alignment turn before a Charge. Open Order: -X Move instead, and -X Accuracy with an Unwieldy weapon if the unit moved or turned this activation.",
    "Wide Attack": "Needs room to swing: cannot make Shooting attacks while the unit is in Closed Order."
  },
  weaponPatterns: [
    [/Braced Shot/, "Braced Shot"], [/Cleaving Blade/, "Cleaving Blade (X)"], [/Cumbersome/, "Cumbersome"], [/Direct Fire/, "Direct Fire"], [/Massive Suppression/, "Massive Suppression (X)"],
    [/Hooking/, "Hooking"], [/Melee Suppression/, "Melee Suppression"], [/Parrying Blade/, "Parrying Blade"], [/Pavise/, "Pavise"], [/Piercing Shot/, "Piercing Shot (X)"], [/Reach \(/, "Reach (X)"],
    [/Recurve Bow/, "Recurve Bow"], [/Sunder \(/, "Sunder (X)"], [/Throwing Weapon/, "Throwing Weapon"], [/Thrusting Blade/, "Thrusting Blade"], [/Unwieldy/, "Unwieldy (X)"], [/Wide Attack/, "Wide Attack"]
  ],
  chars: {
    "Birdmaster": "If the unit deploys via Scout or Ambush, the opponent reveals 2 random Command cards they did not pick.",
    "Bowmaster": "Grants Aim. +1 Shooting attack (not Combat).",
    "Houndmaster": "When the unit's Charge makes contact, the defending player loses Army Morale equal to its base Training. Enemies cannot deploy within 12” of this unit.",
    "Lead Captain": "+Training in Army Morale. +1 attack in Combat or Shooting.",
    "Lord": "+3× Training in Army Morale. Grants Noble. If destroyed, the opponent gains its Training in Army Morale.",
    "Musician": "+Training in Army Morale. With no Action Token and not Locked in Combat, at the end of its Movement Step the unit may Special Move: optionally, Closed Order up to 1” forward, back, left or right, or one turn up to 45°; Open Order up to 1” toward or away from the enemy side. Chariots and Elephants: only up to 1” forward or back. Combines with the Commander's move. If destroyed, the opponent gains its Training in Army Morale.",
    "Skirmish Captain": "When an enemy declares a Charge against this unit, before measuring, it may take a Fear Test. If it passes, it falls back directly away from the charger's centre, as far as it chooses up to its Move, may pass through friendly units (not ending on or touching them, or within 1” of an enemy), and gains a Run token. If the charger can no longer reach it, the charger may charge the first enemy unit in its straight path with its full Charge Move; if there is none, it moves as far as it can and loses no Army Morale for a failed charge. On a failed Fear Test the charge resolves normally. Light Warriors with a Skirmish Captain deploy in Open Order.",
    "Ranger Captain": "Grants Surefooted.",
    "Rear Captain": "+Training in Army Morale. +1 to Break Tests and +1 to Rally itself.",
    "Shaman": "Grants Frenzy.",
    "Standard Bearer": "+2× Training in Army Morale. Extends the Commander's range to 18”. If destroyed, the opponent gains its Training in Army Morale.",
    "Taskmaster": "Removes Levy. Whenever the unit passes a Break or Rally test it suffers 1 Damage, with no save, which causes Army Morale loss as normal.",
    "Tribal Leader": "Grants Noble and removes Levy. +1 attack in Combat or Shooting.",
    "Volleymaster": "Grants Volley. +1 Shooting attack (not Combat).",
    "Army Standard Bearer": "Retinue. +4× Training in Army Morale. +1 Initiative. If destroyed, the opponent gains its Training in Army Morale. One per army.",
    "Army Musician": "Retinue. +2× Training in Army Morale. +1 Initiative. At the end of the Activation Phase you may swap all your Hold tokens for Charge tokens, or all Charge tokens for Hold tokens (not Chariots or Elephants). If destroyed, the opponent gains its Training in Army Morale. One per army.",
    "Commander": "Retinue. +3× Training in Army Morale. +1 Initiative. At the end of a friendly unit's Movement Step (no Action Token, not Locked in Combat) within 6” (18” with a Standard Bearer), it may Special Move as a Musician (Chariots and Elephants only up to 1” forward or back); if out of range it takes a Run token instead. If destroyed, the opponent gains its Training in Army Morale. One per army."
  },
  charShort: {
    "Birdmaster": "If the unit Scouts or Ambushes, see 2 Command cards your opponent did not pick.",
    "Bowmaster": "Grants Aim and +1 Shooting attack.",
    "Houndmaster": "Its charges cost the enemy Army Morale equal to its Training. Enemies can't deploy within 12”.",
    "Lead Captain": "+Training Army Morale. +1 attack in Combat or Shooting.",
    "Lord": "+3× Training Army Morale. Grants Noble. The opponent gains its Training if it dies.",
    "Musician": "+Training Army Morale. Free 1” shift or one turn at the end of its move (Chariots and Elephants: forward or back only).",
    "Skirmish Captain": "When charged, may take a Fear Test to fall back through friendly units; the charger may hit the unit behind instead.",
    "Ranger Captain": "Grants Surefooted.",
    "Rear Captain": "+Training Army Morale. +1 to Break Tests and to Rally itself.",
    "Shaman": "Grants Frenzy.",
    "Standard Bearer": "+2× Training Army Morale. Extends the Commander's range to 18”. The opponent gains its Training if it dies.",
    "Taskmaster": "Removes Levy, but each passed Break or Rally test deals 1 Damage (no save, costs Army Morale).",
    "Tribal Leader": "Grants Noble and removes Levy. +1 attack in Combat or Shooting.",
    "Volleymaster": "Grants Volley and +1 Shooting attack.",
    "Army Standard Bearer": "Retinue, one per army. +4× Training Army Morale and +1 Initiative. The opponent gains its Training if it dies.",
    "Army Musician": "Retinue, one per army. +2× Training Army Morale and +1 Initiative. Before Combat, swap all your Hold tokens for Charge tokens or the reverse (not Chariots or Elephants).",
    "Commander": "Retinue, one per army. +3× Training Army Morale and +1 Initiative. Gives units within 6” a free 1” shift or turn (Chariots and Elephants: forward or back only)."
  },
  types: {
    "Closed Order": "Uses a tray in ranks. Has Collision and Exposed Flanks.",
    "Open Order": "Loose models in 1” Cohesion (a chain or cluster). Out of Cohesion at the start of the Morale Phase: gain a Flee token.",
    "Light Warriors / Light Cavalry": "Deploy as Closed or Open Order. During its activation, a Closed Order unit may spend half its Move Allowance to leave its tray and become Open Order.",
    "Cavalry": "Unit Strength 3 per model. Momentum: +1 Strength while it has a Charge token. Toughness: +1 Armor. Mounted Fire: in Closed Order may shoot at any target outside its rear arc.",
    "Chariots": "Health 1 per driver, crewman and horse; Unit Strength 1 per driver and crewman, 2 per horse. Momentum (as Cavalry). Mounted Fire (as Cavalry). Protected Platform: +1 Armor, using the crew's armor, not the driver's. Stable Firing: may shoot with a Run or Flee token at -2 Accuracy (not after attempting a Rally). Wheeled Vehicle: move 1” between turns in the same direction (2” with 3+ animals), 2” between turns in opposite directions (3” with 3+ animals).",
    "Warmachines": "Engineers are Open Order models within 1” of their war engine. Health 1 per Engineer; Unit Strength 1 per Engineer plus 3 for a Light, 5 for a Heavy or 7 for a Massive war engine. Crewed: the engine moves or shoots only with 2+ Engineers within 1”. Protected Engine: attacks target the Engineers; the unit cannot be Bumped and the engine cannot be Pushed or moved through; if the Engineers are Pushed, the engine is left behind, abandoned. One Shot: the engine makes only its profile's attacks, however many Engineers crew it. If every Engineer is destroyed or fleeing, the engine is abandoned, and at the end of the game its owner loses whatever is left of the unit's Contribution; Engineers without an engine can recover it. Light Warmachines may move and shoot in the same activation but cannot Run or Charge. Heavy Warmachines may move or shoot in an activation, not both, and cannot Run or Charge. Massive Warmachines cannot move once deployed.",
    "Elephants": "Health 6 per elephant; Unit Strength 1 per mahout and crewman, 12 per elephant. Great Toughness: Armor 3, ignoring crew armor. Stable Firing. Elevated Crew: ignores Firing Angle. Anxious: double Army Morale lost to Suppression; they cannot Rally themselves, and only other Elephant units can Rally them. Furious: at Half Strength gains Stampede and Suicidal (Suicidal already covers the Damage that got it there). Momentum: +1 Strength while it has a Charge token."
  },
  // The named abilities each unit type has (Rulebook, Unit Types), one by one, for the table's unit panel.
  // Collision, Exposed Flanks and Evasion are already in each unit's own rules.
  typeAbilities: {
    "Light": {
      "Change to Open Order": "During its activation, this unit may spend half of its Move Allowance to leave its tray and become Open Order. It cannot return to Closed Order."
    },
    "Cavalry": {
      "Momentum": "While this unit has a Charge token, it gains an additional +1 Strength. Lost whenever the Charge token's own +1 Strength is.",
      "Toughness": "+1 Armor.",
      "Mounted Fire": "In Closed Order, may shoot at any target outside its rear arc, instead of only into its front arc."
    },
    "Chariot": {
      "Momentum": "While this unit has a Charge token, it gains an additional +1 Strength. Lost whenever the Charge token's own +1 Strength is.",
      "Mounted Fire": "In Closed Order, may shoot at any target outside its rear arc, instead of only into its front arc.",
      "Protected Platform": "+1 Armor. Uses the armor shared by all of the crewmen, ignoring the driver's. With no crewmen, uses the driver's armor.",
      "Stable Firing": "With a Run or Flee token, may still shoot, at -2 Accuracy. A Fleeing unit that attempted to Rally this activation may not shoot.",
      "Wheeled Vehicle": "Must move 1” between consecutive turns in the same direction (2” with 3+ pulling animals), and 2” between consecutive turns in alternate directions (3” with 3+ pulling animals)."
    },
    "Elephant": {
      "Great Toughness": "Armor Value is always 3. Ignores the armor of its mahout and crewmen, and no other armor or Armor modifier changes it. Effects that modify Armor Saves, such as Sunder (X), still apply.",
      "Stable Firing": "With a Run or Flee token, may still shoot, at -2 Accuracy. Not if it attempted to Rally itself this activation.",
      "Elevated Crew": "Ignores Firing Angle: its crew may shoot in any direction.",
      "Anxious": "Loses double the Army Morale from Suppression. Cannot Rally itself: only another Elephant unit can Rally it.",
      "Momentum": "While this unit has a Charge token, it gains an additional +1 Strength. Lost whenever the Charge token's own +1 Strength is.",
      "Furious": "On reaching Half Strength, gains Stampede and Suicidal at once. Suicidal already covers the Damage that got it there, so even a unit Eradicated by a single blow stays until the end of the Combat Phase, and still strikes if it has not yet."
    },
    "Warmachine": {
      "Crewed": "The war engine can only move or shoot while at least 2 of its Engineers are within 1” of it.",
      "Protected Engine": "Attacks are made against the Engineers, never the war engine. The unit cannot be Bumped, and the engine cannot be Pushed or moved through. If the Engineers are Pushed, the engine stays where it is, abandoned, and they may recover it.",
      "One Shot": "The war engine makes only the attacks on its weapon's profile, however many Engineers crew it. Special Characters never add to its shooting, but still add their attacks in Melee."
    },
    "Light Warmachine": { "Light Warmachine": "May move and shoot in the same activation, but cannot Run or Charge." },
    "Heavy Warmachine": { "Heavy Warmachine": "May either move or shoot in an activation, not both, and cannot Run or Charge." },
    "Massive Warmachine": { "Massive Warmachine": "Cannot move once it has been deployed." }
  }
};
if (typeof module !== "undefined") module.exports = window.NHB_RULES;
