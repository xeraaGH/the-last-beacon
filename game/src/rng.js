// A tiny seeded random source. The live game runs on Math.random; the
// screenshot scenes seed it so a staged frame renders the same every time.
let seedState = 0;

export function rand() {
  if (seedState === 0) return Math.random();
  // mulberry32: small, fast, and good enough for spawn positions and wobble.
  seedState |= 0;
  seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function seedRng(seed) {
  seedState = (seed >>> 0) || 1;
}

export function unseedRng() {
  seedState = 0;
}

export function randRange(min, max) {
  return min + rand() * (max - min);
}

export function pick(list) {
  return list[Math.floor(rand() * list.length)];
}
