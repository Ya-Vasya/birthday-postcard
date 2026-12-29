/* =========================================================
   Test driver: only with ?test in the URL. The game then
   starts no loop and no level; tests load tiny maps, press
   buttons and step the game one fixed step at a time through
   window.GameDriver, and read what the player would see.
   Run the tests with `npm test` from the project folder.
   ========================================================= */

if (TEST_MODE) {
  const SCREENS = {
    title: 'titleCard', play: 'playing', paused: 'paused', dying: 'dying',
    complete: 'levelComplete', select: 'levelSelect', dialog: 'dialog', cutscene: 'cutscene', birthday: 'birthday',
  };
  const HOLD = 'test';
  const TAP = 'test-tap'; // own source, so a tap never lets go of a hold
  let taps = new Set();

  /** Let go of every button, so nothing carries over into what the test sets up next. */
  const freshInput = () => {
    Input.releaseAll();
    Input.endStep();
    taps = new Set();
  };

  const snapshot = () => {
    const p = state.player;
    const shared = {
      screen: SCREENS[state.mode] || state.mode,
      chords: [...Progress.chords],
      saved: Save.read(),
      text: Screens.text(),
      cutscene: Cutscene.name,
      // the line in the dialog box (a cutscene's or a boss's): done once it's all typed
      dialog: DialogBox.current(),
      muted: Progress.muted,
      music: Music.state(),
    };
    // no level loaded yet (the level select, the opening, a replayed ending): only the screen
    if (!p && ['select', 'cutscene', 'birthday'].includes(state.mode)) return shared;
    if (!p) throw new Error('GameDriver: load a level or boot first');
    return {
      ...shared,
      level: state.levelNumber,
      hearts: p.hearts,
      maxHearts: MAX_HEARTS,
      petals: state.petals,
      player: {
        x: p.x, y: p.y, vx: p.vx, vy: p.vy,
        facing: p.facing,
        onGround: p.onGround,
        blinking: p.invuln > 0,
      },
      enemies: Enemies.list.map((e) => ({
        type: e.type, x: e.x, y: e.y, health: e.health, active: e.active, facing: e.dir, state: e.state,
      })),
      projectiles: Projectiles.list.map((s) => ({ type: s.type, x: s.x, y: s.y, vx: s.vx })),
      boss: Bosses.current ? {
        type: Bosses.current.type,
        phase: Bosses.current.phase,
        health: Bosses.current.health,
        maxHealth: Bosses.current.maxHealth,
        vulnerable: Bosses.current.vulnerable,
        arenaClosed: state.level.arenaClosed,
        x: Bosses.current.x,
        y: Bosses.current.y,
        ...Bosses.current.details(),
      } : null,
      endChords: Pickups.endChords.map((c) => ({ x: c.x, y: c.y })),
      flowers: Pickups.flowers.map((f) => ({ type: f.type, x: f.x, y: f.y })),
      flowersLeft: Pickups.flowers.length,
      chordBlocks: state.level.chordBlocks(),
      platforms: state.level.movers.map((m) => ({ x: m.x, y: m.y })),
      heartPickups: Pickups.hearts.map((h) => ({ x: h.x, y: h.y })),
      checkpointReached: state.checkpoint.reached,
    };
  };

  window.GameDriver = {
    /** def: { map: [...rows], level?: number, petals?: number, enemies?: { type: weight }, chords?: [first, end], boss?: type } */
    load(def) {
      freshInput();
      loadProgress();
      startLevel(def, def.level || 1, def.petals || 0); // also hides the pause menu and any screen
      draw();
      return snapshot();
    },

    press(action) { Input.press(HOLD, action); },
    release(action) { Input.release(HOLD, action); },
    /** Held for the next game step only. */
    tap(action) { Input.press(TAP, action); taps.add(action); },

    step(n = 1) {
      for (let i = 0; i < n; i++) {
        update(STEP);
        Input.endStep();
        for (const a of taps) Input.release(TAP, a);
        taps.clear();
      }
      draw();
      return snapshot();
    },

    /** Open the game the way she does: saved progress decides the first screen. */
    boot() {
      freshInput();
      boot();
      draw();
      return snapshot();
    },

    snapshot,
    /** A level definition as the game has it (levels 1–5), for checks on the level files. */
    levelInfo(n) { return LEVELS[n] ? JSON.parse(JSON.stringify(LEVELS[n])) : null; },
    /** The shared personal settings (js/settings.js): her name, his signature, the song. */
    settings() { return JSON.parse(JSON.stringify(CONFIG)); },
    seed(n) { Rng.seed(n); },
    savedProgress() { return Save.read(); },
    clearSave() { Save.clear(); },
  };
}
