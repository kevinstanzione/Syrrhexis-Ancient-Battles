# 2v2 games on the table: plan

Rules source: the 2v2 Games section of `rulebook/src/09-setting-up.html`. The rulebook text wins over anything written here.

## Teams and players

**Chosen: keep `p1` and `p2` as the two sides, and add a player inside each side.** In a 2v2 game a side is a team, and each team has two members, `a` and `b`.

The rulebook says "a team plays as one side: unless a rule says otherwise, anything that refers to a player, their army, or their opponent refers to the whole team". The table already asks "same side or other side?" everywhere through `unit.owner`, so with `p1` / `p2` as teams these are right without touching them: friendly and enemy units, Rallying, line of fire, Bumps, Melee sides, Army Morale, Initiative order, Morale steps, deployment zones, edges, Reserve arrival, winning and losing.

**Rejected: four owners (`p1` to `p4`).** Every `owner === owner` and `other(p)` in some 15 files would need a "same team" version, each one a chance to break 1v1, and the shared Army Morale would need its own place anyway.

What a 2v2 state adds (a 1v1 state has none of it, so old saves, replays and online games are unchanged, hashes included):

| Where | What |
|---|---|
| `state.teams` | `true` in a 2v2 game |
| `state.schema` | `syrrhexis-table/10-2v2`, so an older copy of the table refuses the save instead of misreading it |
| `state.board` | 72 × 48, `majorW: 24` |
| `players.p1.members.a / .b` | name, colour, and that player's own army summary |
| `players.p1.army` | the team's army: points, Starting Army Morale and Command decks added together |
| `players.p1.cards` | one list of the two decks (slots 0 to 5 are `a`'s, 6 to 11 `b`'s). The slot says whose card it is, so each player plays only from their own hand and every card's code works as it is |
| `unit.mate` | `a` or `b`: who commands the unit (`owner` stays the team) |
| `turn.orders.p1` | the team's turns; `mates` holds each player's own token count and placement |
| `turn.pair` | the two units a team flipped this turn, until both have activated |

## Changes by file

| File | Change |
|---|---|
| `state.js` | `createInitial({ teams })`, `player/setArmy` and `player/rename` for a member, both schemas load |
| `units.js` | unit ids and `mate` for a member's army; numbering repeated names across a team |
| `terrain.js` | Major Terrain strip width from the board |
| `setup.js` | team bid (each player's bid up to 25, added), a hand of 3 per player |
| `rounds.js` | Order Tokens per player, two activations per team turn, Pass Tokens between teams, both teammates' Initiative bonuses |
| `cards.js`, `movement.js`, `special.js` | two Commanders, Army Musicians or Army Standard Bearers on one side; token swaps |
| `setupui.js`, `roundui.js`, `moveui.js`, `app.js`, `render.js` | four rosters, hands and Order Token screens; team turn panel; a shade per player on the board; New 2v2 and Sample 2v2 buttons |
| `net.js` | refuses to host a 2v2 game for now |
| `samples.js` | a 1250-point list for every army and a ready-deployed 2v2 battle for the tests |

## Build order

1. State, board, armies, bid, Major Terrain, hands.
2. Terrain cards, declarations, deployment, Reserves.
3. Orders, team turns, Passes, Initiative.
4. Cards and characters with two of a kind on a side.
5. The interface.
6. A full hotseat game from import to the end of round 6.

## How the table reads the rulebook where it is clear

These follow from the text and are not questions. Say so if one is not what you meant.

- **Reserve, Scout and Ambush limit (#88)**: 25% of the team's combined points, since "their army" is the team's.
- **Major Terrain (#90)**: left or right only, as in 1v1. The ruling has no exception for 2v2.
- **Spy, Birdmaster, Kutayuddha**: the opponent is the team, so the random pick is from both players' cards.
- **Sappers, Bribed Mercenaries and other "10% of Starting Army Morale" costs**: 10% of the shared total.
- **Teutoburg and Essedon** ("cannot be played if your army includes any..."): checked against both teammates' units.
- **Tactician**: +1 once per team; its rule says it does not stack.
- **Army Musician**: "all of their units" is the whole team's units. A team decides once.
- **Between the two activations of a team's turn** counts as "between two unit activations", so a card can be played there.

## Questions for Kevin

Each has the option the table uses for now, so nothing waits on the answers. All four are small changes either way.

**1. Initiative with two of the same Retinue Special Character.** The rulebook says a team "adds every bonus that either teammate has". With two Commanders on the battlefield, is that:
- (a) +2, one for each Commander (the same for two Army Musicians or two Army Standard Bearers). **Recommended, and used now**: it is the plainest reading of "every bonus".
- (b) +1 for each kind of character, however many the team has.

**2. Can Guard and Change of Orders swap Order Tokens between teammates' units?** Teammates' units are friendly, but each player's tokens are their own run of 1, 2, 3 and so on.
- (a) Only between units of the same player. **Recommended, and used now**: every player keeps one unit per number, so a team turn is always one unit from each.
- (b) Also between teammates' units. The numbers would swap and each unit would then activate on its new number, still commanded by its own player. This needs a small change to how a turn finds its two units (`flipPair` in `rounds.js`).

**3. Cards and rules that name "your" Commander, Army Musician or Army Standard Bearer when the team has two.**
- (a) Either one meets the requirement, and a distance is measured from the nearer. A card that is discarded when that character's unit is Locked (Din of Battle) is discarded when either is, and a card whose effect is on the Commander (Lead from the Front) applies to both. **Recommended, and used now**: "your" means the whole team's in 2v2.
- (b) Only the character in the army of the player who played the card.

**4. Can both Commanders order the same unit in one activation?**
- (a) No, one Commander order per activation, from whichever Commander the team picks. **Recommended, and used now**: it matches 1v1.
- (b) Yes, one from each.

## What works

A whole 2v2 game on one screen, from importing four lists to the end of the battle: bids, the 2' × 4' Major Terrain, four hands, terrain cards, declarations, Byes, shared-zone deployment, Order Tokens per player, two activations per team turn, Passes, Initiative, Reserves, Melee, Morale, and winning. Saving, loading, Undo and replay work as in 1v1. The scenarios named "2v2" in `tests.html` cover these.

## What is left

- **Online 2v2.** `net.js` has two seats and `host()` refuses a 2v2 game. It needs four seats (or two devices with a team on each, which is simpler), and each seat may see only its own hand and Order Tokens.
- **The AI in 2v2.** The AI doesn't know about `mate`, the two-unit turn or the wider board. For now `app.js` wraps `SYR_AIPLAY.next` so it does nothing in a 2v2 game. Once the AI rework is finished, a `!s.teams` check in `active()` in `ai.js` would be tidier than the wrap. To play, `aiplay.js` needs: hands and Order Tokens per `mate`, `activation/begin`, and board widths read from `state.board`.
- **Quick battle for 2v2** uses the AI's setup choices, so it comes with the AI.
- **Rulings.** Once the four questions are answered, add them to `RULINGS.md` with the next free numbers.
