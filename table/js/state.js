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
  const SCHEMA = "syrrhexis-table/1";
  const APP_VERSION = "0.1.0-m0";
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

  function versions() {
    const meta = (window.NHB_DATA || {}).meta || {};
    return { app: APP_VERSION, schema: SCHEMA, data: meta.version || null, dataSynced: meta.synced || null };
  }

  function createInitial(opts) {
    opts = opts || {};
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
      units: {},               // by unit id
      unitOrder: [],           // unit ids in import order, for stable iteration
      notes: []
    };
  }

  // ---------- Reducer ----------
  // Each handler mutates the (already cloned) state, or throws an Error explaining why the
  // event is not allowed. Handlers must be deterministic: anything random or derived from
  // live data (dice, army building) is worked out before dispatch and carried in the payload.
  const need = (cond, msg) => { if (!cond) throw new Error(msg); };
  const getUnit = (s, id) => { const u = s.units[id]; need(u, `No unit "${id}"`); return u; };
  const num = v => typeof v === "number" && isFinite(v);

  const handlers = {
    "player/setArmy"(s, p) {
      const pl = s.players[p.player]; need(pl, `No player "${p.player}"`);
      need(s.phase === "setup", "Armies can only be changed during setup");
      // Remove that player's old units.
      s.unitOrder = s.unitOrder.filter(id => { if (s.units[id].owner === p.player) { delete s.units[id]; return false; } return true; });
      pl.army = { armyId: p.army.armyId, armyName: p.army.armyName, listName: p.army.listName, size: p.army.size, points: p.army.points, bid: p.army.bid, startMorale: p.army.startMorale, morale: p.army.startMorale, deck: p.army.deck, warnings: p.army.warnings, skipped: p.army.skipped, sourceList: p.list };
      p.army.units.forEach(u => { need(u.owner === p.player, "Unit owner mismatch"); s.units[u.id] = clone(u); s.unitOrder.push(u.id); });
    },
    "player/rename"(s, p) { const pl = s.players[p.player]; need(pl, `No player "${p.player}"`); pl.name = String(p.name).slice(0, 40); },
    "unit/setOrder"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.canChooseOrder, `${u.name} cannot change formation`);
      need(p.order === "open" || p.order === "closed", "Order must be open or closed");
      need(u.status === "unplaced" || p.order === "open", "A unit on the table can only change from Closed to Open Order");
      if (u.status === "table" && p.order === "open") {
        need(Array.isArray(p.models) && p.models.length === u.models.length, "Converting on the table needs a pose for every model");
        u.models.forEach((m, i) => Object.assign(m, pose(p.models[i])));
      }
      u.order = p.order;
    },
    "unit/place"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status !== "removed", `${u.name} has been removed`);
      applyPose(u, p);
      u.status = "table";
    },
    "unit/setPose"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status === "table", `${u.name} is not on the table`);
      applyPose(u, p);
    },
    "model/setPose"(s, p) {
      const u = getUnit(s, p.unit);
      need(u.status === "table" && u.order === "open", "Only Open Order models on the table move one at a time");
      const m = u.models[p.model]; need(m, `No model ${p.model} in ${u.name}`);
      Object.assign(m, pose(p));
    },
    "unit/unplace"(s, p) {
      const u = getUnit(s, p.unit);
      u.status = "unplaced"; u.x = u.y = null;
      u.models.forEach(m => { m.x = m.y = null; });
    },
    "game/note"(s, p) { s.notes.push({ text: String(p.text).slice(0, 2000), round: s.round, phase: s.phase }); }
  };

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
    const h = handlers[ev.type];
    if (!h) throw new Error(`Unknown event type "${ev.type}"`);
    const next = clone(state);
    h(next, ev.payload || {});
    return next;
  }

  function replay(initial, events, opts) {
    let s = clone(initial);
    const mismatches = [];
    events.forEach(ev => {
      s = apply(s, ev);
      if (opts && opts.check && ev.h && hash(s) !== ev.h) mismatches.push(ev.seq);
    });
    return { state: s, mismatches };
  }

  // ---------- Store ----------
  function createStore() {
    let initial = createInitial();
    let events = [];
    let redo = [];
    let state = clone(initial);
    const errors = [];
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

    // Returns { ok: true, event } or { ok: false, error }. Rejected events are logged as errors
    // with their payload, but never enter the game log.
    function dispatch(type, payload, meta) {
      const ev = {
        seq: events.length + 1, type, payload: clone(payload || {}),
        at: new Date().toISOString(), round: state.round, phase: state.phase,
        by: (meta && meta.by) || null
      };
      try {
        const next = apply(state, ev);
        ev.h = hash(next);
        events.push(ev);
        redo = [];
        state = next;
        autosave();
        notify();
        return { ok: true, event: ev };
      } catch (err) {
        const e = recordError(err, { where: "dispatch", event: ev });
        notify();
        return { ok: false, error: e.message };
      }
    }

    function undo() {
      if (!events.length) return false;
      redo.push(events.pop());
      state = replay(initial, events).state;
      autosave(); notify(); return true;
    }
    function redoOne() {
      if (!redo.length) return false;
      const ev = redo.pop();
      state = apply(state, ev);
      events.push(ev);
      autosave(); notify(); return true;
    }

    function reset(newInitial, newEvents, opts) {
      const r = replay(newInitial, newEvents || [], { check: true });
      initial = clone(newInitial); events = clone(newEvents || []); redo = []; state = r.state;
      if (r.mismatches.length && !(opts && opts.quiet)) recordError(new Error(`Replay hash mismatch at events ${r.mismatches.slice(0, 10).join(", ")}${r.mismatches.length > 10 ? "…" : ""}`), { where: "load", mismatches: r.mismatches });
      autosave(); notify();
      return r;
    }
    const newGame = opts => reset(createInitial(opts), []);

    function saveFile() {
      return { kind: "syrrhexis-table-save", schema: SCHEMA, versions: versions(), savedAt: new Date().toISOString(), initial, events };
    }
    function loadFile(obj) {
      if (!obj || (obj.kind !== "syrrhexis-table-save" && obj.kind !== "syrrhexis-table-debug")) throw new Error("Not a Syrrhexis table save file");
      const g = obj.kind === "syrrhexis-table-debug" ? obj.game : obj;
      if (!g.initial || !Array.isArray(g.events)) throw new Error("Save file is missing its initial state or events");
      if (g.initial.schema !== SCHEMA) recordError(new Error(`Save uses schema ${g.initial.schema}, this table is ${SCHEMA}`), { where: "load" });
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
        kind: "syrrhexis-table-debug", schema: SCHEMA, versions: versions(),
        reportedAt: new Date().toISOString(), sessionStartedAt: startedAt, env,
        summary: {
          events: events.length, redo: redo.length, errors: errors.length,
          round: state.round, phase: state.phase, stateHash: hash(state),
          units: Object.values(state.units).reduce((a, u) => { a[u.status] = (a[u.status] || 0) + 1; return a; }, {})
        },
        game: { initial, events, redo, current: state },
        errors, breadcrumbs: crumbs, ui: extra || null
      };
    }

    function autosave() {
      try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(saveFile())); } catch (e) { /* storage full or unavailable */ }
    }
    function readAutosave() {
      try { const v = localStorage.getItem(AUTOSAVE_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; }
    }

    return {
      get state() { return state; }, get events() { return events; }, get errors() { return errors; },
      canUndo: () => events.length > 0, canRedo: () => redo.length > 0,
      dispatch, undo, redo: redoOne, newGame, reset, saveFile, loadFile, debugReport, readAutosave,
      recordError, crumb, subscribe: f => subs.push(f), hash
    };
  }

  return { SCHEMA, APP_VERSION, createInitial, apply, replay, hash, createStore, clone };
})();
