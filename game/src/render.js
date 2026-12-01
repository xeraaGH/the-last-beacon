// Everything the player sees, drawn on one canvas: the night sea, the fog, the
// rock and the lighthouse, the beam, the creatures with their glowing eyes, the
// particles, and the HUD. Nothing here changes the game state — it only reads
// it, so a screenshot is a faithful picture of a real frame.

import { VIEW, LIGHTHOUSE, BEAM } from './config.js';

const SEA_TOP = '#0a1a33';
const SEA_BOTTOM = '#04060d';
const BEAM_CORE = 'rgba(255, 214, 130, 0.85)';
const BEAM_GLOW = 'rgba(255, 176, 66, 0.20)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The sea: a dark gradient with slow, pale wave lines that drift sideways, so
// the water reads as moving even when nothing attacks.
function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, SEA_TOP);
  g.addColorStop(1, SEA_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.strokeStyle = 'rgba(120, 170, 220, 0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = 90 + row * 78;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const wave = Math.sin(x * 0.012 + t * 0.7 + row * 1.7) * 7;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
}

// Fog banks: big soft dark ellipses drifting across the sea. The creatures
// hide in them; their eyes are what give them away.
function drawFog(ctx, t, fogs) {
  for (const fog of fogs) {
    const x = ((fog.x + t * fog.speed) % (VIEW.width + 500)) - 250;
    const g = ctx.createRadialGradient(x, fog.y, 10, x, fog.y, fog.r);
    g.addColorStop(0, 'rgba(148, 168, 200, 0.13)');
    g.addColorStop(1, 'rgba(148, 168, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, fog.y, fog.r, fog.r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The rock the lighthouse stands on, drawn as a heavy dark slab with a pale
// rim where the lamp catches it.
function drawRock(ctx) {
  ctx.fillStyle = '#101a26';
  ctx.beginPath();
  ctx.moveTo(LIGHTHOUSE.x - 150, VIEW.height);
  ctx.quadraticCurveTo(LIGHTHOUSE.x - 120, LIGHTHOUSE.y - 26, LIGHTHOUSE.x - 62, LIGHTHOUSE.y - 6);
  ctx.quadraticCurveTo(LIGHTHOUSE.x, LIGHTHOUSE.y - 22, LIGHTHOUSE.x + 62, LIGHTHOUSE.y - 6);
  ctx.quadraticCurveTo(LIGHTHOUSE.x + 120, LIGHTHOUSE.y - 26, LIGHTHOUSE.x + 150, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 120, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(LIGHTHOUSE.x - 62, LIGHTHOUSE.y - 6);
  ctx.quadraticCurveTo(LIGHTHOUSE.x, LIGHTHOUSE.y - 22, LIGHTHOUSE.x + 62, LIGHTHOUSE.y - 6);
  ctx.stroke();
}

// The lighthouse: a striped tower, a gallery, and a lamp that glows warm. The
// stripes are the game's signature — cream and rust red against the dark sea.
function drawLighthouse(ctx, t, lampHot) {
  const x = LIGHTHOUSE.x;
  const baseY = LIGHTHOUSE.y - 8;
  const towerTop = 470;
  const towerW = 54;
  // Tower body with alternating bands.
  const bands = ['#f3e2c2', '#b3402e', '#f3e2c2', '#b3402e', '#f3e2c2'];
  const bandH = (baseY - towerTop) / bands.length;
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(x - towerW / 2, towerTop + i * bandH, towerW, bandH + 1);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - towerW / 2, towerTop, towerW, baseY - towerTop);
  // Gallery rail and lamp room.
  ctx.fillStyle = '#22303f';
  ctx.fillRect(x - 34, towerTop - 26, 68, 26);
  ctx.fillStyle = '#ffd98a';
  const flicker = 0.9 + Math.sin(t * 9) * 0.06 + (lampHot ? 0.25 : 0);
  ctx.globalAlpha = Math.min(1, flicker);
  ctx.fillRect(x - 22, towerTop - 52, 44, 26);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#22303f';
  ctx.beginPath();
  ctx.moveTo(x - 30, towerTop - 52);
  ctx.lineTo(x, towerTop - 68);
  ctx.lineTo(x + 30, towerTop - 52);
  ctx.closePath();
  ctx.fill();
  // Warm halo around the lamp.
  const halo = ctx.createRadialGradient(x, towerTop - 39, 4, x, towerTop - 39, 90);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.5)');
  halo.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, towerTop - 39, 90, 0, Math.PI * 2);
  ctx.fill();
}

// The beam: a bright cone from the lamp, drawn additive so it lights the fog
// and the creatures inside it. Overcharge burns hotter and wider.
function drawBeam(ctx, beam) {
  if (!beam.firing) return;
  const lx = LIGHTHOUSE.lampX;
  const ly = LIGHTHOUSE.lampY;
  const half = beam.overcharge ? BEAM.overHalfAngle : BEAM.halfAngle;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(lx, ly, 10, lx, ly, BEAM.length);
  g.addColorStop(0, beam.overcharge ? 'rgba(255, 240, 190, 0.9)' : BEAM_CORE);
  g.addColorStop(1, 'rgba(255, 176, 66, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.arc(lx, ly, BEAM.length, beam.angle - half, beam.angle + half);
  ctx.closePath();
  ctx.fill();
  // The cone's bright spine.
  ctx.strokeStyle = beam.overcharge ? 'rgba(255, 246, 214, 0.95)' : 'rgba(255, 232, 180, 0.8)';
  ctx.lineWidth = beam.overcharge ? 7 : 4;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(lx + Math.cos(beam.angle) * BEAM.length, ly + Math.sin(beam.angle) * BEAM.length);
  ctx.stroke();
  ctx.restore();
}

// One creature: a lumpy fog-body with legs, a pair of glowing eyes that show
// first in the dark, and a burn tint while the beam is on it. Hulks wear
// armor plates; splitters carry a bright core.
function drawEnemy(ctx, e, t) {
  const bob = Math.sin(t * 3 + e.wobblePhase) * 2;
  ctx.save();
  ctx.translate(e.x, e.y + bob);
  // Legs: short dark strokes that scuttle as it moves.
  ctx.strokeStyle = 'rgba(10, 14, 22, 0.9)';
  ctx.lineWidth = 3;
  const legSwing = Math.sin(e.age * 9 + e.wobblePhase) * 5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * e.radius * 0.5, e.radius * 0.4);
    ctx.lineTo(i * e.radius * 0.5 + legSwing * (i === 0 ? 0.4 : 1), e.radius + 6);
    ctx.stroke();
  }
  // Body.
  const body = ctx.createRadialGradient(-e.radius * 0.3, -e.radius * 0.3, 2, 0, 0, e.radius * 1.15);
  body.addColorStop(0, e.color);
  body.addColorStop(1, '#0a0e16');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
  ctx.fill();
  if (e.type === 'hulk') {
    ctx.strokeStyle = 'rgba(255, 233, 201, 0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.62, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.62, Math.PI + 0.3, Math.PI * 2 - 0.3);
    ctx.stroke();
  }
  if (e.type === 'splitter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes: two glowing dots aimed at the lighthouse, always the brightest thing
  // on the creature — the player spots the eyes before the body.
  const ang = Math.atan2(LIGHTHOUSE.y - e.y, LIGHTHOUSE.x - e.x);
  const ex = Math.cos(ang);
  const ey = Math.sin(ang);
  const px = -ey;
  const py = ex;
  ctx.fillStyle = e.eye;
  ctx.shadowColor = e.eye;
  ctx.shadowBlur = 10;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(ex * e.radius * 0.45 + px * side * e.radius * 0.38,
      ey * e.radius * 0.45 + py * side * e.radius * 0.38,
      Math.max(2.5, e.radius * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Burn tint + hit flash.
  if (e.burning > 0.05) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.35 * e.burning})`;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (e.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${e.flash * 0.7})`;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Health bar, only once hurt — a thin line above the body.
  if (e.hp < e.maxHp) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-w / 2, -e.radius - 12, w, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-w / 2, -e.radius - 12, w * Math.max(0, e.hp / e.maxHp), 5);
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

// --- HUD -------------------------------------------------------------------

function drawLampIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? '#ffd166' : '#2a3648';
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.lineTo(-7, -2);
  ctx.lineTo(0, -12);
  ctx.lineTo(7, -2);
  ctx.lineTo(7, 8);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHud(ctx, hud) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, big and plain: the number the whole game is about.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 6, 13, 0.55)';
  roundRect(ctx, VIEW.width / 2 - 150, 14, 300, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('S C O R E', VIEW.width / 2, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(hud.score).padStart(6, '0'), VIEW.width / 2, 62);
  if (hud.combo > 1) {
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${hud.combo}`, VIEW.width / 2, 92);
  }
  // Lives, top left, as little lamps.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(4, 6, 13, 0.55)';
  roundRect(ctx, 16, 14, 168, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#9db8d6';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', 30, 34);
  for (let i = 0; i < 3; i++) {
    drawLampIcon(ctx, 44 + i * 34, 52, i < hud.lives);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(4, 6, 13, 0.55)';
  roundRect(ctx, VIEW.width - 184, 14, 168, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#9db8d6';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 30, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(hud.wave), VIEW.width - 30, 62);
  // Lamp heat, bottom centre.
  const barW = 260;
  const barX = VIEW.width / 2 - barW / 2;
  const barY = VIEW.height - 34;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 6, 13, 0.55)';
  roundRect(ctx, barX - 70, barY - 8, barW + 140, 28, 10);
  ctx.fill();
  ctx.fillStyle = '#9db8d6';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LAMP HEAT', barX - 34, barY + 11);
  ctx.fillStyle = '#1b2a3d';
  ctx.fillRect(barX, barY, barW, 12);
  const heatColor = hud.heat > 0.85 ? '#ff5a3c' : hud.overcharge ? '#ff9d5c' : '#ffd166';
  ctx.fillStyle = heatColor;
  ctx.fillRect(barX, barY, barW * Math.min(1, hud.heat), 12);
  if (hud.locked) {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('OVERHEATED — LAMP COOLING', VIEW.width / 2, barY - 16);
  } else if (hud.overcharge) {
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('OVERCHARGE x3 POINTS', VIEW.width / 2, barY - 16);
  }
  ctx.restore();
}

// --- Overlays --------------------------------------------------------------

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(3, 5, 10, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function bigTitle(ctx, text, y, color, size) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.fillText(text, VIEW.width / 2, y);
  ctx.restore();
}

function bodyLine(ctx, text, y, color, size) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = `${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillText(text, VIEW.width / 2, y);
  ctx.restore();
}

export function drawTitle(ctx, t) {
  dimScreen(ctx, 0.45);
  bigTitle(ctx, 'THE LAST BEACON', 250, '#ffd166', 64);
  bodyLine(ctx, 'The fog sends things that hate the light.', 305, '#dbe7f5', 22);
  bodyLine(ctx, 'Aim with the mouse. Hold click to burn them where they crawl.', 338, '#dbe7f5', 22);
  bodyLine(ctx, 'A kill close to the rock pays triple. Shift overcharges the lamp —', 371, '#9db8d6', 19);
  bodyLine(ctx, 'three times the points, three times the heat.', 396, '#9db8d6', 19);
  bodyLine(ctx, 'Arrows aim too. Space fires. R restarts. P pauses.', 440, '#7fa0c4', 17);
  const pulse = 0.65 + Math.sin(t * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  bodyLine(ctx, 'CLICK OR PRESS SPACE TO BEGIN', 500, '#ffffff', 24);
  ctx.restore();
}

export function drawWaveBanner(ctx, wave, line, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  dimScreen(ctx, 0.25 * alpha);
  bigTitle(ctx, `WAVE ${wave}`, 300, '#ffd166', 58);
  bodyLine(ctx, line, 350, '#ffffff', 22);
  ctx.restore();
}

export function drawGameOver(ctx, over) {
  dimScreen(ctx, 0.6);
  bigTitle(ctx, 'THE LIGHT WENT OUT', 240, '#ff7a5c', 56);
  bodyLine(ctx, over.cause, 292, '#dbe7f5', 21);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('F I N A L   S C O R E', VIEW.width / 2, 360);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(over.score).padStart(6, '0'), VIEW.width / 2, 425);
  ctx.restore();
  bodyLine(ctx, `Waves held: ${over.wavesHeld}    Best combo: x${over.bestCombo}    Burned: ${over.kills}`, 470, '#9db8d6', 19);
  const pulse = 0.65 + Math.sin(performance.now() / 300) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  bodyLine(ctx, 'PRESS R OR CLICK TO KEEP THE LIGHT', 530, '#ffffff', 22);
  ctx.restore();
}

export function drawPaused(ctx) {
  dimScreen(ctx, 0.5);
  bigTitle(ctx, 'PAUSED', 330, '#ffffff', 52);
  bodyLine(ctx, 'Press P to keep the light burning.', 385, '#9db8d6', 20);
}

// --- Whole frame -----------------------------------------------------------

export function drawFrame(ctx, state) {
  ctx.save();
  if (state.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSea(ctx, state.time);
  drawFog(ctx, state.time, state.fogs);
  drawBeam(ctx, state.beam);
  for (const e of state.enemies) drawEnemy(ctx, e, state.time);
  drawParticles(ctx, state.particles);
  drawRock(ctx);
  drawLighthouse(ctx, state.time, state.beam.firing);
  drawPopups(ctx, state.popups);
  // A red flash at the screen's edge when something bites the rock.
  if (state.biteFlash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${state.biteFlash * 0.22})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();
  drawHud(ctx, {
    score: state.score,
    lives: state.lives,
    wave: state.wave,
    combo: state.combo,
    heat: state.beam.heatFraction,
    locked: state.beam.locked,
    overcharge: state.beam.overcharge,
  });
  if (state.phase === 'title') drawTitle(ctx, state.time);
  if (state.phase === 'banner' && state.banner) {
    drawWaveBanner(ctx, state.wave, state.banner.line, state.banner.alpha);
  }
  if (state.phase === 'gameover' && state.gameOver) drawGameOver(ctx, state.gameOver);
  if (state.phase === 'paused') drawPaused(ctx);
}
