# AI mode (plan only)

Status: planned 2026-12-01. **Don't start building until Rulebook 1.1 is out.** The AI plays by the rules in detail, so rules changes in 1.1 would mean rewriting AI code.

## What kind of AI
- A scripted opponent built on rules of thumb, not an LLM. Each activation it looks at the legal actions, scores each one by its unit's behaviour profile (below), and picks the best, with a little randomness so it isn't fully predictable.
- It runs in the browser, works offline and costs nothing per game.

## No perfect ranging
- The AI can read every exact distance from the game state, but players have to judge distances by eye, so the AI must not plan with true distances. It plans with **estimated** distances: true distance plus a random error that grows with distance (for example about ±10%, so ±1” at 10” and ±2.4” at 24”). The error is re-rolled for each decision.
- The error scale can set the difficulty later: a smaller error makes a sharper opponent.
- The real distance is still used to resolve what happens, so a misjudged charge fails or a shot falls short exactly as a player's would.
- This also keeps the "slow down near a faster enemy" behaviour honest: the AI guesses the enemy's charge reach as well.

## Where it plugs in
- The AI takes the place of the other player. Online play already waits on "the other seat". The AI fills that seat in the same place (shared steps, the defender's choices, Command card response windows).
- What the table code needs before then: (1) list every legal action for a unit in a given game state, and (2) apply one action. New table work before AI mode should keep these two separate from the on-screen controls where it's cheap to do so.
- Defender choices need simple defaults: the Skirmish Captain fall back, the Bump side, the Collision target, the Charge Leader and Focus, and Half Strength models.

## Behaviour by unit type
Each unit gets a profile from its unit type and weapons. Profiles are weights the scorer uses, not separate AIs.

- **Melee infantry**: Runs toward the best charge target until it judges it can charge next activation. Slows down (Move instead of Run, or holds back) when Running would leave it within charge reach of a faster enemy while it carries a Run token. It prefers targets it beats in the fight and avoids charging into a unit's front when that unit has the advantage.
- **Ranged infantry**: Runs until it's in range, then shoots. If it has Volley or something similar that pays off for standing still, it Holds and uses it instead of closing in. It keeps its distance from melee threats and falls back when charged, if it can.
- **Hybrid infantry** (throwing weapons plus melee): shoots on the way in. It charges when the target is weakened or Suppressed, and otherwise acts as ranged.
- **Retinue**: Stays close to the units its characters buff (Army Standard Bearer, Musician and so on). It is committed late, to a fight that's already going, or against a breaking unit. It avoids risky fights early because it's worth a lot of Army Morale.
- **Heavy vs light** (applies on top of the role above): heavy units hold the line, take frontal fights and keep formation. Light units screen, harass, go for flanks and avoid fair frontal fights.
- **Levy and mercenary units**: want to be deployed and kept near Lords or higher-leadership mercenary characters where possible, to stay within reach of their Leadership for Break and Rally tests. They score staying close to a leader highly.
- Still to define: cavalry (flank charges, Feign Retreat), chariots, skirmishers (screening, Evasion), elephants and war machines, and units in Reserve.

Things every profile shares: protect the flanks, keep Army Morale (the mission is won on Morale %), Rally when it's sensible, and contest the center if the anti-stall rule is adopted.

## First version scope
- One difficulty level. The AI plays one side and uses a premade army list.
- Later: building its own list, more difficulty levels, two AI players (useful for automated test games), and Command card play beyond the obvious cards.

## Open questions
- Deployment needs its own simple planner (leaders placed first, then levies and mercenaries around them, heavy units in the center, light units on the wings and as a screen).
- Is the unit type enough to set the profile, or should the Army Book data carry an AI hint per unit?
- How far ahead should it look? Probably one activation, plus a check on the enemy's likely reply (the Run token case above).
