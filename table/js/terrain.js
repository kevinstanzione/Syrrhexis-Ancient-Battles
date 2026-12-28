// Terrain: the Major Terrain strip and the terrain features Command cards place.
// Sizes and placement rules come from each card's text (data/armies.js commands).
window.SYR_TERRAIN = (function () {
  const G = SYR_GEOM, MM = G.MM;

  const MAJOR_TYPES = ["Sand", "Stony Plain", "Marsh", "Woodland"];
  const MAJOR_LOCATIONS = ["Left", "Center", "Right"];

  // The Major Terrain is a 1' x 4' strip running between the two players' board edges (2' x 4' on
  // the 4' x 6' board of a 2v2 game: board.majorW).
  function majorRect(board, location) {
    const w = board.majorW || 12, x = location === "Left" ? 0 : location === "Right" ? board.w - w : (board.w - w) / 2;
    return { x0: x, y0: 0, x1: x + w, y1: board.h };
  }

  // Feature kinds:
  //  ground   - changes the ground (may overlap the Major Terrain and other ground)
  //  wall     - Obstacle, Wall: can be crossed, shot over and defended
  //  trench   - Fossa: crossable by some units at half Move
  //  impass   - impassable block (Monument, Watchtower, Dense Brush, wagon fort)
  //  marker   - small movable markers (wagons, pigs, oxen) and Līlia
  // place: own | neutral | within6 | anywhere | outsideZones | road | trenchStart
  // los: none | light | cover | blocks  (what a line of fire crossing it does)
  const F = (o) => Object.assign({ count: 1, w: 1, d: 1, facing: 0, rotate: true, adjustLength: false, obstacle: false, flammable: false, los: "none" }, o);
  const FEATURES = {
    "muriq-tidnim": F({ name: "Muriq-Tidnim", kind: "wall", w: 8, d: 0.5, adjustLength: { min: 1, max: 8 }, place: "within6", obstacle: true, los: "light", noScoutAmbush: 12 }),
    "monument": F({ name: "Monument", kind: "impass", w: 2, d: 2, place: "neutral", obstacle: true, los: "blocks", breakBonus: { range: 6, bonus: 2 } }),
    "field-wall": F({ name: "Field Wall", kind: "wall", w: 8, d: 0.5, adjustLength: { min: 1, max: 8 }, place: "own", obstacle: true, los: "light" }),
    "watchtower": F({ name: "Watchtower", kind: "impass", w: 3, d: 3, place: "own", obstacle: true, flammable: true, los: "light", watchtower: 18 }),
    "dense-brush": F({ name: "Dense Brush", kind: "impass", w: 6, d: 6, place: "neutral", obstacle: true, flammable: true, los: "blocks" }),
    "rolling-wagons": F({ name: "Wagon", kind: "marker", w: 40 * MM, d: 60 * MM, count: 3, place: "own", facingEnemy: true, rotate: false, obstacle: true, flammable: true, los: "light", impassable: true }),
    "flaming-pigs": F({ name: "Flaming Pig", kind: "marker", w: 20 * MM, d: 20 * MM, count: 4, place: "own", flammable: true }),
    "crumbled-ruins": F({ name: "Crumbled Ruins", kind: "ground", w: 6, d: 6, place: "neutral", ground: "Stony Plain", cover: "light" }),
    "flooded-field": F({ name: "Flooded Field", kind: "ground", w: 6, d: 6, place: "neutral", ground: "Marsh" }),
    "prepared-ground": F({ name: "Prepared Ground", kind: "ground", w: 12, d: 12, place: "anywhere", ground: "Prepared" }),
    "fossa": F({ name: "Fossa", kind: "trench", w: 1, d: 12, adjustLength: { min: 1, max: 12, axis: "d" }, place: "trenchStart", obstacle: true }),
    "lilia": F({ name: "Līlia", kind: "marker", w: 3, d: 3, count: 2, place: "within6", obstacle: true }),
    "chinampas": F({ name: "Chinampas", kind: "ground", w: 6, d: 6, place: "neutral", ground: "Marsh" }),
    "the-straight-road": F({ name: "The Straight Road", kind: "ground", w: 4, d: 24, place: "road", rotate: false, ground: "Road" }),
    "phocian-wall": F({ name: "Phocian Wall", kind: "wall", w: 8, d: 0.5, adjustLength: { min: 1, max: 8 }, place: "own", obstacle: true, los: "cover" }),
    "magos-ambush": F({ name: "Dense Brush (Mago)", kind: "impass", w: 6, d: 6, place: "neutral", obstacle: true, flammable: true, los: "blocks" }),
    "alpm": F({ name: "Fire Ox", kind: "marker", w: 25 * MM, d: 50 * MM, count: 3, place: "own", flammable: true }),
    "teutoburg": F({ name: "Dense Brush (Teutoburg)", kind: "impass", w: 6, d: 6, place: "outsideZones", obstacle: true, flammable: true, los: "blocks" }),
    "wagon-laager": F({ name: "Wagon Laager", kind: "impass", w: 8, d: 3, place: "own", obstacle: true, flammable: true, los: "blocks", laager: true })
  };

  const isImpassable = f => f.kind === "impass" || !!f.impassable;
  const isGround = f => f.kind === "ground";

  function corners(f) { return G.rectCorners(f.x, f.y, f.w, f.d, f.facing); }

  const COLORS = {
    "Sand": "#e2cf93", "Stony Plain": "#b3ab9c", "Marsh": "#8fa785", "Woodland": "#6f8f57",
    ground: { "Stony Plain": "rgba(150,140,125,0.75)", "Marsh": "rgba(110,150,120,0.7)", "Prepared": "rgba(220,200,150,0.55)", "Caltrops": "rgba(90,80,70,0.55)", "Road": "rgba(190,170,130,0.85)" },
    wall: "#6b4d32", trench: "#4a3a2a", impass: "#7a7468", brush: "#3f5a33", marker: "#8a6d3b", lilia: "#5a4636"
  };

  // Where the Major Terrain may go (Kevin 2026-12-03, RULINGS #90, provisional): the left or right
  // only. The centre stays behind the allowCentre variant for comparison runs; games made before
  // variants existed (no options.variant) keep all three, so old saves still replay.
  function majorLocations(s) {
    const v = s && s.options && s.options.variant;
    return !v || v.allowCentre ? MAJOR_LOCATIONS : MAJOR_LOCATIONS.filter(l => l !== "Center");
  }
  return { MAJOR_TYPES, MAJOR_LOCATIONS, majorLocations, majorRect, FEATURES, isImpassable, isGround, corners, COLORS };
})();
