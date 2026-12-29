/* =========================================================
   Seeded random source for everything random that affects
   play (enemy types at spawn points, ...). Purely visual
   randomness (dust, sparkles) can keep using Math.random.
   Tests fix the seed through the test driver.
   ========================================================= */

const Rng = {
  state: (Math.random() * 2 ** 32) >>> 0,

  seed(n) { this.state = n >>> 0; },

  /** Next number in [0, 1) (mulberry32). */
  next() {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  },

  /** A key of weights ({ name: weight }), picked in proportion to its weight. */
  pick(weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let r = this.next() * total;
    for (const [key, w] of entries) {
      r -= w;
      if (r < 0) return key;
    }
    return entries[entries.length - 1][0];
  },
};
