// Sample army lists in the list builder's format: two per army, each a full 2000-point list with a
// 6-card Command deck, for playing or playtesting without building armies. Every list is checked by a
// scenario test (tests.js) against the builder's own rules: no warnings and 1975 to 2000 points.
// The Import dialog offers them by army, after the 1500-point versions (lists1500, below), which the
// Sample game (p1 and p2) and Quick battle buttons use.
window.SYR_SAMPLES = { lists: [
  { id: "sumer-a", name: "Stele of the Vultures", armyId: "sumer", size: 2000,
    about: "Shield-wall infantry with archers and slingers behind.",
    commands: ["shields-of-lagash", "gods-steward", "hold-the-line", "mass-volley", "monument", "set-the-spears"],
    units: [
      { unitId: "eren", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "eren", comp: 0, chars: { 0: "Standard Bearer", 1: "Rear Captain" } },
      { unitId: "eren", comp: 0, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "sub-lugal", comp: 0, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "sub-lugal", comp: 1, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "aga-us", comp: 0, chars: { 0: "Commander" } },
      { unitId: "gurus", comp: 0, chars: { 0: "Taskmaster" } },
      { unitId: "lu-gespan", comp: 0, swaps: { 0: 1 }, chars: { 0: "Volleymaster" } },
      { unitId: "lu-gespan", comp: 1, chars: { 0: "Lead Captain" } },
      { unitId: "lu-dalus", count: 12, chars: { 0: "Ranger Captain" } },
      { unitId: "gigir", comp: 0, chars: { 0: "Lord" } }
    ] },
  { id: "sumer-b", name: "Standard of Ur", armyId: "sumer", size: 2000,
    about: "Battle wagons with an infantry core, Martu ambushers and scouts.",
    commands: ["battle-net-of-ningirsu", "muriq-tidnim", "gods-steward", "hammer-and-anvil", "staggering-impact", "spy"],
    units: [
      { unitId: "eren", comp: 0, chars: { 0: "Standard Bearer", 1: "Rear Captain" } },
      { unitId: "sub-lugal", comp: 0, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "aga-us", comp: 0, chars: { 0: "Commander", 1: "Standard Bearer" } },
      { unitId: "gurus", comp: 0, swaps: { 0: 1 }, chars: { 0: "Taskmaster", 1: "Lead Captain" } },
      { unitId: "lu-gespan", comp: 0, swaps: { 0: 1 }, chars: { 0: "Volleymaster" } },
      { unitId: "martu", comp: 0, swaps: { 0: 1 }, chars: { 0: "Tribal Leader" } },
      { unitId: "lu-gesbu", count: 8, chars: { 0: "Skirmish Captain" } },
      { unitId: "gigir", comp: 0, chars: { 0: "Lord" } },
      { unitId: "gigir", comp: 0, chars: { 0: "Lord" } },
      { unitId: "gigir", comp: 0, chars: { 0: "Lord" } },
      { unitId: "gigir", comp: 0, chars: { 0: "Lord" } },
      { unitId: "gigir-tur", comp: 0 }
    ] },
  { id: "egypt-a", name: "Pharaoh's Chariotry", armyId: "egypt", size: 2000,
    about: "Chariot corps with runners and a small infantry line.",
    commands: ["trampling-the-nine-bows", "amun-my-father", "hammer-and-anvil", "staggering-impact", "spy", "sappers"],
    units: [
      { unitId: "mnfyt", comp: 1, chars: { 0: "Lead Captain" } },
      { unitId: "nhtw-a", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "styw", comp: 0, chars: { 1: "Volleymaster" } },
      { unitId: "srdn", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "phrrw", count: 8, chars: { 0: "Skirmish Captain" } },
      { unitId: "phrrw", count: 12, chars: { 0: "Lead Captain" } },
      { unitId: "snnw", comp: 0, adds: { 1: true }, chars: { 0: "Standard Bearer" } },
      { unitId: "snnw", comp: 0, adds: { 1: true } },
      { unitId: "snnw", comp: 0, adds: { 1: true }, chars: { 1: "Musician" } },
      { unitId: "snnw", comp: 1, swaps: { 0: 1 } },
      { unitId: "pr-aa-retinue", comp: 0, chars: { 0: "Commander" } }
    ] },
  { id: "egypt-b", name: "Divisions of Amun", armyId: "egypt", size: 2000,
    about: "Spear and khopesh infantry behind massed volley archers.",
    commands: ["shoot-in-ranks", "trumpets-of-the-divisions", "aruna-road", "mass-volley", "hold-the-line", "field-wall"],
    units: [
      { unitId: "mnfyt", comp: 0, chars: { 0: "Lead Captain", 1: "Standard Bearer", 2: "Musician" } },
      { unitId: "mnfyt", comp: 0, chars: { 0: "Lead Captain", 1: "Standard Bearer", 2: "Musician" } },
      { unitId: "nhtw-a", comp: 1, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "smsw-n-hmf-retinue", comp: 0, chars: { 0: "Commander" } },
      { unitId: "styw", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 1: "Volleymaster" } },
      { unitId: "styw", comp: 0, swaps: { 0: 1 }, chars: { 1: "Volleymaster" } },
      { unitId: "nfrw", comp: 0, adds: { 1: true }, chars: { 0: "Taskmaster", 1: "Lead Captain" } },
      { unitId: "narn", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "phrrw", count: 11, chars: { 0: "Lead Captain" } },
      { unitId: "snnw", comp: 0, chars: { 0: "Standard Bearer" } }
    ] },
  { id: "hittite-a", name: "Kadesh", armyId: "hittite", size: 2000,
    about: "Chariot host with ambushing skirmishers.",
    commands: ["kadesh-ambush", "chariots-of-the-storm-god", "hammer-and-anvil", "staggering-impact", "hidden-ravine", "spy"],
    units: [
      { unitId: "hattian-infantry", comp: 1, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "hattian-royal-guard", comp: 1, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "royal-retinue", comp: 0, adds: { 1: true }, chars: { 0: "Commander" } },
      { unitId: "hattian-archers", comp: 0, chars: { 0: "Volleymaster" } },
      { unitId: "hattian-peltasts", count: 12, adds: { 1: true }, chars: { 0: "Ranger Captain" } },
      { unitId: "allied-peltasts", count: 9, swaps: { 0: 1 }, adds: { 1: true }, chars: { 0: "Ranger Captain" } },
      { unitId: "hattian-chariots", comp: 0, adds: { 1: true }, chars: { 0: "Lord" } },
      { unitId: "hattian-chariots", comp: 0, adds: { 1: true } },
      { unitId: "hattian-chariots", comp: 0, swaps: { 0: 1 } },
      { unitId: "hattian-chariots", comp: 1, swaps: { 0: 2 } },
      { unitId: "allied-chariots", comp: 0, chars: { 0: "Tribal Leader" } }
    ] },
  { id: "hittite-b", name: "The Thousand Gods", armyId: "hittite", size: 2000,
    about: "Infantry host of guards, levies and allied archers.",
    commands: ["thousand-gods-of-hatti", "golden-spearmen", "crossing-the-orontes", "flooded-field", "mass-volley", "hold-the-line"],
    units: [
      { unitId: "levy-infantry", comp: 0, chars: { 0: "Taskmaster" } },
      { unitId: "levy-infantry", comp: 0, swaps: { 0: 1 }, adds: { 1: true }, chars: { 1: "Lead Captain" } },
      { unitId: "hattian-infantry", comp: 0, adds: { 1: true }, chars: { 0: "Standard Bearer" } },
      { unitId: "hattian-infantry", comp: 0, swaps: { 0: 1 }, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "hattian-royal-guard", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain", 1: "Lord" } },
      { unitId: "royal-retinue", comp: 0, adds: { 1: true }, chars: { 0: "Commander", 1: "Standard Bearer" } },
      { unitId: "hattian-archers", comp: 0, chars: { 0: "Volleymaster" } },
      { unitId: "allied-archers", comp: 1, chars: { 1: "Bowmaster" } },
      { unitId: "hattian-peltasts", count: 12, chars: { 0: "Lead Captain" } },
      { unitId: "hattian-chariots", comp: 0 }
    ] },
  { id: "assyria-a", name: "Royal Chariot Charge", armyId: "assyria", size: 2000,
    about: "Lance-armed chariots and paired horse with a spear line.",
    commands: ["sweeping-flood", "melammu-of-assur", "words-of-the-rab-shaqe", "hammer-and-anvil", "staggering-impact", "sappers"],
    units: [
      { unitId: "assyrian-spearmen", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "assyrian-spearmen", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "assyrian-royal-spearmen", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "assyrian-auxiliary-archers", comp: 0, chars: { 0: "Volleymaster" } },
      { unitId: "assyrian-slingers", comp: 1, chars: { 0: "Skirmish Captain" } },
      { unitId: "assyrian-paired-cavalry", comp: 0, swaps: { 0: 2 }, chars: { 0: "Bowmaster" } },
      { unitId: "assyrian-paired-cavalry", comp: 1, swaps: { 0: 2 }, chars: { 0: "Bowmaster" } },
      { unitId: "assyrian-chariots", comp: 0, swaps: { 0: 1 }, chars: { 0: "Standard Bearer" } },
      { unitId: "assyrian-chariots", comp: 0, swaps: { 0: 1 } },
      { unitId: "assyrian-royal-chariot", comp: 0, swaps: { 0: 1 }, chars: { 0: "Commander" } }
    ] },
  { id: "assyria-b", name: "Archers of Aššur", armyId: "assyria", size: 2000,
    about: "Pavise archers and spearmen in a deep shooting line.",
    commands: ["archers-of-assur", "words-of-the-rab-shaqe", "melammu-of-assur", "mass-volley", "field-wall", "caltrops"],
    units: [
      { unitId: "assyrian-spearmen", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "assyrian-spearmen", comp: 0, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "assyrian-pavise-teams", comp: 0, chars: { 0: "Lead Captain", 1: "Volleymaster" } },
      { unitId: "assyrian-pavise-teams", comp: 0, chars: { 0: "Rear Captain", 1: "Bowmaster" } },
      { unitId: "assyrian-royal-spearmen", comp: 1, chars: { 0: "Lead Captain" } },
      { unitId: "assyrian-royal-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "assyrian-levy", comp: 0, adds: { 1: true }, chars: { 0: "Taskmaster" } },
      { unitId: "assyrian-auxiliary-archers", comp: 0, chars: { 0: "Volleymaster", 1: "Ranger Captain" } },
      { unitId: "assyrian-gurreans", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "assyrian-slingers", comp: 0, chars: { 0: "Skirmish Captain" } }
    ] },
  { id: "kush-a", name: "Land of the Bow", armyId: "kush", size: 2000,
    about: "Archer-spearmen and skirmishing marksmen.",
    commands: ["ta-seti", "bow-of-the-kushite-king", "running-stele", "mark-the-officers", "vanguard", "crumbled-ruins"],
    units: [
      { unitId: "msa", comp: 0, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "msa", comp: 0, chars: { 0: "Lead Captain", 2: "Musician" } },
      { unitId: "msa", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "ahawtyw", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "pdtyw", count: 12, chars: { 0: "Bowmaster" } },
      { unitId: "pdtyw", count: 12, chars: { 0: "Bowmaster" } },
      { unitId: "pdtyw", count: 8, chars: { 0: "Ranger Captain" } },
      { unitId: "smsw", comp: 0, chars: { 0: "Bowmaster", 1: "Commander" } },
      { unitId: "mdjayw", count: 10, chars: { 0: "Skirmish Captain", 1: "Houndmaster" } },
      { unitId: "wrrt", comp: 0 }
    ] },
  { id: "kush-b", name: "Horses of Piye", armyId: "kush", size: 2000,
    about: "Horsemen and chariots with Libyan and levy infantry.",
    commands: ["horses-of-piye", "running-stele", "purification-before-amun", "hammer-and-anvil", "feigned-flight", "staggering-impact"],
    units: [
      { unitId: "msa", comp: 0, chars: { 0: "Lead Captain", 1: "Standard Bearer", 2: "Musician" } },
      { unitId: "djamw", comp: 0, chars: { 0: "Taskmaster", 1: "Lead Captain" } },
      { unitId: "ahawtyw", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "mswsw", comp: 0, chars: { 0: "Tribal Leader" } },
      { unitId: "pdtyw", count: 8, chars: { 0: "Ranger Captain" } },
      { unitId: "smsw", comp: 0, chars: { 0: "Bowmaster", 1: "Commander" } },
      { unitId: "ssmtyw", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "ssmtyw", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "ssmtyw", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "wrrt", comp: 0, chars: { 0: "Standard Bearer" } },
      { unitId: "wrrt", comp: 0 },
      { unitId: "wrrt", comp: 1 }
    ] },
  { id: "persia-a", name: "Blot Out the Sun", armyId: "persia", size: 2000,
    about: "Sparabārā shooting line with the Immortals.",
    commands: ["blot-out-the-sun", "scythicon-poison", "mass-volley", "bodyguard", "caltrops", "monument"],
    units: [
      { unitId: "sparabara", comp: 0, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "sparabara", comp: 0, chars: { 0: "Lead Captain", 2: "Volleymaster", 3: "Standard Bearer" } },
      { unitId: "anusiya", comp: 0, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "anusiya-retinue", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "takabara", comp: 0, swaps: { 0: 2 }, chars: { 0: "Ranger Captain", 2: "Houndmaster" } },
      { unitId: "takabara", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "asabara", comp: 0, swaps: { 0: 2 }, adds: { 1: true }, chars: { 0: "Standard Bearer" } },
      { unitId: "saka", comp: 0, chars: { 0: "Lead Captain", 1: "Birdmaster" } }
    ] },
  { id: "persia-b", name: "All of Mankind", armyId: "persia", size: 2000,
    about: "Horse, scythed chariots and King of Kings mercenaries.",
    commands: ["all-of-mankind", "persian-mercenaries", "prepared-ground", "feigned-flight", "hammer-and-anvil", "staggering-impact"],
    units: [
      { unitId: "kardaka", comp: 0, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "greek-hoplites", src: "mercs", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain" } },
      { unitId: "takabara", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "asabara", comp: 0, adds: { 2: true }, chars: { 0: "Lord" } },
      { unitId: "asabara-retinue", comp: 0, adds: { 3: true }, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "baxtriya", comp: 1, chars: { 0: "Tribal Leader" } },
      { unitId: "asagartiya", comp: 0, chars: { 0: "Tribal Leader" } },
      { unitId: "saka", comp: 0, chars: { 0: "Tribal Leader", 1: "Birdmaster" } },
      { unitId: "scythian-archers", src: "mercs", count: 7, chars: { 0: "Tribal Leader" } },
      { unitId: "ratha-apaxsa", comp: 0 },
      { unitId: "ratha-apaxsa", comp: 1 }
    ] },
  { id: "greek-a", name: "The Spartan Line", armyId: "greek", size: 2000,
    about: "Three deep hoplite phalanxes with light troops.",
    commands: ["othismos", "in-the-shade", "the-hot-gates", "phocian-wall", "hold-the-line", "riposte"],
    units: [
      { unitId: "hoplitai", comp: 0, swaps: { 0: 2 }, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "hoplitai", comp: 0, swaps: { 0: 2 }, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "hoplitai", comp: 0, swaps: { 0: 2 }, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "hoplitai-retinue", comp: 0, swaps: { 0: 2 }, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "peltastai", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain" } },
      { unitId: "sphendonetai", count: 10, chars: { 0: "Ranger Captain" } },
      { unitId: "psiloi", count: 10, chars: { 0: "Skirmish Captain" } },
      { unitId: "hippeis", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain" } }
    ] },
  { id: "greek-b", name: "Leuctra", armyId: "greek", size: 2000,
    about: "Sacred Band, a deep phalanx, cavalry and peltasts.",
    commands: ["othismos", "in-the-shade", "phocian-wall", "hammer-and-anvil", "storm-of-javelins", "vanguard"],
    units: [
      { unitId: "hoplitai", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "hieros-lochos", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "peltastai", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain" } },
      { unitId: "peltastai", comp: 0, adds: { 0: true }, chars: { 0: "Skirmish Captain" } },
      { unitId: "toxotai", comp: 0, adds: { 0: true }, chars: { 0: "Volleymaster" } },
      { unitId: "psiloi", count: 12, chars: { 0: "Ranger Captain" } },
      { unitId: "hippeis", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "hippeis", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "hippeis-retinue", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain", 1: "Commander" } }
    ] },
  { id: "alexander-a", name: "Gaugamela", armyId: "alexander", size: 2000,
    about: "Pike phalanx and Companion cavalry, with two Commanders.",
    commands: ["embolon", "oblique-advance", "aristanders-eagle", "hammer-and-anvil", "set-the-spears", "staggering-impact"],
    units: [
      { unitId: "pezhetairoi", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "pezhetairoi", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "hypaspistai", comp: 0, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "agema-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "agrianes", count: 12, chars: { 0: "Ranger Captain" } },
      { unitId: "hetairoi", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "basilike-ile-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "thessaloi-hippeis", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "prodromoi", comp: 0, chars: { 0: "Lead Captain" } }
    ] },
  { id: "alexander-b", name: "The Successors", armyId: "alexander", size: 2000,
    about: "Silver Shields, elephants, bolt-throwers and Lord of Asia allies.",
    commands: ["ipsus", "lord-of-asia", "synaspismos", "trumpeting-charge", "set-the-spears", "sappers"],
    units: [
      { unitId: "pezhetairoi", comp: 1, chars: { 0: "Lead Captain", 2: "Musician" } },
      { unitId: "agema-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "argyraspides", comp: 0, chars: { 0: "Lead Captain", 1: "Rear Captain", 2: "Musician" } },
      { unitId: "greek-hoplites", src: "mercs", comp: 1, chars: { 0: "Lead Captain" } },
      { unitId: "thureophoroi", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "cataphract", src: "mercs", comp: 1, chars: { 0: "Lead Captain" } },
      { unitId: "tarantinoi", count: 5, chars: { 0: "Lead Captain" } },
      { unitId: "elephantes", comp: 0, adds: { 0: true } },
      { unitId: "oxybeleis", count: 3, chars: { 0: "Lead Captain" } }
    ] },
  { id: "qin-a", name: "Ten Thousand Crossbows", armyId: "qin", size: 2000,
    about: "Crossbows on foot and horseback, with polearm squads.",
    commands: ["ten-thousand-crossbows", "groups-of-five", "ranks-of-merit", "mass-volley", "hold-the-line", "field-wall"],
    units: [
      { unitId: "krap-tsut", comp: 0, chars: { 0: "Lead Captain", 2: "Standard Bearer" } },
      { unitId: "rang-trung-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "nga-tsut", comp: 0, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "geng-da", comp: 0, chars: { 0: "Taskmaster" } },
      { unitId: "kwat-trang", comp: 0, chars: { 1: "Bowmaster", 2: "Musician" } },
      { unitId: "dzen-phong", count: 10, swaps: { 0: 1 }, chars: { 0: "Skirmish Captain", 1: "Volleymaster" } },
      { unitId: "dzen-phong", count: 10, swaps: { 0: 1 }, chars: { 0: "Skirmish Captain" } },
      { unitId: "gajs-sreq", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "gajs-sreq", comp: 0, chars: { 0: "Lead Captain" } }
    ] },
  { id: "qin-b", name: "Changping", armyId: "qin", size: 2000,
    about: "Chariots and crossbow cavalry around an infantry center.",
    commands: ["changping", "heads-for-rank", "the-straight-road", "hammer-and-anvil", "staggering-impact", "vanguard"],
    units: [
      { unitId: "krap-tsut", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 2: "Standard Bearer" } },
      { unitId: "nga-tsut", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "nga-tsut", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "geng-da", comp: 0, chars: { 0: "Taskmaster", 1: "Lead Captain" } },
      { unitId: "brak-qhraq-lej", count: 10, chars: { 0: "Skirmish Captain" } },
      { unitId: "gajs-sreq", comp: 0, chars: { 0: "Lead Captain", 2: "Musician" } },
      { unitId: "gajs-sreq", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain" } },
      { unitId: "lengs", comp: 0, swaps: { 0: 1 }, chars: { 0: "Standard Bearer" } },
      { unitId: "lengs", comp: 0 },
      { unitId: "kaq-lengs-retinue", comp: 0, swaps: { 0: 1 }, chars: { 0: "Commander" } }
    ] },
  { id: "mauryan-a", name: "The Four Arms", armyId: "mauryan", size: 2000,
    about: "Elephants, chariots, cavalry and infantry: all four arms.",
    commands: ["caturanga", "breaking-the-ranks", "trumpeting-charge", "hammer-and-anvil", "staggering-impact", "spy"],
    units: [
      { unitId: "dhanvin", comp: 0, chars: { 0: "Lead Captain", 1: "Bowmaster", 2: "Musician" } },
      { unitId: "dhanvin", comp: 0, chars: { 0: "Lead Captain", 1: "Bowmaster", 2: "Musician" } },
      { unitId: "carmin", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain", 3: "Standard Bearer" } },
      { unitId: "carmin", comp: 1, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 1: "Rear Captain", 3: "Standard Bearer" } },
      { unitId: "atavika", count: 12, chars: { 0: "Ranger Captain" } },
      { unitId: "asvaroha", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "ratha", comp: 0, chars: { 0: "Standard Bearer" } },
      { unitId: "hastin", comp: 0, adds: { 0: true }, chars: { 0: "Musician" } },
      { unitId: "hastin", comp: 0, adds: { 0: true }, chars: { 0: "Musician" } },
      { unitId: "rajahastin-retinue", comp: 0, swaps: { 0: 1 }, chars: { 0: "Commander and Standard Bearer" } }
    ] },
  { id: "mauryan-b", name: "Kautilya's Army", armyId: "mauryan", size: 2000,
    about: "Archers, guild levies and poisoned forest tribes.",
    commands: ["kutayuddha", "visa", "vyuha", "mass-volley", "local-guides", "dense-brush"],
    units: [
      { unitId: "dhanvin", comp: 0, chars: { 0: "Lead Captain", 1: "Bowmaster", 2: "Musician" } },
      { unitId: "dhanvin", comp: 0, chars: { 0: "Lead Captain", 1: "Bowmaster" } },
      { unitId: "carmin", comp: 1, chars: { 0: "Lead Captain", 1: "Rear Captain", 3: "Standard Bearer" } },
      { unitId: "carmin", comp: 1, swaps: { 0: 1 }, chars: { 0: "Lead Captain" } },
      { unitId: "maula-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "sreni", comp: 0, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "sreni", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain" } },
      { unitId: "atavika", count: 12, chars: { 0: "Ranger Captain", 1: "Birdmaster" } },
      { unitId: "atavika", count: 12, swaps: { 0: 1 }, chars: { 0: "Tribal Leader" } },
      { unitId: "asvaroha", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "hastin", comp: 0, adds: { 0: true }, chars: { 0: "Musician" } }
    ] },
  { id: "carthage-a", name: "Cannae", armyId: "carthage", size: 2000,
    about: "Libyans in Roman kit, Gallic and Spanish horse, mercenaries.",
    commands: ["the-crescent", "ksp-qrthdst", "brq", "hammer-and-anvil", "magos-ambush", "staggering-impact"],
    units: [
      { unitId: "lbym", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "lbym", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain" } },
      { unitId: "galatian-warriors", src: "mercs", comp: 1, chars: { 0: "Tribal Leader" } },
      { unitId: "iberian-shock-troops", src: "mercs", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "caetrati", comp: 0, chars: { 0: "Skirmish Captain" } },
      { unitId: "balearic-slingers", src: "mercs", count: 8 },
      { unitId: "equites-galli", comp: 0, chars: { 0: "Tribal Leader" } },
      { unitId: "prsm-hrb-retinue", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "equites-hispani", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "numidian-javelineers", src: "mercs", count: 6, chars: { 0: "Lead Captain" } }
    ] },
  { id: "carthage-b", name: "Defense of Carthage", armyId: "carthage", size: 2000,
    about: "Citizen phalanx, Sacred Band and war elephants.",
    commands: ["alpm", "trumpeting-charge", "ndr", "trasimene-fog", "set-the-spears", "hold-the-line"],
    units: [
      { unitId: "lbym", comp: 0, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "am-qrthdst", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "mhnt-qdst-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "campani", comp: 1, chars: { 0: "Lead Captain", 1: "Musician" } },
      { unitId: "ligures", comp: 0, chars: { 0: "Tribal Leader" } },
      { unitId: "balearic-slingers", src: "mercs", count: 6 },
      { unitId: "equites-hispani", comp: 0, adds: { 0: true }, chars: { 0: "Lead Captain" } },
      { unitId: "plm", comp: 1, adds: { 0: true } },
      { unitId: "plm", comp: 0, adds: { 0: true } }
    ] },
  { id: "barbarians-a", name: "Gallic Warband", armyId: "barbarians", size: 2000,
    about: "Gallic warbands, Gaisatoi and British skirmishers.",
    commands: ["druidic-curse", "essedon", "wagon-laager", "single-combat", "storm-of-javelins", "staggering-impact"],
    units: [
      { unitId: "korioi", comp: 0, swaps: { 0: 1 }, adds: { 1: true }, chars: { 0: "Tribal Leader", 1: "Musician", 2: "Standard Bearer" } },
      { unitId: "korioi", comp: 0, adds: { 1: true }, chars: { 0: "Tribal Leader", 1: "Musician", 2: "Standard Bearer" } },
      { unitId: "ambaktoi-retinue", comp: 0, adds: { 1: true }, chars: { 0: "Commander" } },
      { unitId: "agrestes", comp: 0, adds: { 1: true }, chars: { 0: "Tribal Leader" } },
      { unitId: "gaisatoi", comp: 0, chars: { 0: "Tribal Leader", 1: "Musician" } },
      { unitId: "gaisarioi", count: 12, swaps: { 0: 1 }, chars: { 0: "Tribal Leader" } },
      { unitId: "pritani", count: 14, chars: { 0: "Tribal Leader", 1: "Musician" } },
      { unitId: "eporedoi", comp: 0, adds: { 0: true, 1: true }, chars: { 0: "Lead Captain", 1: "Lord" } },
      { unitId: "eporedoi", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain" } }
    ] },
  { id: "barbarians-b", name: "Teutoburg", armyId: "barbarians", size: 2000,
    about: "Germanic warbands, forest raiders and hounds.",
    commands: ["teutoburg", "barditus", "wall-of-shields", "dense-brush", "local-guides", "raid-the-baggage"],
    units: [
      { unitId: "harjoz", comp: 0, adds: { 0: true }, chars: { 0: "Tribal Leader", 1: "Musician", 2: "Standard Bearer" } },
      { unitId: "harjoz", comp: 0, adds: { 0: true }, chars: { 0: "Tribal Leader", 1: "Musician", 2: "Standard Bearer" } },
      { unitId: "harjoz", comp: 0, adds: { 0: true }, chars: { 0: "Tribal Leader", 1: "Musician", 2: "Standard Bearer" } },
      { unitId: "gasinthoz-retinue", comp: 0, adds: { 0: true }, chars: { 0: "Commander" } },
      { unitId: "agrestes", comp: 0, swaps: { 0: 2 }, chars: { 0: "Tribal Leader" } },
      { unitId: "centeni", comp: 0, chars: { 0: "Tribal Leader" } },
      { unitId: "centeni", comp: 0, chars: { 0: "Skirmish Captain" } },
      { unitId: "jungoz", count: 12, adds: { 0: true }, chars: { 0: "Skirmish Captain", 1: "Houndmaster" } },
      { unitId: "jungoz", count: 10, adds: { 0: true }, chars: { 0: "Tribal Leader", 1: "Houndmaster" } },
      { unitId: "marhoz", comp: 0, chars: { 0: "Tribal Leader", 1: "Standard Bearer" } },
      { unitId: "marhoz", comp: 0, chars: { 0: "Tribal Leader", 1: "Standard Bearer" } }
    ] },
  { id: "rome-a", name: "The Legion", armyId: "rome", size: 2000,
    about: "Legionaries and veterans with auxilia and a scorpion battery.",
    commands: ["triplex-acies", "impetus", "fulcum", "follow-the-eagle", "hold-the-line", "sappers"],
    units: [
      { unitId: "legionarius", comp: 0, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "legionarius", comp: 0, chars: { 0: "Lead Captain", 2: "Standard Bearer" } },
      { unitId: "legionarius-retinue", comp: 0, chars: { 0: "Lead Captain", 2: "Army Standard Bearer" } },
      { unitId: "veteranus", comp: 0, chars: { 0: "Lead Captain", 1: "Rear Captain" } },
      { unitId: "praetoriani-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "auxilia", comp: 1, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "auxilia", comp: 1, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 3: "Ranger Captain" } },
      { unitId: "sagittarius", comp: 0, chars: { 0: "Volleymaster" } },
      { unitId: "scorpio", count: 3, chars: {} }
    ] },
  { id: "rome-b", name: "Frontier Field Force", armyId: "rome", size: 2000,
    about: "Auxilia, cavalry and scouts with Numidian and Thracian allies.",
    commands: ["numeri", "fossa", "lilia", "hammer-and-anvil", "vanguard", "mass-volley"],
    units: [
      { unitId: "legionarius", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "auxilia", comp: 0, adds: { 1: true }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "auxilia", comp: 0, swaps: { 0: 1 }, chars: { 0: "Lead Captain", 3: "Ranger Captain" } },
      { unitId: "auxilia", comp: 0, swaps: { 0: 2 }, chars: { 0: "Lead Captain", 2: "Houndmaster" } },
      { unitId: "sagittarius", comp: 0, swaps: { 0: 1 }, chars: { 0: "Bowmaster" } },
      { unitId: "thracian-warriors", src: "mercs", comp: 0, chars: { 0: "Lead Captain" } },
      { unitId: "cohors-equitata", comp: 1, chars: { 0: "Lead Captain", 2: "Standard Bearer" } },
      { unitId: "cohors-equitata-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "explorator", comp: 0, adds: { 0: true, 1: true }, chars: { 0: "Birdmaster" } },
      { unitId: "numidian-javelineers", src: "mercs", count: 6, adds: { 0: true }, chars: { 0: "Lead Captain" } },
      { unitId: "carroballista", count: 2, chars: {} }
    ] },
  { id: "aztec-a", name: "Eagles and Jaguars", armyId: "aztec", size: 2000,
    about: "Eagle and Jaguar warriors and Shorn Ones.",
    commands: ["flower-war", "blood-for-huitzilopochtli", "death-whistle", "cut-them-down", "staggering-impact", "vanguard"],
    units: [
      { unitId: "cuauhocelotl", comp: 0, adds: { 3: true }, counts: { 2: 5 }, chars: { 0: "Lead Captain", 1: "Shaman" } },
      { unitId: "cuauhocelotl", comp: 0, adds: { 3: true }, counts: { 0: 5 }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "cuauhocelotl", comp: 0, adds: { 3: true }, counts: { 2: 5 }, chars: { 0: "Lead Captain" } },
      { unitId: "cuauhocelotl-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Commander" } },
      { unitId: "cuachic", comp: 0, adds: { 3: true }, chars: { 0: "Lead Captain", 1: "Shaman" } },
      { unitId: "cuachic", comp: 0, adds: { 3: true }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "yaonamicqui", count: 18, chars: { 0: "Lead Captain" } },
      { unitId: "yaonamicqui", count: 15, chars: { 0: "Lead Captain" } },
      { unitId: "quimichtin", count: 6 },
      { unitId: "yaominqui", count: 15, counts: { 0: 6 }, chars: { 0: "Lead Captain" } },
      { unitId: "yaomotlatqui", count: 10, chars: { 0: "Skirmish Captain" } }
    ] },
  { id: "aztec-b", name: "The Flower War Host", armyId: "aztec", size: 2000,
    about: "Massed skirmishers with Shamans and an Army Musician.",
    commands: ["death-whistle", "chinampas", "flower-war", "sound-the-advance", "war-hymn", "hidden-ravine"],
    units: [
      { unitId: "cuauhocelotl", comp: 0, adds: { 3: true }, chars: { 0: "Lead Captain", 1: "Shaman" } },
      { unitId: "cuauhocelotl", comp: 0, adds: { 3: true }, chars: { 0: "Lead Captain", 1: "Standard Bearer" } },
      { unitId: "cuauhocelotl-retinue", comp: 0, chars: { 0: "Lead Captain", 1: "Lord" } },
      { unitId: "cuachic", comp: 0, adds: { 3: true }, chars: { 0: "Lead Captain", 1: "Shaman" } },
      { unitId: "yaonamicqui", count: 19, adds: { 2: true }, counts: { 0: 5 }, chars: { 0: "Lead Captain" } },
      { unitId: "yaonamicqui", count: 20, adds: { 2: true }, counts: { 1: 10 }, chars: { 0: "Ranger Captain" } },
      { unitId: "yaonamicqui", count: 20, chars: { 0: "Lead Captain" } },
      { unitId: "quimichtin", count: 8 },
      { unitId: "yaominqui", count: 15, adds: { 1: true }, chars: { 0: "Lead Captain" } },
      { unitId: "yaominqui", count: 15, counts: { 0: 15 }, chars: { 0: "Ranger Captain" } },
      { unitId: "yaomotlatqui", count: 10, adds: { 1: true }, chars: { 0: "Skirmish Captain" } }
    ] }
] };
// 1500-point lists, the standard 1v1 size on a 4x4 (0.56.0): most of a 2000-point sample list's units
// (by position), with its Command deck. The third entry changes a unit to fit: { position: changes }.
// A scenario checks that each is legal and 1475 to 1500 points.
SYR_SAMPLES.lists1500 = [
  ["sumer-a", [1, 2, 3, 5, 6, 7, 9, 10]], ["sumer-b", [1, 2, 4, 5, 6, 7, 8, 9, 10]],
  ["egypt-a", [1, 2, 5, 6, 7, 8, 9, 10]], ["egypt-b", [0, 1, 3, 4, 5, 6, 9]],
  ["hittite-a", [1, 2, 3, 4, 5, 6, 7, 9]], ["hittite-b", [0, 1, 2, 3, 4, 5, 7, 8], { 8: { count: 8 } }],
  ["assyria-a", [0, 1, 2, 5, 7, 8, 9]], ["assyria-b", [0, 1, 2, 3, 4, 5, 7], { 4: { comp: 0 } }],
  ["kush-a", [0, 1, 2, 4, 5, 7, 8]], ["kush-b", [1, 2, 3, 4, 5, 6, 7, 9, 10]],
  ["persia-a", [0, 1, 2, 3, 6], { 0: { chars: { 0: "Lead Captain", 1: "Musician", 2: "Volleymaster", 3: "Standard Bearer" } } }],
  ["persia-b", [0, 1, 2, 4, 5, 6, 8, 9]],
  ["greek-a", [0, 1, 2, 3, 6], { 6: { count: 8 } }], ["greek-b", [0, 1, 3, 6, 7, 8]],
  ["alexander-a", [0, 1, 3, 4, 5, 6, 7]], ["alexander-b", [0, 1, 2, 3, 7, 8]],
  ["qin-a", [1, 2, 3, 4, 5, 6, 7], { 6: { count: 9 } }], ["qin-b", [1, 3, 4, 5, 6, 7, 8, 9], { 4: { count: 9 } }],
  ["mauryan-a", [0, 1, 5, 6, 7, 8, 9]], ["mauryan-b", [0, 1, 2, 3, 4, 5, 7, 9]],
  ["carthage-a", [0, 1, 3, 6, 7, 8, 9]], ["carthage-b", [1, 2, 4, 5, 6, 7, 8]],
  ["barbarians-a", [0, 1, 2, 4, 5, 6, 8], { 5: { count: 8 } }], ["barbarians-b", [0, 1, 3, 4, 6, 7, 9, 10]],
  ["rome-a", [0, 1, 3, 4, 5, 8]], ["rome-b", [0, 1, 4, 5, 6, 7, 8, 9]],
  ["aztec-a", [0, 1, 2, 3, 4, 7, 8, 9]], ["aztec-b", [0, 2, 3, 4, 5, 8, 9, 10]]
].map(([id, keep, change]) => { const l = SYR_SAMPLES.lists.find(x => x.id === id); return Object.assign({}, l, { id: `${id}-1500`, size: 1500, units: keep.map(i => Object.assign({}, l.units[i], (change || {})[i])) }); });
// 1250-point lists for 2v2 games: some of a 2000-point sample list's units (by position), with its
// Command deck. A scenario checks that each is legal and close to 1250 points.
SYR_SAMPLES.lists2v2 = [
  ["egypt-b", [0, 2, 3, 4, 5, 7]], ["hittite-a", [0, 1, 2, 3, 5, 8, 9]], ["assyria-b", [0, 1, 3, 5, 6, 8]],
  ["kush-b", [1, 2, 4, 6, 7, 8, 9, 11]], ["persia-b", [1, 3, 4, 6, 8, 9, 10]], ["greek-b", [0, 2, 3, 4, 5, 8]],
  ["qin-b", [0, 1, 5, 6, 7, 9]], ["mauryan-b", [1, 3, 4, 6, 7, 8, 10]], ["carthage-b", [0, 1, 2, 4, 6]],
  ["barbarians-a", [0, 2, 5, 6, 7, 8]], ["rome-a", [0, 1, 2, 4, 7, 8]], ["aztec-a", [2, 3, 4, 5, 6, 8, 9]]
].map(([id, keep]) => { const l = SYR_SAMPLES.lists.find(x => x.id === id); return Object.assign({}, l, { id: `${id}-2v2`, name: `${l.name} (1250)`, size: 1250, units: keep.map(i => l.units[i]) }); });
SYR_SAMPLES.byId = id => SYR_SAMPLES.lists.concat(SYR_SAMPLES.lists1500, SYR_SAMPLES.lists2v2).find(l => l.id === id);
SYR_SAMPLES.p1 = SYR_SAMPLES.byId("hittite-a-1500");
SYR_SAMPLES.p2 = SYR_SAMPLES.byId("greek-a-1500");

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

// A 2v2 game with four 1250-point sample lists, for the "Sample 2v2" button and the scenario tests.
window.SYR_SAMPLES.teams = { p1: { a: "rome-a-2v2", b: "greek-b-2v2" }, p2: { a: "persia-b-2v2", b: "hittite-a-2v2" } };
window.SYR_SAMPLES.importTeams = function (store, ids) {
  const refused = [];
  ["p1", "p2"].forEach(p => ["a", "b"].forEach(m => {
    const list = JSON.parse(JSON.stringify(SYR_SAMPLES.byId((ids || SYR_SAMPLES.teams)[p][m])));
    const r = store.dispatch("player/setArmy", { player: p, mate: m, list, army: SYR_UNITS.buildArmy(list, p, m) });
    if (!r.ok) refused.push(r.error);
  }));
  return refused;
};
// The same game set up and deployed without cards, ready for Round 1 (for the scenario tests): each
// unit goes to the first legal place found from its own side of the zone. opts.reserve: unit ids.
window.SYR_SAMPLES.quickBattle2v2 = function (store, opts) {
  opts = opts || {};
  const refused = SYR_SAMPLES.importTeams(store, opts.lists);
  const d = (t, p) => { const r = store.dispatch(t, p); if (!r.ok) refused.push(`${t}: ${r.error}`); return r; };
  const s = () => store.state;
  d("setup/begin", {});
  const fp = s().firstPlayer;
  d("setup/major", { player: fp, what: "type", value: "Sand" });
  d("setup/major", { player: SYR_SETUP.other(fp), what: "location", value: "Left" });
  ["p1", "p2"].forEach(p => ["a", "b"].forEach(m => d("cards/pickHand", { player: p, mate: m, hand: ((opts.hands || {})[p + m]) || SYR_SETUP.mateSlots(s(), p, m).slice(0, 3) })));
  d("terrain/pass", { player: s().setup.terrainTurn }); d("terrain/pass", { player: s().setup.terrainTurn });
  (opts.reserve || []).forEach(id => d("deploy/declare", { unit: id, mode: "reserve" }));
  d("setup/ready", { player: "p1" }); d("setup/ready", { player: "p2" });
  d("deploy/chooseFirst", { player: fp, first: "p1" });
  for (let guard = 0; s().setup.step === "deploy" && guard < 80; guard++) {
    const p = s().setup.turn, list = SYR_SETUP.toPlace(s(), p, "deploy");
    if (!list.length) { d("deploy/bye", { player: p }); continue; }
    // Light Warriors with a Skirmish Captain deploy in Open Order.
    if (list[0].order === "closed" && list[0].type === "Light Warrior" && list[0].stats.chars.includes("Skirmish Captain")) d("unit/setOrder", { unit: list[0].id, order: "open" });
    const u = s().units[list[0].id], bottom = s().players[p].edge === "bottom", f = bottom ? 0 : 180, H = s().board.h;
    let done = false;
    for (let back = 9; back >= 0.5 && !done; back -= 0.5) for (let i = 0; i <= 140 && !done; i++) {
      const dist = back, x = u.mate === "a" ? 0.5 + i * 0.5 : 71.5 - i * 0.5, y = bottom ? H - dist : dist;
      const pose = u.order === "closed" ? { x, y, facing: f } : { x, y, facing: f, models: SYR_UNITS.layoutOpen(u, x, y, f) };
      const v = JSON.parse(JSON.stringify(u)); v.status = "table"; v.x = x; v.y = y; v.facing = f; if (pose.models) v.models.forEach((mm, k) => Object.assign(mm, pose.models[k]));
      if (SYR_SETUP.deployProblems(s(), v, "deploy").length) continue;
      d("unit/place", Object.assign({ unit: u.id }, pose)); done = true;
    }
    if (!done) { refused.push(`no room for ${u.name}`); break; }
    d("deploy/confirm", { player: p });
  }
  d("setup/ready", { player: "p1" }); d("setup/ready", { player: "p2" });
  return refused;
};

// Quick battle button: two sample lists picked at random (from different armies), then every
// setup step done by the AI's own setup choices: Major Terrain type and location (left or right,
// #90), hands, terrain cards, Scout / Ambush / Reserve declarations and deployment. Ends ready for
// Round 1, like quickBattle above (which stays as it is: the scenario tests and the AI vs AI runs
// are built on its fixed board). Returns { refused, lists, stuck }.
window.SYR_SAMPLES.randomBattle = function (store, rand) {
  rand = rand || Math.random;
  const pick = a => a[Math.floor(rand() * a.length)];
  const all = SYR_SAMPLES.lists1500, a = pick(all), b = pick(all.filter(l => l.armyId !== a.armyId));
  const refused = [];
  const d = (t, p) => { const r = store.dispatch(t, p); if (!r.ok) refused.push(`${t}: ${r.error}`); return r; };
  [[a, "p1"], [b, "p2"]].forEach(([l, p]) => { const list = JSON.parse(JSON.stringify(l)); d("player/setArmy", { player: p, list, army: SYR_UNITS.buildArmy(list, p) }); });
  SYR_AIPLAY.seed(Math.floor(rand() * 1e9));
  let stuck = null;
  for (let i = 0; i < 600 && store.state.phase === "setup"; i++) {
    const cands = SYR_AIPLAY.next(store.state, "both", true);
    if (!cands || !cands.length) { stuck = `nothing to do at the ${store.state.setup.step} step`; break; }
    let done = false;
    for (const c of cands) { const r = store.dispatch(c.type, c.payload); if (r.ok) { done = true; break; } refused.push(`${c.type}: ${r.error}`); }
    if (!done) { stuck = `every choice refused at the ${store.state.setup.step} step`; break; }
  }
  if (store.state.phase === "setup" && !stuck) stuck = "setup did not finish";
  return { refused, lists: [a, b], stuck };
};
