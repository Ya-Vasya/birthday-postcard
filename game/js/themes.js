/* =========================================================
   Level themes: each gives a level its sky, parallax layers
   and tiles. A level definition names its theme
   (theme: 'meadow'); unknown or missing means the meadow.
   Optional: brick and platform tiles (for % and =), stars and
   a moon, city skylines with lit windows, giant screens and
   sweeping stage lights, and backstage ground tiles for the
   first half of a level (up to its chord block). Only the sky and
   tiles change: the Princess and enemies keep their colours.
   ========================================================= */

const THEMES = {
  /* Level 1: green meadow by the castle, rolling hills. */
  meadow: {
    sky: ['#e9fbdc', '#dcf7c6', '#c8f0a8'],
    clouds: 6,
    hills: [
      { speed: 0.2, base: 118, height: 26, color: '#a6e37f', f1: 0.021, f2: 0.047 },
      { speed: 0.4, base: 138, height: 18, color: '#8fd866', f1: 0.034, f2: 0.013 },
    ],
    groundTop: 'tileGroundTop',
    ground: 'tileDirt',
  },

  /* Level 2: high in the sky, banks of cloud instead of hills. */
  clouds: {
    sky: ['#bfe0ff', '#d8ebff', '#f6e4f4'],
    clouds: 10,
    hills: [
      { speed: 0.15, base: 120, height: 30, color: '#f3f0ff', f1: 0.05, f2: 0.11 },
      { speed: 0.35, base: 144, height: 22, color: '#ffffff', f1: 0.07, f2: 0.023 },
    ],
    groundTop: 'tileCloudTop',
    ground: 'tileCloudFill',
  },

  /* Level 3: the flower garden, rows of hedges dotted with flowers. */
  garden: {
    sky: ['#fde9f1', '#f3f7d9', '#d6f3b5'],
    clouds: 5,
    hills: [
      { speed: 0.2, base: 122, height: 20, color: '#7fcd55', f1: 0.09, f2: 0.031, flowers: ['#ff8fb1', '#ffd34d', '#ffffff'] },
      { speed: 0.4, base: 142, height: 14, color: '#4f9a35', f1: 0.12, f2: 0.045, flowers: ['#ff8fb1', '#e8414f'] },
    ],
    groundTop: 'tileGardenTop',
    ground: 'tileDirt',
  },

  /* Level 4: the city at night, dark roofs under stars, lit windows far off. */
  night: {
    sky: ['#0f1430', '#1a2148', '#2b2f63'],
    clouds: 0,
    stars: 40,
    moon: { x: 250, y: 30 },
    skylines: [
      { speed: 0.15, base: 150, color: '#222a52', window: '#c9a94a', seed: 3 },
      { speed: 0.3, base: 166, color: '#161c3c', window: '#ffe27a', seed: 7 },
    ],
    hills: [],
    groundTop: 'tileRoofTop',
    ground: 'tileWall',
    brick: 'tileChimney',
    platform: 'tileAwning',
  },

  /* Level 5: the stadium at night, purple sky, giant screens, stage lights
     over a crowd waving phone lights; plain backstage floor before the stage. */
  stadium: {
    sky: ['#24103a', '#3a1a5e', '#5b2a86'],
    clouds: 0,
    stars: 24,
    lights: [
      { x: 40, color: '#ff8fb1', speed: 0.7 },
      { x: 160, color: '#c9a2ff', speed: -0.5 }, // no yellow: that's Taylor's spotlights
      { x: 280, color: '#9fd6ff', speed: 0.6 },
    ],
    screens: { speed: 0.15, y: 34, w: 64, h: 36, gap: 150 },
    hills: [
      { speed: 0.3, base: 150, height: 10, color: '#1c0d2e', f1: 0.3, f2: 0.11, flowers: ['#fff6c2', '#ff8fb1', '#ffffff'] },
    ],
    groundTop: 'tileStageTop',
    ground: 'tileStage',
    brick: 'tileCase',
    platform: 'tileTruss',
    backstage: { groundTop: 'tileBackstageTop', ground: 'tileBackstage' },
  },
};

const Themes = {
  get(name) {
    return THEMES[name] || THEMES.meadow;
  },

  drawBackground(ctx, cam, theme, time) {
    // sky in three soft bands, like the teaser screen
    const bands = [0, 0.25, 0.45, 1];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = theme.sky[i];
      ctx.fillRect(0, Math.floor(VIEW_H * bands[i]), VIEW_W, Math.ceil(VIEW_H * (bands[i + 1] - bands[i])));
    }

    if (theme.stars) drawStars(ctx, theme.stars, time);
    if (theme.moon) drawMoon(ctx, theme.moon, cam);

    // clouds, far away (slow)
    const cloud = Gfx.get('cloud');
    for (let i = 0; i < theme.clouds; i++) {
      const span = VIEW_W + 80;
      const x = ((i * 97 - cam.x * 0.12 + time * 4) % span + span) % span - 40;
      const y = 18 + ((i * 37) % 60) - cam.y * 0.05;
      ctx.drawImage(cloud, Math.round(x), Math.round(y));
    }

    if (theme.lights) drawStageLights(ctx, theme.lights, time);
    if (theme.screens) drawScreens(ctx, cam, theme.screens, time);
    for (const s of theme.skylines || []) drawSkyline(ctx, cam.x * s.speed, s.base - cam.y * s.speed * 0.5, s);
    for (const h of theme.hills) drawHills(ctx, cam.x * h.speed, h.base - cam.y * h.speed * 0.5, h);
  },
};

/** Fixed stars that twinkle, two at a time. */
function drawStars(ctx, count, time) {
  for (let i = 0; i < count; i++) {
    const x = (i * 131 + 17) % VIEW_W;
    const y = (i * 53 + 7) % 95;
    const twinkle = (Math.floor(time * 2) + i) % 9 === 0;
    ctx.fillStyle = i % 4 ? '#c9d4ff' : '#ffffff';
    ctx.fillRect(x, y, 1, 1);
    if (twinkle) {
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
  }
}

/** Stage lights: soft coloured beams from below, swaying across the sky. */
function drawStageLights(ctx, lights, time) {
  ctx.globalAlpha = 0.18;
  for (const l of lights) {
    const tilt = Math.sin(time * l.speed) * 0.6;
    ctx.fillStyle = l.color;
    for (let y = 0; y < VIEW_H; y += 3) {
      const d = VIEW_H - y; // distance up from the lamp
      const cx = l.x + tilt * d;
      const half = 2 + d * 0.12;
      ctx.fillRect(Math.round(cx - half), y, Math.round(half * 2), 3);
    }
  }
  ctx.globalAlpha = 1;
}

/** Giant screens over the stage, showing a sparkly pink pattern that scrolls. */
function drawScreens(ctx, cam, { speed, y, w, h, gap }, time) {
  const offset = cam.x * speed;
  const first = Math.floor(offset / gap) - 1;
  for (let i = first; i < first + VIEW_W / gap + 3; i++) {
    const x = Math.round(i * gap - offset);
    const top = Math.round(y - cam.y * speed * 0.5);
    ctx.fillStyle = '#111018';
    ctx.fillRect(x - 2, top - 2, w + 4, h + 4);
    ctx.fillStyle = '#3d1a5e';
    ctx.fillRect(x, top, w, h);
    for (let py = 0; py < h; py += 4) {
      for (let px = 0; px < w; px += 4) {
        const k = hash(px * 7 + py * 13 + i * 31 + Math.floor(time * 4));
        if (k % 5 === 0) {
          ctx.fillStyle = k % 3 ? '#ff8fb1' : '#e4e8f2';
          ctx.fillRect(x + px + 1, top + py + 1, 2, 2);
        }
      }
    }
    ctx.fillStyle = '#111018';
    ctx.fillRect(x + w / 2 - 1, top + h + 2, 2, 200);
  }
}

/** A round pixel moon that barely moves. */
function drawMoon(ctx, { x, y }, cam) {
  const mx = Math.round(x - cam.x * 0.02);
  const my = Math.round(y - cam.y * 0.02);
  const r = 10;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillStyle = '#fff6c2';
    ctx.fillRect(mx - half, my + dy, half * 2, 1);
  }
  ctx.fillStyle = '#e6dca0';
  ctx.fillRect(mx - 4, my - 3, 3, 3);
  ctx.fillRect(mx + 2, my + 3, 2, 2);
}

/** A row of houses in silhouette with some windows lit, scrolling with the camera. */
function drawSkyline(ctx, offset, baseY, { color, window, seed }) {
  const W = 26; // px per house slot
  const first = Math.floor(offset / W) - 1;
  for (let i = first; i < first + VIEW_W / W + 3; i++) {
    const r = hash(i * 7 + seed);
    const h = 30 + (r % 50);
    const w = 18 + (r % 7);
    const x = Math.round(i * W - offset);
    const top = Math.round(baseY - h);
    ctx.fillStyle = color;
    ctx.fillRect(x, top, w, VIEW_H - top);
    if (r % 3 === 0) ctx.fillRect(x + 3, top - 6, 3, 6); // a chimney
    // which windows are lit depends only on the house, never on where it is on screen,
    // so they stay put as the skyline scrolls (no flicker)
    ctx.fillStyle = window;
    for (let row = 0; top + 4 + row * 7 < VIEW_H - 4; row++) {
      for (let col = 0; x + 3 + col * 5 < x + w - 3; col++) {
        if (hash(col * 31 + row * 17 + i * 13 + seed) % 5 === 0) ctx.fillRect(x + 3 + col * 5, top + 4 + row * 7, 2, 3);
      }
    }
  }
}

/** A small whole-number hash: the same houses and windows every frame. */
function hash(n) {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function drawHills(ctx, offset, baseY, { height, color, f1, f2, flowers }) {
  for (let x = 0; x < VIEW_W; x += 2) {
    const wx = x + offset;
    const y = Math.round(baseY - height * (0.5 + 0.3 * Math.sin(wx * f1) + 0.2 * Math.sin(wx * f2 + 1.7)));
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 2, VIEW_H - y);
    // garden hedges: flowers dotted along the top
    const k = Math.floor(wx / 2);
    if (flowers && hash(k) % 7 === 0) {
      ctx.fillStyle = flowers[hash(k + 1) % flowers.length];
      ctx.fillRect(x, y + 1 + (hash(k + 2) % 4), 2, 2);
    }
  }
}
