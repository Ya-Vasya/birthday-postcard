/* =========================================================
   Cutscene player. A cutscene is data: a list of steps
   (game/story/*.js puts them in STORY). This module runs
   them one after another, draws the scene, and calls back
   when the last step is done or the cutscene is skipped.

   Steps (each is one object; most run at once, the ones
   marked "waits" hold the cutscene until they're over):

     { scene: 'balcony' }                  backdrop; clears actors and effects
     { actor: 'prince', sprite, x, y, facing, frames, fps, hide }
                                           place or change an actor (x: centre, y: feet);
                                           a new sprite stops its frames
     { move: 'princess', x, y?, time, hops?, wait? }
                                           walk there in `time` s (waits, unless wait: false)
     { say: 'taylor', text, whisper? }     a line in the dialog box (waits for her to read it)
     { sound: 'scratch' }  { chord: 'C' }  a sound, a chord
     { music: 'opening' | 'ending' | 'stop' | 'wait' }
                                           start a section, stop it, or wait for it to end (waits)
     { wait: 1.5 }                         a pause (waits)
     { fade: 'in' | 'out', time, color? }  fade from / to a colour (waits)
     { pan: x, time }                      slide the view along the scene (waits)
     { fx: name, ... }                     an effect, see FX below

   A press of any key or a tap types out or moves past a
   line; pause (Esc / P) or «ПРОПУСТИТИ» skips the rest.
   ========================================================= */

const STORY = {};          // cutscenes by name, from game/story/
const CUT_SCALE = 2;       // actors are drawn twice the size they are in the levels
const FLOOR = 112;         // where feet stand in the cutscene backdrops (above the dialog box)
const SPEAKERS = { prince: 'ПРИНЦ', princess: 'ВІКТОРІЯ', taylor: 'ТЕЙЛОР' };
const WALK = {
  princess: ['princessWalk1', 'princessWalk2'],
  taylor: ['taylorWalk', 'taylor'],
};

const Cutscene = {
  name: null,

  /** Play STORY[name]; onDone runs after its last step or a skip. */
  start(name, onDone) {
    this.name = name;
    this.steps = STORY[name];
    this.i = 0;
    this.onDone = onDone;
    this.scene = null;
    this.actors = new Map();
    this.fx = [];
    this.cam = { x: 0, tween: null };
    this.fade = { a: 1, from: 1, to: 1, t: 0, time: 0, color: '#000' };
    this.time = 0;
    this.holding = null; // the step that holds the cutscene now
    this.run();
  },

  /** One game step. */
  update(dt) {
    if (!this.name) return;
    if (Input.pressed('pause')) {
      this.skip();
      return;
    }
    this.time += dt;
    for (const a of this.actors.values()) updateActor(a, dt);
    for (const f of this.fx) f.update(dt, this);
    this.fx = this.fx.filter((f) => !f.over);
    tween(this.cam, dt);
    tweenFade(this.fade, dt);
    DialogBox.update(dt);

    if (this.holds(this.holding, dt)) return;
    if (this.holding.say) DialogBox.close();
    this.i++;
    this.run();
  },

  /** Run steps from the current one until one has to wait, or the script ends. */
  run() {
    while (this.i < this.steps.length) {
      const step = this.steps[this.i];
      this.begin(step);
      if (this.waits(step)) {
        this.holding = step;
        return;
      }
      this.i++;
    }
    this.finish();
  },

  /** Does this step hold the cutscene until it's over? (A move's `wait: false` lets it run alongside.) */
  waits(step) {
    if (step.move !== undefined) return step.wait !== false;
    return step.say !== undefined || step.wait !== undefined || step.fade !== undefined
      || step.pan !== undefined || step.music === 'wait';
  },

  /** True while the step holding the cutscene isn't over yet. */
  holds(step, dt) {
    if (step.say !== undefined) return !(Input.pressed('any') && DialogBox.press());
    if (step.move !== undefined) return !!this.actors.get(step.move).tween;
    if (step.wait !== undefined) return (this.left -= dt) > 1e-9;
    if (step.fade !== undefined) return this.fade.t < this.fade.time;
    if (step.pan !== undefined) return !!this.cam.tween;
    if (step.music === 'wait') return Music.isPlaying();
    return false;
  },

  begin(step) {
    if (step.scene) {
      this.scene = step.scene;
      this.actors.clear();
      this.fx = [];
      this.cam.x = 0;
    }
    if (step.actor) this.setActor(step);
    if (step.move) {
      const a = this.actors.get(step.move);
      const to = { x: step.x, y: step.y === undefined ? a.y : step.y };
      if (to.x !== a.x) a.facing = to.x < a.x ? -1 : 1;
      a.tween = { from: { x: a.x, y: a.y }, to, t: 0, time: step.time || 1, hops: step.hops || 0 };
    }
    if (step.say) DialogBox.say(SPEAKERS[step.say] + (step.whisper ? ' (пошепки)' : ''), step.text);
    if (step.sound) Sound.play(step.sound);
    if (step.chord) Sound.chord(step.chord);
    if (step.music === 'opening' || step.music === 'ending') Music.play(step.music);
    if (step.music === 'stop') Music.stop();
    if (step.wait !== undefined && step.move === undefined) this.left = step.wait;
    if (step.fade) {
      const f = this.fade;
      Object.assign(f, { from: f.a, to: step.fade === 'out' ? 1 : 0, t: 0, time: step.time || 0.6 });
      if (step.color) f.color = step.color;
    }
    if (step.pan !== undefined) this.cam.tween = { from: { x: this.cam.x }, to: { x: step.pan }, t: 0, time: step.time || 1 };
    if (step.fx) this.fx.push(...FX[step.fx](step, this));
  },

  setActor(step) {
    let a = this.actors.get(step.actor);
    if (!a) {
      a = { id: step.actor, sprite: step.actor, x: 0, y: FLOOR, facing: 1, frames: null, fps: 4, tween: null, t: 0 };
      this.actors.set(step.actor, a);
    }
    if (step.hide) {
      this.actors.delete(step.actor);
      return;
    }
    if (step.sprite) { a.sprite = step.sprite; a.frames = null; }
    if (step.frames !== undefined) a.frames = step.frames;
    for (const k of ['x', 'y', 'facing', 'fps']) if (step[k] !== undefined) a[k] = step[k];
  },

  /** Where an actor is on screen: { x: centre, y: top, h } in scene pixels. */
  spot(id) {
    const a = this.actors.get(id);
    if (!a) return { x: VIEW_W / 2, y: FLOOR - 40, h: 0 };
    const img = Gfx.get(frameOf(a));
    const h = img.height * CUT_SCALE;
    return { x: a.x, y: a.y - h, h };
  },

  skip() {
    if (!this.name) return;
    Music.stop();
    this.finish();
  },

  finish() {
    DialogBox.close();
    const done = this.onDone;
    this.name = null;
    this.holding = null;
    if (done) done();
  },

  draw(ctx) {
    const camX = Math.round(this.cam.x);
    drawBackdrop(ctx, this.scene, camX, this.time);
    for (const a of this.actors.values()) drawActor(ctx, a, camX);
    drawForeground(ctx, this.scene, camX);
    for (const f of this.fx) f.draw(ctx, camX);
    if (this.fade.a > 0) {
      ctx.globalAlpha = this.fade.a;
      ctx.fillStyle = this.fade.color;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
  },

  /** Behind the birthday screen: the night balcony, the two of them, hearts drifting up. */
  drawBirthday(ctx, time) {
    drawBackdrop(ctx, 'balconyNight', 0, time);
    Gfx.drawScaled(ctx, 'princeBeaming', 128 - 14, FLOOR - 32, CUT_SCALE);
    Gfx.drawScaled(ctx, 'princess', 158 - 12, FLOOR - 32, CUT_SCALE, true);
    for (let i = 0; i < 9; i++) {
      const life = (time * 0.25 + i / 9) % 1;
      const x = 40 + ((i * 71) % 240) + Math.sin(time * 2 + i) * 6;
      ctx.globalAlpha = Math.min(1, (1 - life) * 2);
      Gfx.draw(ctx, 'heart', x, FLOOR + 20 - life * 130);
    }
    ctx.globalAlpha = 1;
  },
};

/* ---------- Actors ---------- */

function frameOf(a) {
  if (a.tween && WALK[a.id]) return WALK[a.id][Math.floor(a.t * 8) % 2];
  if (a.frames) return a.frames[Math.floor(a.t * a.fps) % a.frames.length];
  return a.sprite;
}

function updateActor(a, dt) {
  a.t += dt;
  const tw = a.tween;
  if (!tw) return;
  tw.t = Math.min(tw.time, tw.t + dt);
  const k = tw.t / tw.time;
  a.x = tw.from.x + (tw.to.x - tw.from.x) * k;
  a.y = tw.from.y + (tw.to.y - tw.from.y) * k - (tw.hops ? 10 * Math.abs(Math.sin(Math.PI * k * tw.hops)) : 0);
  if (tw.t >= tw.time) a.tween = null;
}

/* Taylor's sprites face left; everyone else's faces right. */
const facesLeft = (sprite) => sprite.startsWith('taylor');

function drawActor(ctx, a, camX) {
  const name = frameOf(a);
  const img = Gfx.get(name);
  const flip = (a.facing < 0) !== facesLeft(name);
  Gfx.drawScaled(ctx, name, a.x - (img.width * CUT_SCALE) / 2 - camX, a.y - img.height * CUT_SCALE, CUT_SCALE, flip);
}

function tween(o, dt) {
  const tw = o.tween;
  if (!tw) return;
  tw.t = Math.min(tw.time, tw.t + dt);
  const k = tw.t / tw.time;
  const ease = k * k * (3 - 2 * k);
  for (const key of Object.keys(tw.to)) o[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * ease;
  if (tw.t >= tw.time) o.tween = null;
}

function tweenFade(f, dt) {
  if (f.t >= f.time) return;
  f.t = Math.min(f.time, f.t + dt);
  f.a = f.from + (f.to - f.from) * (f.t / f.time);
}

/* ---------- Effects: each returns a list of things with update(dt, scene) and draw(ctx, camX) ---------- */

const FLOAT_SPRITES = ['heart', 'note'];

/** A point on an actor: its guitar, its microphone, above its head. */
function anchor(scene, id, where = 'chest') {
  const s = scene.spot(id);
  if (where === 'head') return { x: s.x, y: s.y - 4 };
  if (where === 'guitar') return { x: s.x + 6, y: s.y + s.h * 0.62 };
  if (where === 'mic') return { x: s.x - 10, y: s.y + 14 };
  return { x: s.x, y: s.y + s.h / 2 };
}

const FX = {
  /** Hearts and notes floating up from an actor (or a point) until turned off. */
  hearts(step, scene) {
    if (step.off) {
      for (const f of scene.fx) if (f.kind === 'hearts' && f.from === step.from) f.stopped = true;
      return [];
    }
    const at = step.at || null;
    const parts = [];
    let next = 0;
    return [{
      kind: 'hearts',
      from: step.from,
      stopped: false,
      update(dt) {
        next -= dt;
        if (!this.stopped && next <= 0) {
          next = step.every || 0.45;
          const p = at || anchor(scene, step.from, 'guitar');
          parts.push({ x: p.x + (Math.random() * 16 - 8), y: p.y, t: 0, sprite: FLOAT_SPRITES[parts.length % 2], wob: Math.random() * 6 });
        }
        for (const q of parts) { q.t += dt; q.y -= 18 * dt; }
        while (parts.length && parts[0].t > 2.2) parts.shift();
        this.over = this.stopped && !parts.length;
      },
      draw(ctx, camX) {
        for (const q of parts) {
          ctx.globalAlpha = Math.min(1, (2.2 - q.t) * 1.5);
          Gfx.draw(ctx, q.sprite === 'note' ? 'noteWhite' : 'heart', q.x + Math.sin(q.t * 3 + q.wob) * 4 - camX, q.y);
        }
        ctx.globalAlpha = 1;
      },
    }];
  },

  /** A puff of sequins at an actor or a point. */
  sequins(step, scene) {
    const c = step.at || anchor(scene, step.on);
    const colors = [PALETTE.i, PALETTE.I, PALETTE.Y, PALETTE.P, PALETTE.W];
    const parts = Array.from({ length: 36 }, (_, i) => {
      const a = (i / 36) * Math.PI * 2;
      const v = 30 + Math.random() * 60;
      return { x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0.6 + Math.random() * 0.6, color: colors[i % colors.length] };
    });
    return [particles(parts, 40)];
  },

  /** The chords leave the guitar one by one and fly into the microphone. */
  chordsOut(step, scene) {
    return Chords.names.map((name, i) => flyingChord(name, () => anchor(scene, step.from, 'guitar'), () => anchor(scene, step.to, 'mic'), i * 0.35, 0.9));
  },

  /** All the chords circling an actor as golden notes; chordIn takes them away one at a time. */
  chordRing(step, scene) {
    return Chords.names.map((name, i) => ({
      kind: 'ring',
      name,
      update() {},
      position() {
        const c = anchor(scene, step.on);
        const a = scene.time * 1.6 + (i / Chords.names.length) * Math.PI * 2;
        return { x: c.x + Math.cos(a) * 24, y: c.y + Math.sin(a) * 9 };
      },
      draw(ctx, camX) {
        const p = this.position();
        Gfx.draw(ctx, 'noteGold', p.x - 4 - camX, p.y - 4);
      },
    }));
  },

  /** One chord (name) leaves the ring and flies into the guitar. */
  chordIn(step, scene) {
    const ring = scene.fx.find((f) => f.kind === 'ring' && f.name === step.name);
    if (!ring) return [];
    ring.over = true;
    const start = ring.position();
    return [flyingChord(step.name, () => start, () => anchor(scene, step.to, 'guitar'), 0, 0.5)];
  },

  /** A little rain cloud over an actor's head; off: it shrinks and pops. */
  rain(step, scene) {
    const cloud = scene.fx.find((f) => f.kind === 'rain' && f.on === step.on);
    if (step.off) {
      if (cloud) cloud.popping = 0.4;
      return [];
    }
    const drops = [];
    return [{
      kind: 'rain',
      on: step.on,
      popping: null,
      update(dt) {
        const head = anchor(scene, step.on, 'head');
        if (this.popping === null && Math.random() < dt * 12) drops.push({ x: head.x - 14 + Math.random() * 28, y: head.y - 6 });
        for (const d of drops) d.y += 70 * dt;
        while (drops.length && drops[0].y > head.y + 20) drops.shift();
        if (this.popping !== null) {
          this.popping -= dt;
          if (this.popping <= 0) {
            this.over = true;
            scene.fx.push(...FX.sequins({ at: { x: head.x, y: head.y - 10 } }, scene));
            Sound.play('pop');
          }
        }
      },
      draw(ctx, camX) {
        const head = anchor(scene, step.on, 'head');
        ctx.fillStyle = '#9fc4ff';
        for (const d of drops) ctx.fillRect(Math.round(d.x - camX), Math.round(d.y), 1, 3);
        const k = CUT_SCALE * (this.popping === null ? 1 : Math.max(0.2, this.popping / 0.4));
        const img = Gfx.get('rainCloud');
        const w = Math.round(img.width * k);
        const h = Math.round(img.height * k);
        ctx.drawImage(img, Math.round(head.x - w / 2 - camX), Math.round(head.y - 10 - h / 2), w, h);
      },
    }];
  },

  /** Fireflies wandering over the balcony. */
  fireflies() {
    const flies = Array.from({ length: 12 }, (_, i) => ({ x: 20 + i * 37, y: 60 + ((i * 29) % 70), p: i * 1.7 }));
    let t = 0;
    return [{
      update(dt) { t += dt; },
      draw(ctx, camX) {
        for (const f of flies) {
          const on = Math.sin(t * 2 + f.p) > -0.2;
          if (!on) continue;
          ctx.fillStyle = '#f6ff8a';
          ctx.fillRect(Math.round(f.x + Math.sin(t * 0.7 + f.p) * 12 - camX * 0.9), Math.round(f.y + Math.cos(t * 0.9 + f.p) * 8), 2, 2);
        }
      },
    }];
  },

  /** A tear rolling down Taylor's cheek. */
  tear(step, scene) {
    const s = scene.spot(step.on);
    let t = 0;
    return [{
      update(dt) { t += dt; this.over = t > 1.4; },
      draw(ctx, camX) {
        ctx.fillStyle = '#9fc4ff';
        ctx.fillRect(Math.round(s.x - 6 - camX), Math.round(s.y + 14 + t * 10), 2, 2);
      },
    }];
  },

  /** The kiss: a burst of hearts between two actors and one big heart floating up. */
  kiss(step, scene) {
    const a = anchor(scene, step.between[0], 'head');
    const b = anchor(scene, step.between[1], 'head');
    const c = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) + 10 };
    const hearts = Array.from({ length: 14 }, (_, i) => {
      const ang = (i / 14) * Math.PI * 2;
      return { x: c.x, y: c.y, vx: Math.cos(ang) * 50, vy: Math.sin(ang) * 40 - 30, t: 0 };
    });
    let t = 0;
    return [{
      update(dt) {
        t += dt;
        for (const h of hearts) { h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 30 * dt; h.vx *= 1 - dt; }
      },
      draw(ctx, camX) {
        ctx.globalAlpha = Math.max(0, Math.min(1, 2.5 - t));
        for (const h of hearts) Gfx.draw(ctx, 'heart', h.x - 3 - camX, h.y - 3);
        ctx.globalAlpha = 1;
        Gfx.drawScaled(ctx, 'heart', c.x - 7 - camX, c.y - 14 - Math.min(t, 2) * 10, 2);
      },
    }];
  },
};

/** Particles that fly out and fall (sequins). */
function particles(parts, gravity) {
  return {
    update(dt) {
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += gravity * dt; p.life -= dt; }
      this.over = parts.every((p) => p.life <= 0);
    },
    draw(ctx, camX) {
      for (const p of parts) {
        if (p.life <= 0) continue;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), 2, 2);
      }
    },
  };
}

/** A glowing chord label flying in an arc from one point to another, after `delay` s. */
function flyingChord(name, from, to, delay, time) {
  let t = -delay;
  return {
    update(dt) { t += dt; this.over = t > time; },
    draw(ctx, camX) {
      if (t < 0) return;
      const k = Math.min(1, t / time);
      const a = from();
      const b = to();
      const x = a.x + (b.x - a.x) * k;
      const y = a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * 30;
      ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      drawChordLabel(ctx, x - camX, y, name);
      ctx.globalAlpha = 1;
    },
  };
}

function drawChordLabel(ctx, x, y, name) {
  ctx.font = '8px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  const w = ctx.measureText(name).width + 6;
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = PALETTE.K;
  ctx.fillRect(x - w / 2 - 1, y - 10, w + 2, 13);
  ctx.fillStyle = PALETTE.Y;
  ctx.fillRect(x - w / 2, y - 9, w, 11);
  ctx.fillStyle = PALETTE.K;
  ctx.fillText(name, x, y);
  ctx.textAlign = 'start';
}

/* ---------- Backdrops ---------- */

const SKIES = {
  evening: ['#2b2f63', '#5b4a8a', '#b5638c', '#f2a07a'],
  night: ['#0f1430', '#161c40', '#1f2752', '#2b2f63'],
};

/** A filled pixel circle, row by row. */
function pixelBlob(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2, 1);
  }
}

function drawSky(ctx, bands) {
  const h = (FLOOR - 20) / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, Math.floor(i * h), VIEW_W, Math.ceil(h) + 1);
  });
  ctx.fillStyle = bands[bands.length - 1];
  ctx.fillRect(0, FLOOR - 20, VIEW_W, VIEW_H - FLOOR + 20);
}

/** The castle tower on the left, stone with a lit window. */
function drawTower(ctx, x, night) {
  const top = 18;
  ctx.fillStyle = night ? '#55506a' : '#8d8496';
  ctx.fillRect(x, top, 56, FLOOR - top);
  for (let i = 0; i < 4; i++) ctx.fillRect(x + i * 15, top - 8, 10, 8);
  ctx.fillStyle = night ? '#433f56' : '#736a7f';
  for (let y = top + 6; y < FLOOR; y += 8) {
    ctx.fillRect(x, y, 56, 1);
    for (let bx = ((y / 8) % 2) * 7; bx < 56; bx += 14) ctx.fillRect(x + bx, y - 7, 1, 7);
  }
  ctx.fillStyle = PALETTE.K;
  ctx.fillRect(x + 20, top + 22, 16, 26);
  ctx.fillStyle = night ? '#ffe27a' : '#ffd38a';
  ctx.fillRect(x + 22, top + 24, 12, 22);
  ctx.fillStyle = PALETTE.K;
  ctx.fillRect(x + 27, top + 24, 2, 22);
}

/** The stone balcony: floor, a railing behind them, a bench and a flowerpot of daisies. */
function drawBalcony(ctx, camX, night, width) {
  const rail = night ? '#8f88a3' : '#d8cfc2';
  const railDark = night ? '#6b6580' : '#b3a898';
  // railing, behind everyone
  ctx.fillStyle = rail;
  ctx.fillRect(-camX, FLOOR - 26, width, 4);
  for (let x = 4; x < width; x += 10) {
    ctx.fillStyle = rail;
    ctx.fillRect(x - camX, FLOOR - 22, 4, 22);
    ctx.fillStyle = railDark;
    ctx.fillRect(x + 3 - camX, FLOOR - 22, 1, 22);
  }
  // floor
  ctx.fillStyle = night ? '#6e6886' : '#c9bcae';
  ctx.fillRect(-camX, FLOOR, width, VIEW_H - FLOOR);
  ctx.fillStyle = night ? '#8f88a3' : '#e6dccf';
  ctx.fillRect(-camX, FLOOR, width, 2);
  ctx.fillStyle = railDark;
  for (let x = 0; x < width; x += 24) ctx.fillRect(x - camX, FLOOR + 2, 1, VIEW_H - FLOOR);
  // bench
  ctx.fillStyle = PALETTE.n;
  ctx.fillRect(100 - camX, FLOOR - 18, 92, 3);
  ctx.fillRect(104 - camX, FLOOR - 15, 3, 15);
  ctx.fillRect(185 - camX, FLOOR - 15, 3, 15);
  ctx.fillStyle = PALETTE.N;
  ctx.fillRect(100 - camX, FLOOR - 20, 92, 2);
  // flowerpot with daisies
  ctx.fillStyle = '#c4622d';
  ctx.fillRect(232 - camX, FLOOR - 12, 18, 12);
  ctx.fillStyle = '#e07a3e';
  ctx.fillRect(230 - camX, FLOOR - 14, 22, 3);
  Gfx.draw(ctx, 'flowerDaisy', 231 - camX, FLOOR - 25);
  Gfx.draw(ctx, 'flowerDaisy', 241 - camX, FLOOR - 23);
}

/** The tree at the far end of the night balcony, where Taylor hides. */
function drawTreeTop(ctx, camX) {
  const x = 440 - camX;
  pixelBlob(ctx, x, FLOOR - 78, 30, '#1d4a2a');
  pixelBlob(ctx, x - 22, FLOOR - 60, 20, '#1d4a2a');
  pixelBlob(ctx, x + 22, FLOOR - 62, 22, '#1d4a2a');
  pixelBlob(ctx, x - 6, FLOOR - 84, 18, '#2a6638');
  pixelBlob(ctx, x + 14, FLOOR - 70, 12, '#2a6638');
}

function drawBackdrop(ctx, scene, camX, time) {
  const night = scene === 'balconyNight';
  drawSky(ctx, night ? SKIES.night : SKIES.evening);
  drawStars(ctx, night ? 45 : 22, time);
  if (night) drawMoon(ctx, { x: 268, y: 26 }, { x: camX * 0.5, y: 0 });

  if (scene === 'sky') {
    // high over the castle: its towers far below, Taylor's sparkly cloud
    ctx.fillStyle = '#3d3a5c';
    const ground = FLOOR + 30;
    for (const [x, w, h] of [[110, 18, 40], [130, 60, 26], [192, 18, 44]]) {
      ctx.fillRect(x, ground - h, w, VIEW_H - ground + h);
      for (let i = 0; i < w; i += 6) ctx.fillRect(x + i, ground - h - 3, 3, 3);
    }
    ctx.fillStyle = '#ffd38a';
    ctx.fillRect(156, ground - 18, 4, 5);
    const c = FLOOR - 34; // the cloud's middle
    for (const [cx, cy, r] of [[150, 0, 16], [130, 6, 12], [172, 6, 13], [114, 10, 8], [188, 10, 9]]) pixelBlob(ctx, cx, c + cy, r, '#f3f0ff');
    for (const [cx, cy, r] of [[146, 12, 14], [176, 12, 9]]) pixelBlob(ctx, cx, c + cy, r, '#d8d0f5');
    for (let i = 0; i < 10; i++) {
      if ((Math.floor(time * 4) + i) % 3) continue;
      ctx.fillStyle = i % 2 ? PALETTE.Y : PALETTE.W;
      ctx.fillRect(108 + ((i * 37) % 90), c - 8 + ((i * 13) % 24), 2, 2);
    }
    return;
  }

  const width = night ? 480 : VIEW_W;
  drawHills(ctx, camX * 0.3, FLOOR - 22, { height: 16, color: night ? '#1b3324' : '#5e7a5a', f1: 0.03, f2: 0.07 });
  drawTower(ctx, -camX, night);
  if (night) {
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(434 - camX, FLOOR - 70, 12, 70);
  }
  drawBalcony(ctx, camX, night, width);
  if (night) drawTreeTop(ctx, camX);
}

/** In front of the actors: the tree trunk Taylor peeks from behind. */
function drawForeground(ctx, scene, camX) {
  if (scene !== 'balconyNight') return;
  ctx.fillStyle = '#4a2d18';
  ctx.fillRect(430 - camX, FLOOR - 54, 14, 54);
  ctx.fillStyle = '#3b2414';
  ctx.fillRect(441 - camX, FLOOR - 54, 3, 54);
}
