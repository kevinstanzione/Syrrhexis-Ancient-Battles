// Major Terrain use, before and after (AI-MODE.md, seventh playtest). Paste into a table tab after
// setting window.PART = 0..PARTS-1 and window.PARTS. Needs the old AI loaded as SYR_AIPLAY_OLD
// (the previous aiplay.js with `window.SYR_AIPLAY` renamed) for the "old" games.
// The sixth playtest's 40 pairings at 2000 points, each Major Terrain type forced in turn (its
// location is still the AI's choice), with the old and the new AI: 320 games.
// Per unit: in the terrain when the battle starts (`dep`), ever in it during the battle (`ent`).
// Results go to localStorage["terr-" + PART].
(() => {
  const PART = window.PART || 0, PARTS = window.PARTS || 4, KEY = "terr-" + PART;
  const PAIRS = [["alexander","assyria",1000],["alexander","aztec",1001],["alexander","barbarians",1002],["alexander","carthage",1003],["alexander","egypt",1004],["alexander","greek",1005],["alexander","hittite",1006],["alexander","kush",1007],["alexander","mauryan",1008],["alexander","persia",1009],["alexander","qin",1010],["alexander","rome",1011],["alexander","sumer",1012],["assyria","aztec",1020],["assyria","barbarians",1021],["assyria","carthage",1022],["assyria","egypt",1023],["assyria","greek",1024],["assyria","hittite",1025],["assyria","kush",1026],["assyria","mauryan",1027],["assyria","persia",1028],["assyria","qin",1029],["assyria","rome",1030],["assyria","sumer",1031],["aztec","barbarians",1040],["aztec","carthage",1041],["aztec","egypt",1042],["aztec","greek",1043],["aztec","hittite",1044],["aztec","kush",1045],["aztec","mauryan",1046],["aztec","persia",1047],["aztec","qin",1048],["aztec","rome",1049],["aztec","sumer",1050],["barbarians","carthage",1060],["barbarians","egypt",1061],["barbarians","greek",1062],["barbarians","hittite",1063]];
  const TYPES = ["Sand", "Stony Plain", "Marsh", "Woodland"], ORIG = SYR_TERRAIN.MAJOR_TYPES.slice();
  const jobs = [];
  TYPES.forEach(t => ["old", "new"].forEach(ver => PAIRS.forEach(([a, b, seed]) => jobs.push({ t, ver, a, b, seed }))));
  const mine = jobs.filter((j, i) => i % PARTS === PART);
  const done = JSON.parse(localStorage.getItem(KEY) || "[]");
  const later = f => { const c = new MessageChannel(); c.port1.onmessage = () => f(); c.port2.postMessage(0); };
  const kind = u => {
    const fam = SYR_MOVE.family(u.type);
    if (u.isWarmachine) return "war engine";
    if (fam === "Chariot" || fam === "Elephant") return fam;
    if (/Skirmishing/.test(u.type)) return "skirmisher";
    if (fam === "Cavalry") return "cavalry";
    return u.order === "closed" ? "closed foot" : "open foot";
  };
  // Watch every store the AI makes: after each event in the battle, note units standing in the Major Terrain.
  const make = SYR_STATE.createStore;
  let track = null;
  SYR_STATE.createStore = function (o) {
    const S = make(o), disp = S.dispatch;
    if (!track) return S;
    const T = track, pos = {};
    S.dispatch = function (t, p) {
      const r = disp.call(S, t, p), s = S.state;
      if (r && r.ok && s.round >= 1 && !["setup", "ready"].includes(s.phase)) {
        const first = !T.started; T.started = true;
        Object.values(s.units).forEach(u => {
          if (u.status !== "table") return;
          const k = u.x + "," + u.y + "," + u.facing + (u.models ? "," + u.models.map(m => m.x).join(",") : "");
          if (!first && pos[u.id] === k) return;
          pos[u.id] = k;
          const inT = SYR_MOVE.groundsUnder(s, u).has(T.t);
          if (first && inT) T.dep[u.id] = 1;
          if (inT) T.ent[u.id] = 1;
        });
      }
      return r;
    };
    return S;
  };
  const run = n => {
    if (n >= mine.length) { SYR_TERRAIN.MAJOR_TYPES.splice(0, 4, ...ORIG); window.TERRDONE = true; return; }
    const j = mine[n];
    if (done.some(d => d.t === j.t && d.ver === j.ver && d.a === j.a && d.b === j.b)) return run(n + 1);
    let rec;
    try {
      SYR_TERRAIN.MAJOR_TYPES.splice(0, 4, j.t, j.t, j.t, j.t);
      const AI = j.ver === "old" ? window.SYR_AIPLAY_OLD : SYR_AIPLAY;
      const [A, B] = SYR_AIPLAY.matchup(j.a, j.b, 2000);
      track = { t: j.t, dep: {}, ent: {}, started: false };
      const g = AI.playGame(j.seed, { lists: [A, B] });
      const s = g.store.state, r = g.result || {}, T = track; track = null;
      const fought = {};
      (s.combatLog || []).forEach(e => {
        if (e.kind === "melee") (e.strikes || []).forEach(st => { fought[st.unit] = 1; });
        else if (e.kind === "trample") fought[e.unit] = 1;
        else if (e.shooter && !e.failed && !e.feature) fought[e.shooter] = 1;
      });
      const units = Object.values(s.units).filter(u => !/ \d+[a-z]$/.test(u.name) && u.status !== "unplaced" && u.status !== "reserve")
        .map(u => ({ k: kind(u), dep: T.dep[u.id] || 0, ent: T.ent[u.id] || 0, fought: fought[u.id] || (u.damage > 0 ? 1 : 0) }));
      rec = { t: j.t, ver: j.ver, a: j.a, b: j.b, seed: j.seed, loc: s.terrain.major && s.terrain.major.location, winner: r.winner || null,
        m1: r.morale ? +r.morale.p1.toFixed(3) : null, m2: r.morale ? +r.morale.p2.toFixed(3) : null, refused: g.refused.length, errors: g.errors.length, units };
    } catch (e) { track = null; rec = { t: j.t, ver: j.ver, a: j.a, b: j.b, seed: j.seed, crash: String(e.message).slice(0, 200) }; }
    SYR_TERRAIN.MAJOR_TYPES.splice(0, 4, ...ORIG);
    done.push(rec); localStorage.setItem(KEY, JSON.stringify(done));
    later(() => run(n + 1));
  };
  later(() => run(0));
  return `terrain part ${PART}/${PARTS}: ${mine.length} games, ${done.length} done already`;
})();
