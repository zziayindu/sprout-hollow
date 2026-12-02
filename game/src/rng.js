// Sprout Hollow — deterministic random numbers.
// One clear job: a tiny seeded generator so screenshot scenes and weather
// can be replayed exactly. The live game uses a time-based seed instead.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rand, list) {
  return list[Math.floor(rand() * list.length)];
}
