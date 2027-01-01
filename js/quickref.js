// Two-page Quick Reference, printed with the army list (or on its own).
// Condensed from the Syrrhēxis rulebook. It is also printed as the rulebook's last appendix (tools/rulebook-pdf/build.py).
// When the rulebook changes, update this file and the "basis" line.
window.NHB_QUICKREF = (function () {
  const basis = "Rulebook 1.3 (December 2026)";
  const head = (n, title) => `<header class="qr-head"><div><div class="qr-game">Syrrhēxis: Ancient Battles · Quick Reference</div><h2>${title}</h2></div><div class="qr-pg">${n} / 2</div></header>`;
  const foot = `<footer class="qr-foot">${basis}. Where a rule and this page disagree, the full rule applies.</footer>`;
  const hitRows = [[1, "5+, Lose 3"], [2, "5+, Lose 2"], [3, "5+, Lose 1"], [4, "5+"], [5, "4+"], [6, "3+"], [7, "3+, Gain 1"], [8, "3+, Gain 2"], [9, "3+, Gain 3"], [10, "3+, Gain 4"]];

  const page1 = `<section class="qr-page">${head(1, "Playing a Round")}
  <div class="qr-cols">
    <div class="qr-col">
      <div class="qr-box"><h3>Round Sequence</h3>
        <ol class="qr-seq">
          <li><b>Start of the Round.</b> Only for cards and abilities that say so.</li>
          <li><b>Reserves.</b> Arriving units enter on your Friendly edge (or a Neutral edge in your half), Closed Order with its rear edge on it, then make a Standard Move. No Charging that round. Reserve, Scout and Ambush units: at most 25% of your points together.</li>
          <li><b>Orders.</b> Order tokens 1, 2, 3… for your units on the battlefield; Pass tokens for each unit fewer than the player with the most. Place them face down, one at a time, in Initiative order.</li>
          <li><b>Activation.</b> Initiative: 1d6 + bonuses, reroll ties. Highest first, alternate flipping your lowest Order token (or a Pass). Each unit moves, then shoots or tries to Rally.</li>
          <li><b>Combat.</b> <i>Melee</i>: strikes in Length order. <i>Resolution</i>: Health, Army Morale, Combat Moves.</li>
          <li><b>Morale.</b> <i>Update</i> Army Morale %, <i>Breaking</i> tests, <i>Fleeing</i> moves.</li>
          <li><b>End of the Round.</b> Remove tokens (Hold and Flee stay). Only Weather cards may be played.</li>
        </ol>
        <p class="qr-note">Phases 1–3 use last round's Initiative (round 1: First Player first). Initiative bonuses count only from units on the battlefield.</p>
      </div>

      <div class="qr-box"><h3>Command Cards</h3>
        <ul>
          <li>Deck of 6. Once the Major Terrain is set, secretly pick a hand of 3; terrain cards are then played alternately, First Player first.</li>
          <li>Unless the card says otherwise, play at the start or end of any Phase (not End of the Round) or between activations. <b>Ongoing</b> and terrain cards stay face up.</li>
          <li><b>Weather</b>: End of the Round, only if you had Initiative; lasts the next round. A new one ends the old.</li>
        </ul>
      </div>

      <div class="qr-box"><h3>Actions</h3>
        <table class="qr-t qr-act">
          <tr><th>Action</th><th>Move</th><th>Token effects</th></tr>
          <tr><td><b>Standard Move</b></td><td>Move</td><td>No token. May shoot.</td></tr>
          <tr><td><b>Run</b></td><td>2× Move</td><td>-1 Strength. Can't shoot. Closed Order: one turn only.</td></tr>
          <tr><td><b>Charge</b></td><td>2× Move</td><td>+1 Strength (not in Difficult Terrain); Momentum +1 more. Can't shoot. Lost if charged by greater Unit Strength.</td></tr>
          <tr><td><b>Hold</b></td><td>None</td><td>+1 Accuracy (not in Difficult Terrain), +1 to Break and Fear tests, may Rally others within 12". Lost at its next activation or if moved.</td></tr>
          <tr><td><b>Flee</b> <span class="qr-dim">(forced)</span></td><td>2× Move</td><td>Tries to Rally itself when it activates, else moves in the Fleeing Step. Attacks on it +1 Strength. Can't shoot.</td></tr>
        </table>
        <p class="qr-note"><b>Stable Firing</b> (Chariots, Elephants): may shoot with a Run or Flee token at -2 Accuracy.</p>
      </div>

      <div class="qr-box"><h3>Moving</h3>
        <ul>
          <li>No move ends within 1" of an enemy ("within" includes the exact distance). Forced moves stop at the board edge; only Fleeing units leave it.</li>
          <li><b>Closed Order turn</b>: up to 45° on the Turn Template for 1" (+ Unwieldy). Turn the other way only after 1" forward. <b>About Face</b>: half Move (+ Unwieldy), its only turn, not on a Charge.</li>
          <li><b>Sidestep</b> (Closed Order, Standard Move only): straight left or right, 2" per 1" moved. Not Chariots or Elephants.</li>
          <li><b>Open Order</b>: models turn freely and end in Cohesion (each within 1", one group). Out of Cohesion at the start of the Morale Phase: Flee token.</li>
          <li><b>Divided moves</b>: each part before a turn or ability rounds up to the inch; the last part is exact.</li>
          <li><b>Wheeled Vehicle</b>: 1" between same-way turns, 2" between opposite turns (2" / 3" with 3+ animals).</li>
          <li><b>Light Warriors</b> may leave their tray for Open Order for half their Move Allowance, and can't go back.</li>
        </ul>
      </div>
    </div>

    <div class="qr-col">
      <div class="qr-box"><h3>Charging</h3>
        <p>Declare the target, then move up to 2× Move. In the path:</p>
        <table class="qr-t">
          <tr><th></th><th>Closed Order charger</th><th>Open Order charger</th></tr>
          <tr><td>Nothing</td><td>Succeeds</td><td>Succeeds</td></tr>
          <tr><td>Friendly Closed Order</td><td>Fails</td><td>Fails</td></tr>
          <tr><td>Friendly Open Order</td><td>Bump it</td><td>Bump if 2× its US</td></tr>
          <tr><td>Enemy Closed Order</td><td>Bump if 2× its US</td><td>Fails</td></tr>
          <tr><td>Enemy Open Order</td><td>Bump if ≥ its US</td><td>Bump if 2× its US</td></tr>
          <tr><td>More than one unit</td><td>Fails</td><td>Fails</td></tr>
        </table>
        <p><b>Fails</b>: move as far as it can, swap to a Run token, lose Army Morale equal to its Unit Strength (US).</p>
        <p><b>Succeeds</b>: defender gains 1 Break token if the charger has 2× its US, 2 at 3×, and so on (plus Terrify X). Closed Order charged in the flank: +1 Break token, rear: +2; it loses its Charge token. Then Pile In:</p>
        <table class="qr-t">
          <tr><th>Charger</th><th>Defender</th><th>Who piles in</th></tr>
          <tr><td>Closed</td><td>Closed</td><td>Trays align: charger, then defender</td></tr>
          <tr><td>Open</td><td>Closed</td><td>Charger's models</td></tr>
          <tr><td>Closed</td><td>Open</td><td>Defender's models, onto the charger's front</td></tr>
          <tr><td>Open</td><td>Open</td><td>Charger's models, then the defender's uncontacted models</td></tr>
        </table>
      </div>

      <div class="qr-box"><h3>Shooting</h3>
        <ul>
          <li><b>Can't shoot</b> with a Run, Charge or Flee token (but Stable Firing), Locked in Combat (but Throwing Weapon), or after trying to Rally.</li>
          <li>Pick target and weapon, then measure range model to model.</li>
          <li><b>Line of fire</b> from the tray center (Closed Order) or a Leader model (Open Order) to the target's tray center or closest model. <i>Blocked</i> by blocking terrain, other Closed Order units, and friendly units unless using Volley.</li>
          <li><b>Firing Angle</b>: Closed Order shoots into its front 45° arc. <i>Mounted Fire</i> (Cavalry, Chariots): anywhere outside the rear arc. <i>Elevated Crew</i> (Elephants): anywhere.</li>
          <li><b>Attacks</b>: 1 per model. A weapon that lists its own (“2 Attacks”, “1 attack per Crewman”) makes that many per model instead, in Melee too. A war engine shoots once.</li>
          <li><b>Cover</b>: Light -1 Acc; Cover -2; Heavy -2 and half the attacks. Open Order units crossed give Light Cover. Aim and Volley each lower Cover a step.</li>
          <li><b>Into a Melee</b>: only with no friendly unit in it; attacks go at one random unit there.</li>
        </ul>
        <div class="qr-two">
          <table class="qr-t">
            <tr><th>Accuracy</th><th></th></tr>
            <tr><td>Close Range (≤ ½ printed range)</td><td>+1</td></tr>
            <tr><td>Hold token</td><td>+1</td></tr>
            <tr><td>Aim</td><td>+1</td></tr>
            <tr><td>On the Move<span class="qr-dim"> (moved; turning counts for Closed Order only)</span></td><td>-1</td></tr>
            <tr><td>Volley<span class="qr-dim"> (also -1 Str, +50% range)</span></td><td>-1</td></tr>
            <tr><td>Target has Evasion and a Run token</td><td>-1</td></tr>
            <tr><td>Weakened or Half Strength</td><td>-1</td></tr>
            <tr><td>Stable Firing</td><td>-2</td></tr>
            <tr><td>Mass Casualties</td><td>-2</td></tr>
            <tr><td>Throwing Weapon while Locked</td><td>-3</td></tr>
          </table>
          <table class="qr-t">
            <tr><th>Strength</th><th></th></tr>
            <tr><td>Target has a Flee token</td><td>+1</td></tr>
            <tr><td>Direct Fire, within ¼ range</td><td>+1</td></tr>
            <tr><td>Volley</td><td>-1</td></tr>
            <tr><td>Weakened or Half Strength</td><td>-1</td></tr>
            <tr><td>Mass Casualties</td><td>-2</td></tr>
          </table>
        </div>
        <p class="qr-note">Throwing Weapons ignore On the Move. Evasion and Cumbersome weapons: a further -1.</p>
        <p><b>Suppression</b>: 1 Army Morale lost per hit from the attack roll (Elephants: 2). Then wound and save as on page 2.</p>
      </div>
    </div>
  </div>${foot}</section>`;

  const page2 = `<section class="qr-page">${head(2, "Combat and Morale")}
  <div class="qr-cols">
    <div class="qr-col">
      <div class="qr-box"><h3>Hitting and Wounding</h3>
        <table class="qr-t qr-c qr-hit">
          <tr><th>Value</th>${hitRows.map(r => `<td><b>${r[0]}</b></td>`).join("")}</tr>
          <tr><th>Roll</th>${hitRows.map(r => `<td>${r[1].split(", ")[0]}</td>`).join("")}</tr>
          <tr><th>Dice</th>${hitRows.map(r => `<td>${(r[1].split(", ")[1] || "").replace("Lose ", "−").replace("Gain ", "+")}</td>`).join("")}</tr>
        </table>
        <ul>
          <li><b>Dice</b>: Gain (+) or Lose (−) that many dice. Values below 1 count as 1, above 10 as 10. Warmachines never Gain or Lose.</li>
          <li>Several groups of attacks: only the highest-Accuracy group (hitting) or highest-Strength group (wounding) Gains or Loses.</li>
        </ul>
      </div>

      <div class="qr-box"><h3>Melee</h3>
        <ol class="qr-seq">
          <li><b>Choose one weapon</b> each, longest available first.</li>
          <li><b>Attacks</b>: Closed Order 1 per front-rank model, plus X ranks with Reach (X), not while engaged on a flank or rear. Open Order 1 per model in contact.</li>
          <li><b>Strike by Length</b>, longest first; equal Lengths are simultaneous.</li>
          <li><b>First Blood</b>: -1 attack per model's worth of Damage already taken this Melee (a whole chariot or elephant), at most half.</li>
          <li><b>Collision</b>: Closed Order +1 Hit per full rank not attacking, Str 5 at Length 0 (last). No First Blood or Suppression; lost if engaged on a flank or rear.</li>
        </ol>
        <div class="qr-two">
          <table class="qr-t">
            <tr><th>Accuracy</th><th></th></tr>
            <tr><td>Hold token</td><td>+1</td></tr>
            <tr><td>Weakened or Half Strength</td><td>-1</td></tr>
            <tr><td>Mass Casualties</td><td>-2</td></tr>
          </table>
          <table class="qr-t">
            <tr><th>Strength</th><th></th></tr>
            <tr><td>Charge token</td><td>+1</td></tr>
            <tr><td>Momentum (mounted)</td><td>+1</td></tr>
            <tr><td>Target has a Flee token</td><td>+1</td></tr>
            <tr><td>Run token</td><td>-1</td></tr>
            <tr><td>Weakened or Half Strength</td><td>-1</td></tr>
            <tr><td>Mass Casualties</td><td>-2</td></tr>
          </table>
        </div>
      </div>

      <div class="qr-box"><h3>Combat Moves</h3>
        <p>Least Damage taken wins the Melee (tie: Initiative). The winner may move one Closed Order unit up to 2":</p>
        <table class="qr-t">
          <tr><th></th><th>Enemy unit</th><th>Your unit</th></tr>
          <tr><td><b>Push</b></td><td>Moves back (Open Order: out of contact); from the rear: can't move, 2 Break</td><td>May follow up (Closed Order enemy in front arc)</td></tr>
          <tr><td><b>Withdraw</b></td><td>Stays</td><td>Moves straight back</td></tr>
          <tr><td><b>Pull</b><span class="qr-dim"> (Training above every enemy's)</span></td><td>Charges back in, if in your front arc</td><td>Moves straight back</td></tr>
        </table>
      </div>

      <div class="qr-box"><h3>Terrain</h3>
        <p>All four are <b>Difficult Terrain</b>: no Charge +1 Strength, no Hold +1 Accuracy. "Capped": a move entering it can't exceed Move.</p>
        <table class="qr-t">
          <tr><td><b>Sand</b></td><td>No other effect.</td></tr>
          <tr><td><b>Stony Plain</b></td><td>Capped (not Open Order Warriors). Chariots, Elephants, Warmachines moving in it: 1 Break token and 1 Str 6 hit per vehicle or beast.</td></tr>
          <tr><td><b>Marsh</b></td><td>Capped (everyone). Chariots, Elephants, Warmachines: 2 Break tokens when moving in it or starting in it, and half Move (Chariots and engines can't move unless touching a bigger Closed Order unit).</td></tr>
          <tr><td><b>Woodland</b></td><td>Capped (not Open Order Warriors). Light Cover; line of fire through 6" at most; no Volley. Chariots, Elephants moving in it: 2 Break tokens. No Warmachines.</td></tr>
        </table>
        <p class="qr-note"><b>Negated</b> in Stony Plain, Marsh, Woodland: Feigns, Phalanx, Shieldwall, Pavise, Reach, Collision, Momentum (Marsh: Evasion too). Surefooted ignores Difficult Terrain and keeps Evasion and Feigns. Card terrain gives Cover only if its card says.</p>
      </div>

      <div class="qr-box"><h3>Ending the Game <span class="qr-dim">(draft)</span></h3>
        <p>6 Rounds. A Complete Rout loses at once (both: draw). After Round 6, engines still abandoned cost the rest of their Contribution, then check Complete Rout again; otherwise the higher Morale % wins.</p>
      </div>
    </div>

    <div class="qr-col">
      <div class="qr-box"><h3>Armor</h3>
        <table class="qr-t">
          <tr><th>Armor</th><th>Value</th><th>Move</th><th>Special</th></tr>
          <tr><td>Light Armor</td><td>1</td><td>0</td><td></td></tr>
          <tr><td>Medium Armor</td><td>2</td><td>0</td><td>-1 with a Run or Flee token</td></tr>
          <tr><td>Heavy Armor</td><td>3</td><td>-1</td><td>Unwieldy (1). -1 with a Run or Flee token</td></tr>
          <tr><td>Buckler</td><td>0</td><td>0</td><td>+1 against Melee attacks</td></tr>
          <tr><td>Shield</td><td>1</td><td>0</td><td>+1 with a Hold token</td></tr>
          <tr><td>Heavy Shield</td><td>2</td><td>-1</td><td>+1 with Hold, -1 with Run or Flee</td></tr>
          <tr><td>Barding</td><td>1</td><td>-1</td><td>Cavalry only</td></tr>
        </table>
        <p class="qr-note">Cavalry and Chariots +1. Elephants are always 3. A save of 1 always fails; each failure is 1 Damage.</p>
        <table class="qr-t qr-c">
          <tr><th>Armor Value</th><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5+</td></tr>
          <tr><th>Save</th><td>–</td><td>6+</td><td>5+</td><td>4+</td><td>3+</td><td>2+</td></tr>
        </table>
      </div>

      <div class="qr-box"><h3>Unit Health</h3>
        <p class="qr-note">1 per model, Driver, Crewman, Horse or Engineer; 6 per Elephant.</p>
        <table class="qr-t qr-cat">
          <tr><th>Health</th><th>Category</th><th>Effect</th></tr>
          <tr><td>&gt; 75%</td><td>Full Strength</td><td>None</td></tr>
          <tr><td>≤ 75%</td><td>Weakened</td><td>-1 Acc/Str. +1 Break token on entering</td></tr>
          <tr><td>≤ 50%</td><td>Half Strength</td><td>-1 Acc/Str. Remove half the models (round down). +2 Break tokens on entering. Can't Rally itself</td></tr>
          <tr><td>≤ 25%</td><td>Mass Casualties</td><td>-2 Acc/Str. +2 Break tokens on entering and each Activation Phase. Can't Rally itself</td></tr>
          <tr><td>≤ 0%</td><td>Eradicated</td><td>Remove the unit</td></tr>
        </table>
      </div>

      <div class="qr-box"><h3>Army Morale</h3>
        <p class="qr-note"><b>Contribution</b>: what a unit adds to Starting Army Morale, characters included.</p>
        <table class="qr-t">
          <tr><th>Lose Army Morale for</th><th>Amount</th></tr>
          <tr><td>Each Shooting hit (Suppression)</td><td>1 (Elephant 2)</td></tr>
          <tr><td>Each Health category entered; failed Break test; each Fleeing Step</td><td>25% of Contribution</td></tr>
          <tr><td>A failed Charge</td><td>Its Unit Strength</td></tr>
          <tr><td>Unit destroyed or off the board</td><td>Rest of Contribution</td></tr>
        </table>
        <table class="qr-t qr-cat">
          <tr><th>Morale %</th><th>Category</th><th>Effect</th></tr>
          <tr><td>&gt; 75%</td><td>Holding Strong</td><td>None</td></tr>
          <tr><td>≤ 75%</td><td>Unease</td><td>-1 Training to Mercenary and Levy</td></tr>
          <tr><td>≤ 50%</td><td>Panic</td><td>-1 Training to all units</td></tr>
          <tr><td>≤ 25%</td><td>Mass Panic</td><td>-2 Training to all. Mercenary and Levy auto-fail Break tests, can't be Rallied</td></tr>
          <tr><td>≤ 0%</td><td>Complete Rout</td><td>You lose</td></tr>
        </table>
      </div>

      <div class="qr-box"><h3>Tests</h3>
        <p class="qr-note">All tests: 1d6 + Training, need 7+. A natural 1 always fails.</p>
        <ul>
          <li><b>Break test</b> (units with Break tokens, not Fleeing ones): -1 per token after the first; +1 with Hold. Pass: remove 1 token (all if not Locked and undamaged this round). Fail: clear its tokens, give it a Flee token.</li>
          <li><b>Fear test</b>: -1 per Break token; +1 with Hold. Failing only does what the effect says.</li>
          <li><b>Rally</b> (instead of shooting): itself, or (with Hold, not Locked) a unit within 12" using its own Training. A 1 always fails. -1 per Break token on the target; no other bonuses. Mercenaries: only Nobles or higher-Training Mercenaries. Elephants: only <b>other</b> Elephants.</li>
          <li><b>Flee</b>: 2× Move toward your edge (Move through Difficult Terrain), shortest route by eye; Initiative player first. Friendly units passed through gain a Break token. Can't end within 1" of an enemy; the opponent re-places strays in Cohesion (no room: removed). Destroyed if it can't move 1" or stop legally, or reaches its edge.</li>
        </ul>
      </div>

    </div>
  </div>${foot}</section>`;

  return { basis, html: page1 + page2 };
})();
