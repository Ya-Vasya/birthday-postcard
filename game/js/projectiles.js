/* =========================================================
   Projectiles: petals the Princess shoots, camera flashes
   the paparazzi fire and Taylor's guitar picks. Petals and
   flashes fly in a straight line, picks in an arc. They are
   gone when they hit a solid tile, leave the screen or hit
   something.
   Platforms (one-way tiles) don't stop them.
   ========================================================= */

const PETAL_SPEED = 220;      // px/s
const SHOT_COOLDOWN = 0.25;   // s between shots while shoot is held
const FLASH_SPEED = 60;       // px/s: slow enough to jump over
const PICK_GRAVITY = 400;     // px/s²: guitar picks fly in an arc

const Projectiles = {
  list: [],

  clear() { this.list = []; },

  /** A petal from (x, y) (its centre) flying in direction dir (1 or -1). */
  firePetal(x, y, dir) {
    // the hitbox is taller than the 5×3 sprite, so a hopping enemy is still fair game
    const w = 6, h = 6;
    this.list.push({ type: 'petal', x: x - w / 2, y: y - h / 2, w, h, vx: dir * PETAL_SPEED, vy: 0 });
  },

  /** A camera flash from (x, y) (its centre) flying in direction dir. */
  fireFlash(x, y, dir) {
    const w = 8, h = 8;
    this.list.push({ type: 'flash', x: x - w / 2, y: y - h / 2, w, h, vx: dir * FLASH_SPEED, vy: 0 });
  },

  /** A guitar pick from (x, y) (its centre), thrown with speed (vx, vy); it falls in an arc. */
  firePick(x, y, vx, vy) {
    const w = 7, h = 7;
    this.list.push({ type: 'pick', x: x - w / 2, y: y - h / 2, w, h, vx, vy, gravity: PICK_GRAVITY });
  },

  /** Projectiles that hurt her: camera flashes and guitar picks. */
  hostile() { return this.list.filter((s) => s.type !== 'petal'); },

  /** Take every flash and pick out of play (petals stay). */
  clearHostile() { this.list = this.list.filter((s) => s.type === 'petal'); },

  of(type) { return this.list.filter((s) => s.type === type); },

  update(dt, level, cam) {
    for (const s of this.list) {
      if (s.gravity) s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    this.list = this.list.filter((s) => !hitsSolid(s, level) && inView(s, cam));
  },

  /** Take a projectile out of play (it hit something). */
  remove(s) {
    this.list = this.list.filter((o) => o !== s);
  },

  draw(ctx, cam) {
    for (const s of this.list) {
      Gfx.draw(ctx, s.type, s.x - cam.x, s.y + (s.type === 'petal' ? 1 : 0) - cam.y, s.vx < 0);
    }
  },
};

function hitsSolid(s, level) {
  const x0 = Math.floor(s.x / TILE);
  const x1 = Math.floor((s.x + s.w - 0.01) / TILE);
  const y0 = Math.floor(s.y / TILE);
  const y1 = Math.floor((s.y + s.h - 0.01) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) if (level.isSolid(tx, ty)) return true;
  }
  return false;
}
