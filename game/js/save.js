/* =========================================================
   Saved progress in localStorage under one key: unlocked
   level numbers, collected chord names, whether she has seen
   the ending and whether the sound is muted, plus a version
   number so the format can change. A broken, old or unknown
   save is ignored and the game starts fresh. The postcard
   loads this file too: its teaser asks Save.started() to
   offer «ПРОДОВЖИТИ» instead of «НАТИСНИ СТАРТ».
   ========================================================= */

const SAVE_VERSION = 1;

/** A save in the current format; anything else counts as no save. */
function isCurrentSave(s) {
  return !!s && s.version === SAVE_VERSION && Array.isArray(s.unlocked) && Array.isArray(s.chords);
}

const Save = {
  KEY: 'chordQuest.save',

  /** What's stored, as stored (null when nothing or unreadable). */
  read() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) { /* storage blocked or full */ }
  },

  clear() {
    try { localStorage.removeItem(this.KEY); } catch (e) { /* storage blocked */ }
  },

  /** Has she got anywhere: a level past the first open, or a chord? */
  started() {
    const s = this.read();
    return isCurrentSave(s) && (s.unlocked.some((n) => n > 1) || s.chords.length > 0);
  },
};

/* Her progress through the game: which levels she can pick, which chords she has, the ending, mute. */
const Progress = {
  unlocked: [1],
  chords: [],
  endingSeen: false,
  muted: false,

  /** Read the save; anything that isn't a valid current-version save means a fresh start. */
  load() {
    const s = Save.read();
    const valid = isCurrentSave(s);
    this.unlocked = valid ? s.unlocked.filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVEL_COUNT) : [];
    if (!this.unlocked.includes(1)) this.unlocked.push(1);
    this.unlocked.sort((a, b) => a - b);
    this.chords = valid ? Chords.inSongOrder(s.chords) : [];
    this.endingSeen = !!valid && s.endingSeen === true;
    this.muted = !!valid && s.muted === true;
  },

  /** Nothing done yet: only level 1 and no chords. */
  isFresh() {
    return this.unlocked.length === 1 && this.chords.length === 0;
  },

  addChord(name) {
    this.chords = Chords.inSongOrder([...this.chords, name]);
    this.save();
  },

  /** Level n is done: the next one opens. */
  finishLevel(n) {
    if (n + 1 <= LEVEL_COUNT && !this.unlocked.includes(n + 1)) {
      this.unlocked = [...this.unlocked, n + 1].sort((a, b) => a - b);
    }
    this.save();
  },

  /** She has reached the ending: it can be watched again from the level select. */
  markEndingSeen() {
    this.endingSeen = true;
    this.save();
  },

  setMuted(on) {
    this.muted = on;
    this.save();
  },

  /** Start over from scratch (mute stays as she set it). */
  reset() {
    Save.clear();
    this.unlocked = [1];
    this.chords = [];
    this.endingSeen = false;
    if (this.muted) this.save();
  },

  save() {
    Save.write({
      version: SAVE_VERSION,
      unlocked: this.unlocked,
      chords: this.chords,
      endingSeen: this.endingSeen,
      muted: this.muted,
    });
  },
};
