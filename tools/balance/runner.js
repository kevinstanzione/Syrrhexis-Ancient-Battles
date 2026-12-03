// AI vs AI round robin runner, version 3 (the HANDOFF.md runner plus the stats the points review needs).
// Paste into a table tab (http://localhost:8765/table/index.html) after setting, for example:
//   window.PART = 0; window.PARTS = 2; window.PTS = 2000; window.KEY = "bal3-2000";
// Results go to localStorage[KEY + "-" + PART]; it resumes where it left off.
// Added over version 2:
//  - Feign Charge / Feign Retreat Army Morale is credited to the unit that feigned (it goes to the
//    charge log, not the combat log, so version 2 credited it to nobody). Also in `feign`.
//  - Houndmaster Morale is credited to its unit too.
//  - `first`: the first round a unit shot or fought (null if never); `active`: how many rounds it did.
//  - `charges`, `feigns`: Charges and feints it declared; `mode`: how it deployed (deploy, reserve, scout, ambush).
//  - Per game: the Major Terrain (`terrain`, type and location), `round` it ended, and each side's Army Morale lost by cause (`cause.p1`, `cause.p2`):
//    suppression, damage (Health steps), break, flee, removed, feign, failedCharge, cards.
//
// Testing proposed points before they're published: set window.PRICES to a map of
// "army|Unit name" -> points per model (or per vehicle), for example
//   window.PRICES = { "assyria|Narkabāti": 55, "assyria|Ša Pētḫalli": 17 };
// The patch changes only this tab's copy of the army data (reload the tab to undo), and every
// record notes it. Use window.ONLY = ["assyria"] to run just the games that army plays.
(() => {
  const PRICES = window.PRICES || null;
  if (PRICES) Object.entries(PRICES).forEach(([k, v]) => {
    const [army, name] = k.split("|");
    const list = army === "mercs" ? NHB_DATA.mercs.units : (NHB_DATA.armies.find(a => a.id === army) || { units: [] }).units;
    const u = list.find(x => x.name === name);
    if (!u) throw new Error("PRICES: no unit " + k);
    u.points = v;
  });
  const PART = window.PART || 0, PARTS = window.PARTS || 2, PTS = window.PTS || 2000, KEY = (window.KEY || `bal3-${PTS}`) + "-" + PART;
  const ids = NHB_DATA.armies.map(a => a.id).sort();
  const jobs = [];
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b, k) => {
    const seed = 1000 + i * 20 + k;
    jobs.push([a, b, seed]); jobs.push([b, a, seed]);
  }));
  const done = JSON.parse(localStorage.getItem(KEY) || "[]");
  const only = window.ONLY || null;
  const mine = jobs.filter(j => !only || only.includes(j[0]) || only.includes(j[1])).filter((j, i) => i % PARTS === PART);
  const later = f => { const c = new MessageChannel(); c.port1.onmessage = () => f(); c.port2.postMessage(0); };
  // Army Morale lost, by the reason the table logs (rounds.js loseMorale callers).
  const causeOf = why => {
    if (/Suppression on|Syrízousa|Death Whistle/.test(why)) return "suppression";
    if (/Feign (Charge|Retreat)/.test(why)) return "feign";
    if (/failed a Break Test/.test(why)) return "break";
    if (/Fleeing|fled off|ran off|destroyed while Fleeing/.test(why)) return "flee";
    if (/Eradicated|destroyed|Did not arrive/.test(why)) return "removed";
    if (/failed Charge/.test(why)) return "failedCharge";
    if (/: (weakened|half|mass|Weakened|Half|Mass)/.test(why)) return "damage";
    return "cards";
  };
  const unitStats = (s, a, b) => {
    const dealt = {}, caused = {}, shots = {}, melees = {}, rounds = {}, feign = {}, charges = {}, feigns = {};
    const add = (id, d) => { dealt[id] = (dealt[id] || 0) + (d || 0); };
    const cause = (id, m) => { caused[id] = (caused[id] || 0) + (m || 0); };
    const act = (id, r) => { (rounds[id] = rounds[id] || new Set()).add(r); };
    (s.combatLog || []).forEach(e => {
      if (e.kind === "melee") {
        (e.strikes || []).forEach(st => { add(st.unit, st.damage); melees[st.unit] = 1; act(st.unit, e.round); });
        (e.results || []).forEach(r => {
          if (!r.moraleLost || r.selfDestroyed) return;
          const on = (e.strikes || []).filter(st => st.target === r.unit && st.damage > 0), tot = on.reduce((a, st) => a + st.damage, 0);
          on.forEach(st => cause(st.unit, r.moraleLost * st.damage / tot));
        });
      }
      else if (e.kind === "trample") { add(e.unit, e.damage); melees[e.unit] = 1; act(e.unit, e.round); }
      else if (e.shooter && !e.failed && !e.feature) {
        add(e.shooter, e.damage); shots[e.shooter] = (shots[e.shooter] || 0) + 1; act(e.shooter, e.round);
        cause(e.shooter, (e.suppression || 0) + (e.whistling || 0) + ((e.result && e.result.moraleLost) || 0));
      }
    });
    (s.chargeLog || []).forEach(c => {
      if (!c.attacker) return;
      charges[c.attacker] = (charges[c.attacker] || 0) + 1;
      if (c.feign) feigns[c.attacker] = (feigns[c.attacker] || 0) + 1;
      (c.morale || []).forEach(m => {
        if (/Feign|Houndmaster/.test(m.why || "") && m.player !== (s.units[c.attacker] || {}).owner) {
          cause(c.attacker, m.amount);
          if (/Feign/.test(m.why)) { feign[c.attacker] = (feign[c.attacker] || 0) + m.amount; act(c.attacker, c.round); }
        }
      });
    });
    return Object.values(s.units).map(u => {
      const split = / \d+[a-z]$/.test(u.name), rs = rounds[u.id] ? [...rounds[u.id]] : [];
      return {
        army: u.owner === "p1" ? a : b, name: (u.baseName || u.name).replace(/ \d+$/, ""), type: u.type, split,
        pts: split ? 0 : u.stats.points, contrib: split ? 0 : u.stats.contribution, hp: u.stats.health.hp,
        dealt: +(dealt[u.id] || 0).toFixed(1), caused: +(caused[u.id] || 0).toFixed(1), taken: u.damage || 0, mlost: u.moraleLost || 0,
        removed: u.status === "removed" ? 1 : 0, never: u.status === "unplaced" || u.status === "reserve" ? 1 : 0,
        shot: shots[u.id] || 0, melee: melees[u.id] || 0,
        first: rs.length ? Math.min(...rs) : null, active: rs.length,
        charges: charges[u.id] || 0, feigns: feigns[u.id] || 0, feign: feign[u.id] || 0,
        mode: window.SYR_SETUP && SYR_SETUP.modeOf ? SYR_SETUP.modeOf(s, u) : null   // deploy, reserve, scout or ambush
      };
    });
  };
  const causes = s => {
    const out = { p1: {}, p2: {} };
    (s.moraleLog || []).forEach(m => {
      if (!(m.player in out) || m.amount >= 0 || m.step) return;   // losses during the battle only
      const k = causeOf(m.why || ""); out[m.player][k] = (out[m.player][k] || 0) + -m.amount;
    });
    return out;
  };
  const run = n => {
    if (n >= mine.length) { window.BALDONE = true; return; }
    const [a, b, seed] = mine[n];
    if (done.some(d => d.a === a && d.b === b)) return run(n + 1);
    let rec;
    try {
      const [A, B] = SYR_AIPLAY.matchup(a, b, PTS);
      const g = SYR_AIPLAY.playGame(seed, { lists: [A, B] });
      const r = g.result || {}, s = g.store.state;
      rec = { a, b, seed, pts: PTS, prices: PRICES, winner: r.winner || null, m1: r.morale ? +r.morale.p1.toFixed(3) : null, m2: r.morale ? +r.morale.p2.toFixed(3) : null,
        round: s.round, why: r.why || r.reason || null, terrain: s.terrain.major ? s.terrain.major.type + " " + s.terrain.major.location : null, start: { p1: s.players.p1.army.startMorale, p2: s.players.p2.army.startMorale },
        cause: causes(s), refused: g.refused.length, errors: g.errors.length, units: unitStats(s, a, b) };
    } catch (e) { rec = { a, b, seed, pts: PTS, crash: String(e.message).slice(0, 200) }; }
    done.push(rec); localStorage.setItem(KEY, JSON.stringify(done));
    later(() => run(n + 1));
  };
  later(() => run(0));
  return `${KEY}: ${mine.length} games, ${done.length} done already`;
})();
