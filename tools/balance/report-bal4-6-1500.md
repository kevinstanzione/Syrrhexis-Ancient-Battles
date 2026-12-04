# Round robins 4 to 6 at 1500 points: Scouts, Ambushers and flanks

All three use the same 182 games (14 armies, every pairing, both seats, one seed per pairing) with `runner.js` v3, collected with `collect.js`:
- **Round robin 4** (`bal4-1500-baseline.json`, AI v0.11.92): the baseline.
- **Round robin 5** (`bal5-1500.json`, v0.11.93): Scout and Ambush spots scored for safety, flanks and rears; foot Ambushers always Ambush; a Closed Order enemy can't Charge a unit off its side or behind it; flank-sensitive line units deploy in the middle, away from the Major Terrain.
- **Round robin 6** (`bal6-1500.json`, v0.11.95): also #91 (Scouts and Ambushers face the nearest enemy), shooting danger in the Scout and Ambush spot score, and Closed Order shooters' firing arc in the AI's shooting danger.

No points were changed. Pricing is Kevin's call.

## The runs

| | Round robin 4 (v0.11.92) | Round robin 5 (v0.11.93) | Round robin 6 (v0.11.95) |
|---|---|---|---|
| Games with a winner | 181 | 181 | 182 |
| Player 1 wins | 87 | 110 | 92 |
| Ended before round 6 | 0 | 2 | 2 |
| Refused moves / table errors | 6 / 0 | 3 / 0 | 5 / 0 |
| Units that never shot or fought | 19% | 19% | 19% |
| Army Morale lost per side | 57% | 54% | 55% |
| Morale lost to damage / Fleeing / Break / Suppression / failed Charges | 36% / 26% / 16% / 11% / 8% | 37% / 27% / 16% / 12% / 5% | 35% / 28% / 17% / 12% / 6% |

## By deployment mode

"Caused" is the enemy Army Morale the units caused per 100 points of them; "lost" is the Army Morale they cost their own side, as a share of their own Morale value (over 100% means they cost more than their value, through Break Tests and Fleeing).

| Deployment mode (units over 182 games) | Round robin 4 | Round robin 5 | Round robin 6 |
|---|---|---|---|
| Deployed normally: removed / never fought / caused per 100 pts / own Morale value lost | 30% / 19% / 11.6 / 43% | 26% / 20% / 10.7 / 40% | 27% / 22% / 10.5 / 40% |
| Scout (338 units each run): removed / never fought / caused / lost | 71% / 8% / 9.6 / 101% | 62% / 14% / 12.8 / 89% | 66% / 8% / 12.6 / 95% |
| Ambush (26, then 282 units): removed / never fought / caused / lost | 69% / 0% / 15.9 / 96% | 76% / 8% / 17.5 / 112% | 70% / 2% / 18.4 / 107% |
| Reserve (386, then 286 units): removed / never fought / caused / lost | 20% / 32% / 12.7 / 29% | 20% / 28% / 13.3 / 32% | 20% / 26% / 14.0 / 32% |
| Phalanx units (156): removed / own Morale value lost / caused | 12% / 19% / 7.1 | 12% / 19% / 4.9 | 10% / 18% / 4.7 |

## Win % by army (26 games each)

| Army | RR4 | RR5 | RR6 |
|---|---|---|---|
| mauryan | 65% | 69% | 69% |
| kush | 54% | 65% | 69% |
| qin | 77% | 73% | 65% |
| barbarians | 38% | 31% | 62% |
| assyria | 62% | 58% | 58% |
| hittite | 54% | 69% | 54% |
| rome | 65% | 38% | 54% |
| aztec | 42% | 27% | 50% |
| greek | 62% | 58% | 50% |
| egypt | 38% | 35% | 46% |
| sumer | 44% | 50% | 46% |
| carthage | 27% | 38% | 35% |
| persia | 36% | 44% | 23% |
| alexander | 35% | 44% | 19% |

**Caution:** with one seed per pairing and seat, an army's win rate moves by 15 to 30 points between runs from small changes (Barbarians 31% then 62%, Alexander 44% then 19%; Player 1 won 87, 110, then 92 games). Read army rates across runs, not from one.

## Round robin 6: best and worst units (6 or more games)

Swing per game: the enemy's Army Morale % the unit caused minus its own side's Army Morale % it lost, averaged over its games. Modes other than a normal deployment are shown in brackets.

| Unit | Army | Games | Swing/game | Removed | Idle or never on |
|---|---|---|---|---|---|
| Narkabāti | assyria | 26 | +6.0 | 4% | 4% |
| Sparabārā | persia | 26 | +5.0 | 0% | 31% |
| Styw | egypt | 26 | +4.9 | 8% | 15% |
| Dhanvin | mauryan | 52 | +4.4 | 12% | 13% |
| Yāōminqueh | aztec | 26 | +4.3 | 42% | 8% |
| Giš.Ban Ḫatti | hittite | 26 | +4.3 | 4% | 19% |
| Wrrywt | kush | 26 | +4.2 | 15% | 12% |
| Sagittāriī | rome | 26 | +3.5 | 4% | 27% |
| Anušiyā | persia | 26 | +3.5 | 4% | 35% |
| Ləngs | qin | 26 | +3.5 | 12% | 0% |
| Toxótai | greek | 26 | +3.2 | 0% | 23% |
| Gajs Srə (reserve 26) | qin | 26 | +3.1 | 12% | 12% |
| Pḏtyw | kush | 26 | +3.1 | 12% | 8% |
| Ratha | mauryan | 26 | +3.1 | 8% | 0% |
| Mšꜥ | kush | 26 | +2.2 | 0% | 38% |
| … | | | | | |
| Karaš Ḫatti | hittite | 26 | -6.6 | 35% | 15% |
| Thureophóroi | alexander | 26 | -6.9 | 42% | 0% |
| Martu (ambush 26) | sumer | 26 | -6.9 | 62% | 8% |
| Geng Da | qin | 50 | -7.0 | 40% | 8% |
| Auxilia | rome | 26 | -7.4 | 31% | 15% |
| Pródromoi (scout 26) | alexander | 26 | -7.7 | 81% | 8% |
| Ṣāb Šarri | assyria | 26 | -7.7 | 42% | 0% |
| Kardakā | persia | 50 | -7.7 | 56% | 10% |
| Explōrātōrēs (scout 26) | rome | 26 | -8.0 | 92% | 0% |
| Hippeîs (scout 26) | greek | 26 | -8.0 | 77% | 0% |
| Nam.Ra | hittite | 26 | -8.2 | 38% | 23% |
| Śreṇībala | mauryan | 26 | -8.3 | 31% | 8% |
| Hypaspistaí | alexander | 26 | -8.9 | 27% | 23% |
| Nfrw | egypt | 26 | -9.4 | 46% | 4% |
| Takabārā (scout 26) | persia | 28 | -9.8 | 71% | 14% |

## What it says
- **Ambush is now used** (26 units to 282) and its units cause the most per point of any mode (15.9, then 17.5 and 18.4 per 100 points), but 70% are still removed. Probe games: Ambushers right behind the enemy line are out of Charge reach when placed, then caught by round 3–4 once the enemy turns or its second line reaches them. Shooting danger in the spot score (round robin 6) brought removals from 76% to 70% and never-fought from 8% to 2%.
- **Scouts survive a little more often** (removed 71%, then 62% and 66%) and cause a third more. The worst Scouts are mostly mounted: Pródromoi, Explōrātōrēs and Hippeîs (cavalry) and Persia's Takabārā (Light Warriors) are among the bottom ten units in round robin 6, removed in 71–92% of games.
- **Phalanx units** in the middle of the line lose no more than before but cause less (7.1 to 4.7 per 100 points): they meet the enemy later or less often.
- **The best units are still shooters** (Narkabāti archer chariots, Sparabārā, Styw, Dhanvin, Giš.Ban, Sagittāriī), as in round robin 3.
- **Next for the AI:** Ambushers that strike and get clear, or wait until the enemy is engaged; mounted Scouts (decline Scout, or a safer spot, as with mounted Ambushers); a second seed per pairing to cut the noise in army win rates.
