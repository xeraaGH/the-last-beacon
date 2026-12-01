// Staged scenes for the screenshots. A screenshot must show the game itself,
// so each scene builds its frame from the game's own state — real enemies,
// the real beam, the real HUD — placed by a seeded random source so the frame
// renders the same every time. The live game never uses these paths.

import { BEAM, LIGHTHOUSE } from './config.js';
import { makeEnemy } from './creatures.js';
import { seedRng } from './rng.js';

// Put a creature somewhere between the dark and the rock, at a chosen share of
// the beam's reach, and aim the beam straight at it.
function placeAt(game, type, reachShare, sideAngle) {
  const dist = BEAM.length * reachShare;
  const ang = sideAngle;
  const x = LIGHTHOUSE.x + Math.cos(ang) * dist;
  const y = LIGHTHOUSE.y + Math.sin(ang) * dist * 0.82;
  const e = makeEnemy(type, x, y, game.wave);
  game.enemies.push(e);
  return e;
}

export function applyShot(game, name, seed) {
  seedRng(seed || 7);
  game.reset();
  game.sounds = { ensure() {}, setBeamHum() {}, kill() {}, bite() {}, waveHorn() {}, overheat() {}, gameOver() {}, click() {} };

  if (name === 'start') {
    game.phase = 'title';
    game.wave = 1;
    game.score = 0;
    game.lives = 3;
    // A few eyes glinting in the fog behind the title, so the first frame
    // already says what the game is.
    placeAt(game, 'skitterer', 0.95, -2.2);
    placeAt(game, 'crawler', 0.9, -0.9);
    placeAt(game, 'skitterer', 0.98, -1.6);
    return;
  }

  if (name === 'play') {
    // Mid-wave action: wave 3, the beam burning a pack, a hulk closing in.
    game.phase = 'playing';
    game.wave = 3;
    game.score = 1840;
    game.lives = 3;
    game.combo = 3;
    game.bestCombo = 4;
    game.comboTimer = 2000;
    game.kills = 21;
    game.beam.angle = -1.15;
    game.beam.firing = true;
    game.beam.overcharge = false;
    game.beam.heat = 42;
    const pack = placeAt(game, 'crawler', 0.62, -1.15);
    pack.burning = 0.8;
    pack.hp = pack.maxHp * 0.45;
    const skit = placeAt(game, 'skitterer', 0.55, -1.35);
    skit.burning = 0.9;
    skit.hp = skit.maxHp * 0.3;
    placeAt(game, 'skitterer', 0.75, -0.75);
    const hulk = placeAt(game, 'hulk', 0.8, -1.9);
    hulk.hp = hulk.maxHp * 0.8;
    placeAt(game, 'crawler', 0.92, -2.4);
    placeAt(game, 'skitterer', 0.88, -0.5);
    game.addPopup(560, 300, '+210', '#ffffff');
    game.addPopup(700, 260, '+150', '#ffffff');
    return;
  }

  if (name === 'wave') {
    // Wave 5 under overcharge: the lamp at full burn, hulks and splitters in
    // the cone, heat climbing toward the red.
    game.phase = 'playing';
    game.wave = 5;
    game.score = 5210;
    game.lives = 2;
    game.combo = 6;
    game.bestCombo = 7;
    game.comboTimer = 2200;
    game.kills = 58;
    game.beam.angle = -1.9;
    game.beam.firing = true;
    game.beam.overcharge = true;
    game.beam.heat = 78;
    const hulk = placeAt(game, 'hulk', 0.55, -1.9);
    hulk.burning = 1;
    hulk.hp = hulk.maxHp * 0.6;
    const split = placeAt(game, 'splitter', 0.5, -2.15);
    split.burning = 1;
    split.hp = split.maxHp * 0.4;
    placeAt(game, 'skitterer', 0.42, -1.65);
    placeAt(game, 'crawler', 0.7, -2.5);
    placeAt(game, 'hulk', 0.9, -1.1);
    placeAt(game, 'skitterer', 0.95, -2.8);
    game.addPopup(430, 330, '+900 x3', '#ff9d5c');
    return;
  }

  if (name === 'end') {
    // The game-over screen: the final score big in the middle, the reason for
    // the last death spelled out above it.
    game.phase = 'gameover';
    game.wave = 7;
    game.score = 7320;
    game.lives = 0;
    game.kills = 84;
    game.bestCombo = 8;
    game.gameOver = {
      score: 7320,
      wavesHeld: 6,
      bestCombo: 8,
      kills: 84,
      cause: 'A hulk slipped past the beam and bit the rock.',
    };
    return;
  }

  // Unknown scene name: fall back to the title screen.
  game.phase = 'title';
}
