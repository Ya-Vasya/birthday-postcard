/* =========================================================
   The song in the cutscenes. The Prince's own recording
   (CONFIG.song in js/settings.js) when the file is there:
   the opening plays its first bars, the ending the whole
   file. Missing, not loaded yet or blocked: chiptune chords
   in song order stand in. The opening's bars go round until
   the cutscene stops them (Taylor's record scratch).

   Music keeps its own clock in game time (update(dt)), so a
   cutscene waiting for the song to end waits the same number
   of game steps every time, whatever the audio is doing.
   ========================================================= */

const BEAT = 0.8;          // s between chiptune strums
const STRUMS_PER_CHORD = 2;
// the opening's first bars play over and over until Taylor cuts them off (music: 'stop')
const LOOPS = { opening: true, ending: false };
const CHIPTUNE = {
  opening: { chords: ['C', 'Cmaj7', 'C7', 'Cmaj7'] }, // the song's intro
  // the whole song: every chord once, back home on C
  ending: { chords: [...Chords.names, 'C'] },
};
const RING_OUT = 1.6;      // s the last chiptune strum rings before the song is over

const Music = {
  recording: 'missing', // 'loading' | 'ready' | 'missing'
  audio: null,
  playing: null,        // { section, source, t, length, strum }
  muted: false,

  /** Start loading the recording (a path from the site's folder). */
  init(song) {
    if (!song || !song.file) return;
    const a = new Audio();
    a.preload = 'auto';
    this.recording = 'loading';
    a.addEventListener('loadedmetadata', () => {
      this.recording = Number.isFinite(a.duration) && a.duration > 0 ? 'ready' : 'missing';
    });
    a.addEventListener('error', () => { this.recording = 'missing'; });
    a.src = new URL(`../${song.file}`, location.href).href;
    this.audio = a;
    this.song = song;
    // a hidden page stops the game (and its clock), so the recording waits too
    document.addEventListener('visibilitychange', () => {
      if (!this.playing || this.playing.source !== 'recording') return;
      if (document.hidden) a.pause();
      else a.play().catch(() => {});
    });
  },

  /** Play a section of the song: 'opening' or 'ending'. */
  play(section) {
    this.stop();
    if (this.recording === 'ready') this.playRecording(section);
    else this.playChiptune(section);
  },

  playRecording(section) {
    const a = this.audio;
    const from = section === 'opening' ? this.song.openingFrom || 0 : 0;
    const to = section === 'opening' ? Math.min(this.song.openingTo ?? Infinity, a.duration) : a.duration;
    const playing = { section, source: 'recording', t: 0, from, length: Math.max(0, to - from) };
    this.playing = playing;
    a.muted = this.muted;
    a.currentTime = from;
    // blocked (no tap yet) or broken: the chiptune takes over from here
    a.play().catch(() => {
      if (this.playing !== playing) return;
      this.playChiptune(section);
    });
  },

  playChiptune(section) {
    const tune = CHIPTUNE[section];
    const strums = tune.chords.length * STRUMS_PER_CHORD;
    this.playing = {
      section,
      source: 'chiptune',
      t: 0,
      length: LOOPS[section] ? Infinity : (strums - 1) * BEAT + RING_OUT,
      strum: 0,
    };
  },

  update(dt) {
    const p = this.playing;
    if (!p) return;
    p.t += dt;
    if (p.source === 'chiptune') {
      const tune = CHIPTUNE[p.section];
      const total = tune.chords.length * STRUMS_PER_CHORD;
      while (p.strum * BEAT <= p.t && (LOOPS[p.section] || p.strum < total)) {
        const i = Math.floor(p.strum / STRUMS_PER_CHORD) % tune.chords.length;
        Sound.chord(tune.chords[i]);
        p.strum++;
      }
    }
    if (p.t < p.length) return;
    if (LOOPS[p.section] && p.length > 0) {
      // the recording's bars again, from the start of the section
      p.t -= p.length;
      this.audio.currentTime = p.from;
    } else {
      this.stop();
    }
  },

  stop() {
    if (this.playing && this.playing.source === 'recording') this.audio.pause();
    this.playing = null;
  },

  isPlaying() {
    return !!this.playing;
  },

  setMuted(on) {
    this.muted = on;
    if (this.audio) this.audio.muted = on;
  },

  /** For the test driver: what plays now and whether the recording is there. */
  state() {
    const p = this.playing;
    return { recording: this.recording, playing: p ? { section: p.section, source: p.source } : null };
  },
};
