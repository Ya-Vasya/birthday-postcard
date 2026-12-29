/* =========================================================
   Input: keyboard and on-screen touch buttons, mapped to
   actions. Input.down(a) = held now; Input.pressed(a) = went
   down since the last game step. Two extra "pressed" actions:
   'any' (any key but pause and mute, or a tap on the screen:
   the next line in a cutscene) and 'tap' (a tap on the screen).
   ========================================================= */

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'down', KeyS: 'down',
  KeyX: 'shoot', KeyJ: 'shoot',
  Escape: 'pause', KeyP: 'pause',
  KeyM: 'mute',
};
const NOT_ANY = ['pause', 'mute'];

const Input = {
  held: new Set(),      // "source:action" entries, so keyboard and touch don't cancel each other
  justPressed: new Set(),

  down(action) {
    for (const k of this.held) if (k.endsWith(':' + action)) return true;
    return false;
  },
  pressed(action) {
    return this.justPressed.has(action);
  },
  /** Call after each game step. */
  endStep() {
    this.justPressed.clear();
  },

  press(source, action) {
    const k = source + ':' + action;
    if (!this.held.has(k)) {
      if (!this.down(action)) {
        this.justPressed.add(action);
        if (!NOT_ANY.includes(action)) this.justPressed.add('any');
      }
      this.held.add(k);
    }
  },
  /** A tap on the screen (not on a button). */
  tap() {
    this.justPressed.add('tap');
    this.justPressed.add('any');
  },

  release(source, action) {
    this.held.delete(source + ':' + action);
  },
  releaseAll() {
    this.held.clear();
  },

  init() {
    window.addEventListener('keydown', (e) => {
      const action = KEYMAP[e.code];
      if (!action) {
        // any other key moves a cutscene on too (but not Tab, which moves the focus)
        if (!e.repeat && e.key !== 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) this.justPressed.add('any');
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      this.press('key', action);
    });
    window.addEventListener('keyup', (e) => {
      const action = KEYMAP[e.code];
      if (!action) return;
      e.preventDefault();
      this.release('key', action);
    });
    // a lost keyup would leave a key stuck; in test mode only the test lets go
    window.addEventListener('blur', () => { if (!TEST_MODE) this.releaseAll(); });

    this.initTouch();
  },

  initTouch() {
    const root = document.getElementById('touch');

    // Show the on-screen controls on touch devices.
    const showTouch = () => document.body.classList.add('has-touch');
    if (window.matchMedia('(pointer: coarse)').matches) showTouch();
    window.addEventListener('touchstart', showTouch, { once: true, passive: true });

    // D-pad: one zone, left or right half decides the direction,
    // so she can slide her thumb across without lifting it.
    const pad = root.querySelector('.dpad');
    const padPointers = new Map();
    const updatePad = () => {
      let left = false, right = false;
      const r = pad.getBoundingClientRect();
      for (const x of padPointers.values()) {
        if (x < r.left + r.width / 2) left = true; else right = true;
      }
      left ? this.press('pad', 'left') : this.release('pad', 'left');
      right ? this.press('pad', 'right') : this.release('pad', 'right');
      pad.classList.toggle('left', left);
      pad.classList.toggle('right', right);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      padPointers.set(e.pointerId, e.clientX);
      updatePad();
    });
    pad.addEventListener('pointermove', (e) => {
      if (!padPointers.has(e.pointerId)) return;
      padPointers.set(e.pointerId, e.clientX);
      updatePad();
    });
    const padUp = (e) => { padPointers.delete(e.pointerId); updatePad(); };
    pad.addEventListener('pointerup', padUp);
    pad.addEventListener('pointercancel', padUp);

    // Action buttons (A = jump, B = shoot).
    root.querySelectorAll('[data-action]').forEach((btn) => {
      const action = btn.dataset.action;
      const src = 'btn-' + action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('on');
        this.press(src, action);
      });
      const up = () => { btn.classList.remove('on'); this.release(src, action); };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
    });

    // No long-press menus or double-tap zoom on the controls.
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  },
};
