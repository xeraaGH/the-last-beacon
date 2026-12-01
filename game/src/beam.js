// The beam itself: where it points, how hot the lamp runs, and what it does to
// a creature caught inside the cone. Heat is the game's second resource — the
// beam is free to hold, but holding it cooks the lamp, and an overheated lamp
// locks until it cools.

import { BEAM, LIGHTHOUSE } from './config.js';

export class Beam {
  constructor() {
    this.angle = -Math.PI / 2;
    this.firing = false;
    this.overcharge = false;
    this.heat = 0; // 0..100
    this.lockedUntil = 0; // ms timestamp; firing is refused before it
    this.wasOverheated = false;
  }

  get locked() {
    return performance.now() < this.lockedUntil;
  }

  get heatFraction() {
    return this.heat / 100;
  }

  // Called every frame with the player's aim and triggers. Returns 'overheated'
  // on the exact frame the lamp locks, so the game can flash and honk once.
  update(dt, aimAngle, wantFire, wantOver, nowMs) {
    this.angle = aimAngle;
    this.overcharge = wantOver && wantFire;
    const locked = nowMs < this.lockedUntil;
    this.firing = wantFire && !locked;
    let event = null;
    if (this.firing) {
      const rate = this.overcharge ? BEAM.overHeatPerSecond : BEAM.heatPerSecond;
      this.heat += rate * dt;
      if (this.heat >= 100) {
        this.heat = 100;
        this.lockedUntil = nowMs + BEAM.overheatLockMs;
        this.firing = false;
        event = 'overheated';
      }
    } else {
      this.heat = Math.max(0, this.heat - BEAM.coolPerSecond * dt);
    }
    return event;
  }

  // Is a point inside the cone? Returns 0 outside, and 1 at the cone's heart,
  // falling to BEAM.edgeFalloff at its edge — so a creature half in the light
  // still burns, just slower.
  coneFactor(x, y) {
    const dx = x - LIGHTHOUSE.lampX;
    const dy = y - LIGHTHOUSE.lampY;
    const dist = Math.hypot(dx, dy);
    if (dist > BEAM.length) return 0;
    const half = this.overcharge ? BEAM.overHalfAngle : BEAM.halfAngle;
    let diff = Math.atan2(dy, dx) - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const ad = Math.abs(diff);
    if (ad > half) return 0;
    return 1 - (1 - BEAM.edgeFalloff) * (ad / half);
  }

  // Damage per second on a creature at a point, before the game's score math.
  dpsAt(x, y) {
    if (!this.firing) return 0;
    const factor = this.coneFactor(x, y);
    if (factor <= 0) return 0;
    const base = this.overcharge ? BEAM.dps * 3 : BEAM.dps;
    return base * factor;
  }
}
