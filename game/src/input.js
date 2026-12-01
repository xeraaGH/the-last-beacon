// Mouse and keyboard, translated into one aim and two triggers. The mouse aims
// the beam wherever it points; the arrow keys nudge the aim for players who
// would rather not touch the mouse. Every press answers in the same frame the
// game reads it — there is no input queue and no smoothing lag on the aim.

import { VIEW } from './config.js';

export class Input {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction; // start / restart / dismiss, called on a press
    this.mouseX = VIEW.width / 2;
    this.mouseY = 120;
    this.aimAngle = -Math.PI / 2;
    this.firing = false;
    this.overcharge = false;
    this.usingMouse = true;
    this.keys = new Set();
    this._bind(canvas);
  }

  _toLogical(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  _bind(canvas) {
    canvas.addEventListener('mousemove', (event) => {
      const p = this._toLogical(event);
      this.mouseX = p.x;
      this.mouseY = p.y;
      this.usingMouse = true;
      this._aimFromPoint(p.x, p.y);
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) this.firing = true;
      if (event.button === 2) this.overcharge = true;
      this.onAction('press');
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.firing = false;
      if (event.button === 2) this.overcharge = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'Space') {
        this.firing = true;
        this.onAction('press');
        event.preventDefault();
      }
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') this.overcharge = true;
      if (event.code === 'KeyR') this.onAction('restart');
      if (event.code === 'Enter') this.onAction('press');
      if (event.code === 'KeyP') this.onAction('pause');
      if (event.code === 'ArrowLeft' || event.code === 'ArrowRight' ||
          event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
      if (event.code === 'Space') this.firing = false;
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') this.overcharge = false;
    });
    window.addEventListener('blur', () => {
      this.firing = false;
      this.overcharge = false;
      this.keys.clear();
    });
  }

  // The lamp sits at (lampX, lampY); the aim is the angle from it to the point.
  _aimFromPoint(x, y) {
    this.aimAngle = Math.atan2(y - 498, x - 640);
  }

  // Arrow keys rotate the aim in place; the mouse takes over again the moment
  // it moves.
  update(dt) {
    const speed = 2.6 * dt;
    if (this.keys.has('ArrowLeft') || this.keys.has('ArrowUp')) this.aimAngle -= speed;
    if (this.keys.has('ArrowRight') || this.keys.has('ArrowDown')) this.aimAngle += speed;
    if (!this.usingMouse) {
      // Keyboard-only players still see where the beam points: nothing to do,
      // the angle already moved.
    }
  }
}
