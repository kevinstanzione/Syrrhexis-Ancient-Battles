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
