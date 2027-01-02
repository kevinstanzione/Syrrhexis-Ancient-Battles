// Setup UI: the setup panel (what happens next and whose turn it is) and the hot-seat
// screens for secret information (picking and playing Command cards).
window.SYR_SETUPUI = (function () {
  const SU = SYR_SETUP, T = SYR_TERRAIN;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let ctx = null;
  let screen = null;   // { player, mate (2v2), mode: "hand" | "notice", stage: "cover" | "open", pick: [], play: { slot, targets } , notice }
  const online = () => !!(window.SYR_NET && SYR_NET.online());
  // One player at this screen (online, or against the AI): nobody to hide from, so no hand-over screens,
  // and the other side's secrets stay closed. mySeat is that player's side, or null when two share the screen.
  const aiSeat = () => { const a = !online() && !st().teams && window.SYR_AI ? SYR_AI.playing() : null; return a === "p1" || a === "p2" ? a : null; };
  const mySeat = () => (online() ? SYR_NET.seat() : aiSeat() ? SYR_SETUP.other(aiSeat()) : null);
  const alone = () => online() || !!aiSeat();

  const st = () => ctx.st();
  // A side's name (the team's in 2v2), or one teammate's.
  const name = (p, mate) => esc(SU.whoName(st(), p, mate));
  const by = u => (u.mate ? ` · ${esc(SU.commander(st(), u))}` : "");
  const cardName = id => { const c = SU.card(id); return c ? c.name : id; };

  // ---------- Setup panel ----------
  function render() {
    const s = st(), su = s.setup, el = $("#setup");
    if (!el) return;
    const step = su.step, fp = s.firstPlayer;
    let body = "";
    const btn = (label, act, data, cls) => `<button class="${cls || ""}" data-su="${act}" ${Object.entries(data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}>${label}</button>`;
    const handBtn = p => alone() ? (p === mySeat() ? btn("Open your hand", "hand", { player: p }) : "") : SU.mates(s).map(m => btn(`Open ${name(p, m)}’s hand`, "hand", m ? { player: p, mate: m } : { player: p })).join(" ");
    const sides = ["p1", "p2"], everyone = sides.flatMap(p => SU.mates(s).map(m => ({ p, m })));
    const players = s.teams ? "teams" : "players";

    if (step === "armies") {
      const ok = s.players.p1.army && s.players.p2.army;
      const strict = !!(s.options && s.options.strictMoves);
      const missing = everyone.find(({ p, m }) => !(m ? s.players[p].members[m] : s.players[p]).army);
      const sizes = s.teams ? [...new Set(everyone.map(({ p, m }) => s.players[p].members[m].army).filter(Boolean).map(a => a.size))] : [];
      body = `<p>${s.teams ? "2v2 game: import an army for each of the four players (standard: 1650 points each), then begin." : "Import both armies, then begin."} The lists lock once setup starts.</p>`
        + (sizes.length > 1 || (sizes.length && sizes[0] !== 1650) ? `<p class="bad">${sizes.length > 1 ? `The lists have different points limits (${sizes.join(", ")}).` : `These lists are for ${sizes[0]} points; 2v2 games are normally 1650 per player.`}</p>` : "")
        + `<div class="who"><b>Strict movement</b>: ${strict ? "<b>on</b>" : "off"}. ${strict
          ? "Moves are committed as on a real table (RULINGS #59 to #61): a begun step can't be taken back, only the current step's angle or distance can be edited, a forward move goes at least ½″, and a Closed Order move that can't end legally goes back to its start. Open Order models are final once another model moves."
          : "Players may take back and redo steps freely while planning a move."} ${btn(strict ? "Turn off" : "Turn on", "strict", { v: strict ? "0" : "1" }, "small")}</div>`
        + btn("Begin setup", "begin", {}, "primary") + `${ok ? "" : `<p class="muted">Waiting for ${missing ? name(missing.p, missing.m) : ""}’s list.</p>`}`;
    } else {
      const b = su.bids;
      body += `<p class="muted">Bids: ${name("p1")} ${b.p1}, ${name("p2")} ${b.p2}${su.rollOff.length ? ` · roll-off ${su.rollOff.map(r => `${r.p1}–${r.p2}`).join(", ")}` : ""}. <b>${name(fp)}</b> is the First Player.</p>`;
    }
    if (step === "major") {
      const m = su.major, who = m.decider ? SU.other(m.decider) : fp;
      const row = what => `<div class="choice"><span>${what === "type" ? "Type" : "Location"}</span>${(what === "type" ? T.MAJOR_TYPES : T.MAJOR_LOCATIONS).map(v => btn(v, "major", { what, value: v, player: who }, "small")).join("")}</div>`;
      body += m.decider
        ? `<p><b>${name(who)}</b> chooses the Major Terrain’s ${m.firstChoice === "type" ? "location" : "type"} (${name(m.decider)} chose ${esc(m[m.firstChoice])}).</p>${row(m.firstChoice === "type" ? "location" : "type")}`
        : `<p><b>${name(who)}</b> chooses either the Major Terrain’s type or its location.</p>${row("type")}${row("location")}`;
    }
    if (step === "hands") {
      body += `<p>Each player secretly picks 3 of their 6 Command cards.${online() ? " Each of you picks on your own screen." : alone() ? " The AI picks its own." : " Hand the device over for each."}</p>`;
      everyone.forEach(({ p, m }) => { body += picked(s, p, m) ? `<p class="muted">${name(p, m)} has chosen.</p>` : (alone() && p !== mySeat() ? `<p class="muted">Waiting for ${name(p)} to choose.</p>` : `<p>${btn(alone() ? "Choose your hand" : `${name(p, m)}: choose your hand`, "hand", m ? { player: p, mate: m } : { player: p }, "primary")}</p>`); });
    }
    if (step === "terrain") {
      const t = su.terrainTurn;
      if (su.pendingObstacle) body += `<p><b>${name(su.pendingObstacle.player)}</b> played ${esc(cardName(su.pendingObstacle.cardId))}, an Obstacle. <b>${name(SU.other(su.pendingObstacle.player))}</b> may answer with Sappers.</p>${handBtn(SU.other(su.pendingObstacle.player))}${s.teams ? `<p>${btn(`${name(SU.other(su.pendingObstacle.player))} doesn’t respond`, "norespond", { player: SU.other(su.pendingObstacle.player) })}</p>` : ""}`;
      else if (su.pendingPlacement) body += placementText(su.pendingPlacement);
      else body += `<p><b>${name(t)}</b>’s terrain turn: play a terrain card from your hand, or pass. Setup moves on when both ${players} pass in a row.</p><p>${handBtn(t)} ${btn("Pass", "tpass", { player: t })}</p>`;
      if (!su.pendingObstacle && !su.pendingPlacement) body += `<p class="muted">The other ${s.teams ? "team" : "player"} may play Spy or Night March from their hand at any time before deployment.</p><p>${handBtn(SU.other(t))}</p>`;
    }
    if (step === "declare") {
      if (su.pendingObstacle && s.teams) body += `<p><b>${name(su.pendingObstacle.player)}</b> played ${esc(cardName(su.pendingObstacle.cardId))}, an Obstacle. <b>${name(SU.other(su.pendingObstacle.player))}</b> may answer with Sappers.</p><p>${handBtn(SU.other(su.pendingObstacle.player))} ${btn(`${name(SU.other(su.pendingObstacle.player))} doesn’t respond`, "norespond", { player: SU.other(su.pendingObstacle.player) })}</p>`;
      if (su.pendingPlacement) body += placementText(su.pendingPlacement);
      body += `<p>Choose how each unit deploys in the rosters: normally, in Reserve, or with Scout or Ambush if it has them. Cards like Vanguard are played now, before Byes are counted.</p>`;
      ["p1", "p2"].forEach(p => {
        const r = SU.reserveCheck(s, p);
        body += `<div class="who"><b>${name(p)}</b> · Reserve, Scout and Ambush ${r.pts}/${r.limit} pts ${r.ok ? "" : `<span class="bad">over the 25% limit</span>`}<br>${su.ready[p] ? `<span class="muted">Ready.</span>` : `${handBtn(p)} ${btn("Ready", "ready", { player: p }, "primary")}`}</div>`;
      });
    }
    if (/First$/.test(step)) {
      const stage = step.replace("First", ""), label = { deploy: "deploys", scout: "deploys their Scouting units", ambush: "deploys their Ambushing units" }[stage];
      body += `<p><b>${name(fp)}</b> (First Player) chooses who ${label} first.</p>${byeText()}<p>${btn(`${name("p1")} first`, "first", { first: "p1" })} ${btn(`${name("p2")} first`, "first", { first: "p2" })}</p>`;
    }
    if (["deploy", "scout", "ambush"].includes(step)) {
      const t = su.turn, left = SU.toPlace(s, t, step).length;
      const what = { deploy: "deploy a unit wholly within your deployment zone", scout: "deploy a Scouting unit: outside your deployment zone and more than 12″ from every enemy unit", ambush: "deploy an Ambushing unit: outside your deployment zone, within 12″ of an enemy unit and more than 1″ from every enemy unit" }[step];
      body += `<p><b>${name(t)}</b>: ${what}. ${left} left${step === "deploy" ? `, ${su.byes[t]} Bye${su.byes[t] === 1 ? "" : "s"}` : ""}.</p>`;
      if (su.pending) {
        const u = s.units[su.pending], probs = SU.deployProblems(s, u, step);
        body += `<p>Placing <b>${esc(u.name)}</b>. Drag to adjust${u.order === "open" ? ", Alt-drag one model, Q / E to turn the group" : ""}.</p>`;
        body += probs.length ? `<ul class="probs">${probs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="good">Legal position.</p>`;
        body += `<p>${btn("Confirm", "confirm", { player: t }, "primary")} ${btn("Take back", "takeback", { unit: u.id })}</p>`;
      } else {
        body += `<p class="muted">Pick a unit in ${name(t)}’s roster, then click the board.</p>`;
        if (step !== "deploy") body += `<p class="muted">If a unit has no legal spot, it goes into Reserve:</p><p>${SU.toPlace(s, t, step).map(u => btn(`No spot for ${esc(u.name)}`, "nospot", { player: t, unit: u.id })).join(" ")}</p>`;
        if (step === "deploy" && su.byes[t] > 0) body += `<p>${btn("Use a Bye", "bye", { player: t })}</p>`;
      }
    }
    if (step === "after") {
      body += `<p>Cards played after deployment, such as Oblique Advance, go now. Then both ${players} say they are ready.</p>`;
      if (su.oblique) body += obliqueText();
      ["p1", "p2"].forEach(p => { body += `<div class="who"><b>${name(p)}</b> ${su.ready[p] ? `<span class="muted">Ready.</span>` : `${handBtn(p)} ${btn("Ready", "ready", { player: p }, "primary")}`}</div>`; });
    }
    if (step === "done") {
      const res = Object.values(s.units).filter(u => u.status === "reserve").length;
      body += `<p class="good">Setup is complete.</p><p class="muted">${res ? `${res} unit${res > 1 ? "s" : ""} wait in Reserve. ` : ""}Rounds (Orders, Activation, Combat, Morale) come with Milestone 3.</p><p>${handBtn("p1")} ${handBtn("p2")}</p>`;
    }
    el.innerHTML = `<h2>Setup <small>${esc(SU.STEP_TITLES[step])}</small></h2>${body}`;
  }

  // Has this player (a teammate in 2v2) picked their hand?
  const picked = (s, p, m) => { const c = s.players[p].cards; return m ? !!(c.picks && c.picks[m]) : !!c.hand; };

  function byeText() {
    const b = st().setup.byes;
    return st().setup.step === "deployFirst" && (b.p1 || b.p2) ? `<p class="muted">Byes: ${b.p1 ? `${name("p1")} ${b.p1}` : `${name("p2")} ${b.p2}`} (fewer units to deploy).</p>` : "";
  }

  function placementText(pp) {
    const f = T.FEATURES[pp.cardId];
    const how = { own: "wholly within your deployment zone", neutral: "outside every deployment zone", outsideZones: "outside every deployment zone", within6: "wholly within 6″ of your deployment zone", anywhere: "anywhere on the battlefield", road: "flush against your board edge", trenchStart: "starting in your deployment zone" }[f.place];
    return `<p><b>${name(pp.player)}</b>: place ${esc(f.name)}${pp.remaining > 1 ? ` (${pp.remaining} left)` : ""}, ${how}. Click the board. ${f.rotate ? "Q / E turn 45° (Shift for 15°). " : ""}${f.adjustLength ? `[ and ] change the length (up to ${f.adjustLength.max}″). ` : ""}</p>`;
  }

  function obliqueText() {
    const s = st(), ob = s.setup.oblique;
    const rows = Object.keys(ob.origin).map(id => {
      const u = s.units[id], o = ob.origin[id], r = SYR_GEOM.right(o.facing);
      const off = Math.round(((u.x - o.x) * r.x + (u.y - o.y) * r.y) * 10) / 10;
      return `<div class="choice"><span>${esc(u.name)} <small>${off > 0 ? "+" : ""}${off}″</small></span><button class="small" data-su="obl" data-unit="${id}" data-d="-0.5">◀ ½″</button><button class="small" data-su="obl" data-unit="${id}" data-d="0.5">½″ ▶</button></div>`;
    }).join("");
    return `<div class="who"><b>Oblique Advance</b> (${name(ob.player)}): each Closed Order unit may slide up to 3″ left or right.${rows}<p><button data-su="obldone" class="primary">Done</button></p></div>`;
  }

  function onClick(e) {
    const b = e.target.closest("[data-su]"); if (!b) return;
    const d = b.dataset, s = st();
    ctx.store.crumb("click", { setup: d.su, player: d.player || null });
    switch (d.su) {
      case "begin": ctx.act("setup/begin", {}); break;
      case "strict": ctx.act("game/options", { strictMoves: d.v === "1" }); break;
      case "major": ctx.act("setup/major", { player: d.player, what: d.what, value: d.value }); break;
      case "hand":
        // Online or against the AI, a player sees only their own hand.
        if (alone() && d.player !== mySeat()) { ctx.toast(online() ? `${name(d.player)}’s hand is on their screen` : "The AI’s hand is secret", true); break; }
        openScreen(d.player, "hand", null, d.mate); break;
      case "norespond": ctx.act("cards/respond", { player: d.player, slot: null }); break;
      case "nowindow": ctx.act("window/pass", { player: d.player }); break;
      case "tpass": ctx.act("terrain/pass", { player: d.player }); break;
      case "ready": ctx.act("setup/ready", { player: d.player }); break;
      case "first": ctx.act("deploy/chooseFirst", { player: s.firstPlayer, first: d.first }); break;
      case "bye": ctx.act("deploy/bye", { player: d.player }); break;
      case "confirm": {
        const before = s.setup.birdmaster.length, r = ctx.act("deploy/confirm", { player: d.player });
        if (r.ok && st().setup.birdmaster.length > before) { const bm = st().setup.birdmaster[before]; openScreen(bm.player, "notice", { title: "Birdmaster", cards: bm.revealed.map(i => st().players[SU.other(bm.player)].cards.deck[i]) }, (st().units[bm.unit] || {}).mate); }
        break;
      }
      case "nospot": ctx.act("deploy/reserve", { player: d.player, unit: d.unit }); break;
      case "takeback": ctx.act("unit/unplace", { unit: d.unit }); break;
      case "obl": {
        const ob = s.setup.oblique, u = s.units[d.unit], o = ob.origin[d.unit], r = SYR_GEOM.right(o.facing);
        const off = (u.x - o.x) * r.x + (u.y - o.y) * r.y;
        ctx.act("setup/oblique", { player: ob.player, unit: d.unit, offset: Math.max(-3, Math.min(3, Math.round((off + +d.d) * 2) / 2)) });
        break;
      }
      case "obldone": ctx.act("setup/oblique", { player: s.setup.oblique.player, done: true }); break;
      default: break;
    }
  }

  // ---------- Hot-seat screen ----------
  function openScreen(player, mode, notice, mate) {
    if (alone() && player !== mySeat()) return;   // the other side's secrets
    screen = { player, mate: mate || null, mode, stage: alone() ? "open" : "cover", pick: mode === "hand" ? SU.requiredSlots(st(), player, mate) : [], play: null, notice: notice || null };   // alone at the screen: no hand-over
    renderScreen();
  }
  function closeScreen() { screen = null; renderScreen(); SYR_ROUNDUI.rerenderScreen(); ctx.render(); }   // the Order Tokens bar may be waiting underneath

  function renderScreen() {
    const el = $("#screen");
    if (!screen) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false; el.classList.remove("peek");
    const p = screen.player;
    if (screen.stage === "cover") {
      const me = name(p, screen.mate);
      el.innerHTML = `<div class="cover"><h2>Pass the device to ${me}</h2><p>${name(SU.other(p))}, look away. This screen shows secret Command cards.</p><button class="primary" data-sc="reveal">I’m ${me}: show my cards</button> <button data-sc="close">Cancel</button></div>`;
      return;
    }
    el.innerHTML = `<div class="sheet">${screen.mode === "notice" ? noticeHtml() : handHtml()}</div>`;
  }

  function cardHtml(id, extra) {
    const c = SU.card(id) || { name: id, text: "" };
    return `<div class="card ${extra && extra.cls || ""}"><div class="card-top"><b>${esc(c.name)}</b>${extra && extra.tag ? `<span class="tag">${esc(extra.tag)}</span>` : ""}</div><div class="card-text">${esc(c.text)}</div>${extra && extra.actions ? `<div class="card-act">${extra.actions}</div>` : ""}</div>`;
  }

  function noticeHtml() {
    const n = screen.notice;
    return `<h2>${esc(n.title)}: ${name(SU.other(screen.player))} reveals</h2><p class="muted">Two cards they did not pick. Only you see this.</p>${n.cards.map(id => cardHtml(id)).join("")}<p><button class="primary" data-sc="close">${alone() ? "Close" : "Hide and pass back"}</button></p>`;
  }

  function handHtml() {
    const s = st(), p = screen.player, c = s.players[p].cards, su = s.setup;
    // 2v2: only this teammate's cards (their slots of the team's deck).
    const mate = screen.mate, own = SU.mateSlots(s, p, mate), hand = mate ? (c.picks || {})[mate] : c.hand;
    let h = `<h2>${name(p, mate)}’s Command cards</h2>`;
    if (!hand) {
      const n = Math.min(3, own.length);
      h += `<p>Pick ${n} card${n === 1 ? "" : "s"} for your hand. The others stay face down for the rest of the game.</p>`;
      const req = SU.requiredSlots(s, p, mate);
      if (req.length) h += `<p class="muted">${req.map(i => esc(cardName(c.deck[i]))).join(" and ")}: picked for you, because your army has mercenaries taken through ${req.length > 1 ? "them" : "it"}.</p>`;
      if (!own.length) h += `<p class="muted">This list has no Command deck.</p>`;
      h += own.map(i => cardHtml(c.deck[i], { cls: screen.pick.includes(i) ? "picked" : "", actions: req.includes(i) ? `<span class="muted">Picked ✓ (required)</span>` : `<button class="small" data-sc="pick" data-i="${i}">${screen.pick.includes(i) ? "Picked ✓" : "Pick"}</button>` })).join("");
      h += `<p><button class="primary" data-sc="confirmHand" ${screen.pick.length === n ? "" : "disabled"}>Confirm hand (${screen.pick.length}/${n})</button> <button data-sc="close">Cancel</button></p>`;
      return h;
    }
    const po = su.pendingObstacle;
    if (po && po.player === SU.other(p)) {
      const sap = hand.filter(i => c.deck[i] === "sappers" && !c.played.some(x => x.slot === i));
      const cost = Math.ceil(s.players[p].army.startMorale * 0.1);
      h += `<div class="respond"><p>${name(po.player)} played <b>${esc(cardName(po.cardId))}</b>, an Obstacle.</p>
        ${sap.length ? `<button class="primary" data-sc="sap" data-i="${sap[0]}">Play Sappers (lose ${cost} Army Morale)</button> ` : ""}${mate ? "" : `<button data-sc="nosap">Don’t respond</button>`}</div>`;
    }
    const win = s.phase !== "setup" && SYR_CARDS.windowOpen(s);
    if (win && win.player === p) h += `<div class="respond"><p>You may answer now with ${win.cards.map(id => `<b>${esc(cardName(id))}</b>`).join(" or ")}, if it is in your hand.</p>${mate ? "" : `<p><button data-sc="nores">Don’t respond</button></p>`}</div>`;
    if (screen.play) h += targetPicker();
    const battle = s.phase !== "setup";
    hand.forEach(i => {
      const rec = c.played.find(x => x.slot === i);
      const why = rec ? null : battle ? SYR_CARDS.playable(s, p, i) : SU.cardPlayable(s, p, i);
      const tag = rec ? (rec.cancelled ? "Played, cancelled" : "Played") : SU.isListCard(c.deck[i]) ? "In effect" : "In hand";
      const actions = rec ? "" : (why ? `<span class="muted">${esc(why)}</span>` : `<button class="small primary" data-sc="play" data-i="${i}">Play</button>`);
      h += cardHtml(c.deck[i], { tag, cls: rec ? "played" : "", actions });
    });
    const unpicked = own.filter(i => !hand.includes(i));
    // Closed by default, so the hand and the button to close it fit without scrolling.
    if (unpicked.length) h += `<p><button class="small" data-sc="others" aria-expanded="${!!screen.others}">${screen.others ? "Hide" : "Show"} the ${unpicked.length} card${unpicked.length === 1 ? "" : "s"} not picked</button></p>`;
    if (unpicked.length && screen.others) h += unpicked.map(i => cardHtml(c.deck[i], { cls: "down", tag: c.revealed.includes(i) ? "Revealed to opponent" : "Face down" })).join("");
    // What this player has learned about the opponent's unpicked cards.
    const oc = s.players[SU.other(p)].cards;
    const seen = [];
    c.played.filter(x => x.revealed).forEach(x => x.revealed.forEach(i => seen.push(oc.deck[i])));
    su.birdmaster.filter(bm => bm.player === p).forEach(bm => bm.revealed.forEach(i => seen.push(oc.deck[i])));
    if (seen.length) h += `<h3>Seen from ${name(SU.other(p))}’s unpicked cards</h3>` + seen.map(id => cardHtml(id, { cls: "down" })).join("");
    h += `<p><button class="primary" data-sc="close">${alone() ? "Close" : "Hide and pass back"}</button></p>`;
    return h;
  }

  // Some cards need targets (grants, The Serpent Array) before they are played.
  function targetPicker() {
    const s = st(), p = screen.player, slot = screen.play.slot, cid = s.players[p].cards.deck[slot], def = SU.SETUP_CARDS[cid];
    if (s.phase !== "setup") {
      const tg = SYR_CARDS.targets(s, p, cid), sel = screen.play.targets;
      return `<div class="respond"><p><b>${esc(cardName(cid))}</b>: choose ${tg.max >= 99 ? "any number of" : `up to ${tg.max}`} ${tg.enemy ? "enemy " : ""}unit${tg.max > 1 ? "s" : ""}.</p>
        ${tg.units.length ? tg.units.map(u => `<label class="tick"><input type="checkbox" data-sc="tgt" data-id="${u.id}" ${sel.includes(u.id) ? "checked" : ""}> ${esc(u.name)} <small class="muted">${esc(u.type)}${by(u)}</small></label>`).join("") : `<p class="muted">No eligible units.</p>`}
        ${cid === "fire-brands" && sel.length ? (() => { const fs = SYR_CARDS.featuresTouching(s, s.units[sel[0]]); return fs.length > 1 ? `<p>Which Flammable Obstacle burns?</p>${fs.map(f => `<label class="tick"><input type="radio" name="fb-f" data-sc="feat" data-id="${esc(f.id)}" ${screen.play.feature === f.id ? "checked" : ""}> ${esc(f.name)}</label>`).join("")}` : ""; })() : ""}
        <p><button class="primary" data-sc="playGo" ${sel.length && sel.length <= tg.max ? "" : "disabled"}>Play ${esc(cardName(cid))}</button> <button data-sc="playCancel">Cancel</button></p></div>`;
    }
    let units, max;
    if (def.grant) { units = SU.grantTargets(s, p, def.grant); max = def.grant.max; }
    else { units = SU.unitsOf(s, p).filter(u => u.status === "table"); max = 2; }
    const sel = screen.play.targets;
    return `<div class="respond"><p><b>${esc(cardName(cid))}</b>: choose ${def.grant ? `up to ${max} unit${max > 1 ? "s" : ""} to gain ${def.grant.rule}` : "two units of the same type to swap"}.</p>
      ${units.length ? units.map(u => `<label class="tick"><input type="checkbox" data-sc="tgt" data-id="${u.id}" ${sel.includes(u.id) ? "checked" : ""}> ${esc(u.name)} <small class="muted">${esc(u.type)}${by(u)}</small></label>`).join("") : `<p class="muted">No eligible units.</p>`}
      <p><button class="primary" data-sc="playGo" ${sel.length && sel.length <= max && (def.grant || sel.length === 2) ? "" : "disabled"}>Play ${esc(cardName(cid))}</button> <button data-sc="playCancel">Cancel</button></p></div>`;
  }

  function onScreenClick(e) {
    const b = e.target.closest("[data-sc]"); if (!b || !screen) return;
    const d = b.dataset, p = screen.player, s = st();
    if (d.sc !== "tgt") ctx.store.crumb("click", { screen: d.sc, player: p });
    switch (d.sc) {
      case "reveal": screen.stage = "open"; break;
      case "close": closeScreen(); return;
      case "others": screen.others = !screen.others; break;
      case "pick": {
        const i = +d.i, n = Math.min(3, SU.mateSlots(s, p, screen.mate).length);
        if (SU.requiredSlots(s, p, screen.mate).includes(i)) break;
        if (screen.pick.includes(i)) screen.pick = screen.pick.filter(x => x !== i); else if (screen.pick.length < n) screen.pick.push(i);
        break;
      }
      case "confirmHand": if (ctx.act("cards/pickHand", screen.mate ? { player: p, mate: screen.mate, hand: screen.pick } : { player: p, hand: screen.pick }).ok) { closeScreen(); return; } break;
      case "sap": ctx.act("cards/respond", { player: p, slot: +d.i }); break;
      case "nosap": ctx.act("cards/respond", { player: p, slot: null }); closeScreen(); return;
      case "play": {
        if (s.phase !== "setup") {
          const i = +d.i, cid = s.players[p].cards.deck[i], tg = SYR_CARDS.targets(s, p, cid);
          if (tg.max || tg.enemy) { screen.play = { slot: i, targets: [] }; break; }
          if (ctx.act("cards/battle", { player: p, slot: i }).ok) { closeScreen(); return; }
          break;
        }
        const i = +d.i, def = SU.SETUP_CARDS[s.players[p].cards.deck[i]];
        if (def.grant || def.effect === "swap") { screen.play = { slot: i, targets: [] }; break; }
        const r = ctx.act("cards/play", { player: p, slot: i });
        if (r.ok && (def.feature || def.effect === "oblique")) { closeScreen(); return; }   // placement and sliding happen on the board
        break;
      }
      case "feat": screen.play.feature = d.id; break;
      case "tgt": {
        const id = d.id, t = screen.play.targets;
        screen.play.targets = b.checked ? t.concat(id) : t.filter(x => x !== id);
        break;
      }
      case "playGo": {
        if (s.phase !== "setup") { if (ctx.act("cards/battle", { player: p, slot: screen.play.slot, targets: screen.play.targets, feature: screen.play.feature || undefined }).ok) { screen.play = null; closeScreen(); return; } break; }
        const def = SU.SETUP_CARDS[s.players[p].cards.deck[screen.play.slot]];
        const r = ctx.act("cards/play", { player: p, slot: screen.play.slot, targets: screen.play.targets });
        if (r.ok) { screen.play = null; if (def.feature) { closeScreen(); return; } }
        break;
      }
      case "playCancel": screen.play = null; break;
      case "nores": if (ctx.act("window/pass", { player: p }).ok) { closeScreen(); return; } break;
      default: break;
    }
    renderScreen();
  }

  function init(c) {
    ctx = c;
    $("#setup").addEventListener("click", e => { try { onClick(e); } catch (err) { ctx.fail(err, "setup.click"); } });
    $("#screen").addEventListener("click", e => { try { onScreenClick(e); } catch (err) { ctx.fail(err, "screen.click"); } });
  }

  return { init, render, isOpen: () => !!screen, rerenderScreen: () => screen && renderScreen() };
})();
