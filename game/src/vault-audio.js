// Synthesized WebAudio sounds for The Clockmaker's Vault — no audio files.
// A find chimes higher with every link of the combo chain; a miss thuds like
// a dropped gear; the last ten seconds tick like the room itself.

export class VaultAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, delay = 0, slide = 0 } = {}) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  find(combo) {
    const step = Math.min(combo - 1, 9);
    const base = 523.25 * Math.pow(2, step / 12);
    this.tone(base, { type: 'triangle', dur: 0.22, gain: 0.2 });
    this.tone(base * 2, { type: 'sine', dur: 0.3, gain: 0.1, delay: 0.04 });
    this.tone(base * 3, { type: 'sine', dur: 0.16, gain: 0.045, delay: 0.08 });
  }

  miss() {
    this.tone(130, { type: 'square', dur: 0.16, gain: 0.07, slide: -55 });
    this.tone(72, { type: 'sine', dur: 0.24, gain: 0.16, slide: -24 });
  }

  hint() {
    for (let i = 0; i < 4; i++) {
      this.tone(880 * Math.pow(2, i / 6), { type: 'sine', dur: 0.16, gain: 0.08, delay: i * 0.07 });
    }
  }

  tick() {
    this.tone(1180, { type: 'square', dur: 0.035, gain: 0.035 });
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, { type: 'triangle', dur: 0.42, gain: 0.16, delay: i * 0.11 });
    });
  }

  lose() {
    [392, 329.63, 261.63].forEach((f, i) => {
      this.tone(f, { type: 'triangle', dur: 0.4, gain: 0.14, delay: i * 0.16 });
    });
  }

  click() {
    this.tone(660, { type: 'triangle', dur: 0.07, gain: 0.06 });
  }
}
