/* =========================================================
   Bosses: one shared model and one behaviour per boss. A boss
   lives in its level's arena (map letter B, see js/level.js)
   and has intro and outro lines, phases, health, a defeat
   sequence and a chord it drops. The game (js/game.js) starts
   the fight when she walks in, shows the lines, closes the
   gates, hands out the chord and restarts the fight when she
   loses all hearts. Each boss names its own phases; the game
   only asks the shared questions below (started, fighting,
   beaten, vulnerable, harmful, outroReady). The giant cat is
   the first boss; Taylor (Spec 5) uses the same model.
   ========================================================= */

const BOSS_HIT_FLASH = 0.15; // s a boss blinks after a hit

class Boss extends Body {
  /**
   * arena: from Level.arena. opts: { w, h, health, name, intro, outro, introSound? }:
   * lines are [{ who: 'boss' | 'princess', text, cue? }]; a cue happens as
   * its line goes away: 'dropChord' (the level's end chord) or 'leave'.
   */
  constructor(arena, { w, h, health, name, intro, outro, introSound = 'gate' }) {
    super();
    this.arena = arena;
    this.w = w;
    this.h = h;
    this.maxHealth = health;
    this.name = name;
    this.intro = intro;
    this.outro = outro;
    this.introSound = introSound;
    this.reset();
  }

  /** Back to how the fight starts: full health, home spot, waiting for her. */
  reset() {
    this.health = this.maxHealth;
    this.phase = 'waiting';
    this.started = false;
    this.timer = 0;
    this.vx = 0;
    this.vy = 0;
    this.hitFlash = 0;
    this.outroReady = false; // set once its defeat has played out: the game shows the outro
    this.lines = null;       // lines it says mid-fight (a phase change): the game shows them, then clears this
    this.animTime = 0;
  }

  /** Can petals hurt it right now? */
  get vulnerable() { return false; }
  /** Does touching it cost a heart right now? */
  get harmful() { return false; }
  /** Out of health: petals and touches do nothing any more. */
  get beaten() { return this.health <= 0; }
  /** Is the fight on (the health bar shows)? */
  get fighting() { return this.started && !this.beaten; }

  /** She walked in: the fight starts. */
  start() { this.started = true; }

  /** A petal reached it. Returns true if it hurt. */
  hit() {
    if (!this.vulnerable || this.health <= 0) return false;
    this.health--;
    this.hitFlash = BOSS_HIT_FLASH;
    if (this.health <= 0) this.defeat();
    return true;
  }

  defeat() {}

  /** Its outro line said it leaves the stage (cue 'leave'). */
  leave() {}

  /** What else the player can see of this boss (for the test snapshot). */
  details() { return {}; }

  /** Boxes besides the boss that cost a heart on touch (its attacks). */
  hazards() { return []; }
}

/* ---------- Giant cat (end of level 3) ---------- */
const GIANT_CAT = {
  health: 10,
  pace: 3,           // s walking to and fro
  paceSpeed: 40,     // px/s
  paceRange: 3 * TILE, // px it strays from where it landed
  crouch: 0.8,       // s of warning before each pounce
  pounceJump: 330,   // px/s up: a big arc, high enough to run under
  nap: 3,            // s asleep: the only time petals hurt it
  shrink: 1,         // s it takes to shrink into a kitten
};

class GiantCat extends Boss {
  constructor(arena) {
    super(arena, {
      w: 28,
      h: 20,
      health: GIANT_CAT.health,
      name: 'КИЦЯ',
      intro: [{ who: 'boss', text: 'МЯ-А-АУ!!' }],
      outro: [
        { who: 'boss', text: 'Мур-р-р...' },
        { who: 'princess', text: 'Хто тут хороша киця?', cue: 'dropChord' },
      ],
      introSound: 'meow',
    });
    this.type = 'giantCat';
  }

  reset() {
    super.reset();
    // home: near the far wall of the arena, on its floor
    this.x = this.arena.right - TILE - this.w;
    this.y = this.arena.floor - this.h;
    this.prevY = this.y;
    this.home = this.x;
    this.dir = -1;
    this.scale = 1;
  }

  get vulnerable() { return this.phase === 'nap'; }
  get harmful() { return this.phase === 'pace' || this.phase === 'crouch' || this.phase === 'pounce'; }

  start() {
    super.start();
    this.setPhase('pace', GIANT_CAT.pace);
  }

  setPhase(phase, time = 0) {
    this.phase = phase;
    this.timer = time;
  }

  defeat() {
    this.vx = 0;
    this.setPhase('defeated', GIANT_CAT.shrink);
    Sound.play('purr');
  }

  update(dt, level) {
    this.prevY = this.y;
    this.animTime += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.timer -= dt;

    switch (this.phase) {
      case 'pace': {
        // to and fro near where it landed, turning at walls
        const off = this.x - this.home;
        if (Math.abs(off) > GIANT_CAT.paceRange / 2) this.dir = -Math.sign(off);
        this.vx = this.dir * GIANT_CAT.paceSpeed;
        if (this.timer <= 0) {
          this.vx = 0;
          this.dir = this.cx > this.middle ? -1 : 1; // faces the way it will pounce
          this.setPhase('crouch', GIANT_CAT.crouch);
        }
        break;
      }
      case 'crouch':
        this.vx = 0;
        if (this.timer <= 0) this.pounce();
        break;
      case 'pounce':
        break; // flying: keeps the speed it leapt with
      case 'nap':
        this.vx = 0;
        if (this.timer <= 0) this.setPhase('pace', GIANT_CAT.pace);
        break;
      case 'defeated':
        this.vx = 0;
        this.scale = Math.max(0.3, this.timer / GIANT_CAT.shrink);
        if (this.timer <= 0) {
          this.setPhase('tamed');
          this.outroReady = true;
        }
        break;
      default:
        this.vx = 0;
    }

    const blocked = this.moveWithGravity(dt, level);
    if (this.phase === 'pace' && blocked) this.dir = -this.dir;
    if (this.phase === 'pounce' && this.onGround && this.vy >= 0) {
      this.vx = 0;
      this.home = this.x;
      this.setPhase('nap', GIANT_CAT.nap);
    }
  }

  get middle() { return (this.arena.left + this.arena.right) / 2; }

  /** Leap across the arena to its other end, in an arc high enough to run under. */
  pounce() {
    const a = this.arena;
    const target = this.dir < 0 ? a.left + 4 : a.right - TILE - this.w;
    const airtime = (2 * GIANT_CAT.pounceJump) / ENEMY_GRAVITY;
    this.vx = (target - this.x) / airtime;
    this.vy = -GIANT_CAT.pounceJump;
    this.onGround = false;
    this.setPhase('pounce');
    Sound.play('meow');
  }

  frame() {
    if (this.phase === 'tamed') return 'kitten';
    if (this.phase === 'crouch') return 'giantCatCrouch';
    if (this.phase === 'pounce') return 'giantCatPounce';
    if (this.phase === 'nap' || this.phase === 'waiting' || this.phase === 'defeated') return 'giantCatNap';
    return 'giantCat';
  }

  draw(ctx, cam) {
    if (this.hitFlash > 0 && Math.floor(this.hitFlash * 30) % 2) return;
    const img = Gfx.get(this.frame(), this.dir > 0);
    // feet on the floor, centred on the hitbox; shrinks while defeated
    const s = this.phase === 'defeated' ? this.scale : 1;
    const w = img.width * s;
    const h = img.height * s;
    const x = Math.round(this.cx - w / 2 - cam.x);
    const y = Math.round(this.y + this.h - h + (this.phase === 'tamed' ? 0 : 2) - cam.y);
    ctx.drawImage(img, x, y, Math.round(w), Math.round(h));
    if (this.phase === 'nap' || this.phase === 'waiting') this.drawZzz(ctx, cam);
  }

  /** «Zzz» rising over its head while it sleeps. */
  drawZzz(ctx, cam) {
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const t = (this.animTime * 0.8 + i / 3) % 1;
      const x = Math.round(this.cx + (this.dir > 0 ? 8 : -8) + t * 8 - cam.x);
      const y = Math.round(this.y + 4 - t * 18 - cam.y);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = PALETTE.K;
      ctx.fillText('z', x + 1, y + 1);
      ctx.fillStyle = PALETTE.W;
      ctx.fillText('z', x, y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  }
}

const BOSS_TYPES = { giantCat: GiantCat };

const Bosses = {
  current: null,

  /** The level's boss (level definition: boss), waiting in its arena; or none. */
  load(level) {
    const type = level.def.boss;
    if (!type) {
      this.current = null;
      return;
    }
    if (!BOSS_TYPES[type]) throw new Error(`Unknown boss: ${type}`);
    if (!level.arena) throw new Error(`The boss ${type} needs an arena: put a B in the map`);
    this.current = new BOSS_TYPES[type](level.arena);
  },

  /** world: { player, cam }: what bosses react to. */
  update(dt, level, world) {
    if (this.current) this.current.update(dt, level, world);
  },

  /** She lost all hearts in the arena: an unbeaten boss starts its fight over at full health. */
  restartFight() {
    const boss = this.current;
    if (!boss || !boss.fighting) return;
    boss.reset();
    boss.start();
  },

  draw(ctx, cam) {
    if (this.current) this.current.draw(ctx, cam);
  },
};
