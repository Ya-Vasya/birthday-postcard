/* =========================================================
   Personal settings, shared by the postcard (js/main.js) and
   the game (game/). Change them here, in one place.
   ========================================================= */

const CONFIG = {
  name: 'Вікторіє',         // звертання до неї (кличний відмінок): hero, letter, tab title, the game's birthday screen
  age: 28,                  // the level she reaches (previous level = age - 1)
  from: 'Принц з гітарою',  // signature in the footer and the game (the letter has its own, in index.html)

  // The Prince's own recording of the song, for the game's cutscenes. Optional:
  // until the file is there, chiptune chords play instead. Path from the site's
  // folder. Never the original record. The opening plays the part between
  // openingFrom and openingTo (seconds) over and over until Taylor cuts it
  // off; the ending plays the whole file.
  song: {
    file: 'audio/song.mp3',
    openingFrom: 0,
    openingTo: 14,
  },
};
