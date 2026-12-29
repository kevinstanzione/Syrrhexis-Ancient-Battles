(() => {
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

  window.LAB_CREDIT = { unitStats, causes };
})();
