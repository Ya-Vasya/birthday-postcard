/* =========================================================
   Small effects: dust puffs, sparkles when an enemy pops,
   "+N" when she picks a flower, a chord name popping out of
   its block and floating to her. Purely visual, so plain
   Math.random is fine here.
   ========================================================= */

const Fx = {
  parts: [],
  texts: [],
  chords: [],

  dust(x, y) {
    for (let i = 0; i < 5; i++) {
      this.parts.push({
        x, y: y - 1,
        vx: (Math.random() * 2 - 1) * 40,
        vy: -Math.random() * 25,
        gravity: 60,
        life: 0.25 + Math.random() * 0.15,
        color: i % 2 ? PALETTE.W : PALETTE.L,
      });
    }
  },

  /** A burst of sparkles, for an enemy popping or a flower being picked. */
  sparkles(x, y, colors = [PALETTE.Y, PALETTE.W, PALETTE.P]) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 40 + Math.random() * 40;
      this.parts.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 20,
        gravity: 120,
        life: 0.35 + Math.random() * 0.2,
        color: colors[i % colors.length],
      });
    }
  },

  /** A petal bouncing off something it can't hurt: back the way it came, up and away. */
  deflect(x, y, dir) {
    for (let i = 0; i < 3; i++) {
      this.parts.push({
        x, y,
        vx: -dir * (60 + i * 25),
        vy: -90 - i * 30,
        gravity: 400,
        life: 0.4,
        color: i % 2 ? PALETTE.p : PALETTE.P,
      });
    }
  },

  /** Floating text that rises and fades, like "+3". */
  text(x, y, str) {
    this.texts.push({ x, y, str, life: 0.8 });
  },

  /** A chord name that pops up from (x, y), then floats to target() ({ x, y }). */
  chord(x, y, name, target) {
    this.chords.push({ x, y, x0: x, y0: y - 22, name, target, t: 0 });
  },

  update(dt) {
    for (const c of this.chords) {
      c.t += dt;
      if (c.t < 0.45) {
        // pop up out of the block
        c.y += (c.y0 - c.y) * Math.min(1, dt * 12);
      } else {
        // then glide to her
        const to = c.target();
        const k = Math.min(1, dt * 7);
        c.x += (to.x - c.x) * k;
        c.y += (to.y - c.y) * k;
      }
    }
    this.chords = this.chords.filter((c) => c.t < 1.1);
    for (const p of this.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.life -= dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.y -= 20 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  },

  draw(ctx, cam) {
    for (const p of this.parts) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - cam.x), Math.round(p.y - cam.y), 2, 2);
    }
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const c of this.chords) {
      const x = Math.round(c.x - cam.x);
      const y = Math.round(c.y - cam.y);
      const w = ctx.measureText(c.name).width + 6;
      ctx.globalAlpha = Math.min(1, (1.1 - c.t) * 4);
      ctx.fillStyle = PALETTE.K;
      ctx.fillRect(x - w / 2 - 1, y - 10, w + 2, 13);
      ctx.fillStyle = PALETTE.Y;
      ctx.fillRect(x - w / 2, y - 9, w, 11);
      ctx.fillStyle = PALETTE.K;
      ctx.fillText(c.name, x, y);
    }
    for (const t of this.texts) {
      const x = Math.round(t.x - cam.x);
      const y = Math.round(t.y - cam.y);
      ctx.globalAlpha = Math.min(1, t.life * 3);
      ctx.fillStyle = PALETTE.K;
      ctx.fillText(t.str, x + 1, y + 1);
      ctx.fillStyle = PALETTE.W;
      ctx.fillText(t.str, x, y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  },

  clear() {
    this.parts = [];
    this.texts = [];
    this.chords = [];
  },
};
