// Seeded dice. The seed and the number of draws live in the game state, so any game
// (including a crash report) can be replayed with exactly the same rolls.
window.SYR_RNG = (function () {
  // mulberry32: small, fast, good enough for dice.
  function at(seed, n) {
    let t = (seed + Math.imul(n + 1, 0x6D2B79F5)) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // Roll `count` six-sided dice from rng state { seed, draws }. Returns the dice and the new draw count.
  function d6(rng, count) {
    const dice = [];
    let n = rng.draws;
    for (let i = 0; i < count; i++) dice.push(1 + Math.floor(at(rng.seed, n++) * 6));
    return { dice, draws: n };
  }
  const newSeed = () => (Math.random() * 4294967296) >>> 0;
  return { d6, newSeed, at };
})();
