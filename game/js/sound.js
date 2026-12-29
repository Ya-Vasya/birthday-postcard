/* =========================================================
   Sound effects and chord strums made from oscillators (Web
   Audio), no audio files. Browsers only allow sound after the
   first key press or tap, so nothing plays until then. Every
   sound goes through one volume, so mute silences them all
   (the recording in js/music.js has its own).
   ========================================================= */

const SOUNDS = {
  // each: a list of notes [wave, startFreq, endFreq, seconds, volume, delay?]
  shoot: [['square', 880, 1320, 0.07, 0.08]],
  empty: [['triangle', 160, 120, 0.08, 0.15]],
  pick: [['square', 988, 988, 0.06, 0.07], ['square', 1319, 1319, 0.1, 0.07, 0.06]],
  hurt: [['sawtooth', 300, 90, 0.25, 0.1]],
  pop: [['square', 600, 1500, 0.08, 0.07], ['triangle', 1500, 2200, 0.1, 0.06, 0.05]],
  stomp: [['square', 220, 660, 0.12, 0.09]],
  block: [['square', 392, 392, 0.05, 0.08], ['square', 784, 784, 0.12, 0.08, 0.05]],
  flash: [['square', 1760, 2637, 0.05, 0.05], ['triangle', 2637, 1200, 0.18, 0.05, 0.04]],
  deflect: [['square', 1200, 1600, 0.04, 0.05]],
  bossHit: [['square', 300, 120, 0.12, 0.1], ['triangle', 900, 600, 0.1, 0.07, 0.03]],
  gate: [['sawtooth', 110, 70, 0.3, 0.08], ['square', 220, 110, 0.15, 0.06, 0.25]],
  meow: [['triangle', 600, 900, 0.15, 0.12], ['triangle', 900, 500, 0.45, 0.12, 0.15]],
  throw: [['triangle', 700, 1400, 0.1, 0.07], ['square', 2100, 2600, 0.06, 0.04, 0.05]],
  spotlight: [['sawtooth', 80, 80, 0.12, 0.06], ['square', 440, 440, 0.08, 0.05, 0.15], ['square', 440, 440, 0.08, 0.05, 0.35]],
  highNote: [['triangle', 1047, 1568, 0.15, 0.1], ['square', 1568, 1568, 0.5, 0.05, 0.15]],
  purr: [['sawtooth', 70, 60, 0.25, 0.06], ['sawtooth', 70, 60, 0.25, 0.06, 0.3], ['sawtooth', 70, 60, 0.3, 0.06, 0.6]],
  heart: [['triangle', 523, 523, 0.08, 0.12], ['triangle', 659, 659, 0.08, 0.12, 0.07], ['triangle', 784, 784, 0.14, 0.12, 0.14]],
  // the story
  scratch: [['sawtooth', 900, 120, 0.18, 0.09], ['sawtooth', 300, 1400, 0.12, 0.07, 0.16], ['sawtooth', 700, 60, 0.3, 0.08, 0.28]],
  sequins: [['square', 2093, 2637, 0.05, 0.04], ['square', 2637, 3136, 0.05, 0.04, 0.06], ['triangle', 3136, 4186, 0.12, 0.05, 0.12]],
  sourStrum: [['sawtooth', 130, 128, 0.6, 0.05], ['sawtooth', 139, 135, 0.6, 0.05, 0.02], ['sawtooth', 185, 180, 0.6, 0.05, 0.04], ['square', 277, 262, 0.5, 0.03, 0.06]],
  giggle: [['square', 660, 880, 0.06, 0.05], ['square', 620, 830, 0.06, 0.05, 0.09], ['square', 580, 780, 0.06, 0.05, 0.18], ['square', 540, 720, 0.08, 0.05, 0.27]],
  kiss: [['triangle', 1319, 1568, 0.08, 0.1], ['triangle', 1568, 2093, 0.25, 0.1, 0.09]],
};

const Sound = {
  ctx: null,
  out: null,    // the one volume every sound goes through
  muted: false,

  init() {
    const unlock = () => {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.out = this.ctx.createGain();
          this.out.connect(this.ctx.destination);
          this.setMuted(this.muted);
        }
      }
      // some phones (iOS Safari) start the context suspended
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    };
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);
  },

  setMuted(on) {
    this.muted = on;
    if (this.out) this.out.gain.value = on ? 0 : 1;
  },

  /** A chord strummed bass first, like a guitar: notes a few ms apart, ringing out. */
  chord(name, delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    Chords.frequencies(name).forEach((f, i) => {
      const t = t0 + i * 0.03;
      for (const [wave, vol] of [['triangle', 0.09], ['square', 0.018]]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.3);
        osc.connect(gain).connect(this.out);
        osc.start(t);
        osc.stop(t + 1.35);
      }
    });
  },

  /** The chords collected so far, one after another in song order, starting after `delay` s. */
  song(names, delay = 0) {
    names.forEach((n, i) => this.chord(n, delay + i * 0.75));
  },

  play(name) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [wave, f0, f1, len, vol, delay = 0] of SOUNDS[name]) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + len);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + len);
      osc.connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + len);
    }
  },
};
