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
        body += `<div class="choice">${btn("Standard Move", "act", { action: "standard" }, "primary")}${btn("Run", "act", { action: "run" })}${btn("Hold", "act", { action: "hold" })}</div><p class="muted">Charges come with Milestone 5, Shooting with Milestone 4.</p>`;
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
    const hits = s.pendingHits || [];
    if (hits.length) body += `<div class="who"><b>Hits to resolve</b> <span class="muted">(dice come with Milestone 4)</span>${hits.map(h => `<div class="kv">${esc(s.units[h.unit] ? s.units[h.unit].name : h.unit)}: ${h.n} hit${h.n > 1 ? "s" : ""} at Strength ${h.strength} (${esc(h.why)})</div>`).join("")}</div>`;
    el.innerHTML = body;
    return true;
  }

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
    $("#screen").addEventListener("click", e => { try { onScreenClick(e); } catch (err) { ctx.fail(err, "orders.click"); } });
  }
  return { init, render, isOpen: () => !!screen };
})();
