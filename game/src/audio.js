// Every sound in the game is synthesized with WebAudio — no audio files, no
// network. The beam hums while it burns, kills pop, bites thud, and each wave
// opens with a low horn. If the browser gives us no audio context, everything
// here quietly does nothing.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
  }

  // Browsers only let audio start after a gesture, so the game calls this from
  // its first click or keypress.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  // A short tone with a fast attack and a clean decay.
  tone(freq, dur, type, volume, slideTo) {
    if (!this.ctx || !this.master) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch {
      // A failed blip never stops the game.
    }
  }

  // Filtered noise: the crackle of burning fog and the thud of a bite.
  noise(dur, volume, cutoff) {
    if (!this.ctx || !this.master) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
    } catch {
      // See tone(): a failed noise never stops the game.
    }
  }

  // The beam's hum follows the firing state: it starts once and its gain rides
  // with the beam, so holding the trigger feels like holding a live lamp.
  setBeamHum(on, over) {
    if (!this.ctx || !this.master) return;
    try {
      if (on && !this.humOsc) {
        this.humOsc = this.ctx.createOscillator();
        this.humOsc.type = 'sawtooth';
        this.humOsc.frequency.value = 52;
        this.humFilter = this.ctx.createBiquadFilter();
        this.humFilter.type = 'lowpass';
        this.humFilter.frequency.value = 320;
        this.humGain = this.ctx.createGain();
        this.humGain.gain.value = 0;
        this.humOsc.connect(this.humFilter);
        this.humFilter.connect(this.humGain);
        this.humGain.connect(this.master);
        this.humOsc.start();
      }
      if (!this.humOsc || !this.humGain) return;
      const target = on ? (over ? 0.085 : 0.05) : 0;
      this.humGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
      if (on) this.humOsc.frequency.setTargetAtTime(over ? 78 : 52, this.ctx.currentTime, 0.08);
      if (!on) {
        const osc = this.humOsc;
        const gain = this.humGain;
        this.humOsc = null;
        this.humGain = null;
        window.setTimeout(() => {
          try { osc.stop(); } catch { /* already stopped */ }
          try { gain.disconnect(); } catch { /* already gone */ }
        }, 200);
      }
    } catch {
      // Audio stays optional.
    }
  }

  kill(kind) {
    if (kind === 'hulk') {
      this.tone(180, 0.28, 'triangle', 0.22, 55);
      this.noise(0.25, 0.2, 900);
    } else if (kind === 'splitter') {
      this.tone(520, 0.12, 'square', 0.1, 240);
      this.tone(760, 0.1, 'square', 0.08, 320);
    } else {
      this.tone(660, 0.09, 'triangle', 0.14, 220);
    }
  }

  bite() {
    this.tone(90, 0.4, 'sine', 0.4, 38);
    this.noise(0.3, 0.3, 400);
  }

  waveHorn() {
    this.tone(196, 0.5, 'sawtooth', 0.1, 196);
    this.tone(294, 0.5, 'sawtooth', 0.07, 294);
  }

  overheat() {
    this.tone(880, 0.16, 'square', 0.08, 440);
  }

  gameOver() {
    this.tone(392, 0.35, 'triangle', 0.16, 392);
    window.setTimeout(() => this.tone(311, 0.35, 'triangle', 0.16, 311), 220);
    window.setTimeout(() => this.tone(233, 0.7, 'triangle', 0.18, 116), 440);
  }

  click() {
    this.tone(740, 0.05, 'triangle', 0.08, 740);
  }
}
