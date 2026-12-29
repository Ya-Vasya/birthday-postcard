/* =========================================================
   Body: a box that moves through the tile map and collides
   with it (solid tiles; one-way platforms and moving cloud
   platforms from above). The Princess and the enemies are
   bodies.
   ========================================================= */

/** Axis-aligned boxes ({x, y, w, h}) overlap. */
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** A box is on screen, or within margin px of it. */
function inView(a, cam, margin = 0) {
  return a.x + a.w > cam.x - margin && a.x < cam.x + VIEW_W + margin &&
    a.y + a.h > cam.y - margin && a.y < cam.y + VIEW_H + margin;
}

class Body {
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  /** Move sideways; stops at solid tiles. Returns true if a wall stopped it. */
  moveX(dx, level) {
    this.x += dx;
    const top = Math.floor(this.y / TILE);
    const bottom = Math.floor((this.y + this.h - 0.01) / TILE);
    if (dx > 0) {
      const tx = Math.floor((this.x + this.w - 0.01) / TILE);
      for (let ty = top; ty <= bottom; ty++) {
        if (level.isSolid(tx, ty)) { this.x = tx * TILE - this.w; this.vx = 0; return true; }
      }
    } else if (dx < 0) {
      const tx = Math.floor(this.x / TILE);
      for (let ty = top; ty <= bottom; ty++) {
        if (level.isSolid(tx, ty)) { this.x = (tx + 1) * TILE; this.vx = 0; return true; }
      }
    }
    return false;
  }

  /** Move up or down; lands on solid tiles and platforms, bonks on solid tiles above. */
  moveY(dy, level) {
    const prevBottom = this.y + this.h;
    this.y += dy;
    this.onGround = false;
    this.riding = null; // the moving platform she stands on, if any
    const left = Math.floor(this.x / TILE);
    const right = Math.floor((this.x + this.w - 0.01) / TILE);
    this.bonked = null;

    if (dy > 0) {
      const ty = Math.floor((this.y + this.h - 0.01) / TILE);
      const tileTop = ty * TILE;
      for (let tx = left; tx <= right; tx++) {
        const lands = level.isSolid(tx, ty) ||
          (level.isOneWay(tx, ty) && prevBottom <= tileTop + 0.5);
        if (lands) {
          this.y = tileTop - this.h;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
      const mover = !this.onGround && level.moverUnder(this, prevBottom);
      if (mover) {
        this.y = mover.y - this.h;
        this.vy = 0;
        this.onGround = true;
        this.riding = mover;
      }
    } else if (dy < 0) {
      const ty = Math.floor(this.y / TILE);
      for (let tx = left; tx <= right; tx++) {
        if (level.isSolid(tx, ty)) {
          this.y = (ty + 1) * TILE;
          this.vy = 0;
          // which block was hit from below: the one over her middle if that's solid
          const mid = Math.floor(this.cx / TILE);
          this.bonked = { tx: level.isSolid(mid, ty) ? mid : tx, ty };
          break;
        }
      }
    }
  }

  /** Move along with the moving platform it stood on last step, staying on top of it. */
  carry(level) {
    const m = this.riding;
    if (!m) return;
    this.moveX(m.dx, level);
    this.y = m.y - this.h;
  }

  /** Fall under enemy gravity and move through the map; returns true if a wall stopped it. (Enemies and bosses.) */
  moveWithGravity(dt, level) {
    this.vy = Math.min(ENEMY_MAX_FALL, this.vy + ENEMY_GRAVITY * dt);
    const blocked = this.moveX(this.vx * dt, level);
    this.moveY(this.vy * dt, level);
    return blocked;
  }

  /** Is there something to stand on at pixel x, just under the feet? (tiles only) */
  groundAt(x, level) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor((this.y + this.h + 1) / TILE);
    return level.isSolid(tx, ty) || level.isOneWay(tx, ty);
  }
}
