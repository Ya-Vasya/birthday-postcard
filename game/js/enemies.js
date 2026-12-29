/* =========================================================
   Enemies: one shared model (a body with health that can be
   stomped and hurts on touch) and one behaviour per type.
   Spawn points (map letter E) pick their type from the
   level's enemy mix with the seeded random source.
   Enemies stay put until they come near the screen.
   ========================================================= */

const ENEMY_GRAVITY = 900;
const ENEMY_MAX_FALL = 320;
const WAKE_MARGIN = 32;          // px around the screen where enemies start moving
const DEFAULT_ENEMY_MIX = { sourNote: 1 };

class Enemy extends Body {
  /** x, y: top-left of the map tile it spawns on; it stands on that tile's floor. */
  constructor(x, y, w, h, health) {
    super();
    this.w = w;
    this.h = h;
    this.x = x + (TILE - w) / 2;
    this.y = y + TILE - h;
    this.prevY = this.y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.health = health;
    this.stompable = true;
    this.active = false;
    this.animTime = 0;
  }

  /** A wall right in front, or no ground `reach` px ahead (direction dir). */
  blockedAhead(level, dir, reach) {
    const front = dir > 0 ? this.x + this.w : this.x;
    if (level.isSolid(Math.floor((front + dir) / TILE), Math.floor(this.cy / TILE))) return true;
    return !this.groundAt(front + dir * reach, level);
  }
}

/** Sour note: hops back and forth, turns around at walls and ledges. */
const SOUR_NOTE = {
  hopSpeed: 40,   // px/s sideways while hopping
  hopJump: 125,   // px/s up: a hop about half a tile high
  hopWait: 0.5,   // s on the ground between hops
};

class SourNote extends Enemy {
  constructor(x, y) {
    super(x, y, 10, 10, 1);
    this.type = 'sourNote';
    this.dir = -1; // starts hopping toward the left, where she usually comes from
    this.wait = SOUR_NOTE.hopWait;
  }

  update(dt, level) {
    this.prevY = this.y;
    this.animTime += dt;
    if (this.onGround) {
      this.vx = 0;
      this.wait -= dt;
      if (this.wait <= 0) this.hop(level);
    }
    if (this.moveWithGravity(dt, level)) this.dir = -this.dir;
  }

  hop(level) {
    if (this.stuckAhead(level)) this.dir = -this.dir;
    // nowhere to go either way: hop on the spot
    this.vx = this.stuckAhead(level) ? 0 : this.dir * SOUR_NOTE.hopSpeed;
    this.vy = -SOUR_NOTE.hopJump;
    this.wait = SOUR_NOTE.hopWait;
  }

  /** A wall right in front, or no ground where the next hop would land. */
  stuckAhead(level) {
    const hop = SOUR_NOTE.hopSpeed * (2 * SOUR_NOTE.hopJump / ENEMY_GRAVITY);
    return this.blockedAhead(level, this.dir, hop);
  }

  draw(ctx, cam) {
    // squashes a little on the ground, sprite 12×12 around a 10×10 hitbox
    const sprite = this.onGround ? 'sourNote' : 'sourNoteHop';
    Gfx.draw(ctx, sprite, this.x - 1 - cam.x, this.y - 2 - cam.y, this.dir > 0);
  }
}

/** Paparazzo: stands still facing her; the camera glints, then fires a slow flash. */
const PAPARAZZO = {
  every: 2.5,   // s between flashes while it's on screen
  glint: 0.6,   // s the camera glints before each flash: the warning
};

class Paparazzo extends Enemy {
  constructor(x, y) {
    super(x, y, 10, 14, 3);
    this.type = 'paparazzo';
    this.dir = -1;
    this.state = 'aim';
    this.timer = PAPARAZZO.every;
  }

  update(dt, level, { player, cam }) {
    this.prevY = this.y;
    this.animTime += dt;
    this.dir = player.cx < this.cx ? -1 : 1;
    this.vx = 0;
    this.moveWithGravity(dt, level);
    // only takes pictures while it's on screen, so a flash never comes from nowhere
    if (!inView(this, cam)) return;
    this.timer -= dt;
    this.state = this.timer <= PAPARAZZO.glint ? 'glint' : 'aim';
    if (this.timer <= 0) {
      const x = this.dir > 0 ? this.x + this.w + 4 : this.x - 4;
      Projectiles.fireFlash(x, this.y + 5, this.dir);
      Sound.play('flash');
      this.timer = PAPARAZZO.every;
      this.state = 'aim';
    }
  }

  draw(ctx, cam) {
    const sprite = this.state === 'glint' && Math.floor(this.animTime * 10) % 2 ? 'paparazzoGlint' : 'paparazzo';
    Gfx.draw(ctx, sprite, this.x - 1 - cam.x, this.y - 2 - cam.y, this.dir > 0);
  }
}

/** Kitten: sits licking a paw until she comes near, then runs at her and pounces. */
const KITTEN = {
  wakeRange: 5 * TILE,     // px sideways from her at which it notices her
  wakeHeight: 4 * TILE,    // ...and up or down
  runSpeed: 75,            // px/s (she runs 100)
  pounceRange: 2.5 * TILE, // px sideways: close enough to pounce
  pounceJump: 200,         // px/s up: a short arc, about 1.5 tiles high
  pounceSpeed: 120,        // px/s sideways while pouncing
  rest: 0.6,               // s it sits after landing a pounce
};

class Kitten extends Enemy {
  constructor(x, y) {
    super(x, y, 10, 8, 2);
    this.type = 'kitten';
    this.dir = -1;
    this.state = 'sit';
    this.timer = 0;
  }

  update(dt, level, { player }) {
    this.prevY = this.y;
    this.animTime += dt;
    const dx = player.cx - this.cx;
    const dy = player.cy - this.cy;

    if (this.state === 'sit') {
      this.vx = 0;
      if (Math.abs(dx) <= KITTEN.wakeRange && Math.abs(dy) <= KITTEN.wakeHeight) this.state = 'run';
    } else if (this.state === 'rest') {
      this.vx = 0;
      this.timer -= dt;
      if (this.timer <= 0) this.state = 'run';
    } else if (this.state === 'run' && this.onGround) {
      if (Math.abs(dx) > 2) this.dir = Math.sign(dx); // right under her: keep facing the same way
      if (Math.abs(dx) < KITTEN.pounceRange && Math.abs(dy) < TILE) {
        // the pounce may carry it off a ledge; running never does
        this.state = 'pounce';
        this.vx = this.dir * KITTEN.pounceSpeed;
        this.vy = -KITTEN.pounceJump;
      } else {
        this.vx = this.blockedAhead(level, this.dir, 2) ? 0 : this.dir * KITTEN.runSpeed;
      }
    }

    this.moveWithGravity(dt, level);
    if (this.state === 'pounce' && this.onGround) {
      this.state = 'rest';
      this.timer = KITTEN.rest;
      this.vx = 0;
    }
  }

  frame() {
    if (this.state === 'pounce') return 'kittenPounce';
    if (this.state === 'run' && this.vx !== 0) return Math.floor(this.animTime * 10) % 2 ? 'kittenRun' : 'kitten';
    // licking its paw now and then
    return this.state === 'sit' && Math.floor(this.animTime * 2.5) % 3 === 1 ? 'kittenLick' : 'kitten';
  }

  draw(ctx, cam) {
    // sprite 12×10 around a 10×8 hitbox
    Gfx.draw(ctx, this.frame(), this.x - 1 - cam.x, this.y - 2 - cam.y, this.dir > 0);
  }
}

const ENEMY_TYPES = { sourNote: SourNote, paparazzo: Paparazzo, kitten: Kitten };

const Enemies = {
  list: [],

  /** One enemy per spawn point, its type picked from the mix ({ type: weight }). */
  load(level, mix = DEFAULT_ENEMY_MIX) {
    for (const type of Object.keys(mix)) {
      if (!ENEMY_TYPES[type]) throw new Error(`Unknown enemy type in the enemy mix: ${type}`);
    }
    if (!Object.values(mix).some((w) => w > 0)) throw new Error('The enemy mix needs a type with a weight above 0');
    this.list = level.entities
      .filter((e) => e.type === SPAWN_TILE)
      .map((e) => new ENEMY_TYPES[Rng.pick(mix)](e.x, e.y));
  },

  /** An enemy of a type brought on by a boss, on the floor of the map tile at (x, y), moving at once. */
  spawn(type, x, y) {
    const e = new ENEMY_TYPES[type](x, y);
    e.active = true;
    this.list.push(e);
    return e;
  },

  /** world: { player, cam }: what enemies react to. */
  update(dt, level, world) {
    for (const e of this.list) {
      if (!e.active && inView(e, world.cam, WAKE_MARGIN)) e.active = true;
      if (e.active) e.update(dt, level, world);
    }
    // fell into a pit: gone for good
    this.list = this.list.filter((e) => e.y <= level.pxH + 32);
  },

  remove(e) {
    this.list = this.list.filter((o) => o !== e);
  },

  draw(ctx, cam) {
    for (const e of this.list) e.draw(ctx, cam);
  },
};
