// Tuning for The Last Beacon: one place holds every number the game plays by,
// so a wave or a creature can be retuned without touching the logic that uses it.

export const VIEW = { width: 1280, height: 720 };

// The lighthouse stands on a rock at the bottom centre of the screen. The lamp
// sits above the tower; the beam starts there. Anything that reaches the rock
// bites the light and costs a life.
export const LIGHTHOUSE = {
  x: 640,
  y: 612,
  lampX: 640,
  lampY: 498,
  rockRadius: 82,
  biteRadius: 96,
};

// The beam: a cone of light. Damage falls off toward the cone's edge, and the
// lamp builds heat while it burns. Overcharge triples damage and score, widens
// the cone, and cooks the lamp three times as fast.
export const BEAM = {
  length: 580,
  halfAngle: 0.13,
  overHalfAngle: 0.19,
  dps: 60,
  edgeFalloff: 0.35,
  heatPerSecond: 24,
  overHeatPerSecond: 72,
  coolPerSecond: 36,
  overheatLockMs: 1300,
  overScoreMultiplier: 3,
};

export const PLAYER = { lives: 3, startWave: 1 };

// A kill chains into a combo while kills keep landing inside this window.
export const COMBO_WINDOW_MS = 2600;
export const COMBO_STEP = 0.1;
export const COMBO_MAX = 2.0;

// Kills pay for risk: a creature burned close to the rock is worth up to three
// times one burned out at the edge of the dark.
export const PROXIMITY_MAX_BONUS = 2.0;

// What each fog-creature is: speed in pixels a second, hit points, the score
// its death is worth before multipliers, and how big it draws.
export const ENEMY_TYPES = {
  skitterer: { speed: 62, hp: 22, score: 50, radius: 15, color: '#7fe0a3', eye: '#d8ffe9' },
  crawler: { speed: 34, hp: 48, score: 100, radius: 21, color: '#c9a7ff', eye: '#f2e9ff' },
  hulk: { speed: 19, hp: 170, score: 300, radius: 34, color: '#ff9d5c', eye: '#ffe9c9' },
  splitter: { speed: 30, hp: 64, score: 150, radius: 24, color: '#5cc8ff', eye: '#dff4ff' },
  mite: { speed: 78, hp: 10, score: 25, radius: 9, color: '#9fe8d8', eye: '#eafffa' },
};

// Waves are built from a budget: each wave buys creatures, and the mix changes
// as the waves climb. Hulks arrive from wave 3, splitters from wave 4, and the
// budget grows so the sea never stops sending more than the last wave.
export function waveBudget(wave) {
  return 5 + wave * 3;
}

export function waveCosts() {
  return { skitterer: 1, crawler: 2, splitter: 3, hulk: 5, mite: 0 };
}

export function waveUnlocks(wave) {
  if (wave >= 4) return ['skitterer', 'crawler', 'splitter', 'hulk'];
  if (wave >= 3) return ['skitterer', 'crawler', 'hulk'];
  if (wave >= 2) return ['skitterer', 'crawler'];
  return ['skitterer'];
}

// One line per wave, shown on the wave banner so the player can read what is
// coming instead of guessing.
export function waveBannerLine(wave) {
  if (wave === 1) return 'Skitterers from the dark. Hold the beam on them.';
  if (wave === 2) return 'Crawlers join in — slower, thicker, worth more.';
  if (wave === 3) return 'A hulk lumbers in. It takes a long, steady burn.';
  if (wave === 4) return 'Splitters now. Kill one and two mites spill out.';
  if (wave % 5 === 0) return 'The fog thickens. Everything comes at once.';
  return 'Faster. Thicker. Closer to the rock.';
}
