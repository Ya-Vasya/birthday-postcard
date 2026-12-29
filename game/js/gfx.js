/* =========================================================
   Graphics helpers: turns sprite grids into canvases (cached),
   draws them, and makes image URLs for the HTML HUD.
   ========================================================= */

/* The game draws at this resolution and is scaled up to fit. */
const VIEW_W = 320;
const VIEW_H = 180;

const Gfx = {
  cache: new Map(),

  /** Canvas for a sprite, optionally mirrored left-right. */
  get(name, flip = false) {
    const key = flip ? name + ':f' : name;
    let c = this.cache.get(key);
    if (c) return c;

    const rows = SPRITES[name];
    if (!rows) throw new Error(`Unknown sprite: ${name}`);
    const h = rows.length;
    const w = rows[0].length;
    c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === '.' || ch === undefined) continue;
        g.fillStyle = PALETTE[ch];
        g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
      }
    });
    this.cache.set(key, c);
    return c;
  },

  draw(ctx, name, x, y, flip = false) {
    ctx.drawImage(this.get(name, flip), Math.round(x), Math.round(y));
  },

  /** Drawn `scale` times bigger (whole numbers keep the pixels square). */
  drawScaled(ctx, name, x, y, scale, flip = false) {
    const img = this.get(name, flip);
    ctx.drawImage(img, Math.round(x), Math.round(y), img.width * scale, img.height * scale);
  },

  /** PNG data URL of a sprite, for <img> tags in the HUD. */
  url(name) {
    return this.get(name).toDataURL();
  },
};
