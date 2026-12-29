/* =========================================================
   Levels: text tile maps turned into a grid you can collide
   with and draw.

   Map legend
     .  empty            #  ground (grass on top, dirt below)
     %  brick block      ?  chord block: bonk it from below
                            for the level's first chord (a
                            level with three chords has two
                            blocks: the first two, left to right)
                         o  used (empty) chord block
     =  wooden platform  ~  cloud platform
                         (platforms: stand on top, jump up through)
     m  moving cloud platform: a run of m in a row is one
        platform; it rides along its track of : cells, sideways
        (: in its row) or up and down (: in the column of its
        first tile), back and forth
     :  track for a moving platform (empty space)
     P  player start
     K  checkpoint: where she comes back after losing all hearts,
        once a chord block is hit (without one: the ground
        under the chord block)
   Flowers (picked by touch; the tile is empty):
     d  daisy (+3)   t  tulip (+5)   p  poppy (+8)
     s  sunflower (+12)   r  rose (+20)
     *  a common flower: daisy or tulip, picked at random
   Pickups:
     H  heart pickup: gives back one heart
     F  end chord: the level's last chord; picking it up
        finishes the level
   Enemies:
     E  spawn point: the enemy type is picked at random from
        the level's enemy mix (level definition: enemies)
   Signposts:
     1–9  tutorial sign: the level's signs, in order
          (level definition: signs)
   Garden:
     h  hedge (solid)
   Boss:
     B  boss arena wall, on the floor. The first B is the arena's
        start: walking past it starts the fight (level definition:
        boss) and closes its column behind her with a gate. A second
        B further right is the arena's right wall, closed the same
        way; without one the arena runs to the map's right edge.
   Any other character is kept as an entity marker for later
   steps and the tile is empty.
   ========================================================= */

const TILE = 16;
const LEVELS = {};
const LEVEL_COUNT = 5; // levels in the story, built or not

const FLOWER_TILES = { d: 'daisy', t: 'tulip', p: 'poppy', s: 'sunflower', r: 'rose', '*': 'common' };
const SPAWN_TILE = 'E';
const HEART_TILE = 'H';
const END_CHORD_TILE = 'F';

const CHORD_BLOCK_TILE = '?';
const USED_BLOCK_TILE = 'o';
const CHECKPOINT_TILE = 'K';
const ARENA_TILE = 'B';
const GATE_TILE = '|';    // not a map letter: the arena gate once it closes
const SOLID = new Set(['#', '%', 'h', CHORD_BLOCK_TILE, USED_BLOCK_TILE, GATE_TILE]);
const MOVER_TILE = 'm';
const TRACK_TILE = ':';
const MOVER_SPEED = 32; // px/s
const ONE_WAY = new Set(['=', '~']);

class Level {
  constructor(def) {
    this.def = def;
    this.theme = Themes.get(def.theme);
    const rows = def.map;
    this.h = rows.length;
    this.w = Math.max(...rows.map((r) => r.length));
    this.pxW = this.w * TILE;
    this.pxH = this.h * TILE;
    this.tiles = [];
    this.entities = [];
    this.start = { x: TILE, y: 0 };
    const grid = rows.map((r) => r.padEnd(this.w, '.'));

    for (let ty = 0; ty < this.h; ty++) {
      const row = grid[ty];
      for (let tx = 0; tx < this.w; tx++) {
        let ch = row[tx];
        if (ch === MOVER_TILE || ch === TRACK_TILE) {
          ch = '.';
        } else if (ch === 'P') {
          this.start = { x: tx * TILE, y: ty * TILE };
          ch = '.';
        } else if (ch !== '.' && !SOLID.has(ch) && !ONE_WAY.has(ch)) {
          this.entities.push({ type: ch, tx, ty, x: tx * TILE, y: ty * TILE });
          ch = '.';
        }
        this.tiles.push(ch);
      }
    }
    this.movers = findMovers(grid);
    this.arena = findArena(this);
    this.arenaClosed = false;
    // the column where the first half ends: the chord block, else the arena, else nowhere
    const block = this.tiles.indexOf(CHORD_BLOCK_TILE);
    // chord block columns, left to right: the n-th block gives the level's n-th chord
    this.blockColumns = this.chordBlocks().map((b) => b.x / TILE).sort((a, b) => a - b);
    this.backstageEnd = block >= 0 ? block % this.w : this.arena ? this.arena.gates[0] : 0;
  }

  /** Shut the arena gates: every open cell of their columns, from the top down to her floor. */
  closeArena() {
    const a = this.arena;
    for (const tx of a.gates) {
      for (let ty = 0; ty <= a.floorTy; ty++) {
        if (this.at(tx, ty) === '.') this.setTile(tx, ty, GATE_TILE);
      }
    }
    this.arenaClosed = true;
  }

  /** Chord blocks in the map, used or not (pixel positions). */
  chordBlocks() {
    const out = [];
    this.tiles.forEach((ch, i) => {
      if (ch === CHORD_BLOCK_TILE || ch === USED_BLOCK_TILE) {
        out.push({ x: (i % this.w) * TILE, y: Math.floor(i / this.w) * TILE, used: ch === USED_BLOCK_TILE });
      }
    });
    return out;
  }

  /** Move the moving platforms one step; each remembers how far it went (dx, dy). */
  updateMovers(dt) {
    for (const m of this.movers) m.update(dt);
  }

  /** The moving platform a box falling from prevBottom lands on this step, if any. */
  moverUnder(box, prevBottom) {
    const bottom = box.y + box.h;
    return this.movers.find((m) => box.x < m.x + m.w && box.x + box.w > m.x &&
      prevBottom <= Math.max(m.y, m.prevY) + 0.5 && bottom >= m.y);
  }

  /** Tile character at a tile position. Sides are walls, top and bottom are open. */
  at(tx, ty) {
    if (tx < 0 || tx >= this.w) return '#';
    if (ty < 0 || ty >= this.h) return '.';
    return this.tiles[ty * this.w + tx];
  }

  /**
   * Where she comes back once the chord block at (tx, ty) is hit: the K spot
   * if the map has one, else the ground under the block. Tile position.
   */
  checkpointFor(tx, ty) {
    const k = this.entities.find((e) => e.type === CHECKPOINT_TILE);
    if (k) return { x: k.x, y: k.y };
    for (let y = ty + 1; y < this.h - 1; y++) {
      const floor = this.isSolid(tx, y + 1) || this.isOneWay(tx, y + 1);
      if (!this.isSolid(tx, y) && floor) return { x: tx * TILE, y: y * TILE };
    }
    return { ...this.start };
  }

  setTile(tx, ty, ch) {
    if (tx >= 0 && tx < this.w && ty >= 0 && ty < this.h) this.tiles[ty * this.w + tx] = ch;
  }

  isSolid(tx, ty) { return SOLID.has(this.at(tx, ty)); }
  isOneWay(tx, ty) { return ONE_WAY.has(this.at(tx, ty)); }

  draw(ctx, cam) {
    const x0 = Math.max(0, Math.floor(cam.x / TILE));
    const x1 = Math.min(this.w - 1, Math.floor((cam.x + VIEW_W) / TILE));
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const y1 = Math.min(this.h - 1, Math.floor((cam.y + VIEW_H) / TILE));
    const ink = PALETTE.K;

    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const ch = this.at(tx, ty);
        if (ch === '.') continue;
        const x = tx * TILE - cam.x;
        const y = ty * TILE - cam.y;

        if (ch === '#') {
          const top = !this.isSolid(tx, ty - 1);
          // the first half of the level (up to its chord block) can have its own (backstage) ground
          const look = this.theme.backstage && tx < this.backstageEnd ? this.theme.backstage : this.theme;
          Gfx.draw(ctx, top ? look.groundTop : look.ground, x, y);
          // ink outline on sides that face open air
          ctx.fillStyle = ink;
          if (!this.isSolid(tx - 1, ty)) ctx.fillRect(x, y, 1, TILE);
          if (!this.isSolid(tx + 1, ty)) ctx.fillRect(x + TILE - 1, y, 1, TILE);
        } else if (ch === '%') {
          Gfx.draw(ctx, this.theme.brick || 'tileBrick', x, y);
        } else if (ch === 'h') {
          Gfx.draw(ctx, 'tileHedge', x, y);
        } else if (ch === GATE_TILE) {
          Gfx.draw(ctx, 'tileGate', x, y);
        } else if (ch === CHORD_BLOCK_TILE) {
          Gfx.draw(ctx, 'tileChordBlock', x, y);
        } else if (ch === USED_BLOCK_TILE) {
          Gfx.draw(ctx, 'tileChordBlockUsed', x, y);
        } else if (ch === '=') {
          Gfx.draw(ctx, this.theme.platform || 'tilePlatform', x, y);
        } else if (ch === '~') {
          Gfx.draw(ctx, 'tileCloud', x, y);
        }
      }
    }
    for (const m of this.movers) {
      for (let x = 0; x < m.w; x += TILE) Gfx.draw(ctx, 'tileCloud', m.x + x - cam.x, m.y - cam.y);
    }
  }
}

/**
 * The boss arena from the B letters in the map, or null: the gate columns,
 * her floor row, the arena's left and right edges (px, inside the gates)
 * and its entrance (the tile just inside the first gate, where she comes
 * back after losing all hearts).
 */
function findArena(level) {
  const [b, end] = level.entities.filter((e) => e.type === ARENA_TILE).sort((p, q) => p.tx - q.tx);
  if (!b) return null;
  const left = (b.tx + 1) * TILE;
  return {
    gates: end ? [b.tx, end.tx] : [b.tx],
    floorTy: b.ty,
    left,
    right: end ? end.tx * TILE : level.pxW,
    floor: (b.ty + 1) * TILE,
    entrance: { x: left, y: b.ty * TILE },
  };
}

/** A moving cloud platform: one-way like ~, sliding back and forth between min and max. */
class Mover {
  constructor(x, y, w, axis, min, max) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = 8;
    this.prevY = y;
    this.axis = axis; // 'x' or 'y'
    this.min = min;
    this.max = max;
    this.dir = this[axis] < max ? 1 : -1;
    this.dx = 0;
    this.dy = 0;
  }

  update(dt) {
    const a = this.axis;
    const before = this[a];
    let next = before + this.dir * MOVER_SPEED * dt;
    if (next >= this.max) { next = this.max; this.dir = -1; }
    if (next <= this.min) { next = this.min; this.dir = 1; }
    this.prevY = this.y;
    this[a] = next;
    this.dx = a === 'x' ? next - before : 0;
    this.dy = a === 'y' ? next - before : 0;
  }
}

/** Runs of m in the map, each with its track of : cells. */
function findMovers(grid) {
  const at = (tx, ty) => (grid[ty] || '')[tx];
  const movers = [];
  grid.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      if (row[tx] !== MOVER_TILE || at(tx - 1, ty) === MOVER_TILE) continue;
      let end = tx;
      while (at(end + 1, ty) === MOVER_TILE) end++;
      const w = (end - tx + 1) * TILE;
      // sideways track: : cells either side in the same row
      let left = tx, right = end;
      while (at(left - 1, ty) === TRACK_TILE) left--;
      while (at(right + 1, ty) === TRACK_TILE) right++;
      if (left < tx || right > end) {
        movers.push(new Mover(tx * TILE, ty * TILE, w, 'x', left * TILE, (right + 1) * TILE - w));
        continue;
      }
      // up-and-down track: : cells above or below its first tile
      let top = ty, bottom = ty;
      while (at(tx, top - 1) === TRACK_TILE) top--;
      while (at(tx, bottom + 1) === TRACK_TILE) bottom++;
      movers.push(new Mover(tx * TILE, ty * TILE, w, 'y', top * TILE, bottom * TILE));
    }
  });
  return movers;
}
