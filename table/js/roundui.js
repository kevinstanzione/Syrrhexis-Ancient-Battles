// Battle panel: what happens next in the round and whose turn it is, plus the hot-seat screen
// for placing Order Tokens in secret.
window.SYR_ROUNDUI = (function () {
  const R = SYR_ROUNDS;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pct = v => `${Math.round(v * 100)}%`;
  let ctx = null;
  let screen = null;   // { player, stage: "cover" | "open", order: [unit ids], peek: looking at the board }
  const online = () => !!(window.SYR_NET && SYR_NET.online());
  // One player at this screen (online, or against the AI): nobody to hide from, so no hand-over screens,
  // and the other side's secrets stay closed. mySeat is that player's side, or null when two share the screen.
  const aiSide = () => { const a = !online() && !st().teams && window.SYR_AI ? SYR_AI.playing() : null; return a === "p1" || a === "p2" ? a : null; };
  const mySeat = () => (online() ? SYR_NET.seat() : aiSide() ? SYR_SETUP.other(aiSide()) : null);
  const alone = () => online() || !!aiSide();

  const st = () => ctx.st();
  const name = (p, mate) => esc(SYR_SETUP.whoName(st(), p, mate));   // the side's name, or a teammate's (2v2)
  const PHASES = { ready: "Ready", reserves: "Reserves Phase", orders: "Orders Phase", activation: "Activation Phase", combat: "Combat Phase", morale: "Morale Phase", end: "End of the Round", over: "Game over" };

  function render() {
    const s = st(), el = $("#setup");
    if (!el || s.phase === "setup") return false;
    const t = s.turn || {};
    const mates = SYR_SETUP.mates(s), T2 = !!s.teams;
    const btn = (label, act, data, cls) => `<button class="${cls || ""}" data-ro="${act}" ${Object.entries(data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}>${label}</button>`;
    let body = `<h2>${s.round ? `Round ${s.round} of ${R.LAST_ROUND}` : "Battle"} <small>${PHASES[s.phase] || s.phase}</small></h2>`;
    // A response window holds the game: the player may answer with a card from their hand.
    const win = SYR_CARDS.windowOpen(s);
    if (win && win.ctx.bumpPlace) {
      const bu = s.units[win.ctx.bumpPlace];
      const dr = bumpDraft(s), why = SYR_CHARGE.bumpPlaceProblem(s, bu.id, dr.models), changed = dr.models.some((m, i) => m.x !== bu.models[i].x || m.y !== bu.models[i].y);
      body += (win.ctx.stray
        ? `<div class="who respond"><b>Stray models</b>: ${esc(bu.name)} fled as one body and ${win.ctx.stray.length} of its models ended out of Cohesion. The table put ${win.ctx.stray.length === 1 ? "it" : "them"} back in. <b>${name(win.player)}</b> (the opponent): drag ${win.ctx.stray.length === 1 ? "it" : "them"} anywhere back in Cohesion (not within 1″ of an enemy), or keep the table's placement.`
        : `<div class="who respond"><b>Bumped</b>: ${esc(bu.name)} was pushed aside by ${esc(s.units[win.ctx.charger] ? s.units[win.ctx.charger].name : "the Charge")}. <b>${name(win.player)}</b>: drag its models where you want them (each within its Move, ${SYR_MOVE.moveValue(bu)}″, of where it stood; in Cohesion; not touching the charger), or keep the table's placement.`)
        + (changed && why ? `<p class="bad">${esc(why)}</p>` : "")
        + `<p><button class="primary" data-ro="bumpgo" ${changed && !why ? "" : "disabled"}>Place them here</button> <button data-ro="bumpreset" ${changed ? "" : "disabled"}>Reset</button> <button data-ro="bumpkeep">Keep the table's placement</button></p></div>` + cardsPanel(s);
      el.innerHTML = body; return true;
    }
    if (win && win.ctx.halfPick) {
      const hu = s.units[win.ctx.halfPick], cur = new Set(hu.models.map(m => `${m.x},${m.y}`)), cx = win.ctx;
      const kitOf = m => (m.kit && m.kit.length ? ` (${esc(m.kit.join(", "))})` : "");
      if (!halfSel || halfSel.unit !== hu.id) halfSel = { unit: hu.id, rm: cx.closed ? cx.defaultRm.slice() : cx.before.map((m, i) => i).filter(i => cx.before[i].kind !== "engine" && !cur.has(`${cx.before[i].x},${cx.before[i].y}`)) };
      const pick = cx.closed ? cx.choices : cx.before.map((m, i) => i).filter(i => cx.before[i].kind !== "engine");
      const rank = i => (hu.files ? `Rank ${Math.floor(i / hu.files) + 1}, file ${i % hu.files + 1}` : `Model ${i + 1}`);
      const lead = cx.closed
        ? `${esc(hu.name)} loses its rear ranks${cx.forced.length ? ` (${cx.forced.length} model${cx.forced.length === 1 ? "" : "s"})` : ""} and ${cx.n} model${cx.n === 1 ? "" : "s"} of the next rank. <b>${name(win.player)}</b>: the rightmost are ticked; choose which of that rank to remove.`
        : `${esc(hu.name)} loses ${cx.n} model${cx.n === 1 ? "" : "s"}. <b>${name(win.player)}</b>: the rearmost are ticked; choose which to remove.`;
      body += `<div class="who respond"><b>Half Strength</b>: ${lead}<div class="choice">${pick.map(i => `<label class="tick"><input type="checkbox" data-half="${i}" ${halfSel.rm.includes(i) ? "checked" : ""}> ${cx.closed ? rank(i) : `Model ${i + 1}`}${kitOf(cx.before[i])}</label>`).join("")}</div><p><button class="primary" data-ro="halfgo" ${halfSel.rm.length === cx.n ? "" : "disabled"}>Remove these (${halfSel.rm.length}/${cx.n})</button> <button data-ro="halfkeep">${cx.closed ? "Keep the table's choice" : "Keep the rearmost"}</button></p></div>` + cardsPanel(s);
      el.innerHTML = body; return true;
    }
    if (win && (win.ctx.fallBackAsk || win.ctx.bumpAsk)) {
      const by = s.units[win.ctx.by], who = name(win.player);
      if (win.ctx.fallBackAsk) {
        const t = s.units[win.ctx.fallBackAsk];
        body += `<div class="who respond"><b>${who}</b>: ${esc(by ? by.name : "An enemy")} declares a Charge on ${esc(t.name)}, which has a Skirmish Captain. Fall back before the Charge is measured (a Fear test; passing, it moves directly away from the charger, as far as you choose up to its Move, and takes a Run token)?<p><button class="primary" data-ro="fbyes">Fall back its full Move (${SYR_MOVE.moveValue(t)}″)</button> ${Array.from({ length: Math.max(0, Math.ceil(SYR_MOVE.moveValue(t)) - 1) }, (_, i) => i + 1).map(n => `<button class="small" data-ro="fbyes" data-dist="${n}">${n}″</button>`).join(" ")} <button data-ro="fbno">Stand</button></p></div>`;
      } else {
        const b = s.units[win.ctx.bumpAsk];
        body += `<div class="who respond"><b>${who}</b>: ${esc(by ? by.name : "An enemy")}’s Charge Bumps ${esc(b.name)} out of its way. Which way does it move? (If that way doesn’t fit, the shortest way is used.)<p><button class="primary" data-ro="bside" data-side="">The shortest way</button> <button data-ro="bside" data-side="left">Left</button> <button data-ro="bside" data-side="right">Right</button> <button data-ro="bside" data-side="back">Back</button></p></div>`;
      }
      el.innerHTML = body; return true;
    }
    if (win && win.ctx.rtdAssign) {
      // #75: after a Stampede split, the owner assigns the Health remainder and the Special Characters.
      const x = win.ctx, par = s.units[x.rtdAssign], kn = id => esc(s.units[id] ? s.units[id].name : id);
      if (!rtdSel || rtdSel.parent !== x.rtdAssign) rtdSel = { parent: x.rtdAssign, extra: x.kids.slice(0, x.remainder), chars: Object.fromEntries(x.chars.map(c => [c, x.kids[0]])) };
      body += `<div class="who respond"><b>Stampede</b>: ${esc(par.name)} splits into ${x.kids.length} units with ${x.base} Health left each. <b>${name(win.player)}</b>:`
        + (x.remainder ? `<div class="kv">Give the ${x.remainder} leftover Health (+1 each) to ${x.remainder === 1 ? "one unit" : `${x.remainder} units`}:</div><div class="choice">${x.kids.map(id => `<label class="tick"><input type="checkbox" data-rtdx="${id}" ${rtdSel.extra.includes(id) ? "checked" : ""}> ${kn(id)}</label>`).join("")}</div>` : "")
        + x.chars.map(c => `<div class="kv">${esc(c)} goes with <select data-rtdc="${esc(c)}">${x.kids.map(id => `<option value="${id}" ${rtdSel.chars[c] === id ? "selected" : ""}>${kn(id)}</option>`).join("")}</select></div>`).join("")
        + `<p><button class="primary" data-ro="rtdgo" ${rtdSel.extra.length === x.remainder ? "" : "disabled"}>Confirm</button></p></div>`;
      el.innerHTML = body; return true;
    }
    if (win && win.ctx.mallet) {
      const mu = s.units[win.ctx.mallet];
      body += `<div class="who respond"><b>Mallet and Chisel</b>: ${esc(mu.name)} reached Half Strength. <b>${name(win.player)}</b>: remove the whole unit (it counts as destroyed) instead of it gaining Stampede and Suicidal?<p><button data-ro="mallet" data-v="1">Remove it</button> <button class="primary" data-ro="mallet" data-v="0">Keep it</button></p></div>` + cardsPanel(s);
      el.innerHTML = body; return true;
    }
    if (win && win.ctx.challenge) {
      const c = win.ctx.challenge;
      body += `<div class="who respond"><b>Single Combat</b>: ${esc(s.units[c.a].name)} challenges ${esc(s.units[c.b].name)}. <b>${name(win.player)}</b>: accept (each rolls 1d6 + Training; the winner gets +1 Accuracy in this Combat, the loser a Break Token) or refuse (lose ${2 * s.units[c.b].stats.training} Army Morale)?<p><button class="primary" data-ro="challenge" data-v="1">Accept</button> <button data-ro="challenge" data-v="0">Refuse</button></p></div>` + cardsPanel(s);
      el.innerHTML = body; return true;
    }
    if (win) {
      const names = win.cards.map(id => esc((SYR_SETUP.card(id) || { name: id }).name)).join(" or ");
      // 2v2: a button for each teammate whose deck still has one, and one to decline for the team.
      const wc = s.players[win.player].cards, has = m => SYR_SETUP.mateSlots(s, win.player, m).some(i => win.cards.includes(wc.deck[i]) && !wc.played.some(x => x.slot === i));
      const openBtns = T2
        ? mates.filter(has).map(m => `<button class="primary" data-su="hand" data-player="${win.player}" data-mate="${m}">${name(win.player, m)}: open your hand</button>`).join(" ") + ` <button data-su="nowindow" data-player="${win.player}">${name(win.player)} doesn’t respond</button>`
        : `<button class="primary" data-su="hand" data-player="${win.player}">${alone() ? "Open your hand" : `${name(win.player)}: open your hand`}</button>`;
      body += `<div class="who respond"><b>${name(win.player)}</b> may respond: their deck has ${names}, which can be played now. ${alone() ? (win.player === mySeat() ? "Check your hand: play it or pass" : `Waiting for ${name(win.player)} to check their hand`) : "Pass the device so they can check their hand"} (the pause doesn’t show whether it is in their hand).${alone() && win.player !== mySeat() ? "" : `<p>${openBtns}</p>`}</div>`;
      body += cardsPanel(s);
      el.innerHTML = body;
      return true;
    }

    if (s.phase === "ready") {
      const res = R.inReserve(s).length;
      body += `<p>Setup is complete.${res ? ` ${res} unit${res > 1 ? "s" : ""} wait in Reserve; they can arrive from round 2 and must arrive by round 4.` : ""}</p><p>${btn("Start Round 1", "start", {}, "primary")}</p>`;
    }
    if (s.phase === "reserves") {
      const a = t.active, left = R.inReserve(s, a);
      if (t.reserves.moving) body += `<p><b>${esc(s.units[t.reserves.moving].name)}</b> has arrived and makes its Standard Move.</p><p>${btn("Make its Standard Move", "resmove", {}, "primary")}</p>`;
      else body += `<p><b>${name(a)}</b> may bring a unit on from Reserve: pick it in your roster, place it touching your board edge (or a side edge in your half of the board), then make its Standard Move.</p>`;
      if (s.round >= 4) body += `<p class="bad">Last chance: Reserve units that don't arrive this round are destroyed.</p>`;
      body += `<p class="muted">In Reserve: ${left.map(u => esc(u.name)).join(", ") || "none"}</p><p>${btn(`${name(a)}: done with Reserves`, "resdone", { player: a })}</p>`;
    }
    if (s.phase === "orders") {
      body += `<p>Each player secretly gives every unit on the table an Order Token: 1 activates first, 2 second, and so on.</p>`;
      ["p1", "p2"].forEach(p => {
        const o = t.orders[p];
        if (T2) {
          body += `<div class="who"><b>${name(p)}</b>: ${o.count} turn${o.count === 1 ? "" : "s"}${o.passes ? `, ${o.passes} Pass Token${o.passes > 1 ? "s" : ""}` : ""}${mates.map(m => { const mt = o.mates[m]; return `<div class="kv">${name(p, m)}: ${mt.count} unit${mt.count === 1 ? "" : "s"} ${mt.assign ? `<span class="muted">Order Tokens placed.</span>` : btn(`Place ${name(p, m)}’s Order Tokens`, "orders", { player: p, mate: m }, "primary")}</div>`; }).join("")}</div>`;
          return;
        }
        body += `<div class="who"><b>${name(p)}</b>: ${o.count} unit${o.count === 1 ? "" : "s"}${o.passes ? `, ${o.passes} Pass Token${o.passes > 1 ? "s" : ""}` : ""}<br>${o.assign ? `<span class="muted">Order Tokens placed.</span>` : alone() && p !== mySeat() ? `<span class="muted">Waiting for ${name(p)} to place their Order Tokens.</span>` : btn(alone() ? "Place your Order Tokens" : `Place ${name(p)}’s Order Tokens`, "orders", { player: p }, "primary")}</div>`;
      });
    }
    if (s.phase === "activation") {
      const ini = t.initiative;
      const iv = p => (ini.val ? ini.val[p] : ini.bonus[p].length), sg = v => (v ? `${v > 0 ? "+" : ""}${v}` : "");
      body += `<p class="muted">Initiative: ${ini.rolls.map(r => `${name("p1")} ${r.p1}${sg(iv("p1"))} vs ${name("p2")} ${r.p2}${sg(iv("p2"))}${(r.notes || []).length ? ` (${esc(r.notes.join("; "))})` : ""}`).join(", then ")}. <b>${name(ini.order[0])}</b> goes first.${bonusText(ini.bonus)}</p>`;
      const a = t.active, o = t.orders[a];
      if (t.concursatio) { const cu = s.units[t.concursatio.unit]; body += `<div class="who"><b>Concursatio</b>: ${esc(cu.name)} may move up to 2″ directly away from its target.<div class="choice"><button class="small primary" data-ro="concursatio" data-d="2">Move away 2″</button><button class="small" data-ro="concursatio" data-d="1">1″</button><button class="small" data-ro="concursatio" data-d="0">Stay</button></div></div>`; }
      else if (t.goad) body += goadPanel(s, t.goad);
      else if (t.activating) {
        const u = s.units[t.activating];
        body += `<p><b>${name(a, u.mate)}</b> flipped Order Token ${u.tokens.order}: <b>${esc(u.name)}</b> activates.</p>`;
        if (t.pair && t.pair.queue.length) body += `<p class="muted">Then ${t.pair.queue.map(id => `${esc(s.units[id].name)} (${name(a, s.units[id].mate)})`).join(", ")}.</p>`;
        if (chg.unit === u.id) body += chargePanel(s, u);
        else {
          const why = u.arrivedRound === s.round ? "can't Charge the round it arrives from Reserve" : u.isWarmachine ? "Warmachines can't Charge" : null;
          body += `<p>Choose its action:</p><div class="choice">${btn("Standard Move", "act", { action: "standard" }, "primary")}${btn("Run", "act", { action: "run" })}${u.rtdChild ? "" : btn("Hold", "act", { action: "hold" })}${u.stats.custom && u.stats.custom["Testūdō"] ? btn("Testūdō (Hold, move ½)", "act", { action: "testudo" }) : ""}${why ? "" : btn("Charge", "charge", {})}</div>${why ? `<p class="muted">${esc(u.name)} ${why}.</p>` : ""}`;
          const gt = SYR_SPECIAL.guardTargets(s, u);
          if (gt.length) body += `<div class="who"><b>Guard</b> <span class="muted">(instead of activating now: swap Order Tokens with a friendly unit within 12″ that hasn’t activated; ${esc(u.name)} loses its Hold token)</span><div class="choice">${gt.map(g => btn(`Swap with ${esc(g.name)}`, "guard", { with: g.id }, "small")).join("")}</div></div>`;
        }
      } else if (t.shooting) {
        body += shootingPanel(s, s.units[t.shooting]);
      } else if (t.pair) {
        // 2v2: both teammates' units are flipped; the team picks the order.
        const pr = t.pair;
        body += `<p><b>${name(a)}</b> flipped Order Token${pr.queue.length > 1 ? "s" : ""} ${pr.token}. ${pr.queue.length > 1 ? "Choose which unit activates first; the other follows." : "Now the other unit activates."}</p>`;
        body += `<div class="choice">${pr.queue.map(id => btn(`Activate ${esc(s.units[id].name)} (${name(a, s.units[id].mate)})`, "begin", { player: a, unit: id }, "primary")).join("")}</div>`;
      } else {
        body += `<p><b>${name(a)}</b>’s turn: ${T2 ? "each teammate flips their next Order Token" : "flip your next Order Token"}${o.passes - o.passesUsed > 0 ? (T2 ? ", or the team uses a Pass" : " or use a Pass") : ""}.</p>`;
        body += `<p>${o.next <= o.count ? btn(`Flip Order Token${T2 && mates.every(m => o.next <= o.mates[m].count) ? "s" : ""} ${o.next}`, "flip", { player: a }, "primary") : ""} ${o.passes - o.passesUsed > 0 ? btn(`Pass (${o.passes - o.passesUsed} left)`, "pass", { player: a }) : ""}</p>`;
      }
      body += `<p class="muted">${["p1", "p2"].map(p => { const x = t.orders[p]; return `${name(p)}: ${Math.max(0, x.count - x.next + 1)} ${T2 ? "turn" : "token"}${x.count - x.next + 1 === 1 ? "" : "s"}${x.passes ? `, ${x.passes - x.passesUsed} pass${x.passes - x.passesUsed === 1 ? "" : "es"}` : ""} left`; }).join(" · ")}</p>`;
      (t.log || []).filter(l => l.skipped).slice(-3).forEach(l => { body += `<div class="kv muted">${name(l.player)}’s token ${l.token}${l.unit && s.units[l.unit] ? ` (${esc(s.units[l.unit].name)})` : ""}: ${esc(l.skipped)}</div>${l.rally ? testHtml(s, l.rally) : ""}`; });
      const rl = (s.rallyLog || []).filter(r => r.round === s.round && !r.self).slice(-2);
      if (rl.length && !t.shooting) body += `<div class="who"><b>Rally attempts</b>${rl.map(r => testHtml(s, r)).join("")}</div>`;
    }
    if (s.phase === "combat") body += combatPanel(s);
    if (s.phase === "morale" || s.phase === "end" || s.phase === "over") body += moraleText(s);
    if (s.phase === "morale" || (s.phase === "over" && t.morale && t.morale.step)) body += moralePanel(s, btn);
    if (s.phase === "end") body += `<p>Run and Charge tokens and Order Tokens are cleared; Hold and Flee tokens stay.</p><p>${btn(`Start Round ${s.round + 1}`, "start", {}, "primary")}</p>`;
    if (s.phase === "over") {
      const r = s.result;
      body += `<p class="good"><b>${r.draw ? "Draw" : `${name(r.winner)} wins`}</b>: ${esc(r.why)}.</p>`;
    }
    // Command cards: each player's hand (secret screen), and what is in play.
    if (!["ready", "over"].includes(s.phase)) body += cardsPanel(s);
    // The last few attacks this round, with every die.
    const recent = (s.combatLog || []).filter(r => r.round === s.round && r.kind !== "melee").slice(-3).reverse();
    const charges = (s.chargeLog || []).filter(r => r.round === s.round).slice(-2).reverse();
    if (charges.length && s.phase === "activation" && !t.shooting) body += `<div class="who in-log"><b>Recent charges</b>${charges.map(r => chargeHtml(s, r)).join("")}</div>`;
    if (recent.length && !t.shooting && s.phase !== "combat") body += `<div class="who in-log"><b>Recent attacks</b>${recent.map(r => attackHtml(s, r)).join("")}</div>`;
    el.innerHTML = body;
    return true;
  }

  // Bumped Open Order models being placed by hand: { unit, models } (UI only until confirmed).
  let bumpSel = null;
  function bumpDraft(s) {
    const w = SYR_CARDS.windowOpen(s), id = w && w.ctx.bumpPlace;
    if (!id) { bumpSel = null; return null; }
    if (!bumpSel || bumpSel.unit !== id) bumpSel = { unit: id, models: s.units[id].models.map(m => ({ x: m.x, y: m.y, facing: m.facing })) };
    return bumpSel;
  }
  function moveBumpModel(s, i, x, y) { const d = bumpDraft(s); if (d && d.models[i] && d.models[i].x != null) { d.models[i].x = x; d.models[i].y = y; } }
  let halfSel = null;   // Half Strength: the models the player has ticked
  let rtdSel = null;    // Stampede split: { parent, extra: [unit ids], chars: { name: unit id } }
  // ---------- Command cards ----------
  function cardsPanel(s) {
    const cn = id => esc((SYR_SETUP.card(id) || { name: id }).name);
    let h = mySeat() ? `<div class="who"><b>Command cards</b> <button class="small" data-su="hand" data-player="${mySeat()}">Your hand</button>`
      : `<div class="who"><b>Command cards</b> ${["p1", "p2"].flatMap(p => SYR_SETUP.mates(s).map(m => `<button class="small" data-su="hand" data-player="${p}"${m ? ` data-mate="${m}"` : ""}>${name(p, m)}’s hand</button>`)).join(" ")}`;
    const inPlay = [];
    if (s.weather) inPlay.push(`${cn(s.weather.cardId)} <small class="muted">(Weather, ${name(s.weather.owner)}, round ${s.weather.round})</small>`);
    (s.ongoing || []).filter(o => s.players[o.owner]).forEach(o => inPlay.push(`${cn(o.cardId)} <small class="muted">(Ongoing, ${name(o.owner)})</small> <button class="small" data-ro="discard" data-card="${esc(o.cardId)}" data-player="${o.owner}">Discard</button>`));
    (s.cardLog || []).filter(r => r.round === s.round && !s.ongoing?.some(o => o.cardId === r.cardId) && !(s.weather && s.weather.cardId === r.cardId)).forEach(r => inPlay.push(`${cn(r.cardId)} <small class="muted">(${name(r.player)}, this round)</small>`));
    if (inPlay.length) h += `<div class="kv">In play: ${inPlay.join(" · ")}</div>`;
    // Rolling Wagons: once per game, at the start of an Activation Phase.
    if (s.phase === "activation" && s.turn && !s.turn.activating && ["p1", "p2"].every(q => s.turn.orders[q] && s.turn.orders[q].next === 1 && !s.turn.orders[q].passesUsed))
      ["p1", "p2"].filter(q => !s.players[q].wagonsReleased && s.terrain.features.some(f => f.cardId === "rolling-wagons" && f.owner === q)).forEach(q => {
        h += `<div class="choice"><span>Rolling Wagons (${name(q)}): release them now, once per game</span><button class="small" data-ro="wagons" data-player="${q}">Release the wagons</button></div>`;
      });
    // Flaming Pigs and Fire Oxen: the same moment, once per game each.
    if (s.phase === "activation" && s.turn && !s.turn.activating && ["p1", "p2"].every(q => s.turn.orders[q] && s.turn.orders[q].next === 1 && !s.turn.orders[q].passesUsed))
      [["flaming-pigs", "pigsReleased", "Flaming Pigs", "each runs at the closest enemy it can see"], ["alpm", "oxenReleased", "Fire Oxen", "each runs straight at the closest enemy unit"]].forEach(([cid, flag, nm, how]) =>
        ["p1", "p2"].filter(q => !s.players[q][flag] && s.terrain.features.some(f => f.cardId === cid && f.owner === q)).forEach(q => {
          h += `<div class="choice"><span>${nm} (${name(q)}): set them alight now, once per game (${how})</span><button class="small" data-ro="beasts" data-card="${cid}" data-player="${q}">Set them alight</button></div>`;
        }));
    // Fidēlitās: once per game, recover a played card.
    R.onTable(s).filter(u => SYR_CARDS.custom(u, "Fidēlitās") && u.stats.chars.includes("Commander") && !u.fidelitasUsed).forEach(u => {
      const c = s.players[u.owner].cards; if (!c.played.length) return;
      h += `<div class="choice"><span>${esc(u.name)} (Fidēlitās, ${name(u.owner)}): 1 Damage and lose the Commander to recover</span>${c.played.map(x => `<button class="small" data-ro="fidelitas" data-unit="${u.id}" data-slot="${x.slot}">${cn(x.cardId)}</button>`).join("")}</div>`;
    });
    const last = (s.cardLog || []).slice(-1)[0];
    if (last && last.round === s.round) {
      const k = SYR_SETUP.card(last.cardId) || {};
      h += `<div class="kv"><b>${name(last.player)}</b> played <b>${esc(k.name || last.cardId)}</b>: <span class="muted">${esc(k.text || "")}</span></div>`;
      h += (last.notes || []).map(n => `<div class="kv">${esc(n)}</div>`).join("") + (last.manual ? `<div class="kv bad">The table doesn’t automate this card yet: resolve its text by hand (Manual adjust can set tokens and positions).</div>` : "");
    }
    return h + `</div>`;
  }

  // ---------- Charge declaration ----------
  // Target first, then the optional Alignment turn; nothing is measured until the Charge is made.
  let chg = { unit: null, target: null, align: null, arc: null };
  function chargePanel(s, u) {
    const enemies = R.onTable(s, R.other(u.owner));
    const sel = ctx.selection && ctx.selection();
    if (sel && enemies.some(e => e.id === sel)) chg.target = sel;
    const t = chg.target && s.units[chg.target];
    let h = `<p><b>Charge</b>: choose the enemy to Charge (click it on the board or pick it below). The distance is only measured when you Charge.</p>`;
    h += `<label>Target <select data-chg="target"><option value="">Choose…</option>${enemies.map(e => `<option value="${e.id}" ${e.id === chg.target ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></label>`;
    if (u.order === "closed") {
      const a = chg.align;
      h += `<div class="choice"><span>Alignment turn (optional, before measuring; costs 1\u2033${SYR_MOVE.unwieldy(u) ? ` + ${SYR_MOVE.unwieldy(u)}\u2033 Unwieldy` : ""})</span>`
        + `<button class="small" data-ro="calign" data-dir="L">⟲ Left</button><button class="small" data-ro="calign" data-dir="R">Right ⟳</button>`
        + (a ? `<button class="small" data-ro="cdeg" data-d="-5">−5°</button><button class="small" data-ro="cdeg" data-d="5">+5°</button><button class="small" data-ro="calign" data-dir="">No turn</button>` : "") + `</div>`;
      if (a) h += `<p class="muted">Turning <b>${a.dir === "L" ? "left" : "right"} ${a.deg}°</b> first (shown on the board). Trim it with −5° / +5°. It may end partly off the board if the Charge brings the unit back on.</p>`;
    } else h += `<p class="muted">Open Order: the model closest to the target leads the Charge; the rest follow when they Pile In.</p>`;
    if (t && t.order === "closed") {
      const ar = SYR_CHARGE.chooseArc(s, u, t, chg.arc, chg.align ? SYR_MOVE.turnPose(u, u, chg.align.dir, chg.align.deg) : null);
      if (ar.tied.length > 1) h += `<div class="choice"><span>Tied between sides: choose which to Charge</span>${ar.tied.map(k => `<button class="small ${ar.arc === k ? "primary" : ""}" data-ro="carc" data-arc="${k}">${k}</button>`).join("")}</div>`;
      else h += `<p class="muted">You are in its <b>${ar.arc}</b> arc${ar.arc === "front" ? "" : ar.arc === "rear" ? " (rear: 2 Break Tokens if you reach it)" : " (flank: 1 Break Token if you reach it)"}.</p>`;
    }
    const feigns = ["Feign Charge", "Feign Retreat"].filter(r => SYR_MOVE.hasRule(u, r));
    if (feigns.length) h += `<div class="choice"><span>Declare as (before measuring)</span><button class="small ${!chg.feign ? "primary" : ""}" data-ro="cfeign" data-k="">Charge</button>${feigns.map(r => { const k = r === "Feign Retreat" ? "retreat" : "charge"; const neg = SYR_MOVE.negatedIn(s, u, r); return `<button class="small ${chg.feign === k ? "primary" : ""}" data-ro="cfeign" data-k="${k}" ${neg ? "disabled title=\"negated by terrain\"" : ""}>${r}</button>`; }).join("")}</div>`
      + (chg.feign ? `<p class="muted">${chg.feign === "retreat" ? "Feign Retreat" : "Feign Charge"}: allowance is its Move. On contact the enemy loses Army Morale equal to its Unit Strength and takes size and Terrify Break Tokens; then it moves away and gets a Run token${chg.feign === "retreat" ? ", and tries to goad the enemy" : ""}.</p>` : "");
    const sc = t && (t.stats.chars || []).includes("Skirmish Captain") && !SYR_CHARGE.locked(s, t);
    if (sc) h += `<p class="muted">${esc(t.name)} has a Skirmish Captain: ${name(t.owner)} will be asked whether it falls back.</p>`;
    if (u.stats.custom && u.stats.custom["Iacite Pīla"]) h += `<div class="choice"><label class="tick"><input type="checkbox" data-chg="pila" ${chg.pila ? "checked" : ""}> Iacite Pīla: throw the Pīlum at the target first (-2 Accuracy${SYR_CARDS.impetus(s, u) ? ", ignored with Impetus" : ""})</label></div>`;
    // Player choices the table used to make: the Leader and the Focus model, which way a unit in the path is Bumped.
    const mdl = (unit, ref) => unit.models.map((m, i) => ({ i, m })).filter(o => o.m.x != null).map(o => ({ i: o.i, d: ref ? Math.min(...SYR_UNITS.footprints(ref).map(p => SYR_GEOM.polyDistance(p, SYR_GEOM.rectCorners(o.m.x, o.m.y, o.m.w, o.m.d, o.m.facing)))) : 0 })).sort((a, b) => a.d - b.d);
    if (t && u.order === "open") h += `<label>Leader <select data-chg="leader"><option value="">Closest to the target</option>${mdl(u, t).map(o => `<option value="${o.i}" ${chg.leader === o.i ? "selected" : ""}>Model ${o.i + 1} (${fmt(o.d)}″ away)</option>`).join("")}</select></label>`;
    if (t && t.order === "open") h += `<label>Focus <select data-chg="focus"><option value="">${u.order === "closed" ? "First model straight ahead" : "Nearest model"}</option>${mdl(t, u).map(o => `<option value="${o.i}" ${chg.focus === o.i ? "selected" : ""}>Model ${o.i + 1} (${fmt(o.d)}″ away)</option>`).join("")}</select></label>`;
    if (t) h += `<label>If one of your own units is in the way, Bump it <select data-chg="bump"><option value="">the shortest way</option>${["left", "right", "back"].map(k => `<option value="${k}" ${chg.bumpSide === k ? "selected" : ""}>${k === "back" ? "back (Closed Order)" : `to its ${k}`}</option>`).join("")}</select></label>`;
    if (sc) h += `<label class="tick"><input type="checkbox" data-chg="redirect" ${chg.redirect === false ? "" : "checked"}> If it falls back out of reach, charge the first enemy in the path instead</label>`;
    const ready = !!t;   // the defender's choices are asked of the defender
    h += `<p><button class="primary" data-ro="chargego" ${ready ? "" : "disabled"}>${chg.feign === "retreat" ? "Feign Retreat!" : chg.feign ? "Feign Charge!" : "Charge!"}</button> <button data-ro="chargeback">Back</button></p>`;
    return h;
  }
  // The defender decides whether a unit that passed its Fear test chases the Feign Retreat anyway.
  function goadPanel(s, g) {
    const u = s.units[g.unit], by = s.units[g.by], rec = (s.goadLog || []).slice().reverse().find(r => r.unit === g.unit);
    return `<div class="who"><b>Goading</b>: ${esc(by.name)} feigned a retreat. ${esc(u.name)} ${rec && rec.auto ? esc(rec.auto) : rec && rec.test ? `passed its Fear test (${rec.test.die} + Training ${rec.test.training}${rec.test.mods.map(x => ` ${x.v > 0 ? "+" : "-"} ${Math.abs(x.v)} ${esc(x.label)}`).join("")} = ${rec.test.total})` : "passed"}.
      <div class="choice"><span><b>${name(u.owner)}</b>: chase anyway? (it turns toward ${esc(by.name)} and moves its full Move, gets a Charge token${u.tokens.orderUp ? "" : ", and can't move or Run when it activates"})</span><button class="small" data-ro="goad" data-v="1">Chase</button><button class="small primary" data-ro="goad" data-v="0">Stay</button></div></div>`;
  }
  function chargeHtml(s, r) {
    const nm = id => esc(s.units[id] ? s.units[id].name : id);
    const fb = r.fallBack ? `<div class="kv">${nm(r.fallBack.unit)} (Skirmish Captain) Fear test: ${r.fallBack.test.die} + Training ${r.fallBack.test.training}${r.fallBack.test.mods.map(x => ` ${x.v > 0 ? "+" : "-"} ${Math.abs(x.v)} ${esc(x.label)}`).join("")} = ${r.fallBack.test.total} → ${r.fallBack.test.pass ? `<span class="good">passed</span>: fell back ${fmt(r.fallBack.moved)}\u2033, Run token` : `<span class="bad">failed</span>: stays`}</div>` : "";
    const g = r.goadIdx != null && s.goadLog ? s.goadLog[r.goadIdx] : null;
    const gd = g && g.test ? `<div class="kv">${nm(g.unit)} Fear test against goading: ${g.test.die} + Training ${g.test.training}${g.test.mods.map(x => ` ${x.v > 0 ? "+" : "-"} ${Math.abs(x.v)} ${esc(x.label)}`).join("")} = ${g.test.total}${g.test.die === 1 ? " (a 1 fails)" : ""} → ${g.test.pass ? "passed" : `<span class="bad">failed</span>`}${g.goaded ? `: goaded, chased ${fmt(g.moved || 0)}\u2033` : g.chose === false ? ": stayed" : g.pending ? ": deciding" : ""}</div>` : g && g.auto ? `<div class="kv">${nm(g.unit)}: ${esc(g.auto)}${g.goaded ? `: goaded anyway, chased ${fmt(g.moved || 0)}\u2033` : ""}</div>` : "";
    return fb + `<div class="atk"><b>${nm(r.attacker)}</b> ${r.feign === "retreat" ? "Feign Retreat at" : r.feign ? "Feign Charge at" : "charged"} <b>${nm(r.target)}</b>${r.side ? ` (${r.side})` : ""}: ${r.ok ? `<span class="good">contact</span>${r.distance != null ? ` after ${fmt(r.distance)}\u2033` : ""}` : `<span class="bad">failed</span>: ${esc(r.fail)}${r.moved ? `; moved ${fmt(r.moved)}\u2033` : ""}, Run token`}${(r.notes || []).map(n => `<div class="kv muted">${esc(n)}</div>`).join("")}${(r.morale || []).map(m => `<div class="kv bad">${name(m.player)} loses ${m.amount} Army Morale (${esc(m.why)})</div>`).join("")}</div>${gd}`;
  }

  // ---------- Combat Phase ----------
  let mchoice = {};   // melee id -> { unitId: { weapon, target } }
  const mkey = {};    // melee id -> which Melee those choices are for
  const aiSeat = () => { const p = window.SYR_AI && SYR_AI.playing(); return p === "p1" || p === "p2" ? p : null; };
  let cmv = { dist: 2, follow: true };   // Combat Move choices: distance and follow-up
  function combatPanel(s) {
    const cb = s.turn.combat || { melees: [] };
    let h = "";
    const last = (s.combatLog || []).filter(r => r.kind === "melee" && r.strikes && r.round === s.round).slice(-1)[0];
    if ((cb.runners || []).length) {
      const ru = s.units[cb.runners[0]], foes = R.onTable(s, R.other(ru.owner)).filter(o => Math.min(...SYR_UNITS.footprints(ru).flatMap(a => SYR_UNITS.footprints(o).map(b => SYR_GEOM.polyDistance(a, b)))) <= 6.000001);
      return `<div class="who"><b>Runners</b>: ${esc(ru.name)} (${name(ru.owner)}) makes ${ru.alive != null ? ru.alive : ru.modelCount} bonus attacks at Accuracy 5, Strength 5 against an enemy unit within 6″.<div class="choice">${foes.map(f => `<button class="small" data-ro="runners" data-unit="${ru.id}" data-target="${f.id}">${esc(f.name)}</button>`).join("")}<button class="small" data-ro="runners" data-unit="${ru.id}">None</button></div></div>`;
    }
    if (cb.musician && cb.musician.queue.length) {
      const p = cb.musician.queue[0];
      return `<div class="who"><b>Army Musician</b>: ${name(p)} may turn all their units’ Hold tokens into Charge tokens, or all Charge tokens into Hold tokens (not Chariots or Elephants).<div class="choice"><button class="small" data-ro="musician" data-player="${p}" data-choice="charge">Hold → Charge</button><button class="small" data-ro="musician" data-player="${p}" data-choice="hold">Charge → Hold</button><button class="small" data-ro="musician" data-player="${p}" data-choice="none">No change</button></div></div>`;
    }
    // Inspiring units with a Hold token may give +1 Accuracy this phase.
    R.onTable(s).forEach(u => { const ts = SYR_CARDS.inspireTargets(s, u); if (!ts.length) return; const all = SYR_CARDS.amun(s, u.owner);
      h += `<div class="choice"><span>${esc(u.name)} (Inspiring, ${name(u.owner)}): remove its Hold token for +1 Accuracy this phase</span>${all ? `<button class="small" data-ro="inspire" data-unit="${u.id}">Every friendly unit within 12″ (Amun My Father)</button>` : ts.map(o => `<button class="small" data-ro="inspire" data-unit="${u.id}" data-target="${o.id}">${esc(o.name)}</button>`).join("")}</div>`; });
    (s.inspired || []).filter(i => i.round === s.round).forEach(i => { h += `<div class="kv muted">${esc(s.units[i.by].name)} inspires ${i.all ? "every friendly unit within 12″" : esc(s.units[i.target].name)}: +1 Accuracy this phase</div>`; });
    if (cb.musician && cb.musician.log.length) h += cb.musician.log.map(x => `<div class="kv muted">Army Musician (${name(x.player)}): ${x.choice === "none" ? "no change" : `${x.units.length} unit${x.units.length === 1 ? "" : "s"} ${x.choice === "charge" ? "Hold → Charge" : "Charge → Hold"}`}</div>`).join("");
    if (!cb.melees.length) return h + `<p>No Melees this round.</p><p><button class="primary" data-ro="advance">Continue to the Morale Phase</button></p>`;
    h += `<p class="muted">${cb.melees.length} Melee${cb.melees.length > 1 ? "s" : ""}, resolved from the largest total Unit Strength down.</p>`;
    if (!cb.pending && cb.recall) {
      const rc = cb.recall;
      h += `<div class="who"><b>Sound the Recall</b>: ${name(rc.player)}’s losing units near the Army Musician may Withdraw up to 2″.<div class="choice">${rc.units.map(id => `<button class="small" data-ro="recall" data-unit="${id}">Withdraw ${esc(s.units[id].name)}</button>`).join("")}<button class="small" data-ro="recall">Done</button></div></div>`;
    }
    if (cb.pending) {
      const m = cb.melees.find(x => x.id === cb.pending.melee), w = cb.pending.winner;
      const movers = m.units.map(id => s.units[id]).filter(u => u.status === "table" && u.owner === w && u.order === "closed" && SYR_CHARGE.enemiesInContact(s, u).length);
      h += `<div class="who"><b>${name(w)}</b> won and may make one Combat Move (up to 2\u2033):`;
      // Pushing an Open Order enemy: its models step back, but nobody follows up (Melee, Combat Moves).
      const beaten = [...new Map(movers.flatMap(u => SYR_CHARGE.enemiesInContact(s, u)).map(f => [f.id, f])).values()], loose = beaten.filter(f => f.order === "open");
      if (loose.length) h += `<p class="flashnote">${loose.map(f => `<b>${esc(f.name)}</b>`).join(" and ")} ${loose.length > 1 ? "are" : "is"} in Open Order: you can Push ${loose.length > 1 ? "them" : "it"}, but your unit stays put and can’t follow up.</p>`;
      h += `<div class="choice"><span>Distance</span>${[0.5, 1, 1.5, 2].map(v => `<button class="small ${cmv.dist === v ? "primary" : ""}" data-ro="cdist" data-v="${v}">${v}\u2033</button>`).join("")}${beaten.some(f => f.order === "closed") ? `<label class="tick" style="margin-left:8px"><input type="checkbox" data-cmv="follow" ${cmv.follow ? "checked" : ""}> Follow up after a Push</label>` : ""}</div>`;
      movers.forEach(u => {
        const foes = SYR_CHARGE.enemiesInContact(s, u);
        const canPull = m.units.map(id => s.units[id]).filter(o => o.owner !== u.owner && o.status === "table").every(o => SYR_MELEE.trainingNow(u) > SYR_MELEE.trainingNow(o));
        h += `<div class="choice"><span>${esc(u.name)}</span>${foes.map(f => `<button class="small" data-ro="cmove" data-kind="push" data-unit="${u.id}" data-target="${f.id}">Push ${esc(f.name)}</button>`).join("")}<button class="small" data-ro="cmove" data-kind="withdraw" data-unit="${u.id}">Withdraw</button>${canPull ? foes.map(f => `<button class="small" data-ro="cmove" data-kind="pull" data-unit="${u.id}" data-target="${f.id}">Pull ${esc(f.name)}</button>`).join("") : ""}</div>`;
      });
      h += `<p><button data-ro="cmove" data-kind="none">No Combat Move</button></p></div>`;
    } else if (!cb.recall) {
      const m = cb.melees.find(x => !x.resolved);
      if (m) {
        // Start afresh for each new Melee; an AI opponent's weapons and targets are picked for it.
        const mk = `${s.round}|${m.units.join()}|${aiSeat()}`;
        if (!mchoice[m.id] || mkey[m.id] !== mk) { mkey[m.id] = mk; mchoice[m.id] = aiSeat() && window.SYR_AIPLAY ? SYR_AIPLAY.meleeChoices(s, m, aiSeat()) : {}; }
        const ch = mchoice[m.id];
        const units = m.units.map(id => s.units[id]).filter(u => u.status === "table");
        h += `<div class="who"><b>Melee ${cb.melees.indexOf(m) + 1}</b> (Unit Strength ${m.us}). Choose each unit’s weapon: the longest choose first, then units strike longest first.`;
        units.slice().sort((a, b) => SYR_CHARGE.longest(b) - SYR_CHARGE.longest(a)).forEach(u => {
          const ws = SYR_MELEE.usable(s, u), def = SYR_MELEE.defaultWeapon(s, u), cur = (ch[u.id] && ch[u.id].weapon) || def;
          const foes = SYR_CHARGE.enemiesInContact(s, u), tgt = (ch[u.id] && ch[u.id].target) || (foes[0] && foes[0].id);
          h += `<div class="choice"><span><b>${esc(u.name)}</b> <small class="muted">${name(u.owner)}${SYR_MELEE.chargeActive(s, u) ? " · Charging" : ""}</small></span>`
            + (ws.length ? `<select data-mel="weapon" data-melee="${m.id}" data-unit="${u.id}">${ws.map(w => `<option value="${esc(w.name)}" ${w.name === cur ? "selected" : ""} ${w.problem ? "disabled" : ""}>${esc(w.name)} (L${w.length}, Acc ${esc(w.accuracy)}, Str ${esc(w.strength)})${w.problem ? ` – ${esc(w.problem)}` : ""}</option>`).join("")}</select>` : `<small class="muted">no melee weapon (Collision only)</small>`)
            + (foes.length > 1 ? splitHtml(s, m.id, u, cur, foes, tgt, ch[u.id]) : "")
            + (() => { const fr = foes.filter(f => SYR_CHARGE.sideTouched(u, f) === "front"); return u.order === "closed" && fr.length > 1 ? `<label>Collision → <select data-mel="collision" data-melee="${m.id}" data-unit="${u.id}">${fr.map(f => `<option value="${f.id}" ${ch[u.id] && ch[u.id].collision === f.id ? "selected" : ""}>${esc(f.name)}</option>`).join("")}</select></label>` : ""; })() + `</div>`;
        });
        h += `<p><button class="primary" data-ro="resolve" data-melee="${m.id}">Resolve Melee</button></p></div>`;
      } else h += `<p>All Melees are resolved.</p><p><button class="primary" data-ro="advance">Continue to the Morale Phase</button></p>`;
    }
    if (last) h += `<div class="who in-log"><b>Last Melee</b>${meleeHtml(s, last)}</div>`;
    if (cb.lastMove && cb.lastMove.forced) h += `<div class="kv muted">Fleeing winner${cb.lastMove.moves.length > 1 ? "s" : ""} must Withdraw as far as possible: ${cb.lastMove.moves.map(x => `${esc(s.units[x.unit].name)} ${fmt(x.dist)}\u2033`).join(", ")}</div>`;
    else if (cb.lastMove && cb.lastMove.kind !== "none") { const lm = cb.lastMove; h += `<div class="kv muted">Combat Move: ${esc(s.units[lm.unit] ? s.units[lm.unit].name : "")} ${lm.kind}${lm.target ? ` ${esc(s.units[lm.target].name)}` : ""} ${fmt(lm.dist)}\u2033${lm.followUp ? `, followed up ${fmt(lm.followUp)}\u2033` : ""}${lm.breakTokens ? ` · ${lm.breakTokens} Break Tokens (couldn't move 1\u2033)` : ""}</div>`; }
    return h;
  }
  // A unit touching several enemies may divide its attacks between them.
  function splitHtml(s, mid, u, wname, foes, tgt, c) {
    const total = SYR_MELEE.mainAttacks(s, u, wname);
    const sp = (c && c.split) || { [tgt]: total };
    const given = foes.reduce((a, f) => a + (+sp[f.id] || 0), 0);
    return `<span class="muted"> ${total} attacks:</span>${foes.map(f => `<label class="tick">→ ${esc(f.name)} <input type="number" min="0" max="${total}" step="1" style="width:3.5em" data-mel="split" data-melee="${mid}" data-unit="${u.id}" data-foe="${f.id}" value="${+sp[f.id] || 0}"></label>`).join("")}${given !== total ? ` <small class="bad">(${given} of ${total} given)</small>` : ""}`;
  }
  function strikesHtml(s, strikes) {
    const nm = id => esc(s.units[id] ? s.units[id].name : id);
    let h = "";
    strikes.forEach(r => {
      if (r.weapon === "Collision") { h += `<div class="atk"><b>${nm(r.unit)}</b> Collision → ${nm(r.target)}: ${r.collisionHits} hits at Strength ${r.strength}. ${woundSave(r)}</div>`; return; }
      const am = (r.accMods || []).map(m => `${m.label} ${m.v > 0 ? "+" : ""}${m.v}`).join(", "), sm = (r.strMods || []).map(m => `${m.label} ${m.v > 0 ? "+" : ""}${m.v}`).join(", ");
      h += `<div class="atk"><b>${nm(r.unit)}</b> → ${nm(r.target)} with ${esc(r.weapon)} (Length ${r.length})
        <div class="kv muted">${r.attacks} attacks${r.firstBlood ? ` (First Blood −${r.firstBlood})` : ""} · Accuracy ${r.accuracy}${am ? ` (${esc(am)})` : ""} · Strength ${r.strength}${sm ? ` (${esc(sm)})` : ""}${r.phalanx ? " · Phalanx −1 per die" : ""}${(r.saveNotes || []).length ? ` · saves ${esc(r.saveNotes.join(", "))}` : ""}</div>
        <div class="kv">To hit ${r.hitNeed}+${r.hitTable.gain ? ` (${r.hitTable.gain > 0 ? "Gain" : "Lose"} ${Math.abs(r.hitTable.gain)})` : ""}: ${dice(r.hitDice, r.hitNeed)} → <b>${r.hits}</b>${r.suppression ? ` · Suppression ${r.suppression}` : ""}</div>${woundSave(r)}</div>`;
    });
    return h;
  }
  function meleeHtml(s, rec) {
    const nm = id => esc(s.units[id] ? s.units[id].name : id);
    let h = strikesHtml(s, rec.strikes);
    h += `<div class="kv">Damage: ${name("p1")} ${rec.sideDamage.p1}, ${name("p2")} ${rec.sideDamage.p2} · <b>${name(rec.winner)} wins</b>${rec.tieBroken ? " (tie: first in Initiative)" : ""}</div>`;
    (rec.results || []).forEach(res => { const x = resultHtml(res); if (x) h += `<div class="kv">${nm(res.unit)}: </div>${x}`; });
    return h;
  }

  // ---------- Shooting Step ----------
  let shot = { unit: null, weapon: null, target: null, aim: false, volley: false };
  function shootingPanel(s, u) {
    const rallies = SYR_PSYCH.rallyTargets(s, u);
    const rallyH = rallies.length ? `<div class="who"><b>Rally</b> <span class="muted">(instead of shooting: 1d6 + ${esc(u.name)}’s Training ${SYR_PSYCH.trainingNow(u)}${SYR_MOVE.hasRule(u, "Noble") ? " + 2 Noble" : ""} - the target’s Break Tokens, 7 or more; a 1 fails)</span><div class="choice">${rallies.map(t => `<button class="small" data-ro="rally" data-target="${t.id}">Rally ${esc(t.name)}${t.tokens.break ? ` (${t.tokens.break} Break)` : ""}</button>`).join("")}</div></div>` : "";
    if (!SYR_SHOOT.canShoot(s, u)) return `<p><b>${esc(u.name)}</b> Held: it may try to Rally a Fleeing unit within 12″.</p>${rallyH}<p><button data-ro="holdfire">Don\u2019t Rally</button></p>`;
    if (shot.unit !== u.id) shot = { unit: u.id, weapon: null, target: null, aim: false, volley: false };
    const ws = SYR_SHOOT.usableWeapons(s, u), ok = ws.filter(w => !w.problem);
    if (!shot.weapon || !ok.some(w => w.name === shot.weapon)) shot.weapon = ok.length ? ok[0].name : null;
    const sel = ctx.selection && ctx.selection();
    if (sel && s.units[sel] && s.units[sel].owner !== u.owner && s.units[sel].status === "table") shot.target = sel;
    const enemies = R.onTable(s, R.other(u.owner));
    if (!shot.target || !enemies.some(e => e.id === shot.target)) shot.target = null;
    const tookHold = u.lastMove && u.lastMove.round === s.round && u.lastMove.action === "hold";
    const canAim = tookHold && SYR_MOVE.hasRule(u, "Aim"), canVolley = tookHold && SYR_MOVE.hasRule(u, "Volley");
    const md = SYR_SHOOT.shotMode(s, u);
    const modeNote = !md ? "" : md.kind === "parthian" ? `<p class="muted">Parthian Shot: it may shoot despite its Run token, only at ${esc(s.units[md.target].name)}, at -2 Accuracy (instead of On the Move), ignoring Firing Angle.</p>` : md.kind === "locked" ? `<p class="muted">Locked in Combat with a Hold token: it may throw Throwing Weapons at an enemy it is Locked with, at -3 Accuracy (no Aim or Volley). The Hold token is then removed.</p>`
      : md.kind === "fleeing" ? `<div class="who"><b>Fleeing</b>: ${esc(u.name)} may ${md.canRally ? "try to Rally itself <i>or</i> " : ""}shoot at -2 (Stable Firing). Any Rally attempt means it can’t shoot.${md.canRally ? `<div class="choice"><button class="small" data-ro="rally" data-target="${u.id}">Try to Rally itself (1d6 + Training ${SYR_PSYCH.trainingNow(u)} - ${u.tokens.break} Break Token${u.tokens.break === 1 ? "" : "s"})</button></div>` : ""}</div>`
      : `<p class="muted">Goaded: it can’t move, and may only shoot weapons with no penalty for moving (Throwing Weapons, or Shooting Platform weapons within half range).</p>`;
    const arcR = u.order === "closed" && SYR_SHOOT.arcRule ? SYR_SHOOT.arcRule(u) : null;
    let h = modeNote + (arcR ? `<p class="muted">${arcR === "Mounted Fire" ? "Mounted Fire: it may shoot at any target not wholly inside its rear arc." : "Elevated Crew: it ignores Firing Angle."}</p>` : "") + `<p><b>${esc(u.name)}</b>: Shooting Step. Choose a weapon and a target (click an enemy on the board or pick one below). Nothing is measured until you shoot.</p>`;
    h += ws.map(w => `<label class="tick ${w.problem ? "muted" : ""}"><input type="radio" name="shot-w" data-shot="weapon" value="${esc(w.name)}" ${w.name === shot.weapon ? "checked" : ""} ${w.problem ? "disabled" : ""}> ${esc(w.name)} <small>${w.range}\u2033 · Acc ${esc(w.accuracy)} · Str ${esc(w.strength)}${w.ability ? ` · ${esc(w.ability)}` : ""}</small>${w.problem ? ` <small class="bad">(${esc(w.problem)})</small>` : ""}</label>`).join("");
    h += `<label>Target <select data-shot="target"><option value="">Choose…</option>${enemies.map(e => `<option value="${e.id}" ${e.id === shot.target ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></label>`;
    if (canAim || canVolley) h += `<div class="choice">${canAim ? `<label class="tick"><input type="checkbox" data-shot="aim" ${shot.aim ? "checked" : ""}> Aim (+1 Accuracy, one step less Cover)</label>` : ""}${canVolley ? `<label class="tick"><input type="checkbox" data-shot="volley" ${shot.volley ? "checked" : ""}> Volley (range ×1.5, -1 Acc and Str, shoots over friends)</label>` : ""}</div>`;
    if (u.order === "open" && shot.target) h += `<label>Leader (traces the line of fire) <select data-shot="leader"><option value="">Best line (table picks)</option>${u.models.map((m, i) => m.x == null ? "" : `<option value="${i}" ${shot.leader === i ? "selected" : ""}>Model ${i + 1}</option>`).join("")}</select></label>`;
    const burns = s.terrain.features.filter(f => SYR_CARDS.burnable(f) && !SYR_SHOOT.burnProblem(s, u, f));
    if (burns.length) h += `<div class="choice"><span>Flaming Ammunition: burn</span>${burns.map(f => `<button class="small" data-ro="burn" data-f="${esc(f.id)}">${esc(f.name)}</button>`).join("")}</div>`;
    h += `<p><button class="primary" data-ro="shoot" ${shot.weapon && shot.target ? "" : "disabled"}>Shoot</button> <button data-ro="holdfire">Don\u2019t shoot${rallies.length ? " or Rally" : ""}</button></p>`;
    return h + rallyH;
  }

  const dice = (arr, need) => arr.map(d => `<span class="die ${need && d >= need ? "hit" : ""}">${d}</span>`).join("");
  function attackHtml(s, r) {
    if (r.burn) return `<div class="kv">${esc(s.units[r.shooter] ? s.units[r.shooter].name : "")}: Flaming Ammunition. ${esc(r.burn)}</div>`;
    const nm = id => esc(s.units[id] ? s.units[id].name : id);
    if (r.kind === "hit") return `<div class="atk"><b>${nm(r.target)}</b> takes ${r.givenHits} hit${r.givenHits > 1 ? "s" : ""} at Strength ${r.strength} (${esc(r.why)}). ${woundSave(r)}${resultHtml(r.result)}</div>`;
    if (r.failed) return `<div class="atk"><b>${nm(r.shooter)}</b> shot at <b>${nm(r.target)}</b> with ${esc(r.weapon)}: <span class="bad">${esc(r.failed)}</span>. The shot is lost.</div>`;
    const pl = Object.assign({ attacks: r.attacks, accuracy: r.accuracy, strength: r.strength }, r.plan), mods = (pl.mods || []).map(m => `${m.label} ${m.v > 0 ? "+" : ""}${m.v}`).join(", ");
    const b = r.bonus, smods = (pl.strMods || []).map(m => `${m.label} ${m.v > 0 ? "+" : ""}${m.v}`).join(", ");
    return `<div class="atk"><b>${nm(r.shooter)}</b> → <b>${nm(r.target)}</b> with ${esc(r.weapon)}${r.aim ? " (Aim)" : ""}${r.volley ? " (Volley)" : ""}${pl.distance != null ? ` · ${fmt(pl.distance)}\u2033` : ""}
      <div class="kv muted">${pl.attacks} attack${pl.attacks === 1 ? "" : "s"} · Accuracy ${pl.accuracy}${mods ? ` (${esc(mods)})` : ""} · Strength ${pl.strength}${smods ? ` (${esc(smods)})` : ""}</div>
      ${(pl.notes || []).map(n => `<div class="kv muted">${esc(n)}</div>`).join("")}
      <div class="kv">To hit ${r.hitNeed}+${r.hitTable.gain ? ` (${r.hitTable.gain > 0 ? "Gain" : "Lose"} ${Math.abs(r.hitTable.gain)})` : ""}: ${dice(r.hitDice, r.hitNeed)} → <b>${r.hits} hit${r.hits === 1 ? "" : "s"}</b>${r.extraHits ? ` +${r.extraHits} Piercing` : ""}${r.suppression ? ` · Suppression ${r.suppression}` : ""}</div>
      ${r.noWound ? "" : woundSave(r)}${b ? `<div class="kv muted">Bonus with ${esc(b.weapon)}: ${b.attacks} attack${b.attacks === 1 ? "" : "s"} · Accuracy ${b.accuracy} · Strength ${b.strength}</div>
      <div class="kv">To hit ${b.hitNeed}+: ${dice(b.hitDice, b.hitNeed)} → <b>${b.hits} hit${b.hits === 1 ? "" : "s"}</b></div>${woundSave(b)}` : ""}${resultHtml(r.result)}</div>`;
  }
  // ---------- The game log ----------
  // What an event did, drawn like the Battle panel: { html, full } (full: it says all the log line would).
  function outcomeHtml(s, o) {
    let h = "";
    o.charges.forEach(r => { h += chargeHtml(s, r); });
    o.attacks.forEach(r => {
      if (r.strikes && r.sideDamage) h += meleeHtml(s, r);
      else if (r.strikes) h += strikesHtml(s, r.strikes) + resultHtml(r.result);
      else if (r.failed || r.burn || r.kind === "hit" || r.hitTable) h += attackHtml(s, r);
    });
    o.rallies.concat(o.tests).forEach(r => { h += testHtml(s, r); });
    o.flees.forEach(r => { h += fleeHtml(s, r); });
    const full = !!h && !o.attacks.some(r => r.strikes);
    ["p1", "p2"].forEach(p => {
      const ms = o.morale.filter(m => m.player === p && m.amount); if (!ms.length) return;
      const t = ms.reduce((a, m) => a + m.amount, 0), v = n => `${n > 0 ? "+" : "\u2212"}${Math.abs(n)}`;
      h += `<div class="kv">Army Morale, ${name(p)}: <b class="${t < 0 ? "bad" : "good"}">${v(t)}</b> <span class="muted">(${ms.map(m => `${esc(m.why)}${ms.length > 1 ? ` ${v(m.amount)}` : ""}`).join("; ")})</span></div>`;
    });
    return { html: h, full };
  }
  function woundSave(r) {
    if (!r.woundDice || !r.woundDice.length) return `<div class="kv">No wounds.</div>`;
    return `<div class="kv">To wound ${r.woundTable.need}+${r.woundTable.gain ? ` (${r.woundTable.gain > 0 ? "Gain" : "Lose"} ${Math.abs(r.woundTable.gain)})` : ""}: ${dice(r.woundDice, r.woundTable.need)} → <b>${r.wounds}</b></div>
      <div class="kv">${r.saveNeed ? `Saves (Armor ${r.armorAfter}, ${r.saveNeed}+): ${dice(r.saveDice, r.saveNeed)} → ${r.saves} saved` : `No Armor Save (Armor ${r.armorAfter})`} · <b>${r.damage} Damage</b></div>`;
  }
  function resultHtml(res) {
    if (!res || !res.damage) return "";
    const ent = res.entered.map(c => ({ weakened: "Weakened", half: "Half Strength", mass: "Mass Casualties", eradicated: "Eradicated" }[c]));
    return ent.length ? `<div class="kv bad">${ent.join(" → ")}${res.removedModels ? ` · ${res.removedModels} models removed` : ""}${res.moraleLost ? ` · ${res.moraleLost} Army Morale lost` : ""}</div>` : "";
  }
  const fmt = v => (v == null ? "?" : (Math.round(v * 10) / 10).toString());

  function bonusText(b) {
    const parts = ["p1", "p2"].filter(p => b[p].length).map(p => `${name(p)} +${b[p].length} (${b[p].join(", ")})`);
    return parts.length ? ` <span>Bonuses: ${parts.join("; ")}.</span>` : "";
  }
  // ---------- Morale Phase ----------
  function moralePanel(s, btn) {
    const m = s.turn.morale || {}, nm = id => esc(s.units[id] ? s.units[id].name : id);
    let h = "";
    if (m.cohesion && m.cohesion.length) h += `<div class="who"><b>Out of Cohesion</b>: ${m.cohesion.map(nm).join(", ")} gain${m.cohesion.length === 1 ? "s" : ""} a Flee token.</div>`;
    if (s.phase === "over") return h;
    if (m.step === "breaking") {
      const list = Object.values(s.units).filter(u => u.status === "table" && u.tokens.break > 0 && u.tokens.action !== "flee");
      h += `<div class="who"><b>Breaking step</b>${list.length ? list.map(u => { const mods = SYR_PSYCH.breakMods(s, u); return `<div class="kv">${esc(u.name)}: ${u.tokens.break} Break Token${u.tokens.break > 1 ? "s" : ""} · needs 7 on 1d6 + Training ${SYR_PSYCH.trainingNow(u)}${mods.map(x => ` ${x.v > 0 ? "+" : "−"} ${Math.abs(x.v)} (${esc(x.label)})`).join("")}</div>`; }).join("") : `<div class="kv muted">No unit has Break Tokens.</div>`}</div>`;
      h += `<p>${btn(list.length ? "Take the Break tests" : "Continue", "mbreak", {}, "primary")}</p>`;
    } else {
      if (m.tests && m.tests.length) h += `<div class="who"><b>Break tests</b>${m.tests.map(r => testHtml(s, r)).join("")}</div>`;
      if (m.step === "fleeing") {
        // #69: the player with Initiative flees all their units first, in the order they choose.
        const ord = R.priorOrder(s), cur = ord.find(p => SYR_PSYCH.fleeingLeft(s, p).length), left = cur ? SYR_PSYCH.fleeingLeft(s, cur) : [];
        const online = !!(window.SYR_NET && SYR_NET.online()), mine = !online || SYR_NET.seat() === cur;
        if (m.flees && m.flees.length) h += `<div class="who"><b>Flee moves</b>${m.flees.map(r => fleeHtml(s, r)).join("")}</div>`;
        h += `<div class="who"><b>Fleeing step</b>${cur ? `<div class="kv"><b>${name(cur)}</b>${cur === ord[0] ? " has the Initiative and" : ""} flees ${left.length === 1 ? "this unit" : "these units, in the order you choose"} (up to twice the Move, toward the board edge):</div>`
          + (mine ? `<div class="choice">${left.map(u => btn(`Flee ${esc(u.name)}`, "mflee", { unit: u.id }, "small")).join("")}</div>` : `<div class="kv muted">Waiting for ${name(cur)}.</div>`) : `<div class="kv muted">No unit is Fleeing.</div>`}</div>`;
        h += `<p>${btn(cur ? "Flee them all in roster order" : "Continue", "mflee", {}, cur ? "" : "primary")}</p>`;
      } else {
        if (m.flees && m.flees.length) h += `<div class="who"><b>Flee moves</b>${m.flees.map(r => fleeHtml(s, r)).join("")}</div>`;
        h += `<p>${btn("End the round", "advance", {}, "primary")}</p>`;
      }
    }
    return h;
  }
  function testHtml(s, r) {
    const nm = id => esc(s.units[id] ? s.units[id].name : id);
    const mods = (r.mods || []).map(x => ` ${x.v > 0 ? "+" : "−"} ${Math.abs(x.v)} (${esc(x.label)})`).join("");
    const what = r.kind === "break" ? `${nm(r.unit)} Break test` : r.self ? `${nm(r.unit)} tries to Rally itself` : `${nm(r.by)} tries to Rally ${nm(r.unit)}`;
    const roll = r.auto ? esc(r.auto) : `<span class="die ${r.pass ? "hit" : ""}">${r.die}</span> + Training ${r.training}${mods} = <b>${r.total}</b>${r.die === 1 ? " (a 1 always fails)" : ""}`;
    let res = r.pass ? `<span class="good">passed</span>` : `<span class="bad">failed</span>`;
    if (r.kind === "break") res += r.pass ? `: removes ${r.removed} Break Token${r.removed === 1 ? "" : "s"}` : `: Flees, ${r.moraleLost} Army Morale lost`;
    if (r.kind === "rally") res += r.pass ? ": no longer Fleeing" : "";
    if (r.taskmaster) res += ` · Taskmaster: 1 Damage`;
    return `<div class="kv">${what}: ${roll} → ${res}</div>`;
  }
  function fleeHtml(s, r) {
    const nm = esc(s.units[r.unit] ? s.units[r.unit].name : r.unit);
    let h = `<div class="kv"><b>${nm}</b> flees (${r.moraleLost} Army Morale lost)`;
    if (r.destroyed) h += `: <span class="bad">destroyed, ${esc(r.destroyed)}</span>`;
    else {
      h += `${r.aboutFace ? ", About Face," : ""} ${fmt(r.travelled)}″`;
      if (r.ranOff) h += `: <span class="bad">${esc(r.ranOff)}, removed</span>`;
    }
    if (r.through && r.through.length) h += ` · ran through ${r.through.map(id => esc(s.units[id].name)).join(", ")} (+1 Break Token each)`;
    return h + `${(r.notes || []).map(n => `<div class="kv muted">${esc(n)}</div>`).join("")}</div>`;
  }
  function moraleText(s) {
    return `<div class="who">${["p1", "p2"].map(p => { const a = s.players[p].army, c = R.category(s, p); return `<div class="kv"><b>${name(p)}</b>: Army Morale ${a.morale}/${a.startMorale} (${pct(c.pct)}) · ${esc(c.name)}${c.trn ? ` · ${c.mercLevyOnly ? "Mercenary and Levy units" : "all units"} ${c.trn} Training` : ""}</div>`; }).join("")}</div>`;
  }

  function onClick(e) {
    const b = e.target.closest("[data-ro]"); if (!b) return;
    const d = b.dataset, s = st();
    ctx.store.crumb("click", { round: d.ro, player: d.player || null });
    switch (d.ro) {
      case "start": ctx.act("round/start", {}); break;
      case "advance": ctx.act("round/advance", {}); break;
      case "resdone": ctx.act("reserve/done", { player: d.player }); break;
      case "orders": openScreen(d.player, d.mate); break;
      case "begin": { const r = ctx.act("activation/begin", { player: d.player, unit: d.unit }); if (r.ok && st().turn && st().turn.activating) ctx.select(st().turn.activating); break; }
      case "flip": { const r = ctx.act("activation/flip", { player: d.player }); if (r.ok && st().turn.activating) ctx.select(st().turn.activating); break; }
      case "pass": ctx.act("activation/pass", { player: d.player }); break;
      case "act": SYR_MOVEUI.begin(s.turn.activating, d.action); break;
      case "resmove": SYR_MOVEUI.begin(s.turn.reserves.moving, "standard"); break;
      case "charge": chg = { unit: s.turn.activating, target: null, align: null, arc: null }; break;
      case "chargeback": chg = { unit: null, target: null, align: null, arc: null }; break;
      case "calign": chg.align = d.dir ? { dir: d.dir, deg: 45 } : null; break;
      case "cdeg": if (chg.align) chg.align.deg = Math.max(5, Math.min(SYR_CARDS.custom(s.units[chg.unit], "Rhombus") ? 90 : 45, chg.align.deg + +d.d)); break;
      case "carc": chg.arc = d.arc; break;
      case "cfeign": chg.feign = d.k || null; break;
      case "fbyes": ctx.act("unit/fallBackChoice", { player: SYR_CARDS.windowOpen(s).player, fall: true, dist: d.dist ? +d.dist : null }); break;
      case "fbno": ctx.act("unit/fallBackChoice", { player: SYR_CARDS.windowOpen(s).player, fall: false }); break;
      case "bside": ctx.act("unit/bumpSideChoice", { player: SYR_CARDS.windowOpen(s).player, side: d.side || null }); break;
      case "chargego": { const r = ctx.act("unit/charge", { unit: chg.unit, target: chg.target, align: chg.align, arc: chg.arc, feign: chg.feign || null, fallBack: undefined, pila: !!chg.pila, leader: chg.leader, focus: chg.focus, bumpSide: chg.bumpSide || null, redirect: chg.redirect !== false, ahead: true, packed: true }); if (r.ok) chg = { unit: null, target: null, align: null, arc: null }; break; }
      case "goad": ctx.act("unit/goad", { unit: s.turn.goad.unit, accept: d.v === "1" }); break;
      case "guard": ctx.act("unit/guardSwap", { unit: s.turn.activating, with: d.with }); break;
      case "musician": ctx.act("musician/choose", { player: d.player, choice: d.choice }); break;
      case "challenge": ctx.act("cards/challenge", { player: SYR_CARDS.windowOpen(s).player, accept: d.v === "1" }); break;
      case "inspire": ctx.act("unit/inspire", { unit: d.unit, target: d.target }); break;
      case "recall": ctx.act("melee/recall", { melee: s.turn.combat.recall.melee, unit: d.unit || null }); break;
      case "mallet": ctx.act("unit/mallet", { player: SYR_CARDS.windowOpen(s).player, remove: d.v === "1" }); break;
      case "runners": ctx.act("unit/runners", { unit: d.unit, target: d.target || null }); break;
      case "concursatio": ctx.act("unit/concursatio", { unit: s.turn.concursatio.unit, dist: +d.d }); break;
      case "wagons": ctx.act("cards/releaseWagons", { player: d.player }); break;
      case "beasts": ctx.act("cards/releaseBeasts", { player: d.player, card: d.card }); break;
      case "fidelitas": ctx.act("unit/fidelitas", { unit: d.unit, slot: +d.slot }); break;
      case "halfgo": ctx.act("unit/halfModels", { unit: halfSel.unit, player: SYR_CARDS.windowOpen(s).player, remove: halfSel.rm }); halfSel = null; break;
      case "bumpgo": { const w = SYR_CARDS.windowOpen(s); const r = ctx.act("unit/bumpPlace", { unit: w.ctx.bumpPlace, player: w.player, models: bumpDraft(s).models }); if (r.ok) bumpSel = null; break; }
      case "bumpreset": bumpSel = null; break;
      case "bumpkeep": ctx.act("window/pass", { player: SYR_CARDS.windowOpen(s).player }); bumpSel = null; break;
      case "rtdgo": { const w = SYR_CARDS.windowOpen(s); const r = ctx.act("unit/stampedeAssign", { player: w.player, extra: rtdSel.extra, chars: rtdSel.chars }); if (r.ok) rtdSel = null; break; }
      case "halfkeep": ctx.act("window/pass", { player: SYR_CARDS.windowOpen(s).player }); halfSel = null; break;
      case "discard": ctx.act("cards/discard", { player: d.player, cardId: d.card }); break;
      case "resolve": ctx.act("melee/resolve", { melee: d.melee, choices: mchoice[d.melee] || {} }); break;
      case "cdist": cmv.dist = +d.v; break;
      case "cmove": { const cb = s.turn.combat; const r = ctx.act("melee/move", { melee: cb.pending.melee, kind: d.kind, unit: d.unit, target: d.target, dist: cmv.dist, followUp: cmv.follow, packed: true }); if (r.ok) cmv = { dist: 2, follow: true }; break; }
      case "burn": ctx.act("unit/burnFeature", { unit: s.turn.shooting, feature: d.f }); break;
      case "shoot": ctx.act("unit/shoot", { unit: s.turn.shooting, target: shot.target, weapon: shot.weapon, aim: shot.aim, volley: shot.volley, leader: shot.leader != null ? shot.leader : undefined }); break;
      case "holdfire": ctx.act("unit/holdFire", { unit: s.turn.shooting }); break;
      case "rally": ctx.act("unit/rally", { unit: s.turn.shooting, target: d.target }); break;
      case "mbreak": ctx.act("morale/break", {}); break;
      case "mflee": ctx.act("morale/flee", d.unit ? { unit: d.unit } : {}); break;
      default: break;
    }
    // Some choices only change this panel (Charge target, Alignment turn, side), so redraw.
    if (["bumpreset", "charge", "chargeback", "calign", "cdeg", "carc", "cdist", "cfeign", "cfall"].includes(d.ro)) ctx.render();
  }

  // ---------- Secret Order Token screen ----------
  function openScreen(player, mate) {
    const s = st();
    // Online or against the AI, each side places its own tokens: no hand-over screen.
    if (alone() && player !== mySeat()) { ctx.toast(online() ? `${name(player)} places their Order Tokens on their screen` : "The AI places its own Order Tokens", true); return; }
    // Already being ordered (the player was looking at the board): back to it, with the order kept.
    if (screen && screen.peek && screen.player === player && screen.mate === (mate || null)) { screen.peek = false; renderScreen(); return; }
    screen = { player, mate: mate || null, stage: alone() ? "open" : "cover", order: R.onTable(s, player).filter(u => !mate || u.mate === mate).map(u => u.id) };
    renderScreen();
  }
  function closeScreen() { screen = null; renderScreen(); ctx.render(); }
  function renderScreen() {
    const el = $("#screen");
    if (!screen) { if (!SYR_SETUPUI.isOpen()) { el.hidden = true; el.innerHTML = ""; el.classList.remove("peek"); } return; }
    el.hidden = false; el.classList.toggle("peek", !!screen.peek);
    const p = screen.player, s = st(), me = name(p, screen.mate);
    if (screen.stage === "cover") {
      el.innerHTML = `<div class="cover"><h2>Pass the device to ${me}</h2><p>${name(R.other(p))}, look away. This screen shows secret Order Tokens.</p><button class="primary" data-ro2="reveal">I’m ${me}: show my units</button> <button data-ro2="close">Cancel</button></div>`;
      return;
    }
    // The board is free to look around; the order chosen so far is kept.
    if (screen.peek) { el.innerHTML = `<div class="peek-bar"><span>${me}’s Order Tokens aren’t placed yet.</span> <button class="primary" data-ro2="back">Back to Order Tokens</button></div>`; return; }
    const rows = screen.order.map((id, i) => { const u = s.units[id]; return `<div class="ord-row"><b class="ord-n">${i + 1}</b><span class="nm">${esc(u.name)}</span><small class="muted">${esc(u.type)}</small><button class="small" data-ro2="up" data-i="${i}" ${i ? "" : "disabled"}>▲</button><button class="small" data-ro2="down" data-i="${i}" ${i < screen.order.length - 1 ? "" : "disabled"}>▼</button></div>`; }).join("");
    el.innerHTML = `<div class="sheet"><h2>${me}’s Order Tokens</h2><p class="muted">Put your units in the order they will activate. Token 1 goes first. Your opponent only sees face-down tokens until each one is flipped.</p>${rows}<p><button class="primary" data-ro2="confirm">Place Order Tokens</button> <button data-ro2="peek">View battlefield</button> <button data-ro2="close">Cancel</button></p></div>`;
  }
  function onScreenClick(e) {
    const b = e.target.closest("[data-ro2]"); if (!b || !screen) return;
    const d = b.dataset, i = +d.i, o = screen.order;
    ctx.store.crumb("click", { orders: d.ro2, player: screen.player });
    if (d.ro2 === "reveal") screen.stage = "open";
    else if (d.ro2 === "close") { closeScreen(); return; }
    else if (d.ro2 === "peek") screen.peek = true;
    else if (d.ro2 === "back") {
      // An undo while looking may have left the Orders Phase: then there is nothing to go back to.
      if (st().phase !== "orders") { closeScreen(); return; }
      screen.peek = false;
    }
    else if (d.ro2 === "up" && i > 0) [o[i - 1], o[i]] = [o[i], o[i - 1]];
    else if (d.ro2 === "down" && i < o.length - 1) [o[i + 1], o[i]] = [o[i], o[i + 1]];
    else if (d.ro2 === "confirm") {
      const assign = {}; o.forEach((id, k) => { assign[id] = k + 1; });
      if (ctx.act("orders/assign", screen.mate ? { player: screen.player, mate: screen.mate, assign } : { player: screen.player, assign }).ok) { closeScreen(); return; }
    }
    renderScreen();
  }

  function init(c) {
    ctx = c;
    $("#setup").addEventListener("click", e => { if (SYR_MOVEUI.active()) return; try { onClick(e); } catch (err) { ctx.fail(err, "round.click"); } });
    // Shooting choices (weapon, target, Aim, Volley) are UI state until the player shoots.
    $("#setup").addEventListener("change", e => {
      const k = e.target.dataset && e.target.dataset.shot; if (!k) return;
      if (k === "weapon") shot.weapon = e.target.value;
      if (k === "leader") shot.leader = e.target.value === "" ? null : +e.target.value;
      if (k === "target") { shot.target = e.target.value || null; if (shot.target) ctx.select(shot.target); }
      if (k === "aim") { shot.aim = e.target.checked; if (shot.aim) shot.volley = false; }
      if (k === "volley") { shot.volley = e.target.checked; if (shot.volley) shot.aim = false; }
      ctx.render();
    });
    $("#setup").addEventListener("change", e => {
      const dd = e.target.dataset || {};
      if (dd.cmv === "follow") { cmv.follow = e.target.checked; return; }
      if (dd.rtdx != null && rtdSel) { rtdSel.extra = e.target.checked ? rtdSel.extra.concat(dd.rtdx) : rtdSel.extra.filter(x => x !== dd.rtdx); ctx.render(); return; }
      if (dd.rtdc != null && rtdSel) { rtdSel.chars[dd.rtdc] = e.target.value; ctx.render(); return; }
      if (dd.half != null && halfSel) { const i = +dd.half; halfSel.rm = e.target.checked ? halfSel.rm.concat(i) : halfSel.rm.filter(x => x !== i); ctx.render(); return; }
      if (dd.chg === "pila") { chg.pila = e.target.checked; return; }
      if (dd.chg === "leader" || dd.chg === "focus") { chg[dd.chg] = e.target.value === "" ? null : +e.target.value; return; }
      if (dd.chg === "bump") { chg.bumpSide = e.target.value || null; return; }
      if (dd.chg === "redirect") { chg.redirect = e.target.checked; return; }
      if (dd.chg === "target") { chg.target = e.target.value || null; chg.arc = null; chg.fallBack = null; if (chg.target) ctx.select(chg.target); ctx.render(); return; }
      if (dd.mel === "split") {
        const m = mchoice[dd.melee] = mchoice[dd.melee] || {}, c = m[dd.unit] = m[dd.unit] || {}, s = st(), u = s.units[dd.unit];
        const foes = SYR_CHARGE.enemiesInContact(s, u), cur = c.weapon || SYR_MELEE.defaultWeapon(s, u), total = SYR_MELEE.mainAttacks(s, u, cur);
        const sp = c.split || { [c.target || foes[0].id]: total };
        foes.forEach(f => { if (sp[f.id] == null) sp[f.id] = 0; });
        sp[dd.foe] = Math.max(0, Math.floor(+e.target.value || 0));
        c.split = sp; ctx.render(); return;
      }
      if (dd.mel) { const m = mchoice[dd.melee] = mchoice[dd.melee] || {}; m[dd.unit] = Object.assign(m[dd.unit] || {}, { [dd.mel]: e.target.value }); if (dd.mel === "weapon") delete m[dd.unit].split; ctx.render(); }
    });
    $("#screen").addEventListener("click", e => { try { onScreenClick(e); } catch (err) { ctx.fail(err, "orders.click"); } });
  }
  // Where the Charge's Alignment turn would leave the unit (shown on the board as a ghost).
  function alignPose(s) {
    const u = chg.unit && chg.align && s.units[chg.unit];
    if (!u || u.order !== "closed" || !s.turn || s.turn.activating !== u.id) return null;
    const M = SYR_MOVE, dir = chg.align.dir, deg = chg.align.deg, p0 = { x: u.x, y: u.y, facing: u.facing };
    const p = deg > 45 ? M.turnPose(u, M.turnPose(u, p0, dir, 45), dir, deg - 45) : M.turnPose(u, p0, dir, deg);
    return { unit: u.id, pose: { x: p.x, y: p.y, facing: p.facing } };
  }
  return { init, render, isOpen: () => !!screen, rerenderScreen: () => screen && renderScreen(), attackHtml, outcomeHtml, shotTarget: () => shot.target, alignPose, bumpDraft, moveBumpModel };
})();
