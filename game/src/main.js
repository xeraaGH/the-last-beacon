// Bootstrap for The Last Beacon: wire the canvas, the input and the game
// together, run the frame loop, and handle the title / pause / restart keys.
// A ?shot= URL parameter stages one deterministic scene (see shots.js) and
// freezes it after a few frames, so the screenshots are real renders of the
// game's own code.

import { VIEW } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { drawFrame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let game = null;

function onAction(kind) {
  if (!game) return;
  game.sounds.ensure();
  if (kind === 'restart') {
    if (game.phase === 'gameover' || game.phase === 'playing' || game.phase === 'banner' || game.phase === 'paused') {
      game.start();
    }
    return;
  }
  if (kind === 'pause') {
    if (game.phase === 'playing') {
      game.pausedFrom = 'playing';
      game.phase = 'paused';
    } else if (game.phase === 'paused') {
      game.phase = game.pausedFrom || 'playing';
    }
    return;
  }
  // Any other press: start from the title, restart from game over.
  if (game.phase === 'title') {
    game.sounds.click();
    game.start();
  } else if (game.phase === 'gameover') {
    game.start();
  }
}

const input = new Input(canvas, onAction);
game = new Game(input);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const isShot = Boolean(shot);

if (isShot) {
  applyShot(game, shot, seed);
  // Step the scene a few fixed frames so particles and embers settle into a
  // lived-in frame, then hold it: the screenshot is one exact moment.
  for (let i = 0; i < 40; i++) game.stageStep(1 / 60);
  drawFrame(ctx, game);
  window.__shotReady = true;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    game.update(dt, now);
    drawFrame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
