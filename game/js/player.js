/* =========================================================
   The Princess: movement, jumping, collisions, hearts.
   Speeds are in pixels per second.
   ========================================================= */

const PHYS = {
  runMax: 100,
  accelGround: 800,
  accelAir: 550,
  friction: 900,
  gravity: 900,
  jumpSpeed: 310,     // a bit over 3 tiles high
  jumpCut: 110,       // releasing jump early caps the rise at this speed
  maxFall: 320,
  coyoteTime: 0.1,    // can still jump this long after walking off a ledge
  jumpBuffer: 0.12,   // a jump pressed this long before landing still counts
  invulnTime: 1.5,    // blinking after getting hurt
  stompBounce: 200,   // bounce off an enemy she lands on: about a tile
  stompBounceHigh: 360, // ...holding jump: higher than a jump
};

const MAX_HEARTS = 3;

class Player extends Body {
  constructor(x, y) {
    super();
    this.w = 10;
    this.h = 14;
    this.hearts = MAX_HEARTS;
    this.respawn(x, y);
  }

  /** Put her at a tile position (top-left of the tile she stands in). */
  respawn(x, y) {
    this.x = x + (TILE - this.w) / 2;
    this.y = y + TILE - this.h;
    this.vx = 0;
    this.vy = 0;
    this.prevY = this.y;
    this.jumpCutAllowed = false;
    this.facing = 1;
    this.onGround = false;
    this.coyote = 0;
    this.buffer = 0;
    this.invuln = 0;
    this.shootPose = 0;
    this.animTime = 0;
    this.safe = { x: this.x, y: this.y };
    this.riding = null;
  }

  /** Back to the last safe ledge after falling into a pit. */
  returnToSafe() {
    this.x = this.safe.x;
    this.y = this.safe.y;
    this.vx = 0;
    this.vy = 0;
    this.riding = null;
  }

  /** Lose a heart. Returns false while she's still blinking from the last hit. */
  hurt(fromX) {
    if (this.invuln > 0 || this.hearts <= 0) return false;
    this.hearts--;
    this.invuln = PHYS.invulnTime;
    if (fromX !== undefined) {
      this.vx = (this.cx < fromX ? -1 : 1) * 120;
      this.vy = -180;
      this.onGround = false;
      this.jumpCutAllowed = false;
    }
    return true;
  }

  /** Bounce up off an enemy she landed on; higher while jump is held. */
  bounce() {
    const high = Input.down('jump');
    this.vy = -(high ? PHYS.stompBounceHigh : PHYS.stompBounce);
    this.onGround = false;
    this.coyote = 0;
    this.jumpCutAllowed = high; // letting go of jump shortens only a high bounce
  }

  update(dt, level, fx) {
    this.prevY = this.y;
    // --- run ---
    const dir = (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0);
    if (dir !== 0) {
      const accel = this.onGround ? PHYS.accelGround : PHYS.accelAir;
      this.vx += dir * accel * dt;
      this.vx = Math.max(-PHYS.runMax, Math.min(PHYS.runMax, this.vx));
      this.facing = dir;
    } else if (this.onGround) {
      const f = PHYS.friction * dt;
      this.vx = Math.abs(this.vx) <= f ? 0 : this.vx - Math.sign(this.vx) * f;
    }

    // --- jump (with coyote time and buffering) ---
    if (Input.pressed('jump')) this.buffer = PHYS.jumpBuffer;
    else this.buffer = Math.max(0, this.buffer - dt);
    this.coyote = this.onGround ? PHYS.coyoteTime : Math.max(0, this.coyote - dt);

    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = -PHYS.jumpSpeed;
      this.buffer = 0;
      this.coyote = 0;
      this.onGround = false;
      this.jumpCutAllowed = true;
      fx.dust(this.cx, this.y + this.h);
    }
    if (this.jumpCutAllowed && !Input.down('jump') && this.vy < -PHYS.jumpCut) this.vy = -PHYS.jumpCut;

    // --- gravity ---
    this.vy = Math.min(PHYS.maxFall, this.vy + PHYS.gravity * dt);

    // --- move and collide, one axis at a time ---
    const wasOnGround = this.onGround;
    const fallSpeed = this.vy;
    this.moveX(this.vx * dt, level);
    this.moveY(this.vy * dt, level);
    if (this.onGround && !wasOnGround && fallSpeed > 200) fx.dust(this.cx, this.y + this.h);

    // remember the last spot where both feet were on something, for pit falls
    if (this.onGround && this.standingFully(level)) this.safe = { x: this.x, y: this.y };

    if (this.invuln > 0) this.invuln -= dt;
    if (this.shootPose > 0) this.shootPose -= dt;
    this.animTime += dt;
  }

  /** On solid footing with some room on both sides, so a pit respawn isn't right at the edge. */
  standingFully(level) {
    const margin = 6;
    return this.groundAt(this.x - margin, level) && this.groundAt(this.x + this.w + margin, level);
  }

  frame() {
    if (this.shootPose > 0) return 'princessShoot';
    if (!this.onGround) return 'princessJump';
    if (Math.abs(this.vx) > 10) {
      const walk = ['princessWalk1', 'princess', 'princessWalk2', 'princess'];
      return walk[Math.floor(this.animTime * 10) % walk.length];
    }
    return 'princess';
  }

  draw(ctx, cam) {
    // blink while invulnerable
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return;
    // sprite is 12×16, hitbox is 10×14 at its feet
    Gfx.draw(ctx, this.frame(), this.x - 1 - cam.x, this.y - 2 - cam.y, this.facing < 0);
  }
}
