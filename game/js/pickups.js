/* =========================================================
   Pickups: flowers grow on the ground, touching one picks it
   and adds its petals (the Princess's ammo). Flowers differ
   only in how many petals they give; in a boss arena they grow
   back (as daisies and tulips) a few seconds after she picks
   them, so she never runs out. Heart pickups give back
   a heart. The end chord finishes the level; a boss drops it
   when it's beaten. Map letters are
   in js/level.js (FLOWER_TILES, HEART_TILE, END_CHORD_TILE).
   ========================================================= */

const FLOWERS = {
  daisy: { petals: 3, sprite: 'flowerDaisy' },
  tulip: { petals: 5, sprite: 'flowerTulip' },
  poppy: { petals: 8, sprite: 'flowerPoppy' },
  sunflower: { petals: 12, sprite: 'flowerSunflower' },
  rose: { petals: 20, sprite: 'flowerRose' },
};

/* What a '*' tile grows into, by weight. */
const COMMON_FLOWERS = { daisy: 1, tulip: 1 };

const MAX_PETALS = 99;
const FLOWER_REGROW = 4; // s before a flower picked in a boss arena grows back

const Pickups = {
  flowers: [],
  hearts: [],
  endChords: [],
  regrowing: [], // [{ x, y, t }]: arena spots waiting to grow a new flower

  load(level) {
    this.regrowing = [];
    this.endChords = level.entities
      .filter((e) => e.type === END_CHORD_TILE)
      .map((e) => ({ x: e.x + 2, y: e.y, w: 12, h: 16 }));
    this.hearts = level.entities
      .filter((e) => e.type === HEART_TILE)
      .map((e) => ({ x: e.x + 3, y: e.y + 5, w: 10, h: 10 }));
    this.flowers = level.entities
      .filter((e) => e.type in FLOWER_TILES)
      .map((e) => {
        let type = FLOWER_TILES[e.type];
        if (type === 'common') type = Rng.pick(COMMON_FLOWERS);
        const regrows = !!level.arena && e.x >= level.arena.left;
        return { ...flowerAt(e.x, e.y, type), regrows };
      });
  },

  /** Arena flowers grow back: a daisy or a tulip, whatever grew there before. */
  update(dt) {
    for (const r of this.regrowing) r.t -= dt;
    for (const r of this.regrowing.filter((g) => g.t <= 0)) {
      this.flowers.push({ ...flowerAt(r.x, r.y, Rng.pick(COMMON_FLOWERS)), regrows: true });
      Fx.sparkles(r.x + TILE / 2, r.y + 10, [PALETTE.G, PALETTE.l, PALETTE.W]);
    }
    this.regrowing = this.regrowing.filter((g) => g.t > 0);
  },

  /**
   * Picks every flower she touches whose petals all fit under the cap;
   * one that would overflow stays for later. Returns the new petal count.
   */
  collect(player, petals) {
    this.flowers = this.flowers.filter((f) => {
      if (!overlaps(player, f)) return true;
      const gain = FLOWERS[f.type].petals;
      if (petals + gain > MAX_PETALS) return true;
      petals += gain;
      if (f.regrows) this.regrowing.push({ x: f.x - 3, y: f.y - 5, t: FLOWER_REGROW });
      Fx.sparkles(f.x + f.w / 2, f.y + 3, [PALETTE.W, PALETTE.Y, PALETTE.G]);
      Fx.text(f.x + f.w / 2, f.y - 2, `+${gain}`);
      Sound.play('pick');
      return false;
    });
    return petals;
  },

  /** A heart pickup she touches gives one heart back; at full hearts it stays. */
  collectHearts(player) {
    this.hearts = this.hearts.filter((h) => {
      if (!overlaps(player, h) || player.hearts >= MAX_HEARTS) return true;
      player.hearts++;
      Fx.sparkles(h.x + h.w / 2, h.y + h.h / 2, [PALETTE.P, PALETTE.W, PALETTE.p]);
      Sound.play('heart');
      return false;
    });
  },

  /** A boss dropped the level's end chord: it stands on the floor at x. */
  dropEndChord(x, floor) {
    this.endChords.push({ x: x - 6, y: floor - 16, w: 12, h: 16 });
  },

  /** Is she touching the level's end chord? */
  touchesEndChord(player) {
    return this.endChords.some((c) => overlaps(player, c));
  },

  draw(ctx, cam, time) {
    for (const c of this.endChords) {
      const bob = Math.round(Math.sin(time * 2.5) * 2);
      Gfx.draw(ctx, 'endChord', c.x - cam.x, c.y + bob - cam.y);
    }
    for (const h of this.hearts) {
      // the 9×8 heart bobs gently over its spot
      const bob = Math.round(Math.sin(time * 3) * 1.5);
      Gfx.draw(ctx, 'heartPickup', h.x + 1 - cam.x, h.y + 1 + bob - cam.y);
    }
    for (const f of this.flowers) {
      // sprite is 9×11, centred on the hitbox, feet on the floor
      Gfx.draw(ctx, FLOWERS[f.type].sprite, f.x - cam.x, f.y - cam.y);
    }
  },
};

/** A flower of a type on the map tile at (x, y): its hitbox is the head and stem, on the tile's floor. */
function flowerAt(x, y, type) {
  return { type, x: x + 3, y: y + 5, w: 10, h: 11 };
}
