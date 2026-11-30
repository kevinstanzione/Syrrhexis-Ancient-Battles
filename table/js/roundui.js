// Battle panel: what happens next in the round and whose turn it is, plus the hot-seat screen
// for placing Order Tokens in secret.
window.SYR_ROUNDUI = (function () {
  const R = SYR_ROUNDS;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pct = v => `${Math.round(v * 100)}%`;
  let ctx = null;
  let screen = null;   // { player, stage: "cover" | "open", order: [unit ids] }

  const st = () => ctx.st();
  const name = p => esc(st().players[p].name);
  const PHASES = { ready: "Ready", reserves: "Reserves Phase", orders: "Orders Phase", activation: "Activation Phase", combat: "Combat Phase", morale: "Morale Phase", end: "End of the Round", over: "Game over" };

  function render() {
    const s = st(), el = $("#setup");
    if (!el || s.phase === "setup") return false;
    const t = s.turn || {};
    const btn = (label, act, data, cls) => `<button class="${cls || ""}" data-ro="${act}" ${Object.entries(data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}>${label}</button>`;
    let body = `<h2>${s.round ? `Round ${s.round} of ${R.LAST_ROUND}` : "Battle"} <small>${PHASES[s.phase] || s.phase}</small></h2>`;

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
        body += `<div class="who"><b>${name(p)}</b>: ${o.count} unit${o.count === 1 ? "" : "s"}${o.passes ? `, ${o.passes} Pass Token${o.passes > 1 ? "s" : ""}` : ""}<br>${o.assign ? `<span class="muted">Order Tokens placed.</span>` : btn(`Place ${name(p)}’s Order Tokens`, "orders", { player: p }, "primary")}</div>`;
      });
    }
    if (s.phase === "activation") {
      const ini = t.initiative;
      body += `<p class="muted">Initiative: ${ini.rolls.map(r => `${name("p1")} ${r.p1}${ini.bonus.p1.length ? `+${ini.bonus.p1.length}` : ""} vs ${name("p2")} ${r.p2}${ini.bonus.p2.length ? `+${ini.bonus.p2.length}` : ""}`).join(", then ")}. <b>${name(ini.order[0])}</b> goes first.${bonusText(ini.bonus)}</p>`;
      const a = t.active, o = t.orders[a];
      if (t.activating) {
        const u = s.units[t.activating];
        body += `<p><b>${name(a)}</b> flipped Order Token ${u.tokens.order}: <b>${esc(u.name)}</b> activates.</p><p>Choose its action:</p>`;
        body += `<div class="choice">${btn("Standard Move", "act", { action: "standard" }, "primary")}${btn("Run", "act", { action: "run" })}${btn("Hold", "act", { action: "hold" })}</div><p class="muted">Charges come with Milestone 5.</p>`;
      } else if (t.shooting) {
        body += shootingPanel(s, s.units[t.shooting]);
      } else {
        body += `<p><b>${name(a)}</b>’s turn: flip your next Order Token${o.passes - o.passesUsed > 0 ? " or use a Pass" : ""}.</p>`;
        body += `<p>${o.next <= o.count ? btn(`Flip Order Token ${o.next}`, "flip", { player: a }, "primary") : ""} ${o.passes - o.passesUsed > 0 ? btn(`Pass (${o.passes - o.passesUsed} left)`, "pass", { player: a }) : ""}</p>`;
      }
      body += `<p class="muted">${["p1", "p2"].map(p => { const x = t.orders[p]; return `${name(p)}: ${Math.max(0, x.count - x.next + 1)} token${x.count - x.next + 1 === 1 ? "" : "s"}${x.passes ? `, ${x.passes - x.passesUsed} pass${x.passes - x.passesUsed === 1 ? "" : "es"}` : ""} left`; }).join(" · ")}</p>`;
      (t.log || []).filter(l => l.skipped).slice(-3).forEach(l => { body += `<div class="kv muted">${name(l.player)}’s token ${l.token}: ${esc(l.skipped)}</div>`; });
    }
    if (s.phase === "combat") body += `<p>No Melees this round. Charges and melee come with Milestones 4 and 5.</p><p>${btn("Continue to the Morale Phase", "advance", {}, "primary")}</p>`;
    if (s.phase === "morale" || s.phase === "end" || s.phase === "over") body += moraleText(s);
    if (s.phase === "morale") {
      const broken = Object.values(s.units).filter(u => u.status === "table" && u.tokens.break > 0);
      if (broken.length) body += `<div class="who"><b>Break tests</b> <span class="muted">(dice come with Milestone 6)</span>${broken.map(u => `<div class="kv">${esc(u.name)}: ${u.tokens.break} Break Token${u.tokens.break > 1 ? "s" : ""}</div>`).join("")}</div>`;
      body += `<p>${btn("End the round", "advance", {}, "primary")}</p>`;
    }
    if (s.phase === "end") body += `<p>Run and Charge tokens and Order Tokens are cleared; Hold and Flee tokens stay.</p><p>${btn(`Start Round ${s.round + 1}`, "start", {}, "primary")}</p>`;
    if (s.phase === "over") {
      const r = s.result;
      body += `<p class="good"><b>${r.draw ? "Draw" : `${name(r.winner)} wins`}</b>: ${esc(r.why)}.</p>`;
    }
    // The last few attacks this round, with every die.
    const recent = (s.combatLog || []).filter(r => r.round === s.round).slice(-3).reverse();
    if (recent.length && !t.shooting) body += `<div class="who"><b>Recent attacks</b>${recent.map(r => attackHtml(s, r)).join("")}</div>`;
    el.innerHTML = body;
    return true;
  }

  // ---------- Shooting Step ----------
  let shot = { unit: null, weapon: null, target: null, aim: false, volley: false };
  function shootingPanel(s, u) {
    if (shot.unit !== u.id) shot = { unit: u.id, weapon: null, target: null, aim: false, volley: false };
    const ws = SYR_SHOOT.usableWeapons(s, u), ok = ws.filter(w => !w.problem);
    if (!shot.weapon || !ok.some(w => w.name === shot.weapon)) shot.weapon = ok.length ? ok[0].name : null;
    const sel = ctx.selection && ctx.selection();
    if (sel && s.units[sel] && s.units[sel].owner !== u.owner && s.units[sel].status === "table") shot.target = sel;
    const enemies = R.onTable(s, R.other(u.owner));
    if (!shot.target || !enemies.some(e => e.id === shot.target)) shot.target = null;
    const tookHold = u.lastMove && u.lastMove.round === s.round && u.lastMove.action === "hold";
    const canAim = tookHold && SYR_MOVE.hasRule(u, "Aim"), canVolley = tookHold && SYR_MOVE.hasRule(u, "Volley");
    let h = `<p><b>${esc(u.name)}</b>: Shooting Step. Choose a weapon and a target (click an enemy on the board or pick one below). Nothing is measured until you shoot.</p>`;
    h += ws.map(w => `<label class="tick ${w.problem ? "muted" : ""}"><input type="radio" name="shot-w" data-shot="weapon" value="${esc(w.name)}" ${w.name === shot.weapon ? "checked" : ""} ${w.problem ? "disabled" : ""}> ${esc(w.name)} <small>${w.range}\u2033 · Acc ${esc(w.accuracy)} · Str ${esc(w.strength)}${w.ability ? ` · ${esc(w.ability)}` : ""}</small>${w.problem ? ` <small class="bad">(${esc(w.problem)})</small>` : ""}</label>`).join("");
    h += `<label>Target <select data-shot="target"><option value="">Choose…</option>${enemies.map(e => `<option value="${e.id}" ${e.id === shot.target ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></label>`;
    if (canAim || canVolley) h += `<div class="choice">${canAim ? `<label class="tick"><input type="checkbox" data-shot="aim" ${shot.aim ? "checked" : ""}> Aim (+1 Accuracy, one step less Cover)</label>` : ""}${canVolley ? `<label class="tick"><input type="checkbox" data-shot="volley" ${shot.volley ? "checked" : ""}> Volley (range ×1.5, -1 Acc and Str, shoots over friends)</label>` : ""}</div>`;
    h += `<p><button class="primary" data-ro="shoot" ${shot.weapon && shot.target ? "" : "disabled"}>Shoot</button> <button data-ro="holdfire">Don\u2019t shoot</button></p>`;
    return h;
  }

  const dice = (arr, need) => arr.map(d => `<span class="die ${need && d >= need ? "hit" : ""}">${d}</span>`).join("");
  function attackHtml(s, r) {
    const nm = id => esc(s.units[id] ? s.units[id].name : id);
    if (r.kind === "hit") return `<div class="atk"><b>${nm(r.target)}</b> takes ${r.givenHits} hit${r.givenHits > 1 ? "s" : ""} at Strength ${r.strength} (${esc(r.why)}). ${woundSave(r)}${resultHtml(r.result)}</div>`;
    if (r.failed) return `<div class="atk"><b>${nm(r.shooter)}</b> shot at <b>${nm(r.target)}</b> with ${esc(r.weapon)}: <span class="bad">${esc(r.failed)}</span>. The shot is lost.</div>`;
    const pl = r.plan || {}, mods = (pl.mods || []).map(m => `${m.label} ${m.v > 0 ? "+" : ""}${m.v}`).join(", ");
    const smods = (pl.strMods || []).map(m => `${m.label} ${m.v > 0 ? "+" : ""}${m.v}`).join(", ");
    return `<div class="atk"><b>${nm(r.shooter)}</b> → <b>${nm(r.target)}</b> with ${esc(r.weapon)}${r.aim ? " (Aim)" : ""}${r.volley ? " (Volley)" : ""} · ${fmt(pl.distance)}\u2033
      <div class="kv muted">${pl.attacks} attack${pl.attacks === 1 ? "" : "s"} · Accuracy ${pl.accuracy}${mods ? ` (${esc(mods)})` : ""} · Strength ${pl.strength}${smods ? ` (${esc(smods)})` : ""}</div>
      ${(pl.notes || []).map(n => `<div class="kv muted">${esc(n)}</div>`).join("")}
      <div class="kv">To hit ${r.hitNeed}+${r.hitTable.gain ? ` (${r.hitTable.gain > 0 ? "Gain" : "Lose"} ${Math.abs(r.hitTable.gain)})` : ""}: ${dice(r.hitDice, r.hitNeed)} → <b>${r.hits} hit${r.hits === 1 ? "" : "s"}</b>${r.extraHits ? ` +${r.extraHits} Piercing` : ""}${r.suppression ? ` · Suppression ${r.suppression}` : ""}</div>
      ${woundSave(r)}${resultHtml(r.result)}</div>`;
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
      case "orders": openScreen(d.player); break;
      case "flip": { const r = ctx.act("activation/flip", { player: d.player }); if (r.ok && st().turn.activating) ctx.select(st().turn.activating); break; }
      case "pass": ctx.act("activation/pass", { player: d.player }); break;
      case "act": SYR_MOVEUI.begin(s.turn.activating, d.action); break;
      case "resmove": SYR_MOVEUI.begin(s.turn.reserves.moving, "standard"); break;
      case "shoot": ctx.act("unit/shoot", { unit: s.turn.shooting, target: shot.target, weapon: shot.weapon, aim: shot.aim, volley: shot.volley }); break;
      case "holdfire": ctx.act("unit/holdFire", { unit: s.turn.shooting }); break;
      default: break;
    }
  }

  // ---------- Secret Order Token screen ----------
  function openScreen(player) {
    const s = st();
    screen = { player, stage: "cover", order: R.onTable(s, player).map(u => u.id) };
    renderScreen();
  }
  function closeScreen() { screen = null; renderScreen(); ctx.render(); }
  function renderScreen() {
    const el = $("#screen");
    if (!screen) { if (!SYR_SETUPUI.isOpen()) { el.hidden = true; el.innerHTML = ""; } return; }
    el.hidden = false;
    const p = screen.player, s = st();
    if (screen.stage === "cover") {
      el.innerHTML = `<div class="cover"><h2>Pass the device to ${name(p)}</h2><p>${name(R.other(p))}, look away. This screen shows secret Order Tokens.</p><button class="primary" data-ro2="reveal">I’m ${name(p)}: show my units</button> <button data-ro2="close">Cancel</button></div>`;
      return;
    }
    const rows = screen.order.map((id, i) => { const u = s.units[id]; return `<div class="ord-row"><b class="ord-n">${i + 1}</b><span class="nm">${esc(u.name)}</span><small class="muted">${esc(u.type)}</small><button class="small" data-ro2="up" data-i="${i}" ${i ? "" : "disabled"}>▲</button><button class="small" data-ro2="down" data-i="${i}" ${i < screen.order.length - 1 ? "" : "disabled"}>▼</button></div>`; }).join("");
    el.innerHTML = `<div class="sheet"><h2>${name(p)}’s Order Tokens</h2><p class="muted">Put your units in the order they will activate. Token 1 goes first. Your opponent only sees face-down tokens until each one is flipped.</p>${rows}<p><button class="primary" data-ro2="confirm">Place Order Tokens</button> <button data-ro2="close">Cancel</button></p></div>`;
  }
  function onScreenClick(e) {
    const b = e.target.closest("[data-ro2]"); if (!b || !screen) return;
    const d = b.dataset, i = +d.i, o = screen.order;
    ctx.store.crumb("click", { orders: d.ro2, player: screen.player });
    if (d.ro2 === "reveal") screen.stage = "open";
    else if (d.ro2 === "close") { closeScreen(); return; }
    else if (d.ro2 === "up" && i > 0) [o[i - 1], o[i]] = [o[i], o[i - 1]];
    else if (d.ro2 === "down" && i < o.length - 1) [o[i + 1], o[i]] = [o[i], o[i + 1]];
    else if (d.ro2 === "confirm") {
      const assign = {}; o.forEach((id, k) => { assign[id] = k + 1; });
      if (ctx.act("orders/assign", { player: screen.player, assign }).ok) { closeScreen(); return; }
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
      if (k === "target") { shot.target = e.target.value || null; if (shot.target) ctx.select(shot.target); }
      if (k === "aim") { shot.aim = e.target.checked; if (shot.aim) shot.volley = false; }
      if (k === "volley") { shot.volley = e.target.checked; if (shot.volley) shot.aim = false; }
      ctx.render();
    });
    $("#screen").addEventListener("click", e => { try { onScreenClick(e); } catch (err) { ctx.fail(err, "orders.click"); } });
  }
  return { init, render, isOpen: () => !!screen, attackHtml, shotTarget: () => shot.target };
})();
