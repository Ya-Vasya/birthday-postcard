/* =========================================================
   The 12 chords of the song, in song order, with the notes
   of each guitar shape, bass first. Two or three per level.
   Playing with a capo? Set CAPO to its fret and every chord
   shifts up to match.
   ========================================================= */

const CAPO = 0;

const SONG_CHORDS = [
  { name: 'C', notes: ['C3', 'E3', 'G3', 'C4', 'E4'] },
  { name: 'Cmaj7', notes: ['C3', 'E3', 'G3', 'B3', 'E4'] },
  { name: 'C7', notes: ['C3', 'E3', 'G3', 'Bb3', 'E4'] },
  { name: 'F', notes: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'] },
  { name: 'Dm', notes: ['D3', 'A3', 'D4', 'F4'] },
  { name: 'G', notes: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'] },
  { name: 'Am', notes: ['A2', 'E3', 'A3', 'C4', 'E4'] },
  { name: 'C/B', notes: ['B2', 'E3', 'G3', 'C4', 'E4'] },
  { name: 'Am7', notes: ['A2', 'E3', 'G3', 'C4', 'E4'] },
  { name: 'C/G', notes: ['G2', 'C3', 'E3', 'G3', 'C4', 'E4'] },
  { name: 'Fmaj7', notes: ['F2', 'A2', 'C3', 'E3', 'A3'] },
  { name: 'Gadd4', notes: ['G2', 'B2', 'C3', 'D3', 'G3'] },
];

const Chords = {
  names: SONG_CHORDS.map((c) => c.name),

  isChord(name) { return this.names.includes(name); },

  /** The names given, without repeats, in song order. */
  inSongOrder(names) {
    return this.names.filter((n) => names.includes(n));
  },

  /** Frequencies (Hz) of a chord's notes, bass first, shifted by the capo. */
  frequencies(name) {
    const chord = SONG_CHORDS.find((c) => c.name === name);
    return chord ? chord.notes.map((n) => noteFrequency(n, CAPO)) : [];
  },
};

const NOTE_STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'Bb3' -> Hz, A4 = 440, raised by `shift` semitones. */
function noteFrequency(note, shift = 0) {
  const [, letter, accidental, octave] = note.match(/^([A-G])(b|#)?(\d)$/);
  const semis = NOTE_STEPS[letter] + (accidental === 'b' ? -1 : accidental === '#' ? 1 : 0);
  const midi = 12 * (Number(octave) + 1) + semis + shift;
  return 440 * 2 ** ((midi - 69) / 12);
}
