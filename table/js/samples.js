// Two example lists in the list builder's format, for trying the table without building armies.
window.SYR_SAMPLES = {
  p1: {
    name: "Example: Hittite 2000", armyId: "hittite", size: 2000,
    commands: ["monument", "field-wall", "spy", "vanguard", "sappers", "kadesh-ambush"],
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
  },
  p2: {
    name: "Example: Classical Greece", armyId: "greek", size: 2000,
    commands: ["phocian-wall", "dense-brush", "hidden-ravine", "sappers", "night-march", "watchtower"],
    units: [
      { unitId: "hoplitai", comp: 0, swaps: {}, adds: {}, chars: { 0: "Lead Captain" } },
      { unitId: "hoplitai", comp: 1, swaps: {}, adds: {}, chars: { 2: "Musician" } },
      { unitId: "hoplitai-retinue", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "hieros-lochos", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "peltastai", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "toxotai", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "sphendonetai", count: 8, swaps: {}, adds: {}, chars: {} },
      { unitId: "psiloi", count: 10, swaps: {}, adds: {}, chars: {} },
      { unitId: "hippeis", comp: 0, swaps: {}, adds: {}, chars: {} }
    ]
  }
};

// Quick battle: two small armies taken through every setup step with ordinary events, ending
// ready to move. Used by the Quick battle button and for testing. Returns refused events, if any.
window.SYR_SAMPLES.quickBattle = function (store, opts) {
  opts = opts || {};
  const refused = [];
  const d = (t, p) => { const r = store.dispatch(t, p); if (!r.ok) refused.push(`${t}: ${r.error}`); return r; };
  const A = { name: "Quick: Classical Greece", armyId: "greek", size: 1000, commands: [], units: [
    { unitId: "hoplitai", comp: 0, chars: { 0: "Lead Captain", 2: "Musician" } },
    { unitId: "hoplitai-retinue", comp: 0, chars: {} },
    { unitId: "toxotai", comp: 0, chars: {} },
    { unitId: "psiloi", count: 8, chars: {} },
    { unitId: "hippeis", comp: 0, chars: {} }] };
  const B = { name: "Quick: Hittite Empire", armyId: "hittite", size: 1000, commands: [], units: [
    { unitId: "royal-retinue", comp: 0, chars: { 0: "Commander" } },
    { unitId: "hattian-infantry", comp: 0, chars: {} },
    { unitId: "hattian-chariots", comp: 0, chars: {} },
    { unitId: "hattian-peltasts", count: 8, chars: {} }] };
  d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") });
  d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
  // The sample battle's Stony Plain stands in the centre, as the scenario tests were built on it:
  // a game option (allowCentre) since the Major Terrain normally goes left or right (#90).
  d("game/options", { variant: { allowCentre: true } });
  d("setup/begin", {});
  const s = () => store.state, fp = s().firstPlayer, op = fp === "p1" ? "p2" : "p1";
  d("setup/major", { player: fp, what: "type", value: "Stony Plain" });
  d("setup/major", { player: op, what: "location", value: "Center" });
  d("cards/pickHand", { player: "p1", hand: [] }); d("cards/pickHand", { player: "p2", hand: [] });
  d("terrain/pass", { player: s().setup.terrainTurn }); d("terrain/pass", { player: s().setup.terrainTurn });
  // opts.reserve: unit profile ids to hold in Reserve (for testing the Reserves Phase).
  (opts.reserve || []).forEach(pid => { const u = Object.values(s().units).find(x => x.profileId === pid); if (u) d("deploy/declare", { unit: u.id, mode: "reserve" }); });
  d("setup/ready", { player: "p1" }); d("setup/ready", { player: "p2" });
  d("deploy/chooseFirst", { player: fp, first: "p1" });
  const xs = { p1: [4, 11, 33, 39.5, 45.3], p2: [6, 13, 36, 43.5] }, k = { p1: 0, p2: 0 };
  for (let guard = 0; s().setup.step === "deploy" && guard < 30; guard++) {
    const p = s().setup.turn, list = SYR_SETUP.toPlace(s(), p, "deploy");
    if (!list.length) { d("deploy/bye", { player: p }); continue; }
    const u = list[0], bottom = s().players[p].edge === "bottom", f = bottom ? 0 : 180, x = xs[p][k[p]++];
    const lay = u.order === "closed" ? null : SYR_UNITS.layoutOpen(u, 0, 0, f);
    const depth = u.order === "closed" ? u.tray.d : (() => { const b = SYR_GEOM.bounds(lay); return b.y1 - b.y0 + u.base.d; })();
    const y = bottom ? 48 - 0.3 - depth / 2 : 0.3 + depth / 2;
    const pose = u.order === "closed" ? { x, y, facing: f } : { x, y, facing: f, models: SYR_UNITS.layoutOpen(u, x, y, f) };
    d("unit/place", Object.assign({ unit: u.id }, pose));
    d("deploy/confirm", { player: p });
  }
  d("setup/ready", { player: "p1" }); d("setup/ready", { player: "p2" });
  return refused;
};
