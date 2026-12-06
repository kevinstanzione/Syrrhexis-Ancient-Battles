# Round robin 8 at 1500 points

`bal8-1500.json`: 182 games (every army against every other, both seats, one seed per pairing), table and AI v0.11.99, builder data 0.52.5. Compared with round robin 7 (`bal7-1500.json`, v0.11.98; see `report-bal7-1500.md`). The points and the rules are the same; only the AI changed.

## What changed since round robin 7

Probe games (the twelfth playtest in `table/AI-MODE.md`) found that Ambushers opened with a Charge into an enemy flank or rear in round 1 or 2 and lost most of those Melees. A flank or rear Charge skipped the odds check, so a 6-model skirmish unit would Charge a 20-model block's rear. The AI (v0.11.99):
- a flank or rear Charge needs 0.9 power odds (0.7 into a unit already Locked); any unit, not only Ambushers;
- Ambush placement only values a flank the unit could win a Charge into;
- backing off from a threat aims a full move away (it had aimed at the mirror of the enemy's centre, so a unit 1" from an enemy backed off 0.4").

## Headlines

| | RR7 (v0.11.98) | RR8 (v0.11.99) |
|---|---|---|
| Games with a result | 181 (one draw) | 182 |
| Refused moves / table errors | 0 / 0 | 8 / 0 |
| Player 1 wins | 92 | 88 |
| Units that never shot or fought | 21% | 24% |
| Army Morale lost per side | 54% | 52% |
| Charges declared (all units) | 2602 | 2110 |

- **Refused moves:** all 8 were an Open Order skirmish unit trying to Hold while out of 1" Cohesion (the table allows it only to move). The AI moved instead each time. Fixed after the run in v0.11.100: the AI no longer offers Hold then.
- **19% fewer Charges:** the flank-odds rule stops hopeless flank Charges by every army, not only Ambushers.

Army Morale lost by cause:

| Cause | RR7 | RR8 |
|---|---|---|
| Damage | 35% | 39% |
| Flee | 28% | 23% |
| Break | 17% | 15% |
| Suppression | 12% | 15% |
| Failed Charge | 5% | 6% |

## Ambushers

By deployment mode (same formula for both runs):

| Mode | Run | Removed | Never fought | Caused per 100 pts | Own value lost |
|---|---|---|---|---|---|
| Ambush | RR7 | 71% | 1% | 18.0 | 106% |
| Ambush | RR8 | **57%** | 3% | **31.2** | **85%** |
| Scout | RR7 | 58% | 10% | 16.2 | 91% |
| Scout | RR8 | 57% | 13% | 19.3 | 85% |
| Reserve | RR7 | 21% | 29% | 11.4 | 33% |
| Reserve | RR8 | 23% | 29% | 13.3 | 36% |
| Deployed normally | RR7 | 27% | 22% | 10.5 | 41% |
| Deployed normally | RR8 | 25% | 26% | 10.7 | 38% |

Each Ambush unit:

| Unit | Army | RR7 swing per game | RR7 removed | RR8 swing per game | RR8 removed |
|---|---|---|---|---|---|
| Āṭavika | mauryan | −1.7 | 73% | −0.1 | 63% |
| Martu | sumer | −7.2 | 76% | −6.3 | 65% |
| Yāōmotlatqueh | aztec | −2.1 | 73% | −0.6 | 61% |
| Psiloí | greek | −5.5 | 76% | −0.9 | 61% |
| Equitēs Hispānī | carthage | −2.9 | 50% | −2.2 | 50% |
| Mḏꜣyw | kush | −5.5 | 80% | −0.9 | 52% |
| Šukur.Tur Kaška | hittite | −3.7 | 84% | +1.5 | 57% |
| Šukur.Tur Ḫatti | hittite | −4.5 | 57% | +1.1 | 38% |
| Brak Kra Ləj | qin | +1.7 | 57% | +1.0 | 57% |

Ambushers now cause nearly twice as much per point and lose less. Most are close to break-even; Martu (Light Warriors, Ambush every game) is still well below.

## Army win rates (one seed each; read the trend, not one run)

| Army | RR5 | RR6 | RR7 | RR8 |
|---|---|---|---|---|
| Hittite | 69% | 54% | 62% | 73% |
| Assyria | 58% | 58% | 65% | 69% |
| Mauryan | 69% | 69% | 81% | 69% |
| Greek | 58% | 50% | 65% | 62% |
| Rome | 38% | 54% | 58% | 62% |
| Qin | 73% | 65% | 62% | 58% |
| Carthage | 38% | 35% | 46% | 50% |
| Egypt | 35% | 46% | 35% | 42% |
| Barbarians | 31% | 62% | 36% | 42% |
| Alexander | 44% | 19% | 23% | 38% |
| Aztec | 27% | 50% | 35% | 38% |
| Persia | 44% | 23% | 50% | 38% |
| Sumer | 50% | 46% | 40% | 31% |
| Kush | 65% | 69% | 42% | 27% |

- **Mauryan** (69% over four runs) is still the strongest on the trend; **Alexander** (38%) is still low, though better than in the last two runs.
- **Kush** and **Sumer** fell: both rely on Ambushers that now Charge less. One seed per pairing, so it may be noise; worth watching.

## Units

Top of the table (swing per game): Yāōminqueh +9.3, Lēgiōnāriī +6.4, Gajs Srə +6.1, Sparabārā +6.0, Narkabāti +5.3.

Bottom: Nfrw −11.6, Takabārā −10.7 (Scout, 77% removed), Śreṇībala −8.8, Ḏꜣmw −8.5, Thureophóroi −8.2, Hetaîroi −8.0.

## Next

1. **Foot Scouts** (Takabārā, −10.7, 77% removed): the same probe approach.
2. **Mauryan and Alexander:** look at the lists and units with Kevin; any points changes go to Kevin.
3. **Two seeds per pairing** if army win rates are to be read; round robin 8 took about 25 minutes over eight tabs.
