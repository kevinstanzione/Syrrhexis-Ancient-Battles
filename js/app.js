(function () {
  const DATA = window.NHB_DATA;
  const R = NHB_RULES;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // A swap may cost less than the default gear it replaces: +3 or −3.
  const signed = v => (v < 0 ? `−${-v}` : `+${v || 0}`);
  const clean = s => String(s || "").replace(/\s*Note:.*$/i, "").replace(/\s+$/, "").replace(/\.$/, "");
  let uidSeq = 1;
  const newUid = () => "u" + (Date.now().toString(36)) + (uidSeq++);

  // ---------- Storage (per-viewer convenience only) ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  const EXAMPLE = {
    name: "Example: Hittite 2000",
    armyId: "hittite", size: 2000, example: true,
    units: [
      { unitId: "royal-retinue", comp: 0, swaps: {}, adds: {}, chars: { 0: "Commander" } },
      { unitId: "hattian-royal-guard", comp: 0, swaps: {}, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "hattian-infantry", comp: 0, swaps: {}, adds: { 1: true }, chars: { 0: "Standard Bearer" } },
      { unitId: "hattian-infantry", comp: 1, swaps: { 0: 1 }, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "levy-infantry", comp: 0, swaps: {}, adds: {}, chars: { 1: "Lead Captain" } },
      { unitId: "hattian-archers", comp: 0, swaps: {}, adds: {}, chars: { 0: "Volleymaster" } },
      { unitId: "hattian-peltasts", count: 10, swaps: {}, adds: {}, chars: { 0: "Lead Captain" } },
      { unitId: "hattian-chariots", comp: 0, swaps: { 0: 1 }, adds: {}, chars: { 0: "Lord" } },
      { unitId: "hattian-chariots", comp: 1, swaps: {}, adds: {}, chars: {} },
      { unitId: "allied-chariots", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "allied-archers", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "allied-peltasts", count: 7, swaps: {}, adds: {}, chars: {} }
    ]
  };

  function fresh(armyId, size) { return { name: "", armyId, size: size || 2000, units: [], commands: [], example: false }; }
  function withUids(s) { s.units.forEach(u => { if (!u.uid) u.uid = newUid(); }); if (!Array.isArray(s.commands)) s.commands = []; return s; }

  let lists = store.get("nhb-lists", {});
  // A stored list still marked as the example is replaced by the current example, so point changes reach it.
  const savedCurrent = store.get("nhb-current", null);
  let state = withUids(JSON.parse(JSON.stringify(savedCurrent && !savedCurrent.example ? savedCurrent : EXAMPLE)));
  let toggles = store.get("nhb-toggles", { unit: true, army: false, chars: false, types: false });
  let tab = "build";
  let cmdTab = "faction"; // "faction" or "generic" on the Commands tab
  let pending = null; // inline confirmation
  const openCards = new Set(); // expanded unit cards, by uid
  const openCmds = new Set(); // expanded Command cards, by id
  let toast = "";

  const army = () => DATA.armies.find(a => a.id === state.armyId) || DATA.armies[0];
  const MERCS = DATA.mercs || { units: [] };
  const COMMANDS = DATA.commands || [];
  const DECK_SIZE = 6;
  const unitDef = (id, src) => (src === "mercs" ? MERCS : army()).units.find(u => u.id === id);
  // Faction cards list the armies that may take them; cards without "armies" are open to every army.
  const cardsFor = () => COMMANDS.filter(c => !c.armies || c.armies.includes(army().id));
  const deck = () => (state.commands || []).map(id => cardsFor().find(c => c.id === id)).filter(Boolean);
  const mercSlots = () => NHB.mercSlots(deck(), MERCS, NHB.armySlots(army(), state.units));
  const copiesOf = id => deck().filter(c => c.id === id).length;
  const limitOf = c => c.limit || 1;
  // "Name, Name ×2" for the sheet and copied text, in deck order.
  const deckNames = () => { const seen = []; deck().forEach(c => { if (!seen.includes(c)) seen.push(c); }); return seen.map(c => c.name + (copiesOf(c.id) > 1 ? ` ×${copiesOf(c.id)}` : "")); };
  const deckUnique = () => { const seen = []; deck().forEach(c => { if (!seen.includes(c)) seen.push(c); }); return seen; };
  const showCmds = () => toggles.cmds !== false; // on unless turned off (older saved settings lack the key)
  const showQref = () => toggles.qref !== false; // two-page Quick Reference after the list; on unless turned off
  const mercIds = () => state.units.filter(s => s.src === "mercs").map(s => s.unitId);
  const summarizeState = () => NHB.summarize(army(), state.units, state.size, { pools: { mercs: MERCS }, mercSlots: mercSlots() });
  const save = () => store.set("nhb-current", state);

  // ---------- List files (export / import) ----------
  const FILE_FORMAT = "syrrhexis-lists";
  // Checks a list against the current army data. Anything that no longer exists (a unit, an option choice,
  // a character, a Command card) is dropped and named in the returned notes, so old files still open.
  function sanitize(raw) {
    const notes = [];
    const a = DATA.armies.find(x => x.id === raw.armyId);
    if (!a) return { list: null, notes: [`Unknown army “${raw.armyId}”.`] };
    const l = { name: String(raw.name || "").trim(), armyId: a.id, size: raw.size === 1250 ? 1250 : 2000, units: [], commands: [], example: false };
    (Array.isArray(raw.units) ? raw.units : []).forEach(su => {
      const pool = su && su.src === "mercs" ? MERCS : a;
      const u = su && pool.units.find(x => x.id === su.unitId);
      if (!u) { notes.push(`unit “${su && su.unitId}” no longer exists`); return; }
      const opts = u.opts || [], groups = u.chars || [];
      const n = { unitId: u.id, swaps: {}, adds: {}, chars: {} };
      if (su.src === "mercs") n.src = "mercs";
      if (u.range) n.count = Math.min(u.range[1], Math.max(u.range[0], +su.count || u.range[0]));
      else n.comp = (+su.comp >= 0 && +su.comp < u.comps.length) ? +su.comp : 0;
      Object.entries(su.swaps || {}).forEach(([k, v]) => { const o = opts[k]; if (o && o.kind === "swap" && o.choices[v]) n.swaps[k] = +v; else notes.push(`an option on ${u.name}`); });
      Object.entries(su.adds || {}).forEach(([k, v]) => { const o = opts[k]; if (o && o.kind !== "swap") n.adds[k] = !!v; else if (v) notes.push(`an upgrade on ${u.name}`); });
      Object.entries(su.counts || {}).forEach(([k, v]) => { if (opts[k]) { n.counts = n.counts || {}; n.counts[k] = +v || 0; } });
      Object.entries(su.chars || {}).forEach(([k, v]) => { if (!v) return; const g = groups[k]; if (g && g.one.some(o => o[0] === v)) n.chars[k] = v; else notes.push(`${v} on ${u.name}`); });
      if (su.loyal) n.loyal = true;
      l.units.push(n);
    });
    const ok = COMMANDS.filter(c => !c.armies || c.armies.includes(a.id)).map(c => c.id);
    (Array.isArray(raw.commands) ? raw.commands : []).forEach(id => { if (ok.includes(id)) l.commands.push(id); else notes.push(`Command card “${id}”`); });
    return { list: withUids(l), notes };
  }
  function exportLists(arr, fileName) {
    const clean = arr.map(l => { const c = JSON.parse(JSON.stringify(l)); delete c.example; c.units.forEach(u => delete u.uid); return c; });
    const data = { format: FILE_FORMAT, version: 1, builder: DATA.meta.version, exported: new Date().toISOString(), lists: clean };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const fileSafe = n => (n || "list").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "list";
  function importFile(file) {
    const r = new FileReader();
    r.onload = () => {
      let data;
      try { data = JSON.parse(r.result); } catch (e) { toast = "That file isn’t a Syrrhēxis list (not valid JSON)."; render(); return; }
      const raws = data && data.format === FILE_FORMAT && Array.isArray(data.lists) ? data.lists : (data && data.armyId ? [data] : null);
      if (!raws || !raws.length) { toast = "No Syrrhēxis lists found in that file."; render(); return; }
      const added = [], dropped = [];
      raws.forEach(raw => {
        const { list, notes } = sanitize(raw);
        if (!list) { dropped.push(...notes); return; }
        let name = list.name || "Imported list", base = name, k = 2;
        while (lists[name]) name = `${base} (${k++})`;
        list.name = name; lists[name] = JSON.parse(JSON.stringify(list));
        added.push(name);
        notes.forEach(t => dropped.push(raws.length > 1 ? `${name}: ${t}` : t));
      });
      store.set("nhb-lists", lists);
      if (added.length) { state = withUids(JSON.parse(JSON.stringify(lists[added[0]]))); save(); tab = "build"; }
      toast = (added.length ? `Imported ${added.length === 1 ? `“${added[0]}”` : `${added.length} lists`}${added.length > 1 ? `, opened “${added[0]}”` : ""}.` : "Nothing imported.")
        + (dropped.length ? ` Skipped (no longer in the builder): ${dropped.join("; ")}.` : "");
      render();
    };
    r.readAsText(file);
  }

  // ---------- Tally ----------
  function renderTally(sum) {
    const pct = Math.min(100, (sum.pts / sum.limit) * 100);
    const over = sum.pts > sum.limit;
    $("#tally").innerHTML = `
      <div class="tally-top">
        <h1>${esc(army().name)}</h1>
        <div class="pts">${sum.pts}<small> / ${sum.limit} pts</small></div>
      </div>
      <div class="meter ${over ? "over" : ""}"><i style="width:${pct}%"></i></div>
      <div class="tally-sub">
        <span>${over ? `<b style="color:var(--danger)">${sum.pts - sum.limit} over</b>` : `<b>${sum.under}</b> left`}</span>
        <span>Bid <b>${sum.bid}</b></span>
        <span>Army Morale <b>${sum.morale.total}</b></span>
        <span>Units <b>${sum.units.length}</b></span>
      </div>`;
  }

  // ---------- Setup ----------
  function renderSetup() {
    const names = Object.keys(lists).sort();
    let confirmHtml = "";
    if (pending) {
      confirmHtml = `<div class="confirm full" role="alert"><span>${esc(pending.text)}</span>
        <button class="btn primary" data-act="confirm-yes">${esc(pending.yes)}</button>
        <button class="btn ghost" data-act="confirm-no">Cancel</button></div>`;
    }
    $("#setup").innerHTML = `
      <div class="setup">
        <div class="field"><label class="label" for="army">Army</label>
          <select id="army">${DATA.armies.map(a => {
            const priced = a.units.filter(u => u.points != null).length;
            return `<option value="${a.id}" ${a.id === state.armyId ? "selected" : ""}>${esc(a.name)}${priced ? "" : " (points TBD)"}</option>`;
          }).join("")}</select></div>
        <div class="field"><span class="label">Game size</span>
          <div class="seg" role="group" aria-label="Game size">
            <button data-size="2000" aria-pressed="${state.size === 2000}">2000 · 1v1</button>
            <button data-size="1250" aria-pressed="${state.size === 1250}">1250 · 2v2</button>
          </div></div>
        <div class="saves full">
          <div class="field"><label class="label" for="listname">List name</label>
            <input type="text" id="listname" value="${esc(state.name)}" placeholder="Name this list to save it"></div>
          <button class="btn primary" data-act="save">Save</button>
          ${names.length ? `<div class="field"><label class="label" for="saved">Saved lists</label>
            <select id="saved"><option value="">Open a saved list…</option>${names.map(n => `<option>${esc(n)}</option>`).join("")}</select></div>` : ""}
          <button class="btn" data-act="new">New list</button>
          ${lists[state.name] ? `<button class="btn ghost danger" data-act="delete">Delete</button>` : ""}
        </div>
        <div class="saves files full">
          <span class="label">List files</span>
          <button class="btn" data-act="export" ${state.units.length ? "" : "disabled"}>Export this list</button>
          ${names.length ? `<button class="btn" data-act="export-all">Back up all saved lists</button>` : ""}
          <label class="btn">Import from file<input id="import-file" type="file" accept=".json,application/json" hidden></label>
        </div>
        ${confirmHtml}
        ${toast ? `<div class="toast full">${esc(toast)}</div>` : ""}
      </div>`;
  }

  // ---------- Build ----------
  function unitCard(x, idx) {
    const u = x.u, sel = x.sel;
    const lo = x.lo;
    let comp;
    if (u.range) {
      const n = NHB.models(u, sel);
      comp = `<div class="field"><span class="label">${/Warmachine/.test(u.type) ? "Engineers" : "Models"} (${u.range[0]}–${u.range[1]})</span>
        <div class="stepper"><button data-act="dec" data-i="${idx}" aria-label="Fewer models">−</button><span class="num">${n}</span><button data-act="inc" data-i="${idx}" aria-label="More models">+</button></div></div>`;
    } else {
      const noun = u.type === "Chariot" ? "Chariots" : u.type === "Elephant" ? "Elephants" : /Cavalry/.test(u.type) ? "Cavalry" : /Warmachine/.test(u.type) ? "Engineers" : "Warriors";
      comp = `<div class="field"><label class="label" for="comp-${sel.uid}">Composition</label>
        <select id="comp-${sel.uid}" data-act="comp" data-i="${idx}">${u.comps.map((c, ci) =>
          `<option value="${ci}" ${ci === (sel.comp || 0) ? "selected" : ""}>${c[0]} rank${c[0] > 1 ? "s" : ""} of ${c[1]} ${noun} (${c[0] * c[1]})</option>`).join("")}</select></div>`;
    }
    // Options in display order: "pos" puts an option added later next to the one it belongs with
    // (the Quauholōlli models' Atlatl after the Mācuahuitl models'), without changing saved indexes.
    const opts = (u.opts || []).map((o, oi) => [o, oi]).sort((a, b) => (a[0].pos ?? a[1]) - (b[0].pos ?? b[1])).map(([o, oi]) => {
      if (o.kind === "swap") {
        return `<div class="field"><label class="label" for="sw-${sel.uid}-${oi}">${esc(o.label)}</label>
          <select id="sw-${sel.uid}-${oi}" data-act="swap" data-i="${idx}" data-o="${oi}">${o.choices.map((c, ci) =>
            `<option value="${ci}" ${ci === ((sel.swaps || {})[oi] || 0) ? "selected" : ""}>${esc(c.name)}${c.also ? ` (replaces ${esc(c.also)})` : ""}${c.c ? ` (${signed(c.c)}/model${o.part ? " in these ranks" : ""})` : ""}</option>`).join("")}</select></div>`;
      }
      if (o.kind === "count") {
        const n = NHB.models(u, sel), k = Math.min(n, (sel.counts || {})[oi] || 0), cap = o.with ? NHB.carriersOf(u, sel, o.with) : n;
        return `<div class="field"><span class="label">${esc(o.label)} · ${signed(o.c)} each</span>
          <div class="stepper"><button data-act="cdec" data-i="${idx}" data-o="${oi}" aria-label="Fewer">−</button><span class="num">${k} / ${cap}</span><button data-act="cinc" data-i="${idx}" data-o="${oi}" aria-label="More">+</button></div></div>`;
      }
      const off = lo.disabled[oi];
      const on = !off && (sel.adds || {})[oi];
      return `<label class="check ${off ? "off" : ""}"><input type="checkbox" id="ad-${sel.uid}-${oi}" data-act="add" data-i="${idx}" data-o="${oi}" ${on ? "checked" : ""} ${off ? "disabled" : ""}>
        ${esc(o.label)} <span class="num">${signed(o.c)}/model</span>${off ? ` <span class="label">${o.ifWeapon ? `only with ${esc(o.ifWeapon)}` : `not with ${esc(o.unlessWeapon)}`}</span>` : ""}</label>`;
    }).join("");
    // Mḥšbm (Hannibal's Forces): the Commander may take the Mercenary rule away from one unit of the army list.
    const pm = !sel.src && army().paymasters;
    const loyal = pm && (u.rules || []).includes("Mercenary")
      ? `<label class="check"><input type="checkbox" id="loyal-${sel.uid}" data-act="loyal" data-i="${idx}" ${sel.loyal ? "checked" : ""}>
        Loses the Mercenary rule <span class="label">${esc(pm.name)}: uses your ${esc(pm.drop)}</span></label>` : "";
    const chars = (u.chars || []).map((g, gi) => {
      const cur = (sel.chars || {})[gi] || "";
      const label = (g.req ? "Must take" : "Character") + (g.note ? ` · ${g.note}` : "");
      return `<div class="field"><label class="label" for="ch-${sel.uid}-${gi}">${esc(label)}</label>
        <select id="ch-${sel.uid}-${gi}" data-act="char" data-i="${idx}" data-g="${gi}">
          <option value="">${g.req ? "Choose one…" : "None"}</option>
          ${g.one.map(o => `<option value="${esc(o[0])}" ${o[0] === cur ? "selected" : ""}>${esc(o[0])} (+${o[1]})</option>`).join("")}
        </select>
        <ul class="charlist">${g.one.map(o => {
          const mor = NHB.charMorale(o[0], u.training, o[2]);
          const short = o[2] ? o[2].map(([n]) => `${n}: ${R.charShort[n] || ""}`).join(" ") : (R.charShort[o[0]] || "");
          return `<li class="${o[0] === cur ? "on" : ""}"><b>${esc(o[0])}</b> <span class="num">${o[1]} pts · +${mor} morale</span><br>${esc(short)}</li>`;
        }).join("")}</ul></div>`;
    }).join("");
    const a = x.armor;
    const chips = [
      `Armor ${a.value} (${a.save})`,
      `Health ${x.health.hp}`,
      usText(x, true),
      `Move ${x.move}`,
      `Morale +${x.morale.total}`
    ].map(c => `<span class="chip">${c}</span>`).join("") + x.warn.map(w => `<span class="chip warn">${esc(w)}</span>`).join("");
    const isOpen = openCards.has(sel.uid);
    const head = `<div class="card-head">
        <button class="expander" data-act="expand" data-uid="${sel.uid}" aria-expanded="${isOpen}" aria-label="${isOpen ? "Collapse" : "Expand"} ${esc(u.name)}">${isOpen ? "−" : "+"}</button>
        <div class="card-title"><h3>${esc(u.name)}</h3>${unitSub(u) ? `<div class="usay">${unitSub(u)}</div>` : ""}<div class="type">${x.rules.includes("Mercenary") ? "Mercenary · " : ""}${esc(u.type)} · ${esc(sizeText(x))} · ${u.engine ? `${u.engine} + ${u.points}/Engineer` : `${u.points}/model`}</div></div>
        <div class="card-pts">${x.pts} pts</div></div>`;
    if (!isOpen) {
      return `<article class="card ${x.warn.length ? "bad" : ""}">${head}<div class="chips">${chips}</div></article>`;
    }
    return `<article class="card open ${x.warn.length ? "bad" : ""}">${head}
      <div class="opts">${comp}${opts}${loyal}${chars}</div>
      <div class="profile">${profileHtml(x, true)}</div>
      <div class="chips">${chips}</div>
      <div class="card-foot"><button class="btn" data-act="dup" data-i="${idx}">Duplicate</button><button class="btn danger" data-act="remove" data-i="${idx}">Remove</button></div>
    </article>`;
  }

  function renderBuild(sum) {
    const ex = state.example ? `<div class="example"><span>This is an example list so you can see how it works.</span><button class="btn" data-act="new">Start a new list</button></div>` : "";
    const warn = sum.armyWarn.length ? `<div class="warnbox">${sum.armyWarn.map(esc).join("<br>")}</div>` : "";
    const anyOpen = sum.units.some(x => openCards.has(x.sel.uid));
    const bar = sum.units.length ? `<div class="units-bar"><span class="label">${sum.units.length} unit${sum.units.length > 1 ? "s" : ""}</span><button class="btn ghost" data-act="${anyOpen ? "collapse-all" : "expand-all"}">${anyOpen ? "Collapse all" : "Expand all"}</button></div>` : "";
    const cards = sum.units.length ? bar + `<div class="units">${sum.units.map(unitCard).join("")}</div>`
      : `<div class="empty">No units yet. Add one from the ${esc(army().name)} list.</div>`;
    const roster = army().units.map(u => {
      const tbd = u.points == null;
      const size = u.range ? `${u.range[0]}–${u.range[1]}${/Warmachine/.test(u.type) ? " Engineers" : ""}` : u.comps.map(c => c[0] * c[1]).join(" or ");
      return `<button class="pick" data-act="addunit" data-u="${u.id}" ${tbd ? "disabled" : ""}>
        <span><span class="nm">${esc(u.name)}</span><br>${u.desc ? `<span class="usay">${esc(u.desc)}</span><br>` : ""}<span class="sub">${esc(u.type)} · ${size}</span></span>
        ${tbd ? `<span class="tbd">TBD</span>` : u.engine ? `<span class="num eng">${u.engine}<br><span class="per">+${u.points}/Engineer</span></span>` : `<span class="num">${u.points}</span>`}</button>`;
    }).join("");
    const slots = mercSlots(), taken = mercIds(), mercN = taken.length, mercOk = slots.length;
    const allowedAny = id => slots.some(sl => !sl.units || sl.units.includes(id));
    const mercRoster = mercOk ? `<h2>Supplemental Mercenaries <span class="label">${mercN} / ${mercOk} taken</span></h2><div class="roster-list">${MERCS.units.filter(u => allowedAny(u.id)).map(u => {
      const size = u.range ? `${u.range[0]}–${u.range[1]}` : u.comps.map(c => c[0] * c[1]).join(" or ");
      const full = !NHB.mercFit(slots, taken.concat(u.id)).ok;
      return `<button class="pick" data-act="addunit" data-src="mercs" data-u="${u.id}" ${full ? "disabled" : ""}>
        <span><span class="nm">${esc(u.name)}</span><br>${u.desc ? `<span class="usay">${esc(u.desc)}</span><br>` : ""}<span class="sub">${esc(u.type)} · ${size}</span></span>
        <span class="num">${u.points}</span></button>`;
    }).join("")}</div>` : "";
    const names = deckNames();
    const cmd = `<section class="cmd cmd-summary"><h2>Command deck <span class="label">${deck().length} / ${DECK_SIZE} cards</span></h2>
      <p>${names.length ? names.map(esc).join(", ") : `<span class="sub">No cards picked yet.</span>`}</p>
      <button class="btn" data-act="gocmd">${names.length ? "Edit Command deck" : "Choose Command cards"}</button></section>`;
    // Wide screens show the roster beside the units in its own scrolling panel, so keep its place across renders.
    const old = $("#roster"), at = old ? old.scrollTop : 0;
    $("#view").innerHTML = `<div class="build"><div class="build-main">${ex}${warn}${cards}${cmd}</div><section class="roster" id="roster"><h2>Add a unit</h2><div class="roster-list">${roster}</div>${mercRoster}</section></div>`;
    $("#roster").scrollTop = at;
  }

  // ---------- Commands ----------
  function cmdCard(c) {
    const inDeck = deck();
    const n = copiesOf(c.id), lim = limitOf(c), on = n > 0, full = inDeck.length >= DECK_SIZE, open = openCmds.has(c.id);
    const limText = lim > 1 ? `Up to ${lim} per deck` : "1 per deck";
    const pick = lim > 1
      ? `<div class="stepper"><button data-act="cmddec" data-id="${esc(c.id)}" ${n ? "" : "disabled"} aria-label="Remove a copy">−</button><span class="num">${n}</span><button data-act="cmdinc" data-id="${esc(c.id)}" ${n >= lim || full ? "disabled" : ""} aria-label="Add a copy">+</button></div>`
      : `<input type="checkbox" id="cmd-${esc(c.id)}" data-act="cmd" data-id="${esc(c.id)}" ${on ? "checked" : ""} ${!on && full ? "disabled" : ""} aria-label="Add ${esc(c.name)} to deck">`;
    // Tapping a single-copy card's name ticks its box, which is small for a finger.
    const nameTag = lim > 1 ? "span" : `label for="cmd-${esc(c.id)}"`;
    const details = open ? `<div class="cmd-details">${c.flavor ? `<i class="flavor">${esc(c.flavor)}</i><br>` : ""}${kw(c.text)}${c.note ? `<br><span class="sub">${esc(c.note)}</span>` : ""}</div>` : "";
    return `<div class="cmdcard ${on ? "on" : ""}${open ? " open" : ""}">${pick}<div class="cmd-main"><div class="cmd-head"><${nameTag} class="cmd-name"><b>${esc(c.name)}</b><br><span class="sub">${esc(c.short || "")} · ${limText}</span></${lim > 1 ? "span" : "label"}><button class="cmd-more" data-act="cmdmore" data-id="${esc(c.id)}" aria-expanded="${open}" aria-label="${open ? "Hide" : "Show"} rules for ${esc(c.name)}">${open ? "−" : "+"}</button></div>${details}</div></div>`;
  }
  function renderCmd() {
    const faction = cardsFor().filter(c => c.armies), generic = cardsFor().filter(c => !c.armies);
    if (cmdTab === "faction" && !faction.length) cmdTab = "generic";
    const list = cmdTab === "faction" ? faction : generic;
    const names = deckNames();
    const countIn = arr => deck().filter(c => arr.includes(c)).length;
    $("#view").innerHTML = `<section class="cmd">
      <h2>Command deck <span class="label">${deck().length} / ${DECK_SIZE} cards</span></h2>
      <p class="cmd-picked">${names.length ? names.map(esc).join(", ") : `<span class="sub">Pick up to ${DECK_SIZE} cards. Your opponent sees your whole deck; before deployment you secretly choose 3 as your hand.</span>`}</p>
      <div class="subtabs" role="tablist">
        ${faction.length ? `<button role="tab" data-act="cmdtab" data-t="faction" aria-selected="${cmdTab === "faction"}">${esc(army().name)} <span class="sub">${countIn(faction)}</span></button>` : ""}
        <button role="tab" data-act="cmdtab" data-t="generic" aria-selected="${cmdTab === "generic"}">Generic <span class="sub">${countIn(generic)}</span></button>
      </div>
      <div class="cmd-list">${list.map(cmdCard).join("")}</div></section>`;
  }

  // ---------- Sheet ----------
  function rulesUsed(sum) {
    const model = new Set(), weapon = new Set(), chars = new Set(), types = new Set();
    sum.units.forEach(x => {
      x.rules.forEach(r => { if (/^Terrify/.test(r)) model.add("Terrify X"); else if (/^Surefooted \(/.test(r)) model.add("Surefooted (X)"); else if (/^Unwieldy \(/.test(r)) weapon.add("Unwieldy (X)"); else if (R.model[r]) model.add(r); });
      x.lo.weapons.concat(x.lo.gear).forEach(w => {
        const st = x.u.weapons[w]; if (!st) return;
        R.weaponPatterns.forEach(([re, name]) => { if (re.test(st[3])) weapon.add(name); });
      });
      [x.lo.body, x.lo.shield, x.lo.barding, x.u.mixed && x.u.mixed.front.shield].forEach(n => {
        const d = n && (x.u.armors || {})[n]; if (d && d.grants) d.grants.forEach(g => weapon.add(g));
      });
      x.chars.forEach(c => chars.add(c.name));
      const t = x.u.type;
      if (x.u.range) types.add("Open Order"); else types.add("Closed Order");
      if (/^Light (Warrior|Cavalry)/.test(t)) { types.add("Open Order"); types.add("Light Warriors / Light Cavalry"); }
      if (/Warmachine/.test(t)) types.add("Warmachines");
      if (/Cavalry/.test(t)) types.add("Cavalry");
      if (t === "Chariot") types.add("Chariots");
      if (t === "Elephant") types.add("Elephants");
    });
    return { model: [...model].sort(), weapon: [...weapon].sort(), chars: [...chars].sort(), types: [...types] };
  }


  // ---------- Keyword tooltips ----------
  // Wraps rule keywords (Cleaving Blade (3), Phalanx, Terrify All...) in buttons that show the rule on hover or tap.
  const KW = (() => {
    const all = Object.assign({}, R.model, R.weapon);
    const reEsc = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const list = Object.keys(all).map(name => {
      let src;
      if (name === "Surefooted (X)") src = "Surefooted \\((?:Stony Plain|Marsh|Sand)(?:, (?:Stony Plain|Marsh|Sand))*\\)";
      else if (/ \(X\)$/.test(name)) src = reEsc(name.slice(0, -4)) + " \\((\\d+)\\)";
      else if (/ X$/.test(name)) src = reEsc(name.slice(0, -2)) + " ([A-Z][\\w-]*)";
      else src = reEsc(name);
      return { name, src, re: new RegExp("^(?:" + src + ")$") };
    }).sort((a, b) => b.src.length - a.src.length);
    const big = new RegExp("(?<![\\w-])(?:" + list.map(k => k.src).join("|") + ")(?![\\w-])", "g");
    return { all, list, big };
  })();
  function kw(text) {
    const s = String(text || ""); let out = "", last = 0;
    s.replace(KW.big, (m, ...rest) => {
      const at = rest[rest.length - 2];
      const k = KW.list.find(k => k.re.test(m)); if (!k) return m;
      const x = (m.match(k.re) || [])[1] || "";
      out += esc(s.slice(last, at)) + `<button type="button" class="kw" data-kw="${esc(k.name)}" data-x="${esc(x)}">${esc(m)}</button>`;
      last = at + m.length; return m;
    });
    return out + esc(s.slice(last));
  }
  const tip = document.createElement("div");
  tip.id = "kwtip"; tip.setAttribute("role", "tooltip"); tip.hidden = true; document.body.appendChild(tip);
  let tipFor = null;
  function showTip(b) {
    const name = b.dataset.kw, x = b.dataset.x;
    let txt = KW.all[name] || ""; if (x) txt = txt.replace(/\bX\b/g, x).replace(/type “X”/g, `type “${x}”`);
    tip.innerHTML = `<b>${esc(x ? name.replace(/\(?X\)?$/, m => m.replace("X", x)) : name)}</b>${esc(txt)}`;
    tip.hidden = false; tipFor = b; tip.scrollTop = 0;
    const r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight;
    const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--z")) || 1;
    const fits = h => r.bottom + 6 + h <= vh - 8 || r.top - 6 - h >= 8;
    let w = Math.min(320 * z, vw - 24);
    tip.style.width = w + "px";
    if (!fits(tip.offsetHeight)) { w = Math.min(560 * z, vw - 24); tip.style.width = w + "px"; } // long rule: wider box
    tip.style.left = Math.max(12, Math.min(r.left, vw - w - 12)) + "px";
    // Below the word, else above it, else as low as it fits (CSS caps the height and a long rule scrolls).
    const h = tip.offsetHeight, below = r.bottom + 6;
    tip.style.top = (below + h <= vh - 8 ? below : r.top - h - 6 >= 8 ? r.top - h - 6 : Math.max(8, vh - h - 8)) + "px";
  }
  function hideTip() { tip.hidden = true; tipFor = null; }
  document.addEventListener("mouseover", e => { const b = e.target.closest && e.target.closest(".kw"); if (b && matchMedia("(hover: hover)").matches) showTip(b); });
  document.addEventListener("mouseout", e => { const b = e.target.closest && e.target.closest(".kw"); if (b && tipFor === b && !b.contains(e.relatedTarget) && matchMedia("(hover: hover)").matches) hideTip(); });
  document.addEventListener("click", e => {
    const b = e.target.closest(".kw");
    if (b) { e.stopPropagation(); tipFor === b && !matchMedia("(hover: hover)").matches ? hideTip() : showTip(b); return; }
    hideTip();
  }, true);
  // iPhones send no click for a tap on plain text, so close on the press itself.
  document.addEventListener("pointerdown", e => { if (tipFor && !e.target.closest(".kw, #kwtip")) hideTip(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hideTip(); });
  addEventListener("scroll", hideTip, { passive: true });
  document.addEventListener("focusin", e => { if (e.target.classList && e.target.classList.contains("kw") && e.target.matches(":focus-visible")) showTip(e.target); });
  document.addEventListener("focusout", e => { if (e.target === tipFor) hideTip(); });

  // Plain-English description shown under native weapon and armor names.
  const LABELS = (window.NHB_DATA && window.NHB_DATA.labels) || {};
  // Pronunciation respellings for native unit, weapon and armor names ("X Retinue" uses X's).
  const SAY = (window.NHB_DATA && window.NHB_DATA.say) || {};
  const sayOf = n => SAY[n] || SAY[n.replace(/ Retinue$/, "")] || "";
  const pron = n => sayOf(n) ? `<span class="say">${esc(sayOf(n))}</span>` : "";
  const desc = n => (sayOf(n) || LABELS[n]) ? `<span class="wdesc">${[pron(n), LABELS[n] ? esc(LABELS[n]) : ""].filter(Boolean).join(" · ")}</span>` : "";
  // Under a unit's name: pronunciation · description.
  const unitSub = u => (sayOf(u.name) || u.desc) ? [pron(u.name), u.desc ? esc(u.desc) : ""].filter(Boolean).join(" · ") : "";

  function weaponRows(x, showAll) {
    const carried = x.lo.weapons.concat(x.lo.gear);
    const names = showAll ? carried.concat(Object.keys(x.u.weapons).filter(w => !carried.includes(w))) : carried;
    return names.map(w => {
      const st = x.u.weapons[w]; if (!st) return "";
      const off = !carried.includes(w);
      const tag = off ? ` <span class="label">option</span>` : x.lo.gear.includes(w) ? ` <span class="label">gear</span>` : "";
      return `<tr class="${off ? "alt" : ""}"><td>${esc(w)}${tag}${desc(w)}</td><td class="n">${esc(st[0])}</td><td class="n">${esc(st[1])}</td><td class="n">${esc(st[2])}</td><td>${kw(clean(st[3]))}</td></tr>`;
    }).join("");
  }

  function armorTable(x) {
    const pieces = [];
    const add = (name, who) => { if (!name || pieces.some(p => p.name === name)) return; pieces.push(Object.assign({ who }, NHB.armorDef(x.u, name))); };
    if (x.u.mixed) { add(x.lo.body, "All ranks"); add(x.u.mixed.front.shield, x.u.mixed.front.label); add(x.u.mixed.rest.shield, x.u.mixed.rest.label); }
    else { const who = x.u.type === "Chariot" ? "Crew" : ""; add(x.lo.body, who); add(x.lo.shield, who); }
    add(x.lo.barding, "Horse");
    if (!pieces.length) return "";
    const rows = pieces.map(p => {
      const extra = (p.grants || []).map(g => R.weapon[g] ? `${g}: ${R.weapon[g]}` : g).join(" ");
      const text = [clean(p.text), extra].filter(Boolean).join(". ");
      return `<tr><td>${esc(p.name)}${p.who ? ` <span class="label">${esc(p.who)}</span>` : ""}${desc(p.name)}</td><td class="n">+${p.v || 0}</td><td class="n">${p.move ? p.move : "0"}</td><td>${text ? kw(text) : "None"}</td></tr>`;
    }).join("");
    return `<div class="tablewrap"><table class="wpn armor"><thead><tr><th>Armor</th><th>Value</th><th>Move</th><th>Ability</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  // Stat block shared by the builder cards (with option weapons shown) and the list sheet.
  function profileHtml(x, showAll) {
    const a = x.armor, h = x.health;
    const charTxt = x.chars.map(c => c.name + (c.note ? ` (${c.note})` : "")).join(", ");
    // On the printed list, the Hold and Run/Flee armor changes are left out here: the armor table already gives them.
    const aLines = showAll ? armorLines(a) : armorLines(a, true);
    const custom = (toggles.unit || showAll) && x.u.custom ? Object.entries(x.u.custom).map(([k, v]) => `<div><b>${esc(k)}:</b> ${kw(v)}</div>`).join("") : "";
    return `<div class="statline">
          <div class="stat"><div class="k">Move</div><div class="v">${x.move}</div></div>
          <div class="stat"><div class="k">Training</div><div class="v">${x.u.training}</div></div>
          <div class="stat"><div class="k">Armor</div><div class="v">${a.value} · ${a.save}</div></div>
          <div class="stat"><div class="k">Health</div><div class="v">${h.hp}</div></div>
          <div class="stat"><div class="k">${split(x) ? "Unit Str. C / O" : "Unit Str."}</div><div class="v">${split(x) ? `${x.us} / ${x.usOpen}` : x.us}</div></div>
        </div>
        <div class="tablewrap"><table class="wpn"><thead><tr><th>Weapon</th><th>Len/Rng</th><th>Acc</th><th>Str</th><th>Ability</th></tr></thead><tbody>${weaponRows(x, showAll)}</tbody></table></div>
        ${armorTable(x)}
        <div class="health"><b>Health breaks</b>
          <span>Weakened ≤${h.weakened}</span><span>Half ≤${h.half} (remove ${h.removeAtHalf})</span><span>Mass Casualties ≤${h.mass}</span><span>Eradicated 0</span></div>
        ${showAll ? "" : tracker(h)}
        <div class="lines">
          ${aLines.map(l => `<div><b>Armor:</b> ${esc(l)}</div>`).join("")}
          ${!showAll && charTxt ? `<div><b>Characters:</b> ${esc(charTxt)}</div>` : ""}
          ${x.rules.length || showAll ? `<div><b>Special rules:</b> ${x.rules.length ? kw(x.rules.join(", ")) : "None"}</div>` : ""}
          <div><b>Army Morale:</b> ${x.morale.bonus ? `${x.morale.base} + ${x.morale.bonus} characters = ${x.morale.total}` : x.morale.total}</div>
          ${custom}
        </div>`;
  }

  // Damage tracker for the printed list: one box per point of Health, ticked as the unit takes damage.
  // A box is marked where ticking it brings the unit to a Health breakpoint (W = Weakened, H = Half, M = Mass Casualties, X = Eradicated).
  function tracker(h) {
    const marks = {};
    const at = (k, m) => { if (k >= 1 && k <= h.hp) marks[k] = marks[k] ? marks[k] + "/" + m : m; };
    at(h.hp - h.weakened, "W"); at(h.hp - h.half, "H"); at(h.hp - h.mass, "M"); at(h.hp, "X");
    let boxes = "";
    for (let k = 1; k <= h.hp; k++) boxes += `<span class="tb${marks[k] ? " mk" : ""}">${marks[k] ? `<i>${marks[k]}</i>` : ""}</span>`;
    return `<div class="tracker"><b>Damage</b><span class="tboxes">${boxes}</span></div>`;
  }

  function armorLines(a, skipTokens) {
    const out = [];
    if (a.melee !== a.value) out.push(`In melee: ${a.melee} (${NHB.saveFor(a.melee)})`);
    if (a.shoot != null && a.shoot !== a.value) out.push(`Against shooting: ${a.shoot} (${NHB.saveFor(a.shoot)})`);
    if (!skipTokens) {
      if (a.hold) out.push(`With Hold token: +${a.hold}`);
      if (a.holdShoot) out.push(`With Hold token, against shooting: +${a.holdShoot}`);
      if (a.runflee) out.push(`With Run/Flee token: ${a.runflee}`);
    }
    if (a.mixedNote) out.push(a.mixedNote);
    (a.notes || []).forEach(n => out.push(n));
    return out;
  }

  function loadoutText(x) {
    const bits = [];
    if (x.u.mixed) {
      // Weapons per part after any swap aimed at one part (lo.kit), e.g. the Nga Tsut's Paj in ranks 1 and 3.
      const lk = x.lo.kit || {};
      const kit = (m, part) => [...(lk[part] || m.w), m.shield].filter(Boolean).join(", ") || "none";
      bits.push(`${x.u.mixed.front.label}: ${kit(x.u.mixed.front, "front")}`);
      bits.push(`${x.u.mixed.rest.label}: ${kit(x.u.mixed.rest, "rest")}`);
      if (x.lo.body) bits.push(`All: ${x.lo.body}`);
      return bits.join(" · ");
    }
    const eq = x.lo.weapons.filter(w => w !== "Horses" && w !== "Elephant");
    if (eq.length) bits.push(eq.join(", "));
    if (x.lo.body) bits.push(x.lo.body);
    if (x.lo.shield) bits.push(x.lo.shield);
    if (x.lo.barding) bits.push(x.lo.barding);
    if (x.lo.crewPlus) bits.push(x.u.type === "Elephant" ? `+${x.lo.crewPlus} crewman per Elephant` : x.u.type === "Chariot" ? `+${x.lo.crewPlus} crewman per Chariot` : `+${x.lo.crewPlus} rider per Camel`);
    (x.lo.mixed || []).forEach(m => bits.push(`${m.n} × ${m.label.replace(/ \(replaces[^)]*\)/, "")}`));
    return bits.join(" · ") || "No equipment";
  }

  const split = x => x.usOpen != null && x.usOpen !== x.us;
  function usText(x) { return split(x) ? `US ${x.us} closed / ${x.usOpen} open` : `US ${x.us}`; }

  function sizeText(x) {
    const n = NHB.models(x.u, x.sel);
    const rf = NHB.ranksFiles(x.u, x.sel);
    const noun = x.u.type === "Chariot" ? "Chariots" : x.u.type === "Elephant" ? "Elephants" : /Cavalry/.test(x.u.type) ? "Cavalry" : /Warmachine/.test(x.u.type) ? "Engineers" : "Warriors";
    if (/Warmachine/.test(x.u.type)) return `1 war engine and ${n} ${noun}`;
    return rf ? `${rf.ranks} × ${rf.files} ${noun} (${n})` : `${n} ${noun}`;
  }

  function mcard(c) {
    const side = c.armies ? (c.armies.includes(army().id) ? army().name : "Faction") : "Generic";
    const lim = limitOf(c) > 1 ? `Up to ${limitOf(c)} per deck` : "1 per deck";
    return `<div class="mcard"><div class="mc-frame">
      <div class="mc-name">${esc(c.name)}</div>
      <div class="mc-tag">${esc(side)} · ${lim}</div>
      <div class="mc-body"><div class="mc-fit"><p>${esc(c.text)}</p>${c.note ? `<p class="mc-note">${esc(c.note)}</p>` : ""}</div></div>
      ${c.flavor ? `<div class="mc-flavor">${esc(c.flavor)}</div>` : ""}
      <div class="mc-foot">Syrrhēxis: Ancient Battles</div>
    </div></div>`;
  }
  // Shrinks a card's rules text until it fits the card (long cards get smaller type, never cut off).
  function fitCards() {
    document.querySelectorAll(".mcard .mc-body").forEach(box => {
      const t = box.firstElementChild; let pt = 8.5;
      t.style.fontSize = pt + "pt";
      while (t.scrollHeight > box.clientHeight + 0.5 && pt > 5) { pt -= 0.25; t.style.fontSize = pt + "pt"; }
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitCards());
  window.addEventListener("beforeprint", fitCards);

  function renderSheet(sum) {
    const used = rulesUsed(sum);
    const m = sum.morale;
    const t = (k, label, sub) => `<label class="check"><input type="checkbox" id="tg-${k}" data-act="toggle" data-k="${k}" ${toggles[k] ? "checked" : ""}> ${label}${sub ? ` <span class="label">${sub}</span>` : ""}</label>`;
    const units = sum.units.map(x => `<section class="su">
        <div class="su-head"><h3>${esc(x.u.name)}</h3><span class="num">${x.pts} pts</span></div>
        <div class="su-sub">${esc(x.u.type)} · ${esc(sizeText(x))} · ${esc(loadoutText(x))}</div>
        ${profileHtml(x, false)}
      </section>`).join("");
    const dl = (keys, src) => `<dl>${keys.map(k => `<div><dt>${esc(k)}</dt><dd>${esc(src[k] || "")}</dd></div>`).join("")}</dl>`;
    let app = "";
    if (toggles.army && (used.model.length || used.weapon.length)) app += `<div class="appendix"><h3>Special Rules</h3>${dl(used.model, R.model)}${used.weapon.length ? `<h3 style="margin-top:12px">Weapon Rules</h3>${dl(used.weapon, R.weapon)}` : ""}</div>`;
    if (toggles.chars && used.chars.length) app += `<div class="appendix"><h3>Character Abilities</h3>${dl(used.chars, R.chars)}</div>`;
    if (toggles.types && used.types.length) app += `<div class="appendix"><h3>Unit Type Rules</h3>${dl(used.types, R.types)}</div>`;
    // Command cards as cut-out cards (63 × 88 mm, Magic card size, so they fit standard sleeves). One per copy in the deck.
    if (showCmds() && deck().length) app += `<section class="mcards-print"><h3>Command Cards <span class="label">cut along the gray lines · 63 × 88 mm, fits standard card sleeves</span></h3><div class="mcards">${deck().map(mcard).join("")}</div></section>`;

    $("#view").innerHTML = `
      <div class="toggles">
        ${t("unit", "Unit-specific rules", "default")}
        ${t("army", "Special rules from the rulebook")}
        ${t("chars", "Character abilities")}
        ${t("types", "Unit type rules")}
        <label class="check"><input type="checkbox" id="tg-cmds" data-act="toggle" data-k="cmds" ${showCmds() ? "checked" : ""}> Command cards <span class="label">to cut out</span></label>
        <label class="check"><input type="checkbox" id="tg-qref" data-act="toggle" data-k="qref" ${showQref() ? "checked" : ""}> Quick reference <span class="label">2 pages</span></label>
      </div>
      ${sum.armyWarn.length ? `<div class="warnbox">${sum.armyWarn.map(esc).join("<br>")}</div>` : ""}
      <article class="sheet" id="sheet">
        <div class="sheet-head"><div class="game">Syrrhēxis: Ancient Battles</div><h2>${esc(state.name || army().name + " list")}</h2>
          <div class="meta"><span>${esc(army().name)}</span><span>${state.size === 2000 ? "2000 pts · 1v1" : "1250 pts · 2v2"}</span><span class="num">${sum.pts} / ${sum.limit} pts</span><span>Bid ${sum.bid}</span></div></div>
        <div class="label" style="margin-bottom:4px">Army Morale</div>
        <div class="morale-row">
          <div><div class="v">${m.total}</div><div class="k">Starting</div></div>
          <div><div class="v">≤${m.unease}</div><div class="k">Unease (75%)</div></div>
          <div><div class="v">≤${m.panic}</div><div class="k">Panic (50%)</div></div>
          <div><div class="v">≤${m.massPanic}</div><div class="k">Mass Panic (25%)</div></div>
          <div><div class="v">≤0</div><div class="k">Complete Rout</div></div>
        </div>
        ${deck().length ? `<div class="cmdline"><b>Command deck (${deck().length}/${DECK_SIZE}):</b> ${deckNames().map(esc).join(", ")}</div>` : ""}
        ${units || `<div class="empty">Add units on the Build tab to see your list here.</div>`}
        ${app}
        <div class="foot">List builder v${esc(DATA.meta.version)} · profiles synced from your army decks on ${esc(DATA.meta.synced)}.</div>
      </article>
      ${window.NHB_QUICKREF ? `<div class="qref${showQref() ? "" : " qr-off"}" id="qref">${window.NHB_QUICKREF.html}</div>` : ""}
      <div class="actions">${window.NHB_CAN_PRINT ? `<button class="btn primary" data-act="print">Print or save as PDF</button>${window.NHB_QUICKREF ? `<button class="btn" data-act="print-qref">Print quick reference only</button>` : ""}` : ""}<button class="btn${window.NHB_CAN_PRINT ? "" : " primary"}" data-act="copy">Copy list as text</button><span class="toast" id="copied"></span></div>
      <div id="copyfall"></div>`;
  }

  function listText(sum) {
    const L = [];
    const m = sum.morale;
    L.push(`Syrrhēxis: Ancient Battles (list builder v${DATA.meta.version})`);
    L.push(`${state.name || army().name + " list"} — ${army().name}, ${sum.pts}/${sum.limit} pts (bid ${sum.bid})`);
    L.push(`Army Morale ${m.total} | Unease ≤${m.unease} | Panic ≤${m.panic} | Mass Panic ≤${m.massPanic} | Rout ≤0`);
    if (deck().length) L.push(`Command deck (${deck().length}/${DECK_SIZE}): ${deckNames().join(", ")}`);
    sum.units.forEach(x => {
      const a = x.armor, h = x.health;
      L.push("");
      L.push(`${x.u.name} — ${x.pts} pts — ${sizeText(x)}`);
      L.push(`  ${loadoutText(x)}`);
      L.push(`  Move ${x.move} | Training ${x.u.training} | Armor ${a.value} (${a.save}) | Health ${h.hp} | ${usText(x, true)}`);
      armorLines(a).forEach(l => L.push(`  Armor: ${l}`));
      x.lo.weapons.concat(x.lo.gear).forEach(w => { const st = x.u.weapons[w]; if (st) L.push(`  ${w}${LABELS[w] ? " (" + LABELS[w] + ")" : ""}: ${st[0]} / Acc ${st[1]} / Str ${st[2]}${clean(st[3]) ? " — " + clean(st[3]) : ""}`); });
      L.push(`  Breaks: Weakened ≤${h.weakened}, Half ≤${h.half} (remove ${h.removeAtHalf}), Mass Casualties ≤${h.mass}`);
      if (x.chars.length) L.push(`  Characters: ${x.chars.map(c => c.name).join(", ")}`);
      if (x.rules.length) L.push(`  Rules: ${x.rules.join(", ")}`);
      if (toggles.unit && x.u.custom) Object.entries(x.u.custom).forEach(([k, v]) => L.push(`  ${k}: ${v}`));
    });
    const used = rulesUsed(sum);
    const sec = (title, keys, src) => { if (!keys.length) return; L.push("", title.toUpperCase()); keys.forEach(k => L.push(`${k}: ${src[k]}`)); };
    if (toggles.army) { sec("Special Rules", used.model, R.model); sec("Weapon Rules", used.weapon, R.weapon); }
    if (toggles.chars) sec("Character Abilities", used.chars, R.chars);
    if (toggles.types) sec("Unit Type Rules", used.types, R.types);
    if (showCmds() && deck().length) { L.push("", "COMMAND CARDS"); deckUnique().forEach(c => L.push(`${c.name}${copiesOf(c.id) > 1 ? ` ×${copiesOf(c.id)}` : ""}: ${c.text}${c.note ? ` (${c.note})` : ""}`)); }
    return L.join("\n");
  }

  // ---------- Render ----------
  // Scrolls so el starts just under the sticky points bar and tabs.
  function goTo(el) {
    if (!el) return;
    const bars = $("#tally").getBoundingClientRect().height + $("#tabbar").getBoundingClientRect().height;
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - bars - 8);
  }
  // After a tab change further down the page, start the new tab at its top. Near the page top, stay put.
  function tabTop() { if ($("#view").getBoundingClientRect().top < $("#tabbar").getBoundingClientRect().bottom) goTo($("#view")); }
  // The tabs stick right under the points bar, whose height changes with the screen and text.
  const fitBars = () => document.documentElement.style.setProperty("--tally-h", $("#tally").offsetHeight + "px");
  if (window.ResizeObserver) new ResizeObserver(fitBars).observe($("#tally"));

  function render() {
    document.body.dataset.tab = tab;
    const sum = summarizeState();
    renderTally(sum);
    renderSetup();
    $("#tab-build").setAttribute("aria-selected", tab === "build");
    $("#tab-sheet").setAttribute("aria-selected", tab === "sheet");
    $("#tab-cmd").setAttribute("aria-selected", tab === "cmd");
    if (tab === "build") renderBuild(sum); else if (tab === "cmd") renderCmd(); else { renderSheet(sum); fitCards(); }
    render.sum = sum;
  }

  function edit(fn) { fn(); state.example = false; save(); render(); }

  // ---------- Events ----------
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-act], [data-size], [role=tab]");
    if (!b) return;
    if (b.id === "tab-build" || b.id === "tab-sheet" || b.id === "tab-cmd") { tab = { "tab-build": "build", "tab-sheet": "sheet", "tab-cmd": "cmd" }[b.id]; render(); tabTop(); return; }
    if (b.dataset.size) { const s = +b.dataset.size; if (s !== state.size) { state.size = s; save(); render(); } return; }
    const act = b.dataset.act, i = +b.dataset.i;
    const sel = state.units[i];
    toast = "";
    switch (act) {
      case "addunit": {
        const src = b.dataset.src || undefined, u = unitDef(b.dataset.u, src);
        edit(() => { const id = newUid(); openCards.add(id); const s = { uid: id, unitId: u.id, comp: 0, count: u.range ? u.range[0] : undefined, swaps: {}, adds: {}, chars: {} }; if (src) s.src = src; state.units.push(s); });
        goTo([...document.querySelectorAll(".units > .card")].pop());
        break;
      }
      case "gocmd": tab = "cmd"; render(); goTo($("#view")); break;
      case "goadd": goTo($("#roster")); break;
      case "cmdtab": cmdTab = b.dataset.t; render(); break;
      case "cmdmore": { const id = b.dataset.id; openCmds.has(id) ? openCmds.delete(id) : openCmds.add(id); render(); break; }
      case "cmdinc": case "cmddec": {
        const id = b.dataset.id, c = cardsFor().find(x => x.id === id); if (!c) break;
        edit(() => {
          const cur = deck().map(x => x.id);
          if (act === "cmdinc" && copiesOf(id) < limitOf(c) && cur.length < DECK_SIZE) cur.push(id);
          if (act === "cmddec") { const k = cur.lastIndexOf(id); if (k >= 0) cur.splice(k, 1); }
          state.commands = cur;
        });
        break;
      }
      case "expand": { const id = b.dataset.uid; openCards.has(id) ? openCards.delete(id) : openCards.add(id); render(); break; }
      case "expand-all": state.units.forEach(s => openCards.add(s.uid)); render(); break;
      case "collapse-all": openCards.clear(); render(); break;
      case "remove": edit(() => state.units.splice(i, 1)); break;
      case "cinc": case "cdec": {
        const u = unitDef(sel.unitId, sel.src), n = NHB.models(u, sel), o = +b.dataset.o;
        edit(() => {
          sel.counts = sel.counts || {};
          const k = sel.counts[o] || 0, cap = Math.min(n, NHB.countCap(u, sel, o));
          sel.counts[o] = act === "cinc" ? (k < cap ? k + 1 : k) : Math.max(0, k - 1);
        });
        break;
      }
      case "dup": edit(() => { const c = JSON.parse(JSON.stringify(sel)); c.uid = newUid(); openCards.add(c.uid); state.units.splice(i + 1, 0, c); }); break;
      case "inc": case "dec": {
        const u = unitDef(sel.unitId, sel.src);
        edit(() => { sel.count = Math.min(u.range[1], Math.max(u.range[0], (sel.count || u.range[0]) + (act === "inc" ? 1 : -1))); });
        break;
      }
      case "save": {
        const name = ($("#listname").value || "").trim();
        if (!name) { toast = "Type a list name first."; render(); return; }
        state.name = name; state.example = false;
        lists[name] = JSON.parse(JSON.stringify(state));
        store.set("nhb-lists", lists); save();
        toast = `Saved “${name}”.`; render();
        break;
      }
      case "new":
        if (state.units.length && !state.example) { pending = { text: `Start a new list? Unsaved changes to this one are lost.`, yes: "Start new", run: () => { state = fresh(state.armyId, state.size); } }; render(); }
        else { state = fresh(state.armyId === "hittite" ? "hittite" : state.armyId, state.size); save(); render(); }
        break;
      case "delete":
        pending = { text: `Delete “${state.name}” from saved lists?`, yes: "Delete", run: () => { delete lists[state.name]; store.set("nhb-lists", lists); toast = "Deleted."; } };
        render(); break;
      case "confirm-yes": if (pending) { pending.run(); pending = null; save(); render(); } break;
      case "confirm-no": pending = null; render(); break;
      case "export": exportLists([state], `syrrhexis-${fileSafe(state.name || army().name)}.json`); break;
      case "export-all": exportLists(Object.values(lists), `syrrhexis-lists-${new Date().toISOString().slice(0, 10)}.json`); toast = `Saved ${Object.keys(lists).length} lists to a file.`; render(); break;
      case "print": window.print(); break;
      case "print-qref": {
        // Print just the two Quick Reference pages, whether or not they're ticked for the list.
        document.body.classList.add("qr-only");
        const done = () => { document.body.classList.remove("qr-only"); window.removeEventListener("afterprint", done); };
        window.addEventListener("afterprint", done);
        window.print();
        break;
      }
      case "copy": {
        const text = listText(render.sum);
        const done = () => { const el = $("#copied"); if (el) el.textContent = "Copied."; };
        const fallback = () => { $("#copyfall").innerHTML = `<textarea class="copyfall" id="copytext" readonly></textarea>`; const ta = $("#copytext"); ta.value = text; ta.focus(); ta.select(); const el = $("#copied"); if (el) el.textContent = "Select all and copy from the box below."; };
        try { navigator.clipboard.writeText(text).then(done, fallback); } catch (err) { fallback(); }
        break;
      }
    }
  });

  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "army") {
      const target = el.value;
      if (state.units.length && !state.example) {
        pending = { text: `Switching to ${DATA.armies.find(a => a.id === target).name} clears the ${state.units.length} units in this list.`, yes: "Switch army", run: () => { state = fresh(target, state.size); } };
        el.value = state.armyId; render();
      } else { state = fresh(target, state.size); save(); render(); }
      return;
    }
    if (el.id === "import-file") { const f = el.files && el.files[0]; el.value = ""; if (f) importFile(f); return; }
    if (el.id === "saved") {
      const l = lists[el.value]; if (!l) return;
      const { list, notes } = sanitize(l);
      if (!list) { toast = notes.join(" "); render(); return; }
      state = list; save(); tab = "build";
      toast = notes.length ? `Skipped (no longer in the builder): ${notes.join("; ")}.` : "";
      render(); return;
    }
    if (el.id === "listname") { state.name = el.value.trim(); save(); return; }
    const act = el.dataset.act; if (!act) return;
    if (act === "toggle") { toggles[el.dataset.k] = el.checked; store.set("nhb-toggles", toggles); render(); return; }
    if (act === "cmd") {
      const id = el.dataset.id;
      edit(() => {
        state.commands = deck().map(c => c.id).filter(c => c !== id);
        if (el.checked && state.commands.length < DECK_SIZE) state.commands.push(id);
      });
      return;
    }
    const sel = state.units[+el.dataset.i];
    if (act === "comp") edit(() => { sel.comp = +el.value; });
    if (act === "swap") edit(() => { sel.swaps = sel.swaps || {}; sel.swaps[el.dataset.o] = +el.value; });
    if (act === "add") edit(() => { sel.adds = sel.adds || {}; sel.adds[el.dataset.o] = el.checked; });
    if (act === "loyal") edit(() => { sel.loyal = el.checked; });
    if (act === "char") edit(() => { sel.chars = sel.chars || {}; sel.chars[el.dataset.g] = el.value || null; });
  });

  render();
})();

(function () {
  var v = document.getElementById("ver");
  if (v && window.NHB_DATA) {
    v.textContent = "Syrrhēxis List Builder v" + window.NHB_DATA.meta.version + " · data synced " + window.NHB_DATA.meta.synced + " · ";
    var a = document.createElement("a");
    a.href = "rulebook/Syrrhexis_Army_Book.pdf"; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Army Book (PDF)";
    v.appendChild(a);
  }
})();
