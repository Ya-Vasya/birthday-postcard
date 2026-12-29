/* =========================================================
   Background music in the levels: an 8-bit loop going round
   and round while she plays (title card, level, boss lines),
   held while the game is paused or the page is hidden, and
   quiet in the cutscenes and on the screens between levels
   (they have their own music: js/music.js, chord strums).

   It plays through Web Audio, looped on the decoded sound,
   so the loop has no gap; and through Sound's volume, so the
   mute button silences it too. Nothing plays before the
   first key press or tap (browsers ask for one).
   ========================================================= */

const BGM_FILE = 'audio/overworld.mp3'; // from the game's folder
const BGM_VOLUME = 0.4;

const Bgm = {
  data: null,     // the file's bytes, until there's an audio context to decode them
  buffer: null,   // the decoded loop
  decoding: false,
  source: null,   // the playing loop, if any
  gain: null,
  startedAt: 0,   // ctx time the loop would have started at from position 0
  offset: 0,      // s into the loop where it stopped: it goes on from there

  /** Start fetching the file. */
  init() {
    fetch(new URL(BGM_FILE, location.href).href)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((data) => { this.data = data; })
      .catch(() => { /* no file, no music: the game plays on */ });
  },

  /** Called every step: should the loop be playing now? */
  update(on) {
    const ctx = Sound.ctx;
    if (!ctx) return;
    if (!this.buffer) {
      this.decode(ctx);
      return;
    }
    on = on && !document.hidden;
    if (on && !this.source) this.start(ctx);
    else if (!on && this.source) this.hold(ctx);
  },

  decode(ctx) {
    if (!this.data || this.decoding) return;
    this.decoding = true;
    ctx.decodeAudioData(this.data).then(
      (buffer) => { this.buffer = buffer; this.data = null; },
      () => { this.data = null; },
    );
  },

  start(ctx) {
    if (!this.gain) {
      this.gain = ctx.createGain();
      this.gain.gain.value = BGM_VOLUME;
      this.gain.connect(Sound.out);
    }
    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.loop = true;
    src.connect(this.gain);
    src.start(0, this.offset);
    this.startedAt = ctx.currentTime - this.offset;
    this.source = src;
  },

  /** Stop where it is, to go on from there next time. */
  hold(ctx) {
    this.offset = (ctx.currentTime - this.startedAt) % this.buffer.duration;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  },

  /** From the top next time (a new level). */
  rewind() {
    if (this.source) this.hold(Sound.ctx);
    this.offset = 0;
  },
};

// a hidden page stops the game loop, so the music has to stop here, not in update()
document.addEventListener('visibilitychange', () => {
  if (document.hidden && Bgm.source) Bgm.hold(Sound.ctx);
});
