// AI opponent (AI-MODE.md, build step 2: the choices the table asks of a player).
//
// The AI sits in one seat (p1 or p2) on this computer. Whenever the table waits on that player
// for a choice (a defender's choice during a Charge, a card window, Half Strength models, a
// goading decision, the Army Musician, Runners, Concursatio, a Withdrawal), the AI answers it
// by dispatching the same event a player's click would, after a short pause so it can be seen.
// Everything else (Order Tokens, activations, Melee steps) is still played by hand for now.
//
// The seat is a setting of this browser, not part of the game log, so saves and replays are
// unchanged. Offline only: online, both seats are people.
window.SYR_AI = (function () {
  const KEY = "syrrhexis-table-ai";
  const DELAY = 600;              // ms before the AI answers, so the player sees what happened
  let ctx = null;                 // { store, toast, render }
  let seat = null;                // "p1" | "p2" | null
  let timer = null, failedOn = null;

  const R = () => SYR_ROUNDS, U = () => SYR_UNITS, G = () => SYR_GEOM;
  const online = () => !!(window.SYR_NET && SYR_NET.online());
  const active = () => !!seat && !online();
  const unitName = (s, id) => (s.units[id] ? s.units[id].name : "a unit");

  // ---------- Geometry helpers ----------
  const centre = u => U().centre(u);
  function gap(a, b) {
    return Math.min(...U().footprints(a).flatMap(x => U().footprints(b).map(y => G().polyDistance(x, y))));
  }

  // ---------- Rules of thumb ----------
  // Bump side: away from the enemy. Enemy units within 24" count, the closer the more, measured
  // along the bumped unit's own left-right line; a clear lean picks the far side, otherwise the
  // shortest way. (Centre distances: a rough guess is all the AI is meant to have, see AI-MODE.md.)
  function bumpSide(s, b) {
    const c = centre(b), r = G().right(b.facing);
    let lean = 0;
    R().onTable(s, R().other(b.owner)).forEach(e => {
      const ec = centre(e), dx = ec.x - c.x, dy = ec.y - c.y, d = Math.hypot(dx, dy) || 1;
      lean += (dx * r.x + dy * r.y) / d * Math.max(0, 1 - d / 24);
    });
    if (lean > 0.1) return "left";
    if (lean < -0.1) return "right";
    return null;
  }
  // Single Combat: refusing costs 2 x Training in Army Morale, so accept unless clearly outclassed.
  const acceptChallenge = (s, c) => s.units[c.b].stats.training >= s.units[c.a].stats.training - 1;

  // ---------- What the AI owes right now ----------
  // Returns { type, payload, say } or null. Order matters: a card window blocks everything else.
  function decide(s) {
    if (!s || !s.turn) return null;
    const w = window.SYR_CARDS && SYR_CARDS.windowOpen(s);
    if (w) {
      if (w.player !== seat) return null;
      const x = w.ctx || {};
      if (x.fallBackAsk) {
        // A unit with a Skirmish Captain is there to avoid a fair Melee: try to fall back.
        return { type: "unit/fallBackChoice", payload: { player: seat, fall: true }, say: `${unitName(s, x.fallBackAsk)} tries to fall back` };
      }
      if (x.bumpAsk) {
        const side = bumpSide(s, s.units[x.bumpAsk]);
        return { type: "unit/bumpSideChoice", payload: { player: seat, side }, say: `${unitName(s, x.bumpAsk)} is Bumped ${side ? `to its ${side}` : "the shortest way"}` };
      }
      if (x.bumpPlace) return { type: "window/pass", payload: { player: seat }, say: "keeps the table's placement of the Bumped models" };
      if (x.halfPick) return { type: "window/pass", payload: { player: seat }, say: "removes the rearmost models" };
      if (x.mallet) return { type: "unit/mallet", payload: { player: seat, remove: false }, say: `keeps ${unitName(s, x.mallet)}` };
      if (x.challenge) {
        const ok = acceptChallenge(s, x.challenge);
        return { type: "cards/challenge", payload: { player: seat, accept: ok }, say: ok ? "accepts the Single Combat" : "refuses the Single Combat" };
      }
      // A reactive Command card window: Command card play comes in a later step, so pass.
      return { type: "window/pass", payload: { player: seat }, say: "doesn't respond" };
    }
    const t = s.turn;
    if (t.goad && s.units[t.goad.unit] && s.units[t.goad.unit].owner === seat) {
      // Only asked after a passed Fear test: staying keeps the battle line together.
      return { type: "unit/goad", payload: { unit: t.goad.unit, accept: false }, say: `${unitName(s, t.goad.unit)} isn't goaded` };
    }
    if (t.concursatio && s.units[t.concursatio.unit] && s.units[t.concursatio.unit].owner === seat) {
      return { type: "unit/concursatio", payload: { unit: t.concursatio.unit, dist: 2 }, say: `${unitName(s, t.concursatio.unit)} moves 2″ away` };
    }
    const cb = s.phase === "combat" && t.combat;
    if (cb) {
      if ((cb.runners || []).length && s.units[cb.runners[0]].owner === seat) {
        const ru = s.units[cb.runners[0]];
        const foes = R().onTable(s, R().other(seat)).map(o => ({ o, d: gap(ru, o) })).filter(x => x.d <= 6.000001);
        // The enemy in reach with the most Break Tokens (closest to breaking), the closest on a tie.
        foes.sort((a, b) => (b.o.tokens.break || 0) - (a.o.tokens.break || 0) || a.d - b.d);
        const tgt = foes[0] ? foes[0].o.id : null;
        return { type: "unit/runners", payload: { unit: ru.id, target: tgt }, say: tgt ? `${ru.name}'s Runners attack ${unitName(s, tgt)}` : `${ru.name}'s Runners have no target` };
      }
      if (cb.musician && cb.musician.queue.length && cb.musician.queue[0] === seat) {
        return { type: "musician/choose", payload: { player: seat, choice: "none" }, say: "leaves its Action Tokens as they are (Army Musician)" };
      }
      if (cb.recall && cb.recall.player === seat && !cb.pending) {
        // Sound the Recall: a losing unit gets out of the Melee while it can.
        const u = cb.recall.units[0];
        return { type: "melee/recall", payload: { melee: cb.recall.melee, unit: u || null }, say: u ? `${unitName(s, u)} Withdraws` : "is done Withdrawing" };
      }
    }
    return null;
  }

  // ---------- Acting ----------
  // After an Undo the AI waits until the game moves forward again, so undoing its answer
  // doesn't make it answer straight back.
  let lastLen = 0, pausedAt = null;
  function watchUndo() {
    const n = ctx.store.events.length;
    if (n < lastLen && seat) { pausedAt = n; }
    else if (pausedAt !== null && n > pausedAt) pausedAt = null;
    lastLen = n;
  }
  function schedule() {
    clearTimeout(timer); timer = null;
    if (!active() || pausedAt !== null) return;
    const s = ctx.store.state;
    if (failedOn === s) return;                    // it already failed on this exact state: wait for a change
    if (!decide(s)) return;
    timer = setTimeout(() => {
      timer = null;
      const now = ctx.store.state;
      if (!active() || now !== s) { schedule(); return; }
      const d = decide(now); if (!d) return;
      const r = ctx.store.dispatch(d.type, d.payload, { by: seat });
      if (!r.ok) { failedOn = now; ctx.toast(`AI (${label()}) couldn't answer: ${r.error}`, true); return; }
      ctx.toast(`AI (${label()}): ${d.say}`);
    }, DELAY);
  }
  const label = () => { const s = ctx.store.state; return (seat && s.players[seat] && s.players[seat].name) || (seat === "p1" ? "Player 1" : "Player 2"); };

  // ---------- Setting ----------
  function setSeat(p) {
    seat = p === "p1" || p === "p2" ? p : null;
    try { if (seat) localStorage.setItem(KEY, seat); else localStorage.removeItem(KEY); } catch (_) { /* no storage */ }
    failedOn = null; pausedAt = null; button(); schedule();
  }
  function button() {
    const b = document.getElementById("btn-ai"); if (!b) return;
    b.textContent = seat ? `AI: ${label()}` : "Play vs AI";
    b.classList.toggle("primary", !!seat);
    b.disabled = online();
    b.title = online() ? "Not available while playing online" : seat ? `The AI answers ${label()}'s choices. Click to change.` : "Let the AI answer one player's choices (defender choices, card windows and the like)";
  }
  function init(c) {
    ctx = c;
    try { const v = localStorage.getItem(KEY); if (v === "p1" || v === "p2") seat = v; } catch (_) { /* no storage */ }
    const b = document.getElementById("btn-ai");
    if (b) b.addEventListener("click", () => setSeat(seat === null ? "p2" : seat === "p2" ? "p1" : null));
    lastLen = ctx.store.events.length;
    ctx.store.subscribe(() => { watchUndo(); button(); schedule(); });
    button(); schedule();
  }

  return { init, setSeat, seat: () => seat, decide: (s, p) => { const old = seat; seat = p; try { return decide(s); } finally { seat = old; } }, bumpSide };
})();
