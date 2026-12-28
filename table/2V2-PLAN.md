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
| `net.js`, `netlocal.js` | online play with up to four seats (below), and a connection for tests on one computer |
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

## Online 2v2

**Chosen: four seats, and one device may hold both seats of a team.** Two devices with a team on each is then the same thing with two seats per device, not a second design. The host's browser stays the authority, as in 1v1, and each guest talks only to the host.

- **Joining**: everyone uses the same 5-character code. The host picks a seat (or a whole team) when hosting; each guest picks from the seats still free.
- **Secrets**: a device shows only its own players' hands and Order Tokens. Where teammates share a device, "Pass the device to ..." covers the screen between them.
- **Who may act**: a player's cards, Order Tokens and units are theirs. A choice of the whole team (Major Terrain, Byes, flipping, which unit goes first, a Pass Token) can be made by either teammate.
- **Steps both sides must agree to** (starting a round, the next phase, a Melee): one player from each team is enough, except that a Melee waits for everyone with a unit in it.
- **Choices that give something up for the whole team** wait for both teammates: passing in the terrain step, being Ready, ending the Reserves, and not answering with a card (only teammates whose deck still has such a card are asked).
- **Dropping out**: the game goes on without waiting for an empty seat, a teammate can play its units meanwhile, and the player gets the seat back on rejoining. If the host's browser is gone, everyone waits for it.
- **1v1 is unchanged**: two seats, the same messages, the same saves.

**No hosting change is needed.** Publishing the `table/` folder as it is now is enough. It still uses the free PeerJS service only to introduce the browsers to each other.

**Only real devices can prove**: joining over the internet through PeerJS, four devices on different networks (some phone and office networks block direct connections; a relay server, which would need an account or hosting, is the usual cure), and how phones behave when the screen locks or the player switches apps.

To try it on one computer without the internet, open `index.html?net=local` in several tabs of one browser.

## A hosted relay later: what it would need

Notes only: nothing here is built, and it is the relay from `TODO.md`. There are two versions, and the second is much more work.

- **A. A plain relay** passes messages between the browsers and keeps a copy of the event log. The host's browser still runs the rules. It fixes strict networks and makes rejoining easier, but keeps nothing secret.
- **B. A referee relay** runs the rules itself, holds the secrets, and sends each player only what they may see. Nobody's browser is the host.

**What is ready.** The game messages in `net.js` don't know what carries them. `net.js` only needs an object shaped like the part of PeerJS it uses: `new Peer(id)`, `connect(id)`, `reconnect`, `destroy`, and connections with `send`, `close` and the open, data, close and error events. `netlocal.js` is already a second one, so version A would be a third, with the four-seat code unchanged. Two small things would be new: choosing the relay instead of PeerJS, and its own error names.

**Messages.** All are small JSON objects. Sizes are uncompressed, measured in the scripted 2v2 game (500 events, 5 rounds).

| From | Message | What it does | Size |
|---|---|---|---|
| Guest | `hello`, `take`, `claim`, `release` | arrive, choose a seat, take over or free a teammate's | 50 bytes |
| Guest | `do` | ask for an action | 40 to 170 bytes; about 600 placing an Open Order unit; 18 KB for an army |
| Guest | `undo`, `redo`, `needSync` | as named | under 50 bytes |
| Host | `ev` | an action that happened, with a hash of the state after it | 140 to 270 bytes; about 700 placing an Open Order unit; 19 KB for an army |
| Host | `seats`, `waiting` | who is seated, which step is waiting for whom | 200 to 260 bytes |
| Host | `sync` | the whole game: on joining, after Undo, or when a copy differs | 85 KB after deployment, about 165 KB at the end (85 KB compresses to 10 KB) |
| Host | `err`, `note`, `busy` | a refusal or a notice | under 150 bytes |

The whole game sent each guest about 200 KB. Games with many moves of Open Order units will be larger. The amount of data is not a concern; many Undos late in a game cost the most, because each sends the whole game again.

**Secrets it would have to hold (version B)**

- **Hands**: which cards each player picked, until each is played. They are in the `cards/pickHand` event and in the state.
- **Order Tokens**: each unit's number until it is flipped, in `orders/assign` and in the state.
- **Dice and random picks**: the seed. Anyone who has it can work out every roll to come, for cards as well as dice.
- **Copies of these**: the event log, the save file, Undo and Redo, and the debug report. Today each of them contains everything.

This is why B is more than a transport. Today every browser replays the same events from the same seed, and the hash covers the whole state. With secrets held back, a browser can't roll the dice, replay the game or match that hash. So B needs:

1. The rules files running on the server, in the same version as the players' table.
2. Events that carry their results (dice, cards revealed, tokens flipped), and a view of the game for each seat.
3. A hash of what that seat may see.
4. A full save only once the game is over, or kept on the relay until then.
5. A rule for Undo after dice or a secret were shown: perhaps only with the other side's agreement.

Whether teammates see each other's secrets (questions 5 and 6 below) decides whether there are two views or four. Spectators would get one more, with no secrets.

**Rejoining.** As now: the game code finds the game, and the browser's own random key gives the player their seat back, even from a teammate who took it over. The relay would keep the key for each seat (scrambled, like a password) and the event log, so a player could rejoin after hours and with nobody else connected. A player who missed a few events could be sent just those, by the last event number they have; today it is always the whole game. A lost key (another device, cleared browser) needs a way back, such as the teammate or the other players agreeing. Someone must also decide how long unfinished games are kept.

**When the host leaves**

- **Today (PeerJS)**: everyone waits. Guests try to reconnect for about half a minute, then can rejoin by hand once the host is back with the same code. If the host never returns, any player who has saved the game can load it and host it under a new code, because each browser has the whole game.
- **Version A**: the log is safe on the relay, so another player's browser could become the host. That handover is not in `net.js` yet. It has to make sure there is only ever one host, and the old one must return as a guest.
- **Version B**: no player is the host, so a player leaving is only an empty seat. If the relay itself stops, it must have saved the log to carry on.

**Suggested order**: try PeerJS on real devices first. If players can't connect, A is the small step. Choose B only if secrecy against a determined cheat, or spectators, matter enough. Both need somewhere to run, which means an account and perhaps a cost: Kevin's decision.

## Questions for Kevin

**Open (2026-12-28), online play.** The rulebook says "Only your Cards are Secret" and that each player "secretly" picks a hand, but not whether that includes teammates.

**5. May teammates see each other's Command cards?**
- (a) Yes. **Recommended**: secrecy matters against the other team, and teammates at a real table would tell each other anyway.
- (b) No. Used now, because it is the stricter reading.

**6. May teammates see each other's Order Tokens before the reveal?**
- (a) Yes. **Recommended**, for the same reason.
- (b) No. Used now.

**Answered 2026-12-28: Kevin chose the recommended option, (a), for all four.** They are rulings #105 to #108 in `RULINGS.md`, and the table already plays them that way.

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

- **Online 2v2 on real devices**: tested only on one computer so far (see Online 2v2).
- **The AI in 2v2.** The AI doesn't know about `mate`, the two-unit turn or the wider board. For now `app.js` wraps `SYR_AIPLAY.next` so it does nothing in a 2v2 game. Once the AI rework is finished, a `!s.teams` check in `active()` in `ai.js` would be tidier than the wrap. To play, `aiplay.js` needs: hands and Order Tokens per `mate`, `activation/begin`, and board widths read from `state.board`.
- **Quick battle for 2v2** uses the AI's setup choices, so it comes with the AI.
