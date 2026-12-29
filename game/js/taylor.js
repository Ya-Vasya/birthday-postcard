/* =========================================================
   Taylor: the final boss, on her stage at the end of level 5.
   Uses the boss model from js/bosses.js. 30 health in three
   phases of 10:
     tour        walks the stage, throws guitar picks in an arc;
                 petals hurt her any time
     dancers     stands up on a lift and calls in waves of sour
                 notes and paparazzi; once a wave is cleared she
                 comes down for a few seconds and petals hurt her
     spotlights  walks and throws picks faster while spotlight
                 beams sweep the floor (a warning stripe first);
                 a beam costs a heart; petals hurt her any time
   Phase changes play her line and a short pause in which
   nothing hurts anyone. Beaten, she drops Gadd4 and storms
   off in a cloud of sequins.
   ========================================================= */

const TAYLOR = {
  health: 30,
  walkSpeed: 30,    // px/s across the stage
  firstThrow: 1.2,  // s from the start of a phase to her first pick
  throwEvery: 1.8,  // s between guitar picks
  throwPose: 0.3,   // s she holds the throw pose
  pickTime: 0.9,    // s in the air for a short throw: an arc about 2 tiles high
  pickMaxTime: 1.7, // s at most, for a throw right across the stage
  pickSpeed: 150,   // px/s sideways, unless that makes it a short throw
  changePause: 1.2, // s after a phase change line before the next phase
  defeatPause: 1,   // s she stands stunned before her defeat lines
  liftHeight: 3 * TILE, // px up the lift takes her in phase 2
  liftTime: 0.8,    // s for the lift to go up or down
  downTime: 2.5,    // s she stays down (and can be hurt) after a wave is cleared: fewer than 10 hits fit
  waveSize: 3,
  waveMix: { sourNote: 1, paparazzo: 1 },
  fastThrowEvery: 1.1, // s between picks in phase 3
  spotFirst: 0.3,   // s into phase 3 before the first warning
  spotEvery: 4.2,   // s from one warning to the next: the last beam is across by then
  spotWarn: 0.9,    // s the warning stripe shows before the beam moves
  spotSpeed: 75,    // px/s the beam sweeps the floor
  spotW: 14,        // px: the lit pool on the floor that hurts
  spotH: 12,        // px high: low enough to jump over
};

/* Her sequins: silver and red sparkles. */
const SEQUINS = [PALETTE.i, PALETTE.R, PALETTE.I, PALETTE.W];

/* Health at which each phase starts, and her line as it does. */
const TAYLOR_PHASES = [
  { at: 20, phase: 'dancers', line: 'Танцюристи, на сцену!' },
  { at: 10, phase: 'spotlights', line: 'Світло! Більше світла!' },
];

class Taylor extends Boss {
  constructor(arena) {
    super(arena, {
      w: 12,
      h: 22,
      health: TAYLOR.health,
      name: 'ТЕЙЛОР',
      intro: [
        { who: 'boss', text: 'Ти таки дійшла. Сміливо. Але це МОЯ сцена.' },
        { who: 'princess', text: 'Поверни акорди. Це наша пісня.' },
        { who: 'boss', text: '«Наша»? Ха! Кожна пісня про кохання — моя!' },
        { who: 'princess', text: 'Тільки не ця.' },
        { who: 'boss', text: 'Музику! Шоу починається!' },
      ],
      outro: [
        { who: 'boss', text: 'Ні-ні-ні! Мій ідеальний концерт!' },
        { who: 'boss', text: 'Гаразд. Забирай свої акорди.', cue: 'dropChord' },
        { who: 'boss', text: 'Але знай: я напишу про це пісню!', cue: 'leave' },
      ],
      introSound: 'highNote',
    });
    this.type = 'taylor';
  }

  reset() {
    super.reset();
    // home: near the far end of the stage, on its floor
    this.x = this.arena.right - 2 * TILE - this.w;
    this.y = this.arena.floor - this.h;
    this.prevY = this.y;
    this.dir = -1;
    this.throwTimer = TAYLOR.firstThrow;
    this.pose = 0;      // s left in the throw pose
    this.next = null;   // the phase a phase change leads to
    this.lift = 0;      // 0 on the stage floor, 1 up on the lift
    this.step = null;   // phase 2: rise, wave, lower, down
    // her dancers leave the stage with her when the fight starts over
    for (const e of this.wave || []) Enemies.remove(e);
    this.wave = [];
    this.spotlights = []; // [{ x, y, w, h, state: 'warn' | 'sweep', timer, dir }]
    this.spotTimer = 0;
    this.spotDir = 1;
  }

  get vulnerable() {
    return this.phase === 'tour' || this.phase === 'spotlights' ||
      (this.phase === 'dancers' && this.step === 'down');
  }
  get harmful() { return this.vulnerable; }

  /** Dancers of the current wave still on the stage. */
  get waveAlive() { return this.wave.filter((e) => Enemies.list.includes(e)).length; }

  details() {
    return {
      wave: this.waveAlive,
      spotlights: this.spotlights.map(({ x, y, w, h, state }) => ({ x, y, w, h, state })),
    };
  }

  /** What hurts her on touch besides Taylor herself: the beams sweeping the floor. */
  hazards() { return this.spotlights.filter((l) => l.state === 'sweep'); }

  start() {
    super.start();
    this.phase = 'tour';
  }

  hit() {
    if (!super.hit()) return false;
    const change = TAYLOR_PHASES.find((p) => p.at === this.health);
    if (change) this.changeTo(change);
    return true;
  }

  /** Her line, then a short pause in which nothing hurts anyone, then the next phase. */
  changeTo({ phase, line }) {
    this.phase = 'change';
    this.next = phase;
    this.timer = TAYLOR.changePause;
    this.pose = 0;
    this.lines = [{ who: 'boss', text: line }];
    Projectiles.clearHostile();
    Sound.play('highNote');
  }

  defeat() {
    this.phase = 'defeated';
    this.timer = TAYLOR.defeatPause;
    this.pose = 0;
    this.spotlights = [];
    Projectiles.clearHostile();
    Sound.play('bossHit');
  }

  /** Off the stage in a huff, in a cloud of sequins. */
  leave() {
    this.phase = 'gone';
    for (let i = 0; i < 3; i++) Fx.sparkles(this.cx, this.y + i * 8, SEQUINS);
    Sound.play('highNote');
  }

  update(dt, level, { player }) {
    this.prevY = this.y;
    this.animTime += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.pose = Math.max(0, this.pose - dt);
    this.timer -= dt;
    this.vx = 0;
    switch (this.phase) {
      case 'tour':
        this.perform(dt, player, TAYLOR.throwEvery);
        break;
      case 'change':
        if (this.next === 'dancers') {
          // over to the middle of the stage and up the lift
          this.x += (this.middle - this.w / 2 - this.x) * Math.min(1, dt * 4);
          this.moveLift(dt, 1);
        }
        if (this.timer <= 0) this.begin(this.next, player);
        break;
      case 'dancers':
        this.dance(dt, player);
        break;
      case 'defeated':
        if (this.timer <= 0) {
          this.phase = 'sulking'; // through her defeat lines, until she leaves
          this.outroReady = true;
        }
        break;
      case 'spotlights':
        this.perform(dt, player, TAYLOR.fastThrowEvery);
        this.sweep(dt);
        break;
      default:
    }
    if (this.lift > 0 || this.phase === 'dancers') {
      this.vy = 0;
      this.y = this.arena.floor - this.h - this.lift * TAYLOR.liftHeight;
    } else if (this.moveWithGravity(dt, level)) {
      this.dir = -this.dir;
    }
  }

  begin(phase, player) {
    this.phase = phase;
    this.next = null;
    if (phase === 'dancers') {
      this.x = this.middle - this.w / 2;
      this.lift = 1;
      this.callWave(player);
    }
    if (phase === 'spotlights') {
      this.throwTimer = TAYLOR.firstThrow;
      this.spotTimer = TAYLOR.spotFirst;
    }
  }

  /** Phase 3: now and then a warning stripe, then a beam sweeping the floor from one wall to the other. */
  sweep(dt) {
    const a = this.arena;
    this.spotTimer -= dt;
    if (this.spotTimer <= 0) {
      this.spotTimer = TAYLOR.spotEvery;
      const dir = this.spotDir;
      this.spotDir = -dir;
      this.spotlights.push({
        x: dir > 0 ? a.left : a.right - TAYLOR.spotW,
        y: a.floor - TAYLOR.spotH,
        w: TAYLOR.spotW,
        h: TAYLOR.spotH,
        state: 'warn',
        timer: TAYLOR.spotWarn,
        dir,
      });
      Sound.play('spotlight');
    }
    for (const l of this.spotlights) {
      l.timer -= dt;
      if (l.state === 'warn' && l.timer <= 0) l.state = 'sweep';
      if (l.state === 'sweep') l.x += l.dir * TAYLOR.spotSpeed * dt;
    }
    this.spotlights = this.spotlights.filter((l) => l.x + l.w > a.left && l.x < a.right);
  }

  /** Phase 2: a wave while she's up, down for a while once it's cleared, then up again. */
  dance(dt, player) {
    if (this.step === 'wave' && this.waveAlive === 0) this.step = 'lower';
    if (this.step === 'lower' && this.moveLift(dt, 0)) {
      this.step = 'down';
      this.timer = TAYLOR.downTime;
    }
    if (this.step === 'down' && this.timer <= 0) this.step = 'rise';
    if (this.step === 'rise' && this.moveLift(dt, 1)) this.callWave(player);
  }

  /** Move the lift up or down toward `to` (0 or 1); true once it's there. */
  moveLift(dt, to) {
    const by = dt / TAYLOR.liftTime;
    this.lift = to > this.lift ? Math.min(to, this.lift + by) : Math.max(to, this.lift - by);
    return this.lift === to;
  }

  /** Sour notes and paparazzi come on from the wing farther from her. */
  callWave(player) {
    this.step = 'wave';
    const a = this.arena;
    const fromRight = player.cx < this.middle;
    this.wave = [];
    for (let i = 0; i < TAYLOR.waveSize; i++) {
      const x = fromRight ? a.right - (2 + 2 * i) * TILE : a.left + (1 + 2 * i) * TILE;
      const e = Enemies.spawn(Rng.pick(TAYLOR.waveMix), x, a.floor - TILE);
      Fx.sparkles(e.cx, e.cy, SEQUINS);
      this.wave.push(e);
    }
    Sound.play('highNote');
  }

  get middle() { return (this.arena.left + this.arena.right) / 2; }

  /** Phases 1 and 3: walk the stage, stopping to throw a pick every `every` s. */
  perform(dt, player, every) {
    this.vx = this.pose > 0 ? 0 : this.walk();
    this.throwPicks(dt, player, every);
  }

  /** Every `every` s: turn to her and throw a pick that lands where she stands. */
  throwPicks(dt, player, every) {
    this.throwTimer -= dt;
    if (this.throwTimer > 0) return;
    this.throwTimer = every;
    this.pose = TAYLOR.throwPose;
    this.dir = player.cx < this.cx ? -1 : 1;
    const x = this.cx + this.dir * 6;
    const y = this.y + 8;
    // longer throws fly higher and longer, so a pick reaches her anywhere on the stage
    const dx = player.cx - x;
    const t = Math.max(TAYLOR.pickTime, Math.min(TAYLOR.pickMaxTime, Math.abs(dx) / TAYLOR.pickSpeed));
    const vx = dx / t;
    const vy = (player.cy - y - (PICK_GRAVITY * t * t) / 2) / t;
    Projectiles.firePick(x, y, vx, vy);
    Sound.play('throw');
  }

  /** Across the stage and back, turning a tile short of each wall. */
  walk() {
    const a = this.arena;
    if (this.x <= a.left + TILE) this.dir = 1;
    if (this.x + this.w >= a.right - TILE) this.dir = -1;
    return this.dir * TAYLOR.walkSpeed;
  }

  frame() {
    if (this.phase === 'defeated' || this.phase === 'sulking') return 'taylorDefeated';
    if (this.phase === 'change') return 'taylorSing';
    if (this.pose > 0) return 'taylorThrow';
    if (this.vx !== 0) return Math.floor(this.animTime * 6) % 2 ? 'taylorWalk' : 'taylor';
    return 'taylor';
  }

  draw(ctx, cam) {
    if (this.phase === 'gone') return;
    for (const l of this.spotlights) this.drawSpotlight(ctx, cam, l);
    if (this.lift > 0) this.drawLift(ctx, cam);
    if (this.hitFlash > 0 && Math.floor(this.hitFlash * 30) % 2) return;
    const img = Gfx.get(this.frame(), this.dir > 0);
    ctx.drawImage(img, Math.round(this.cx - img.width / 2 - cam.x), Math.round(this.y + this.h - img.height - cam.y));
  }

  /**
   * A warning: a blinking stripe along the floor it will sweep and a lamp
   * at its wall. A beam: a soft cone from the top of the screen down to a
   * bright pool on the floor (the pool is what hurts).
   */
  drawSpotlight(ctx, cam, l) {
    const a = this.arena;
    const floor = Math.round(a.floor - cam.y);
    if (l.state === 'warn') {
      if (Math.floor(l.timer * 8) % 2) return;
      for (let x = a.left; x < a.right; x += 8) {
        ctx.fillStyle = (x / 8) % 2 ? PALETTE.Y : PALETTE.K;
        ctx.fillRect(Math.round(x - cam.x), floor - 2, 8, 2);
      }
      const lamp = l.dir > 0 ? a.left + 2 : a.right - 10;
      ctx.fillStyle = PALETTE.Y;
      ctx.fillRect(Math.round(lamp - cam.x), floor - 30, 8, 6);
      return;
    }
    const x = Math.round(l.x - cam.x);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = PALETTE.Y;
    for (let y = 0; y < floor - l.h; y += 2) {
      const half = 2 + ((l.w / 2) * y) / floor;
      ctx.fillRect(Math.round(x + l.w / 2 - half), y, Math.round(half * 2), 2);
    }
    ctx.globalAlpha = 1;
    // the pool of light on the floor: the part that hurts
    ctx.fillStyle = PALETTE.K;
    ctx.fillRect(x - 1, floor - l.h - 1, l.w + 2, l.h + 1);
    ctx.fillStyle = PALETTE.Y;
    ctx.fillRect(x, floor - l.h, l.w, l.h);
    ctx.fillStyle = Math.floor(l.x / 6) % 2 ? PALETTE.W : PALETTE.Q;
    ctx.fillRect(x + 3, floor - l.h + 3, l.w - 6, l.h - 3);
  }

  /** The lift under her feet: a silver platform on a scissor stand down to the stage. */
  drawLift(ctx, cam) {
    const x = Math.round(this.cx - 12 - cam.x);
    const top = Math.round(this.y + this.h - cam.y);
    const floor = Math.round(this.arena.floor - cam.y);
    ctx.fillStyle = PALETTE.K;
    ctx.fillRect(x, top, 24, 4);
    ctx.fillStyle = PALETTE.i;
    ctx.fillRect(x + 1, top + 1, 22, 2);
    ctx.fillStyle = PALETTE.I;
    for (let y = top + 4; y < floor; y += 6) {
      ctx.fillRect(x + 4, y, 16, 1);
      ctx.fillRect(x + 4 + ((y >> 1) % 2) * 15, y, 1, 6);
    }
  }
}

BOSS_TYPES.taylor = Taylor;
