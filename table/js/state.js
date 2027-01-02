// Game state and event log.
//
// The game is an initial state plus an ordered list of events. The current state is always
// `replay(initial, events)`, so undo is "drop the last event and replay", a save file is just
// { initial, events }, and a crash report carries everything needed to rebuild the exact game.
// Online play later means sending events between players.
//
// Every event records: seq, type, payload, wall-clock time, round and phase when it happened,
// and a hash of the state after it was applied. Replaying a save re-checks those hashes, so a
// divergence (a rules change, a reducer bug) points at the first event that went wrong.
window.SYR_STATE = (function () {
  const SCHEMA = "syrrhexis-table/10";
  // 2v2 games (2V2-PLAN.md) have their own schema, so an older copy of the table refuses them.
  const SCHEMA_TEAMS = "syrrhexis-table/10-2v2";
  const APP_VERSION = "0.10.0-m9";
  const AUTOSAVE_KEY = "syr-table-autosave";
  const MAX_ERRORS = 100, MAX_CRUMBS = 300;

  const clone = o => (typeof structuredClone === "function" ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

  // FNV-1a over the JSON text. Not cryptographic; it only has to notice that two states differ.
  function hash(obj) {
    const s = JSON.stringify(obj);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  function versions(schema) {
    const meta = (window.NHB_DATA || {}).meta || {};
    return { app: APP_VERSION, schema: schema || SCHEMA, data: meta.version || null, dataSynced: meta.synced || null };
  }

  // opts.teams: a 2v2 game. p1 and p2 are then the two teams, and each has members a and b, the
  // players, with their own army and Command deck. players.p1.army is the team's combined army.
  function createInitial(opts) {
    opts = opts || {};
    const st = initial1v1(opts);
    if (!opts.teams) return st;
    st.schema = SCHEMA_TEAMS; st.versions = versions(SCHEMA_TEAMS); st.teams = true;
    st.board = { w: 72, h: 48, deployDepth: 12, majorW: 24 };
    const member = (id, name, color) => ({ id, name, color, army: null });
    st.players.p1.name = "Team 1"; st.players.p2.name = "Team 2";
    st.players.p1.members = { a: member("a", "Player 1", "#9b3b2a"), b: member("b", "Player 2", "#b8752a") };
    st.players.p2.members = { a: member("a", "Player 3", "#2d5a7b"), b: member("b", "Player 4", "#3f7f78") };
    return st;
  }
  function initial1v1(opts) {
    return {
      schema: SCHEMA,
      gameId: opts.gameId || ("g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
      createdAt: new Date().toISOString(),
      versions: versions(),
      board: { w: 48, h: 48, deployDepth: 12 },
      rng: { seed: opts.seed != null ? opts.seed : SYR_RNG.newSeed(), draws: 0 },
      round: 0,
      phase: "setup",          // setup | deployment | reserves | orders | activation | combat | morale | end
      firstPlayer: null,
      players: {
        p1: { id: "p1", name: "Player 1", color: "#9b3b2a", edge: "bottom", army: null },
        p2: { id: "p2", name: "Player 2", color: "#2d5a7b", edge: "top", army: null }
      },
      // Game options chosen before setup begins. variant: rule variants for comparison runs
      // (window.SYR_VARIANT when the game is created, or "game/options"): noHoldShootBonus (a Hold token's
      // +1 Accuracy is for Melee only). Normal play has none on.
      options: { strictMoves: false, variant: Object.assign({}, window.SYR_VARIANT || {}) },
      units: {},               // by unit id
      unitOrder: [],           // unit ids in import order, for stable iteration
      setup: {
        step: "armies", bids: null, rollOff: [],
        major: { decider: null, firstChoice: null, type: null, location: null },
        terrainTurn: null, passes: 0, pendingObstacle: null, pendingPlacement: null,
        declare: {}, ready: { p1: false, p2: false }, byes: { p1: 0, p2: 0 },
        turn: null, pending: null, firstBy: {}, birdmaster: [], oblique: null
      },
      terrain: { major: null, features: [], seq: 0 },
      turn: null,              // the current round's bookkeeping (see rounds.js)
      lastInitiative: null,    // previous round's Initiative order
      result: null,            // set when the game ends
      ongoing: [],             // Ongoing card effects in play
      moraleLog: [],           // every Army Morale change, with its reason
      combatLog: [],           // every attack with all its dice (shooting, melee, terrain hits)
      notes: []
    };
  }

  // ---------- Reducer ----------
  // Each handler mutates the (already cloned) state, or throws an Error explaining why the
  // event is not allowed. Handlers must be deterministic: anything random or derived from
  // live data (dice, army building) is worked out before dispatch and carried in the payload.
  // A rules refusal (as opposed to a bug) carries .rule = true.
  const need = (cond, msg) => { if (!cond) { const e = new Error(msg); e.rule = true; throw e; } };
  const getUnit = (s, id) => { const u = s.units[id]; need(u, `No unit "${id}"`); return u; };
  const num = v => typeof v === "number" && isFinite(v);

  const armySummary = (a, list) => ({ armyId: a.armyId, armyName: a.armyName, listName: a.listName, size: a.size, points: a.points, bid: a.bid, startMorale: a.startMorale, morale: a.startMorale, deck: a.deck, ...(a.required && a.required.length ? { required: a.required } : {}), warnings: a.warnings, skipped: a.skipped, sourceList: list });
  // 2v2: the team's army, once both teammates have one. Points, Starting Army Morale and Command
  // decks are added together (deck slots: teammate a's cards first, then b's).
  function teamArmy(pl) {
    const a = pl.members.a.army, b = pl.members.b.army;
    if (!a || !b) return null;
    const morale = a.startMorale + b.startMorale;
    return { armyId: null, armyName: `${a.armyName} and ${b.armyName}`, listName: "", size: a.size + b.size, points: a.points + b.points, bid: null, startMorale: morale, morale, deck: a.deck.concat(b.deck), warnings: [], skipped: [] };
  }

  const handlers = {
    "player/setArmy"(s, p) {
      const pl = s.players[p.player]; need(pl, `No player "${p.player}"`);
      need(s.phase === "setup" && s.setup.step === "armies", "Armies can only be changed before setup begins");
      if (s.teams) {
        const mb = pl.members[p.mate]; need(mb, "Choose which teammate this army is for");
        s.unitOrder = s.unitOrder.filter(id => { const u = s.units[id]; if (u.owner === p.player && u.mate === p.mate) { delete s.units[id]; return false; } return true; });
        mb.army = armySummary(p.army, p.list);
        p.army.units.forEach(u => { need(u.owner === p.player && u.mate === p.mate, "Unit owner mismatch"); s.units[u.id] = clone(u); s.unitOrder.push(u.id); });
        pl.army = teamArmy(pl);
        return;
      }
      // Remove that player's old units.
      s.unitOrder = s.unitOrder.filter(id => { if (s.units[id].owner === p.player) { delete s.units[id]; return false; } return true; });
      pl.army = armySummary(p.army, p.list);
      p.army.units.forEach(u => { need(u.owner === p.player, "Unit owner mismatch"); s.units[u.id] = clone(u); s.unitOrder.push(u.id); });
    },
    "player/rename"(s, p) { const pl = s.players[p.player]; need(pl, `No player "${p.player}"`); const who = p.mate && pl.members ? pl.members[p.mate] : pl; need(who, "No such teammate"); who.name = String(p.name).slice(0, 40); },
    // Light units pick Closed or Open Order when they deploy. A unit already on its tray can only
    // go from Closed to Open (in battle that costs half its Move, which comes with Milestone 2).
    "unit/setOrder"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.canChooseOrder, `${u.name} cannot change formation`);
      need(p.order === "open" || p.order === "closed", "Order must be open or closed");
      need(u.status !== "table" || p.order === "open", "A unit on the table can only change from Closed to Open Order");
      if (!p.manual) {
        need(s.phase === "setup", "Leaving the tray in battle comes with movement (Milestone 2); use Manual adjust");
        if (u.status === "table") need(s.setup.pending === u.id, "Only the unit you are deploying can change formation");
      }
      if (u.status === "table" && p.order === "open") {
        need(Array.isArray(p.models) && p.models.length === u.models.length, "Converting on the table needs a pose for every model");
        u.models.forEach((m, i) => Object.assign(m, pose(p.models[i])));
      }
      u.order = p.order;
    },
    "unit/place"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status !== "removed", `${u.name} has been removed`);
      need(u.status !== "table", `${u.name} is already on the table`);
      moveGuard(s, u, "place", p);
      applyPose(u, p);
      u.status = "table";
      hardGuard(s, u);
      if (!p.manual && ["deploy", "scout", "ambush"].includes(s.setup.step)) s.setup.pending = u.id;
    },
    "unit/setPose"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status === "table", `${u.name} is not on the table`);
      moveGuard(s, u, "move", p);
      applyPose(u, p);
      hardGuard(s, u);
    },
    // Manual adjust: set a unit's Action Token or Break Tokens (fixing mistakes, debugging, test scenes).
    "unit/setTokens"(s, p) {
      const u = getUnit(s, p.unit);
      need(p.manual, "Tokens are only set by hand with Manual adjust");
      if ("action" in p) { need([null, "run", "charge", "hold", "flee"].includes(p.action), "Unknown Action Token"); u.tokens.action = p.action; }
      if ("break" in p) { need(Number.isInteger(p.break) && p.break >= 0, "Break Tokens must be a whole number"); u.tokens.break = p.break; }
    },
    "model/setPose"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status === "table" && u.order === "open", "Only Open Order models on the table move one at a time");
      moveGuard(s, u, "move", p);
      const m = u.models[p.model]; need(m, `No model ${p.model} in ${u.name}`);
      Object.assign(m, pose(p));
      hardGuard(s, u);
    },
    // Mixed Units with per-model weapons: the owner sets which model stands where (Closed Order:
    // front rank first, left to right), when the unit deploys; after that it is fixed (Kevin,
    // 2026-12-10). order: every model's current index, in its new place.
    "unit/arrange"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.arrangeable, `${u.name} has no per-model weapons to arrange`);
      if (!p.manual) need(u.status === "unplaced" || u.status === "reserve" || (s.phase === "setup" && s.setup.pending === u.id), `${u.name}'s ranks are set when it deploys, then fixed`);
      const ms = u.models.filter(m => m.kind === "model"), ord = p.order;
      need(Array.isArray(ord) && ord.length === ms.length && new Set(ord).size === ord.length && ord.every(i => Number.isInteger(i) && i >= 0 && i < ms.length), "Give every model exactly once");
      const at = ms.map(m => ({ x: m.x, y: m.y, facing: m.facing }));   // places stay; the models move between them
      const re = ord.map(i => ms[i]);
      re.forEach((m, k) => Object.assign(m, at[k]));
      u.models = u.models.filter(m => m.kind !== "model").concat(re);
    },
    "unit/unplace"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status === "table", `${u.name} is not on the table`);
      if (!p.manual) need(s.setup.pending === u.id, "Only the unit you are deploying can be taken back");
      if (s.setup.pending === u.id) s.setup.pending = null;
      u.status = "unplaced"; u.x = u.y = null;
      u.models.forEach(m => { m.x = m.y = null; });
    },
    "game/note"(s, p) { s.notes.push({ text: String(p.text).slice(0, 2000), round: s.round, phase: s.phase }); }
  };

  // Moves outside the rules are allowed only as Manual adjust (payload.manual), which the log flags.
  function moveGuard(s, u, kind, p) {
    if (p.manual) return;
    if (s.phase !== "setup") throw new Error("Moving units in battle comes with Milestone 2; use Manual adjust for now");
    const why = SYR_SETUP.unitMoveAllowed(s, u, kind);
    if (why) need(false, why);
  }
  // Never allow overlaps or leaving the board, even by hand.
  function hardGuard(s, u) {
    const h = SYR_SETUP.hardProblems(s, u);
    need(!h.length, `${u.name}: ${h[0]}`);
  }

  function pose(p) {
    need(num(p.x) && num(p.y), "Pose needs numeric x and y");
    return { x: p.x, y: p.y, facing: SYR_GEOM.norm(num(p.facing) ? p.facing : 0) };
  }
  function applyPose(u, p) {
    if (u.order === "closed") {
      Object.assign(u, pose(p));
    } else {
      need(Array.isArray(p.models) && p.models.length === u.models.length, `${u.name} needs a pose for each of its ${u.models.length} models`);
      u.models.forEach((m, i) => Object.assign(m, pose(p.models[i])));
      const c = SYR_UNITS.centre(u); u.x = c.x; u.y = c.y; u.facing = SYR_GEOM.norm(p.facing || 0);
    }
  }

  function apply(state, ev) {
    const h = handlers[ev.type] || (window.SYR_SETUP && SYR_SETUP.handlers[ev.type]) || (window.SYR_MOVE && SYR_MOVE.handlers[ev.type]) || (window.SYR_ROUNDS && SYR_ROUNDS.handlers[ev.type]) || (window.SYR_SHOOT && SYR_SHOOT.handlers[ev.type]) || (window.SYR_CHARGE && SYR_CHARGE.handlers[ev.type]) || (window.SYR_MELEE && SYR_MELEE.handlers[ev.type]) || (window.SYR_PSYCH && SYR_PSYCH.handlers[ev.type]) || (window.SYR_SPECIAL && SYR_SPECIAL.handlers[ev.type]) || (window.SYR_CARDS && SYR_CARDS.handlers[ev.type]);
    if (!h) need(false, `Unknown event type "${ev.type}"`);
    // A response window (reactive Command cards) holds the game until its player answers.
    const w = state.turn && state.turn.windows && state.turn.windows[0];
    if (w && !["cards/battle", "window/pass", "cards/challenge", "unit/mallet", "unit/halfModels", "unit/bumpPlace", "unit/fallBackChoice", "unit/bumpSideChoice", "unit/stampedeAssign", "game/note"].includes(ev.type) && !(ev.payload && ev.payload.manual)) need(false, `Waiting for ${state.players[w.player].name || w.player} to respond to a card window`);
    const next = clone(state);
    h(next, ev.payload || {});
    if (window.SYR_SPECIAL && SYR_SPECIAL.abandonCheck && next.unitOrder) SYR_SPECIAL.abandonCheck(next, ev.type);   // abandoned war engines
    return next;
  }

  // What one event did, for the game log: the attacks, charges, tests and Army Morale it added to
  // the state's own records. Kept beside the events by the store, never in the state or a save.
  function outcome(a, b) {
    const added = (x, y) => (y || []).slice((x || []).length), ma = (a.turn && a.turn.morale) || {}, mb = (b.turn && b.turn.morale) || {};
    const fresh = a.round !== b.round || !a.turn || !a.turn.morale;
    const o = { attacks: added(a.combatLog, b.combatLog), charges: added(a.chargeLog, b.chargeLog), rallies: added(a.rallyLog, b.rallyLog),
      tests: added(fresh ? [] : ma.tests, mb.tests), flees: added(fresh ? [] : ma.flees, mb.flees), morale: added(a.moraleLog, b.moraleLog) };
    return Object.values(o).some(x => x.length) ? o : null;
  }

  function replay(initial, events, opts) {
    let s = clone(initial);
    const mismatches = [];
    events.forEach(ev => {
      const was = s; s = apply(s, ev);
      if (opts && opts.outcomes) opts.outcomes.push(outcome(was, s));
      if (opts && opts.check && ev.h && hash(s) !== ev.h) mismatches.push(ev.seq);
    });
    return { state: s, mismatches };
  }

  // ---------- Store ----------
  function createStore(opts) {
    opts = opts || {};
    let initial = createInitial();
    let events = [];
    let redo = [];
    let outcomes = [];       // what each event did (see outcome), in step with events
    let state = clone(initial);
    const errors = [];
    const rejected = [];     // moves the rules refused (not bugs)
    const crumbs = [];       // UI breadcrumbs: what the player clicked, separate from game events
    const subs = [];
    const startedAt = new Date().toISOString();

    const notify = () => subs.forEach(f => { try { f(state); } catch (e) { recordError(e, { where: "subscriber" }); } });

    function recordError(err, ctx) {
      const e = {
        at: new Date().toISOString(),
        message: (err && err.message) || String(err),
        stack: (err && err.stack) || null,
        context: ctx || {},
        lastEventSeq: events.length ? events[events.length - 1].seq : 0,
        stateHash: hash(state)
      };
      errors.push(e);
      if (errors.length > MAX_ERRORS) errors.shift();
      try { console.error("[syrrhexis-table]", e.message, ctx || "", err); } catch (_) { /* no console */ }
      return e;
    }

    function crumb(what, data) {
      crumbs.push({ at: new Date().toISOString(), what, data: data == null ? undefined : data });
      if (crumbs.length > MAX_CRUMBS) crumbs.shift();
    }

    // Returns { ok: true, event } or { ok: false, error }. Refused events never enter the game log.
    // A refusal because the rules say no (error.rule) is kept in `rejected`; anything else is a
    // bug and goes in `errors`. Both lists are in the debug report.
    function dispatch(type, payload, meta) {
      const ev = {
        seq: events.length + 1, type, payload: clone(payload || {}),
        at: new Date().toISOString(), round: state.round, phase: state.phase,
        by: (meta && meta.by) || null
      };
      try {
        const next = apply(state, ev);
        ev.h = hash(next);
        events.push(ev); outcomes.push(outcome(state, next));
        redo = [];
        state = next;
        autosave();
        notify();
        return { ok: true, event: ev };
      } catch (err) {
        if (err && err.rule) {
          rejected.push({ at: ev.at, message: err.message, event: ev, lastEventSeq: events.length });
          if (rejected.length > MAX_ERRORS) rejected.shift();
          notify();
          return { ok: false, error: err.message, rule: true };
        }
        const e = recordError(err, { where: "dispatch", event: ev });
        notify();
        return { ok: false, error: e.message };
      }
    }

    // Online: an event the host already applied (its hash must match after applying it here).
    // Returns true, or false if it is out of order or the copies differ (then ask for a resync).
    function applyRemote(ev) {
      if (!ev || ev.seq !== events.length + 1) return false;
      let next;
      try { next = apply(state, ev); } catch (e) { recordError(e, { where: "applyRemote", event: ev }); return false; }
      if (ev.h && hash(next) !== ev.h) { recordError(new Error(`Online copy differs from the host at event ${ev.seq}`), { where: "applyRemote" }); return false; }
      events.push(ev); outcomes.push(outcome(state, next)); redo = []; state = next;
      autosave(); notify();
      return true;
    }

    function undo() {
      if (!events.length) return false;
      redo.push(events.pop());
      outcomes = []; state = replay(initial, events, { outcomes }).state;
      autosave(); notify(); return true;
    }
    function redoOne() {
      if (!redo.length) return false;
      const ev = redo.pop();
      const was = state; state = apply(state, ev);
      events.push(ev); outcomes.push(outcome(was, state));
      autosave(); notify(); return true;
    }

    function reset(newInitial, newEvents, opts) {
      const seen = [], r = replay(newInitial, newEvents || [], { check: true, outcomes: seen }); outcomes = seen;
      initial = clone(newInitial); events = clone(newEvents || []); redo = []; state = r.state;
      if (r.mismatches.length && !(opts && opts.quiet)) recordError(new Error(`Replay hash mismatch at events ${r.mismatches.slice(0, 10).join(", ")}${r.mismatches.length > 10 ? "…" : ""}`), { where: "load", mismatches: r.mismatches });
      autosave(); notify();
      return r;
    }
    const newGame = opts => reset(createInitial(opts), []);

    function saveFile() {
      return { kind: "syrrhexis-table-save", schema: initial.schema, versions: versions(initial.schema), savedAt: new Date().toISOString(), initial, events };
    }
    function loadFile(obj) {
      if (!obj || (obj.kind !== "syrrhexis-table-save" && obj.kind !== "syrrhexis-table-debug")) throw new Error("Not a Syrrhexis table save file");
      const g = obj.kind === "syrrhexis-table-debug" ? obj.game : obj;
      if (!g.initial || !Array.isArray(g.events)) throw new Error("Save file is missing its initial state or events");
      if (g.initial.schema !== SCHEMA && g.initial.schema !== SCHEMA_TEAMS) throw new Error(`This save was made with an older version of the table (${g.initial.schema}); this table reads ${SCHEMA}`);
      return reset(g.initial, g.events);
    }

    // Everything needed to reproduce and diagnose a problem, in one JSON file.
    function debugReport(extra) {
      const env = {};
      try {
        env.userAgent = navigator.userAgent; env.language = navigator.language; env.platform = navigator.platform;
        env.viewport = { w: innerWidth, h: innerHeight, dpr: devicePixelRatio }; env.url = location.href;
      } catch (_) { /* not in a browser */ }
      return {
        kind: "syrrhexis-table-debug", schema: initial.schema, versions: versions(initial.schema),
        reportedAt: new Date().toISOString(), sessionStartedAt: startedAt, env,
        summary: {
          events: events.length, redo: redo.length, errors: errors.length, rejected: rejected.length,
          round: state.round, phase: state.phase, setupStep: state.setup && state.setup.step, stateHash: hash(state),
          units: Object.values(state.units).reduce((a, u) => { a[u.status] = (a[u.status] || 0) + 1; return a; }, {})
        },
        game: { initial, events, redo, current: state },
        errors, rejected, breadcrumbs: crumbs, ui: extra || null
      };
    }

    function autosave() {
      if (opts.noAutosave) return;   // test stores never touch the saved game
      try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(saveFile())); } catch (e) { /* storage full or unavailable */ }
    }
    function readAutosave() {
      try { const v = localStorage.getItem(AUTOSAVE_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; }
    }

    return {
      get state() { return state; }, get events() { return events; }, get outcomes() { return outcomes; }, get errors() { return errors; },
      canUndo: () => events.length > 0, canRedo: () => redo.length > 0,
      dispatch, applyRemote, undo, redo: redoOne, newGame, reset, saveFile, loadFile, debugReport, readAutosave,
      recordError, crumb, subscribe: f => subs.push(f), hash
    };
  }

  // Is a rule variant on in this game? (Games made before variants existed have none.)
  const variant = (s, key) => !!(s && s.options && s.options.variant && s.options.variant[key]);
  return { SCHEMA, SCHEMA_TEAMS, APP_VERSION, createInitial, apply, replay, hash, createStore, clone, variant };
})();
