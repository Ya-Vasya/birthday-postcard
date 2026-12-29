/* =========================================================
   Game: main loop, screens (opening cutscene → title card →
   playing → level complete → next title card … → ending
   cutscene → birthday screen, plus pause and level select),
   camera, background, combat, chord blocks and checkpoints,
   pits and respawns, boss fights and their short lines,
   scaling to the screen.
   ========================================================= */

const STEP = 1 / 60;           // fixed game step
const DEBUG = new URLSearchParams(location.search).has('debug');
// ?sandbox: the engine test map, a developer playground (not in the level select)
const SANDBOX = new URLSearchParams(location.search).has('sandbox');
// ?test: no loop, no level; tests drive the game (js/test-driver.js)
const TEST_MODE = new URLSearchParams(location.search).has('test');

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
ctx.imageSmoothingEnabled = false;

/* ---------- Game state ---------- */
const state = {
  level: null,
  levelNumber: 1,
  player: null,
  cam: { x: 0, y: 0 },
  petals: 0,
  shotCooldown: 0,
  checkpoint: null,  // { x, y, petals, reached }: where she comes back after losing all hearts
  mode: 'play',      // cutscene | title | play | dialog | paused | dying | complete | birthday | select
  dialog: null,      // { lines, i }: boss lines showing in the dialog box over the level
  introSeen: false,  // the boss intro plays once per level, not after every restart
  timer: 0,
  selected: 1,       // highlighted level in the level select
  time: 0,
};

function startLevel(def, number, petals = 0) {
  state.level = new Level(def);
  state.levelNumber = number;
  state.checkpoint = { ...state.level.start, petals, reached: false };
  state.player = new Player(state.checkpoint.x, state.checkpoint.y);
  state.petals = petals;
  state.shotCooldown = 0;
  state.mode = 'play';
  Screens.show(null);
  pauseEl.hidden = true;
  Pickups.load(state.level);
  Signs.load(state.level);
  Enemies.load(state.level, def.enemies);
  Bosses.load(state.level);
  state.dialog = null;
  DialogBox.close();
  state.introSeen = false;
  Projectiles.clear();
  Fx.clear();
  snapCamera();
}

/* ---------- Camera ---------- */
function cameraTarget() {
  const p = state.player;
  const lv = state.level;
  let x = p.cx + p.facing * 24 - VIEW_W / 2;
  let y = p.cy - VIEW_H * 0.58;
  // in a closed boss arena the camera stays inside it (and its walls)
  let minX = 0, maxX = lv.pxW - VIEW_W;
  if (lv.arenaClosed) {
    maxX = Math.min(maxX, Math.max(0, lv.arena.right + TILE - VIEW_W));
    minX = Math.min(lv.arena.left - TILE, maxX);
  }
  x = Math.max(minX, Math.min(maxX, x));
  // short levels sit on the bottom edge; tall ones scroll
  y = lv.pxH <= VIEW_H ? lv.pxH - VIEW_H : Math.max(0, Math.min(lv.pxH - VIEW_H, y));
  return { x, y };
}
function snapCamera() {
  const t = cameraTarget();
  state.cam.x = t.x;
  state.cam.y = t.y;
}
function updateCamera(dt) {
  const t = cameraTarget();
  state.cam.x += (t.x - state.cam.x) * Math.min(1, dt * 6);
  state.cam.y += (t.y - state.cam.y) * Math.min(1, dt * 4);
}

/* ---------- Screens ---------- */
const TITLE_TIME = 3.5;      // s the title card stays up on its own
const SKIP_DELAY = 0.3;      // s before a button press can skip the title card
const COMPLETE_DELAY = 0.6;  // s before the level complete screen takes a button press

// the background music plays while a level is on screen; the screens between and the cutscenes have their own
const LEVEL_MUSIC_MODES = new Set(['title', 'play', 'dialog', 'dying']);

/** Start level n the way the game does: behind its title card. */
function beginLevel(n) {
  Bgm.rewind(); // every level starts the music from the top
  startLevel(LEVELS[n], n);
  state.mode = 'title';
  state.timer = TITLE_TIME;
  Screens.show('title', LEVELS[n]);
}

function skipTitle() {
  if (state.mode !== 'title') return;
  state.mode = 'play';
  Screens.show(null);
}

/** The end chord: her last chord of the level, and the level is done. */
function finishLevel() {
  const def = state.level.def;
  const chord = (def.chords || []).at(-1);
  if (chord) {
    Progress.addChord(chord);
    Sound.chord(chord);
  }
  Progress.finishLevel(state.levelNumber);
  if (state.levelNumber === LEVEL_COUNT) {
    Progress.markEndingSeen();
    playEnding();
    return;
  }
  state.mode = 'complete';
  state.timer = COMPLETE_DELAY;
  Screens.show('complete', { prince: def.prince, chords: Progress.chords });
  Sound.song(Progress.chords, 1.4); // after the end chord has rung out
}

/* ---------- The story: cutscenes and the birthday screen ---------- */
const BIRTHDAY_DELAY = 2; // s before a button press can leave the birthday screen

function playCutscene(name, then) {
  if (state.mode === 'paused') setPaused(false);
  state.mode = 'cutscene';
  state.dialog = null;
  Screens.show(null);
  Input.releaseAll();
  Cutscene.start(name, then);
}

/** A new game: Taylor steals the chords, then level 1. */
function playOpening() {
  playCutscene('opening', () => beginLevel(1));
}

/** All twelve chords are home: the Prince plays the song, then the birthday screen. */
function playEnding() {
  playCutscene('ending', showBirthday);
}

function showBirthday() {
  state.mode = 'birthday';
  state.timer = BIRTHDAY_DELAY;
  Screens.show('birthday', { name: CONFIG.name, from: CONFIG.from });
}

/** «◀ ДО ЛИСТІВКИ»: back to the postcard's quest section. */
function backToPostcard() {
  location.href = '../index.html#quest';
}

/* ---------- Mute ---------- */
function applyMute() {
  Sound.setMuted(Progress.muted);
  Music.setMuted(Progress.muted);
  Hud.setMuted(Progress.muted);
}

function toggleMute() {
  Progress.setMuted(!Progress.muted);
  applyMute();
}

/** Read the save and set the sound the way she left it. */
function loadProgress() {
  Progress.load();
  applyMute();
}

/** On from the level complete screen: the next level, or the level select after the last one built. */
function continueGame() {
  if (state.mode !== 'complete') return;
  const next = state.levelNumber + 1;
  if (LEVELS[next]) beginLevel(next);
  else openLevelSelect();
}

/** Levels she can start from the level select: unlocked and built. */
function playableLevels() {
  return Progress.unlocked.filter((n) => LEVELS[n]);
}

/** What the level select offers: the playable levels, then the ending once she's seen it. */
function selectable() {
  return Progress.endingSeen ? [...playableLevels(), 'ending'] : playableLevels();
}

function openLevelSelect() {
  if (state.mode === 'paused') setPaused(false);
  const open = playableLevels();
  state.mode = 'select';
  state.selected = open[open.length - 1];
  Screens.show('select', {
    unlocked: Progress.unlocked, playable: open, levels: LEVELS, selected: state.selected, ending: Progress.endingSeen,
  });
}

/** n: a level number, or 'ending' to watch the ending again. */
function chooseLevel(n) {
  if (state.mode !== 'select' || !selectable().includes(n)) return;
  if (n === 'ending') playEnding();
  else beginLevel(n);
}

/** Move the level select highlight by one entry. */
function moveSelection(dir) {
  const open = selectable();
  const i = Math.max(0, Math.min(open.length - 1, open.indexOf(state.selected) + dir));
  state.selected = open[i];
  Screens.highlight(state.selected);
}

/** Wipe the save and play the story again, from the opening. */
function startOver() {
  Progress.reset();
  playOpening();
}

/** Opening the game: a new game starts with the opening; saved progress goes to the level select. */
function boot() {
  loadProgress();
  if (Progress.isFresh()) playOpening();
  else openLevelSelect();
}

function updateScreens(dt) {
  state.timer -= dt;
  if (state.mode === 'title') {
    const skip = Input.pressed('jump') || Input.pressed('shoot');
    if (state.timer <= 0 || (skip && state.timer < TITLE_TIME - SKIP_DELAY)) skipTitle();
  } else if (state.mode === 'complete') {
    if (state.timer <= 0 && Input.pressed('jump')) continueGame();
  } else if (state.mode === 'birthday') {
    // left / right pick a button, jump presses it
    if (Input.pressed('left') || Input.pressed('right')) Screens.toggleBirthdayFocus();
    if (state.timer <= 0 && Input.pressed('jump')) Screens.pressBirthdayButton();
  } else if (state.mode === 'select') {
    if (Input.pressed('left')) moveSelection(-1);
    if (Input.pressed('right') || Input.pressed('down')) moveSelection(1);
    if (Input.pressed('jump')) chooseLevel(state.selected);
  }
}

/* ---------- Update ---------- */
function update(dt) {
  state.time += dt;
  if (Input.pressed('mute')) toggleMute();
  Music.update(dt);
  Bgm.update(LEVEL_MUSIC_MODES.has(state.mode));

  if (state.mode === 'cutscene') {
    Cutscene.update(dt); // pause skips it
    return;
  }
  if (Input.pressed('pause')) {
    setPaused(state.mode !== 'paused');
    return;
  }
  if (state.mode === 'paused') return;
  if (state.mode === 'dialog') {
    updateDialog(dt);
    updateCamera(dt); // the world stands still, but the camera finds the speaker
    return;
  }
  if (state.mode === 'title' || state.mode === 'complete' || state.mode === 'birthday' || state.mode === 'select') {
    updateScreens(dt);
    return;
  }

  const p = state.player;

  if (state.mode === 'dying') {
    // out of hearts: short pause, fade, back to the checkpoint with full hearts
    state.timer -= dt;
    if (state.timer <= 0) {
      p.hearts = MAX_HEARTS;
      p.respawn(state.checkpoint.x, state.checkpoint.y);
      state.petals = state.checkpoint.petals;
      state.mode = 'play';
      // lost in the arena: the fight starts over, not the level
      if (state.level.arenaClosed) Bosses.restartFight();
      Projectiles.clear();
      Fx.clear();
      snapCamera();
    }
    return;
  }

  state.level.updateMovers(dt);
  p.carry(state.level);
  p.update(dt, state.level, Fx);
  bonkChordBlock();
  enterArena();
  Pickups.update(dt);
  state.petals = Pickups.collect(p, state.petals);
  Pickups.collectHearts(p);
  if (Pickups.touchesEndChord(p)) {
    finishLevel();
    return;
  }
  shoot(dt);
  Projectiles.update(dt, state.level, state.cam);
  Enemies.update(dt, state.level, { player: p, cam: state.cam });
  Bosses.update(dt, state.level, { player: p, cam: state.cam });
  petalsMeetFlashes();
  petalHits();
  petalsHitBoss();
  hostileHits();
  touchEnemies();
  touchBoss();
  Fx.update(dt);

  // fell into a pit: lose a heart, back on the ledge
  if (p.y > state.level.pxH + 32) {
    if (p.hurt()) Sound.play('hurt');
    if (p.hearts > 0) {
      p.returnToSafe();
      snapCamera();
    }
  }

  if (p.hearts <= 0) {
    state.mode = 'dying';
    state.timer = 1.2;
  } else {
    // a boss's lines wait until she's sure to stay: out of hearts, the fight starts over instead
    bossLines();
    bossOutro();
  }

  updateCamera(dt);
}

/**
 * A chord block bonked from below gives its chord and turns empty: the
 * level's first chord, or with two blocks, the first two, left to right.
 */
function bonkChordBlock() {
  const b = state.player.bonked;
  if (!b || state.level.at(b.tx, b.ty) !== CHORD_BLOCK_TILE) return;
  state.level.setTile(b.tx, b.ty, USED_BLOCK_TILE);
  Sound.play('block');
  const chord = (state.level.def.chords || [])[state.level.blockColumns.indexOf(b.tx)];
  if (chord) {
    Progress.addChord(chord);
    const p = state.player;
    Fx.chord((b.tx + 0.5) * TILE, b.ty * TILE, chord, () => ({ x: p.cx, y: p.y - 4 }));
    Sound.chord(chord, 0.05);
  }
  const spot = state.level.checkpointFor(b.tx, b.ty);
  state.checkpoint = { ...spot, petals: state.petals, reached: true };
  Fx.text(spot.x + TILE / 2, spot.y - 4, 'КОНТРОЛЬНА ТОЧКА');
}

/* ---------- Boss fights ---------- */
const DIALOG_AUTO = 3;    // s a line stays once it's all typed, before it moves on by itself

/**
 * Show lines ([{ who: 'boss' | 'princess', text, cue? }]) one at a time
 * in the dialog box. Everything stands still while they show. A line's
 * cue (see bossCue) happens as that line goes away.
 */
function say(lines) {
  state.dialog = { lines, i: 0 };
  state.mode = 'dialog';
  showLine();
}

function showLine() {
  const line = state.dialog.lines[state.dialog.i];
  const boss = Bosses.current;
  DialogBox.say(line.who === 'boss' && boss ? boss.name : 'ВІКТОРІЯ', line.text);
}

function updateDialog(dt) {
  const d = state.dialog;
  DialogBox.update(dt);
  const pressed = Input.pressed('jump') || Input.pressed('shoot') || Input.pressed('tap');
  const read = pressed && DialogBox.press();
  if (!read && DialogBox.readFor() < DIALOG_AUTO) return;
  const { cue } = d.lines[d.i];
  d.i++;
  if (d.i >= d.lines.length) {
    state.dialog = null;
    state.mode = 'play';
    DialogBox.close();
  } else {
    showLine();
  }
  if (cue) bossCue(cue);
}

/**
 * She walked past the arena gate: it closes behind her, the arena entrance
 * becomes the checkpoint (with the petals she has now) and the boss starts,
 * after its intro line the first time.
 */
function enterArena() {
  const lv = state.level;
  const boss = Bosses.current;
  if (!boss || boss.started || state.player.x < lv.arena.left) return;
  lv.closeArena();
  state.checkpoint = { ...lv.arena.entrance, petals: state.petals, reached: true };
  Sound.play('gate');
  boss.start();
  if (!state.introSeen) {
    state.introSeen = true;
    Sound.play(boss.introSound);
    say(boss.intro);
  }
}

/** Petals that reach the boss: they hurt it when it can be hurt, else they bounce off. */
function petalsHitBoss() {
  const boss = Bosses.current;
  if (!boss || boss.beaten) return;
  for (const s of Projectiles.of('petal')) {
    if (!overlaps(s, boss)) continue;
    Projectiles.remove(s);
    if (boss.hit()) {
      Fx.sparkles(s.x + s.w / 2, s.y + s.h / 2);
      Sound.play('bossHit');
    } else {
      Fx.deflect(s.x + s.w / 2, s.y + s.h / 2, Math.sign(s.vx));
      Sound.play('deflect');
    }
  }
}

/** Touching the boss while it's dangerous costs a heart; landing on it does too; so does touching its attacks. */
function touchBoss() {
  const boss = Bosses.current;
  const p = state.player;
  if (!boss) return;
  if (boss.harmful && overlaps(p, boss) && p.hurt(boss.cx)) Sound.play('hurt');
  const hazard = boss.hazards().find((h) => overlaps(p, h));
  if (hazard && p.hurt(hazard.x + hazard.w / 2)) Sound.play('hurt');
}

/** A line the boss says mid-fight (a phase change): it shows like any other line. */
function bossLines() {
  const boss = Bosses.current;
  if (!boss || !boss.lines) return;
  say(boss.lines);
  boss.lines = null;
}

/** Once the boss's defeat has played out, its outro lines play; their cues drop the chord and so on. */
function bossOutro() {
  const boss = Bosses.current;
  if (!boss || !boss.outroReady) return;
  boss.outroReady = false;
  say(boss.outro);
}

/** Something a boss does as one of its lines ends: drop the level's end chord, or leave. */
function bossCue(cue) {
  const boss = Bosses.current;
  if (cue === 'dropChord') {
    Pickups.dropEndChord(boss.cx, boss.y + boss.h);
    Fx.sparkles(boss.cx, boss.y);
    Sound.play('block');
  } else if (cue === 'leave') {
    boss.leave();
  }
}

/** One petal per shot, straight ahead, with a cooldown while shoot is held. */
function shoot(dt) {
  const p = state.player;
  state.shotCooldown = Math.max(0, state.shotCooldown - dt);
  if (!Input.down('shoot') || state.shotCooldown > 1e-9) return;
  if (state.petals <= 0) {
    if (Input.pressed('shoot')) Sound.play('empty');
    return;
  }
  state.petals--;
  state.shotCooldown = SHOT_COOLDOWN;
  Projectiles.firePetal(p.cx + p.facing * (p.w / 2 + 3), p.y + p.h - 6, p.facing);
  p.shootPose = 0.15;
  Sound.play('shoot');
}

/** A petal and a camera flash that meet cancel each other out. */
function petalsMeetFlashes() {
  for (const petal of Projectiles.of('petal')) {
    const flash = Projectiles.of('flash').find((f) => overlaps(petal, f));
    if (!flash) continue;
    Projectiles.remove(petal);
    Projectiles.remove(flash);
    Fx.sparkles(flash.x + flash.w / 2, flash.y + flash.h / 2, [PALETTE.W, PALETTE.f, PALETTE.P]);
  }
}

/** A camera flash or guitar pick that reaches her is gone and costs a heart (unless she's blinking). */
function hostileHits() {
  const p = state.player;
  for (const f of Projectiles.hostile()) {
    if (!overlaps(p, f)) continue;
    Projectiles.remove(f);
    if (p.hurt(f.x + f.w / 2)) Sound.play('hurt');
  }
}

/** Each petal that reaches an enemy is used up and takes one health. */
function petalHits() {
  for (const s of Projectiles.of('petal')) {
    const e = Enemies.list.find((en) => overlaps(s, en));
    if (!e) continue;
    Projectiles.remove(s);
    e.health--;
    if (e.health <= 0) defeat(e);
  }
}

/**
 * Landing on an enemy (falling, feet above its top a step ago) defeats it
 * and bounces her up; any other touch costs a heart, then she blinks.
 */
function touchEnemies() {
  const p = state.player;
  const falling = p.vy > 0;
  const prevFeet = p.prevY + p.h;
  let stomped = false;
  for (const e of Enemies.list.slice()) {
    if (!overlaps(p, e)) continue;
    if (falling && e.stompable && prevFeet <= e.prevY) {
      defeat(e);
      stomped = true;
    }
  }
  if (stomped) {
    p.bounce();
    Sound.play('stomp');
    return;
  }
  const touching = Enemies.list.find((e) => overlaps(p, e));
  if (touching && p.hurt(touching.cx)) Sound.play('hurt');
}

function defeat(e) {
  Enemies.remove(e);
  Fx.sparkles(e.cx, e.cy);
  Sound.play('pop');
}

/* ---------- Draw ---------- */
function draw() {
  // the page knows which screen shows: the HUD and touch controls hide in the story screens
  if (document.body.dataset.mode !== state.mode) document.body.dataset.mode = state.mode;
  if (state.mode === 'cutscene') {
    Cutscene.draw(ctx);
    return;
  }
  if (state.mode === 'birthday') {
    Cutscene.drawBirthday(ctx, state.time);
    return;
  }
  const cam = { x: Math.round(state.cam.x), y: Math.round(state.cam.y) };
  Themes.drawBackground(ctx, cam, state.level ? state.level.theme : Themes.get(), state.time);
  // opened straight on the level select: no level behind it yet
  if (!state.level) {
    Hud.update({ hearts: MAX_HEARTS, maxHearts: MAX_HEARTS, petals: 0, chords: Progress.chords.length, level: state.selected });
    return;
  }
  state.level.draw(ctx, cam);
  Signs.draw(ctx, cam, state.player);
  if (state.checkpoint.reached) drawCheckpointFlag(cam);
  Pickups.draw(ctx, cam, state.time);
  Enemies.draw(ctx, cam);
  Bosses.draw(ctx, cam);
  state.player.draw(ctx, cam);
  Projectiles.draw(ctx, cam);
  Fx.draw(ctx, cam);

  if (state.mode === 'dying') {
    const t = 1 - Math.max(0, state.timer) / 1.2;
    ctx.fillStyle = `rgba(30, 42, 26, ${Math.min(1, t * 1.4)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (DEBUG) drawDebug(cam);

  const boss = Bosses.current;
  Hud.update({
    boss: boss && boss.fighting ? { name: boss.name, health: boss.health, maxHealth: boss.maxHealth } : null,
    hearts: state.player.hearts,
    maxHearts: MAX_HEARTS,
    petals: state.petals,
    chords: Progress.chords.length,
    level: state.levelNumber,
  });
}

/** A little flag waving where she'll come back: the checkpoint is active. */
function drawCheckpointFlag(cam) {
  const c = state.checkpoint;
  const frame = Math.floor(state.time * 3) % 2 ? 'checkpointFlag2' : 'checkpointFlag';
  Gfx.draw(ctx, frame, c.x - 6 - cam.x, c.y - cam.y);
}

function drawDebug(cam) {
  const p = state.player;
  ctx.strokeStyle = '#f00';
  ctx.strokeRect(Math.round(p.x - cam.x) + 0.5, Math.round(p.y - cam.y) + 0.5, p.w - 1, p.h - 1);
  ctx.fillStyle = '#000';
  ctx.font = '8px monospace';
  ctx.fillText(`x${p.x.toFixed(0)} y${p.y.toFixed(0)} vx${p.vx.toFixed(0)} vy${p.vy.toFixed(0)} ${p.onGround ? 'G' : ''}`, 4, VIEW_H - 4);
}

/* ---------- Pause ---------- */
const pauseEl = document.getElementById('pause');
function setPaused(on) {
  if (state.mode !== 'play' && state.mode !== 'paused') return;
  state.mode = on ? 'paused' : 'play';
  pauseEl.hidden = !on;
  Input.releaseAll();
}
document.getElementById('pauseBtn').addEventListener('click', () => setPaused(true));
document.getElementById('resumeBtn').addEventListener('click', () => setPaused(false));
document.getElementById('restartBtn').addEventListener('click', () => {
  setPaused(false);
  startLevel(state.level.def, state.levelNumber);
});
document.addEventListener('visibilitychange', () => {
  // in test mode only the test decides when to pause
  if (document.hidden && state.mode === 'play' && !TEST_MODE) setPaused(true);
});

Screens.init({
  continue: continueGame,
  skipTitle,
  levelSelect: openLevelSelect,
  chooseLevel,
  startOver,
  backToPostcard,
});
// the HUD buttons let go of the focus, so Enter (the next line in a cutscene) doesn't press them again
document.getElementById('muteBtn').addEventListener('click', (e) => { e.currentTarget.blur(); toggleMute(); });
document.getElementById('skipBtn').addEventListener('click', (e) => { e.currentTarget.blur(); Cutscene.skip(); });
// a tap on the screen (not on a button) moves a cutscene or a boss line on
document.getElementById('stage').addEventListener('pointerdown', (e) => {
  if (!e.target.closest('button')) Input.tap();
});

/* ---------- Fit the screen ---------- */
const stage = document.getElementById('stage');
const TOUCH_ROOM = 72; // px under the game for the touch controls, when that costs little
function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  let scale = Math.min(w / VIEW_W, h / VIEW_H);
  // on a phone, leave room below the game for the thumbs if the game stays big enough
  const touch = document.body.classList.contains('has-touch');
  const roomy = Math.min(w / VIEW_W, (h - TOUCH_ROOM) / VIEW_H);
  const leaveRoom = touch && roomy >= scale * 0.8;
  if (leaveRoom) scale = roomy;
  document.body.classList.toggle('touch-room', leaveRoom);
  // whole-number scaling keeps pixels square; below 2× just fill the screen
  if (scale >= 2) scale = Math.floor(scale);
  stage.style.width = `${VIEW_W * scale}px`;
  stage.style.height = `${VIEW_H * scale}px`;
  document.documentElement.style.setProperty('--scale', scale);
}
window.addEventListener('resize', fit);
window.addEventListener('touchstart', () => requestAnimationFrame(fit), { once: true, passive: true });

/* ---------- Full screen on a phone ---------- */
// A browser allows full screen only from a tap on this page, so her taps ask for it and
// turn the game sideways. Once it has worked, leaving full screen is hers to choose: no
// more asking. Where it isn't allowed (iPhone Safari), the «Поверни телефон» hint does the job.
const PHONE = window.matchMedia('(pointer: coarse)').matches;
function goFullScreen() {
  const root = document.documentElement;
  if (!root.requestFullscreen) return window.removeEventListener('touchend', goFullScreen);
  if (document.fullscreenElement) return;
  root.requestFullscreen({ navigationUI: 'hide' })
    .then(() => {
      window.removeEventListener('touchend', goFullScreen);
      if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape');
    })
    .catch(() => { /* not this tap (a swipe or a pinch), or not allowed here: she plays in the page */ });
}
if (PHONE) window.addEventListener('touchend', goFullScreen, { passive: true });

/* ---------- Main loop (fixed timestep) ---------- */
let acc = 0;
let lastTime = performance.now();
function frame(now) {
  acc += Math.min(0.25, (now - lastTime) / 1000);
  lastTime = now;
  while (acc >= STEP) {
    update(STEP);
    Input.endStep();
    acc -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}

/* ---------- Start ---------- */
fit();
Input.init();
Sound.init();
Hud.init();
DialogBox.init();
Music.init(CONFIG.song);
if (!TEST_MODE) {
  Bgm.init();
  if (SANDBOX) {
    loadProgress();
    startLevel(LEVELS.test, 1);
  } else {
    boot();
  }
  requestAnimationFrame(frame);
}
