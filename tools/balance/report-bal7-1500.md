# Round robin 7 at 1500 points

`bal7-1500.json`: 182 games (every army against every other, both seats, one seed per pairing), table and AI v0.11.98, builder data 0.52.5. Compared with round robin 6 (`bal6-1500.json`, v0.11.95, data 0.52.4; see `report-bal4-6-1500.md`).

## What changed since round robin 6

- **Points:** ten units repriced in builder 0.52.5 (Narkabāti, Styw, Sparabārā, Toxótai, Giš.Ban Ḫatti, Yāōminqueh, Anušiyā up; Maula Retinue, Asagartiyā, Šrdn down). The AI's list builder fills 1500 points differently as a result, so some lists changed (Mauryan field two Maula Retinues now).
- **Rulings #94–#96:**
  - an About Face costs Unwieldy (X) more;
  - Move bonuses come before doubling, and a Marsh start halves after the terrain limit;
  - Kāmboja Horses, Spearhead and Horse Runners are cut to +1;
  - the Straight Road is a flat extra 2″.
- **AI:**
  - its charge reach counts Move bonuses;
  - mounted Scouts wait in Reserve (a Scout granted by a card still Scouts);
  - Ambushers wait until round 4 or the first melee, Charging only a flank or rear, a Locked unit or a fleeing one;
  - it takes the Straight Road's extra 2″.

## Headlines

| | RR6 (v0.11.95) | RR7 (v0.11.98) |
|---|---|---|
| Games with a result | 182 | 181 (one draw) |
| Refused moves / table errors | 5 / 0 | 0 / 0 |
| Player 1 wins | 92 | 92 |
| Units that never shot or fought | 19% | 21% |
| Army Morale lost per side | 55% | 54% |

Army Morale lost by cause is unchanged:

| Cause | Share of Army Morale lost |
|---|---|
| Damage | 35% |
| Flee | 28% |
| Break | 17% |
| Suppression | 12% |
| Failed Charge | 5% |

## Mounted Scouts: Reserve works

| Unit | RR6 (Scout): swing per game / removed | RR7 (Reserve): swing per game / removed |
|---|---|---|
| Pródromoi (alexander) | −7.7 / 81% | −3.2 / 38% |
| Explōrātōrēs (rome) | −8.0 / 92% | −3.3 / 38% |
| Hippeîs (greek) | −8.0 / 77% | −2.9 / 23% |
| Asagartiyā (persia; also 19 → 17 pts) | −3.9 / 77% | −0.4 / 42% |

They still lose more than they cause, but less than half as badly.

By mode in round robin 7:

| Mode | Units | Removed | Never fought | Caused per 100 pts | Lost |
|---|---|---|---|---|---|
| Reserve | 434 | 21% | 29% | 11.4 | 33% |
| Scout | 208 | 58% | 10% | 16.2 | 91% |
| Ambush | 280 | 71% | 1% | 18.0 | 106% |
| Deployed normally | 2532 | 27% | 22% | 10.5 | 41% |

- Scouts were 338 units in round robin 6; the mounted ones are now among the Reserve units.
- The 26 mounted Scouts left are all the Hittites' Anše.Kur.Ra Mittanni chariots, given Scout by Kadesh Ambush. They do well: 27% removed, +14.5 net per 100 points.
- Foot Scouts are still poor: 63% removed, −33.7 net per 100 points. Persia's Takabārā (Light Warriors) is −8.1 per game, 69% removed.

## Ambushers: the wait didn't help

| | RR6 | RR7 |
|---|---|---|
| Removed | 70% | 71% |
| Caused per 100 pts | 18.4 | 18.0 |
| Lost | 107% | 106% |

Martu (Sumer, Ambush every game) went from 62% removed to 77%.

Waiting until round 4 or the first melee changes almost nothing. The likely reason: the first melee usually comes in round 2, which ends the wait. Probe games are needed to see what kills them; "strike and get clear" remains untried.

## The repriced units

| Unit | Change | RR6: swing per game | RR7: swing per game |
|---|---|---|---|
| Styw | 9 → 11 | +4.9 | −0.1 |
| Narkabāti | 49 → 53 | +6.0 | +5.3 |
| Giš.Ban Ḫatti | 10 → 11 | +4.3 | +3.0 |
| Sparabārā | 14 → 15 | +5.0 | +7.3 |
| Yāōminqueh | 9 → 10 | +4.3 | +6.2 |
| Toxótai | 10 → 11 | +3.2 | +4.0 |
| Anušiyā | 17 → 18 | +3.5 | +3.5 |
| Šrdn | 16 → 15 | −6.0 | −5.3 |
| Maula Retinue | 15 → 13 | −3.8 | −2.8 |

- **Styw** went from one of the best units to break-even.
- **Narkabāti** is still near the top.
- **Sparabārā and Yāōminqueh** went up despite the extra point. One seed per pairing is noisy, so a 2-point move in a unit's swing isn't a reading.
- **Shooters** are still most of the top 15.

Bottom of the table:

| Unit | Army | Swing per game | Removed |
|---|---|---|---|
| Nfrw | egypt | −10.7 | 65% |
| Hetaîroi | alexander | −9.4 | 75% |
| Kardakā | persia | −8.6 | 42% |
| Takabārā | persia | −8.1 | 69% |
| Thureophóroi | alexander | −7.9 | 54% |
| Karaš Ḫatti | hittite | −7.6 | 31% |
| Nam.Ra | hittite | −7.4 | 35% |

## Army win rates (one seed each; read the trend, not one run)

| Army | RR5 | RR6 | RR7 |
|---|---|---|---|
| Mauryan | 69% | 69% | 81% |
| Assyria | 58% | 58% | 65% |
| Greek | 58% | 50% | 65% |
| Hittite | 69% | 54% | 62% |
| Qin | 73% | 65% | 62% |
| Rome | 38% | 54% | 58% |
| Persia | 44% | 23% | 50% |
| Carthage | 38% | 35% | 46% |
| Kush | 65% | 69% | 42% |
| Sumer | 50% | 46% | 40% |
| Barbarians | 31% | 62% | 36% |
| Egypt | 35% | 46% | 35% |
| Aztec | 27% | 50% | 35% |
| Alexander | 44% | 19% | 23% |

Only two armies are consistently out of line across runs:
- **Mauryan** (69%, 69%, 81%);
- **Alexander** (44%, 19%, 23%; Hetaîroi −9.4, Thureophóroi −7.9, Hypaspistaí −6.9).

Both deserve a look with Kevin before any more pricing.

## Next

1. **Ambushers:** probe games to see what removes them, then try "strike and get clear" (a Charge, then a move back out of reach after the melee) or Ambush placed later and farther back.
2. **Foot Scouts** (Takabārā and others): a safer spot, or Reserve when no flank spot scores well.
3. **Mauryan and Alexander:** look at the lists and units; any points changes go to Kevin.
4. **Two seeds per pairing** if army win rates are to be read; about twice the time.
