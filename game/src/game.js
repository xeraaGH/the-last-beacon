// The game itself: phases, waves, scoring, lives, and the frame loop's update.
// Rendering lives in render.js; this file owns every rule the player plays by.

import { BEAM, COMBO_MAX, COMBO_STEP, COMBO_WINDOW_MS, LIGHTHOUSE, PLAYER, PROXIMITY_MAX_BONUS, VIEW, waveBannerLine } from './config.js';
import { Beam } from './beam.js';
import { SoundBank } from './audio.js';
import { buildWave, distanceToLighthouse, makeEnemy, spawnPoint, stepEnemy } from './creatures.js';
import { rand, randRange } from './rng.js';

export class Game {
  constructor(input) {
    this.input = input;
    this.sounds = new SoundBank();
    this.beam = new Beam();
    this.phase = 'title'; // title | banner | playing | paused | gameover
    this.score = 0;
    this.lives = PLAYER.lives;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.enemies = [];
    this.particles = [];
    this.popups = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.banner = null;
    this.bannerTimer = 0;
    this.gameOver = null;
    this.time = 0;
    this.shake = 0;
    this.biteFlash = 0;
    this.pausedFrom = null;
    this.fogs = [];
    for (let i = 0; i < 6; i++) {
      this.fogs.push({
        x: randRange(0, VIEW.width),
        y: randRange(70, 520),
        r: randRange(180, 320),
        speed: randRange(4, 11),
      });
    }
  }

  reset() {
    this.score = 0;
    this.lives = PLAYER.lives;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.enemies = [];
    this.particles = [];
    this.popups = [];
    this.spawnQueue = [];
    this.gameOver = null;
    this.shake = 0;
    this.biteFlash = 0;
    this.beam = new Beam();
  }

  start() {
    this.reset();
    this.beginWave(1);
  }

  beginWave(wave) {
    this.wave = wave;
    this.spawnQueue = buildWave(wave);
    this.spawnTimer = 0.5;
    this.banner = { line: waveBannerLine(wave), alpha: 0 };
    this.bannerTimer = 2.4;
    this.phase = 'banner';
    this.sounds.waveHorn();
  }

  // A staged frame step for the screenshot scenes: the world drifts — fog,
  // embers, popups, creatures crawling — but nothing reads the input and the
  // beam stays exactly as the scene staged it, so the frame is repeatable.
  stageStep(dt) {
    this.time += dt;
    this._updateParticles(dt);
    this._updatePopups(dt);
    this._enemiesStep(dt);
    if (this.combo > 0) {
      this.comboTimer -= dt * 1000;
      if (this.comboTimer <= 0) this.combo = 0;
    }
  }

  // One frame of play. dt is seconds, clamped by the caller.
  update(dt, nowMs) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.biteFlash > 0) this.biteFlash = Math.max(0, this.biteFlash - dt * 1.6);
    this._updateParticles(dt);
    this._updatePopups(dt);
    if (this.phase === 'banner') {
      this.bannerTimer -= dt;
      if (this.banner) this.banner.alpha = Math.min(1, this.banner.alpha + dt * 2.2);
      this._spawnStep(dt);
      this._enemiesStep(dt);
      if (this.bannerTimer <= 0) {
        this.banner = null;
        this.phase = 'playing';
      }
      return;
    }
    if (this.phase !== 'playing') return;
    this.input.update(dt);
    const event = this.beam.update(dt, this.input.aimAngle, this.input.firing, this.input.overcharge, nowMs);
    if (event === 'overheated') {
      this.sounds.overheat();
      this.addPopup(LIGHTHOUSE.lampX, LIGHTHOUSE.lampY - 110, 'LAMP OVERHEATED', '#ff5a3c');
    }
    this.sounds.setBeamHum(this.beam.firing, this.beam.overcharge);
    this._spawnStep(dt);
    this._enemiesStep(dt);
    this._beamStep(dt);
    if (this.combo > 0) {
      this.comboTimer -= dt * 1000;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
      const bonus = 250 * this.wave;
      this.score += bonus;
      this.addPopup(VIEW.width / 2, 200, `WAVE CLEAR  +${bonus}`, '#ffd166');
      this.beginWave(this.wave + 1);
    }
  }

  _spawnStep(dt) {
    if (this.spawnQueue.length === 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const next = this.spawnQueue.shift();
    const at = spawnPoint();
    this.enemies.push(makeEnemy(next.type, at.x, at.y, this.wave));
    this.spawnTimer = next.delay;
  }

  _enemiesStep(dt) {
    const survivors = [];
    for (const e of this.enemies) {
      const stillComing = stepEnemy(e, dt);
      if (!stillComing) {
        this._bitten(e);
      } else {
        survivors.push(e);
      }
    }
    this.enemies = survivors;
  }

  // The beam's damage, applied every frame: a creature inside the cone loses
  // hit points, throws embers, and dies the moment its health runs out.
  _beamStep(dt) {
    if (!this.beam.firing) {
      for (const e of this.enemies) e.burning = Math.max(0, e.burning - dt * 4);
      return;
    }
    for (const e of this.enemies) {
      const dps = this.beam.dpsAt(e.x, e.y);
      if (dps > 0) {
        e.hp -= dps * dt;
        e.burning = Math.min(1, e.burning + dt * 6);
        e.flash = 0.35;
        if (Math.random() < dt * 22) this._ember(e);
        if (e.hp <= 0) this._kill(e);
      } else {
        e.burning = Math.max(0, e.burning - dt * 4);
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  // What a kill pays: the creature's base, more for a close burn, triple while
  // overcharged, and a combo that grows with every chained kill.
  _kill(e) {
    this.kills++;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboTimer = COMBO_WINDOW_MS;
    const dist = distanceToLighthouse(e);
    const proximity = 1 + (1 - Math.min(1, dist / BEAM.length)) * PROXIMITY_MAX_BONUS;
    const over = this.beam.overcharge ? 3 : 1;
    const comboMult = 1 + Math.min(COMBO_MAX - 1, (this.combo - 1) * COMBO_STEP);
    const points = Math.round(e.score * proximity * over * comboMult);
    this.score += points;
    const label = over > 1 ? `+${points} x3` : `+${points}`;
    this.addPopup(e.x, e.y - e.radius - 8, label, over > 1 ? '#ff9d5c' : '#ffffff');
    this._burst(e.x, e.y, e.color, e.type === 'hulk' ? 26 : 14);
    this.sounds.kill(e.type);
    if (e.type === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const mite = makeEnemy('mite', e.x + randRange(-14, 14), e.y + randRange(-14, 14), this.wave);
        this.enemies.push(mite);
      }
      this.addPopup(e.x, e.y + 18, 'IT SPLIT', '#5cc8ff');
    }
  }

  // A creature reached the rock: it costs a life, the screen shakes, and the
  // game says plainly what got through and why.
  _bitten(e) {
    this.lives--;
    this.shake = 16;
    this.biteFlash = 1;
    this.combo = 0;
    this._burst(e.x, e.y, '#ff5a3c', 20);
    this.sounds.bite();
    const names = { skitterer: 'A skitterer', crawler: 'A crawler', hulk: 'A hulk', splitter: 'A splitter', mite: 'A mite' };
    const cause = `${names[e.type] ?? 'Something'} slipped past the beam and bit the rock.`;
    if (this.lives <= 0) {
      this._endGame(cause);
    } else {
      this.addPopup(LIGHTHOUSE.x, LIGHTHOUSE.y - 130, cause, '#ff7a5c');
    }
  }

  _endGame(cause) {
    this.phase = 'gameover';
    this.beam.firing = false;
    this.sounds.setBeamHum(false, false);
    this.sounds.gameOver();
    this.gameOver = {
      score: this.score,
      wavesHeld: this.wave - 1,
      bestCombo: this.bestCombo,
      kills: this.kills,
      cause,
    };
  }

  _ember(e) {
    this.particles.push({
      x: e.x + randRange(-e.radius, e.radius),
      y: e.y + randRange(-e.radius, e.radius),
      vx: randRange(-30, 30),
      vy: randRange(-70, -10),
      size: randRange(2, 4.5),
      color: '#ffb347',
      life: randRange(0.3, 0.7),
      maxLife: 0.7,
    });
  }

  _burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = randRange(0, Math.PI * 2);
      const speed = randRange(40, 190);
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        size: randRange(2, 5),
        color,
        life: randRange(0.35, 0.8),
        maxLife: 0.8,
      });
    }
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  _updatePopups(dt) {
    for (const p of this.popups) {
      p.y -= 34 * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
  }
}
