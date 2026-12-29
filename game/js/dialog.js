/* =========================================================
   The dialog box: one line at a time in a box at the bottom
   of the screen, the speaker's name on top, the text typing
   out letter by letter and an arrow once it's all there.
   HTML over the canvas (crisp text), like the HUD. Shared by
   the cutscenes and the boss lines in the levels; they decide
   what to say, this module shows it and times the typing.

   A button press while the line types finishes it at once;
   a press once it's all there means she has read it.
   ========================================================= */

const TYPE_SPEED = 40;    // letters a second
const LINE_GUARD = 0.25;  // s a new line ignores presses, so one meant for the last line doesn't skip it

const DialogBox = {
  line: null, // { speaker, text, t }
  shown: -1,  // letters on screen now

  init() {
    this.el = {
      box: document.getElementById('dialogBox'),
      name: document.getElementById('dialogName'),
      typed: document.getElementById('dialogTyped'),
      rest: document.getElementById('dialogRest'),
    };
  },

  /** Start typing a new line. */
  say(speaker, text) {
    this.line = { speaker, text, t: 0 };
    this.shown = -1;
    this.el.name.textContent = speaker;
    this.el.box.hidden = false;
    this.render();
  },

  update(dt) {
    if (!this.line) return;
    this.line.t += dt;
    this.render();
  },

  /** Letters typed so far. */
  typed() {
    const l = this.line;
    return l ? Math.min(l.text.length, Math.floor(l.t * TYPE_SPEED)) : 0;
  },

  done() {
    return !!this.line && this.typed() >= this.line.text.length;
  },

  /** Seconds since the whole line was there (0 while it types). */
  readFor() {
    const l = this.line;
    return l ? Math.max(0, l.t - l.text.length / TYPE_SPEED) : 0;
  },

  /** A button press: finishes the typing, or returns true once the line is all there (she's read it). */
  press() {
    const l = this.line;
    if (!l || l.t < LINE_GUARD) return false;
    if (this.done()) return true;
    l.t = l.text.length / TYPE_SPEED;
    this.render();
    return false;
  },

  close() {
    this.line = null;
    this.el.box.hidden = true;
  },

  /** What the box shows now: { speaker, text, done } or null. */
  current() {
    const l = this.line;
    return l ? { speaker: l.speaker, text: l.text, done: this.done() } : null;
  },

  render() {
    const n = this.typed();
    if (n === this.shown) return;
    this.shown = n;
    // the untyped rest is there but invisible, so words don't jump to the next row as they type
    this.el.typed.textContent = this.line.text.slice(0, n);
    this.el.rest.textContent = this.line.text.slice(n);
    this.el.box.classList.toggle('done', n >= this.line.text.length);
  },
};
