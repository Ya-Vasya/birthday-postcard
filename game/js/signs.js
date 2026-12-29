/* =========================================================
   Signposts: tutorial hints standing in the world. Map digits
   1–9 place the level's signs (level definition: signs, in
   order). A sign is a string, or { keys, touch } when the
   hint depends on the controls: keyboard or the phone's
   on-screen buttons. Its text shows when she comes close.
   ========================================================= */

const SIGN_RANGE = 48; // px between her and the post for the hint to show
const SIGN_TEXT_W = 150;

const Signs = {
  list: [],

  load(level) {
    const texts = level.def.signs || [];
    this.list = level.entities
      .filter((e) => /^[1-9]$/.test(e.type) && texts[Number(e.type) - 1])
      .map((e) => ({ x: e.x, y: e.y, text: texts[Number(e.type) - 1] }));
  },

  /** The words for this device: phone buttons once touch controls are showing. */
  words(text) {
    if (typeof text === 'string') return text;
    return document.body.classList.contains('has-touch') ? text.touch : text.keys;
  },

  draw(ctx, cam, player) {
    for (const s of this.list) Gfx.draw(ctx, 'signpost', s.x + 2 - cam.x, s.y + 2 - cam.y);
    ctx.font = '8px "Press Start 2P", monospace';
    for (const s of this.list) {
      if (Math.abs(player.cx - (s.x + TILE / 2)) > SIGN_RANGE) continue;
      this.drawBubble(ctx, s.x + TILE / 2 - cam.x, s.y - 4 - cam.y, this.words(s.text));
    }
  },

  /** Wrapped text in a little board above the post, kept on screen. */
  drawBubble(ctx, cx, bottom, text) {
    const lines = wrapText(ctx, text, SIGN_TEXT_W);
    const lh = 11;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 10;
    const h = lines.length * lh + 6;
    const x = Math.round(Math.max(2, Math.min(VIEW_W - w - 2, cx - w / 2)));
    const y = Math.round(Math.max(18, bottom - h));
    ctx.fillStyle = PALETTE.K;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.K;
    ctx.textAlign = 'left';
    lines.forEach((l, i) => ctx.fillText(l, x + 5, y + 3 + (i + 1) * lh - 2));
  },
};

function wrapText(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
