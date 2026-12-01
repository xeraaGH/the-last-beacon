// The fog-creatures: what they are, how a wave is built from them, and how they
// crawl toward the light. A creature is a small bag of numbers; the game loop
// owns the list, this file owns the shapes and the spawn patterns.

import { ENEMY_TYPES, LIGHTHOUSE, waveBudget, waveCosts, waveUnlocks } from './config.js';
import { rand, randRange, pick } from './rng.js';

let nextId = 1;

export function makeEnemy(type, x, y, wave) {
  const def = ENEMY_TYPES[type];
  const hpScale = 1 + (wave - 1) * 0.08;
  return {
    id: nextId++,
    type,
    x, y,
    hp: def.hp * hpScale,
    maxHp: def.hp * hpScale,
    speed: def.speed * randRange(0.9, 1.12) * (1 + (wave - 1) * 0.02),
    radius: def.radius,
    score: def.score,
    color: def.color,
    eye: def.eye,
    // Each creature wobbles off its straight line so a wave never marches in
    // lockstep; the wobble is its own, so the player can read one creature's
    // path apart from the next.
    wobblePhase: rand() * Math.PI * 2,
    wobbleAmp: randRange(6, 18),
    wobbleSpeed: randRange(1.2, 2.4),
    burning: 0, // 0..1, how hard the beam is on it right now (drives the embers)
    flash: 0, // white hit flash, decays fast
    age: 0,
  };
}

// Where a creature enters: the top edge or either side, just out of sight, so
// its glowing eyes are the first thing the player sees of it.
export function spawnPoint() {
  const edge = pick(['top', 'top', 'left', 'right']);
  if (edge === 'top') return { x: randRange(40, 1240), y: -30 };
  if (edge === 'left') return { x: -30, y: randRange(60, 480) };
  return { x: 1310, y: randRange(60, 480) };
}

// A wave is a shopping list spent against its budget, shuffled into a spawn
// order with short gaps, so the wave arrives as a readable pattern instead of
// one clump: skitterers first in a line, then the heavier things.
export function buildWave(wave) {
  const budget = waveBudget(wave);
  const costs = waveCosts();
  const unlocked = waveUnlocks(wave);
  const picks = [];
  let spent = 0;
  const order = [...unlocked].sort(() => rand() - 0.5);
  // Buy the expensive pieces first so a wave always has its shape, then fill
  // the rest of the budget with skitterers.
  for (const type of order) {
    if (type === 'skitterer') continue;
    if (spent + costs[type] <= budget && rand() < 0.9) {
      picks.push(type);
      spent += costs[type];
    }
  }
  while (spent + costs.skitterer <= budget) {
    picks.push('skitterer');
    spent += costs.skitterer;
  }
  // Skitterers travel in small packs; heavies come alone, spaced out.
  const queue = [];
  let delay = 0.4;
  for (const type of picks) {
    queue.push({ type, delay });
    delay += type === 'skitterer' ? randRange(0.25, 0.6) : randRange(1.1, 1.8);
  }
  return queue;
}

// One step of crawling: toward the lighthouse rock, with the wobble laid
// across the path. Returns true while the creature is still on its way.
export function stepEnemy(enemy, dt) {
  enemy.age += dt;
  const dx = LIGHTHOUSE.x - enemy.x;
  const dy = LIGHTHOUSE.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wobble = Math.sin(enemy.age * enemy.wobbleSpeed + enemy.wobblePhase) * enemy.wobbleAmp;
  // The wobble runs perpendicular to the line home.
  const px = -dy / dist;
  const py = dx / dist;
  const step = enemy.speed * dt;
  enemy.x += (dx / dist) * step + px * wobble * dt;
  enemy.y += (dy / dist) * step + py * wobble * dt;
  if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt * 6);
  return dist > LIGHTHOUSE.biteRadius;
}

export function distanceToLighthouse(enemy) {
  return Math.hypot(LIGHTHOUSE.x - enemy.x, LIGHTHOUSE.y - enemy.y);
}
