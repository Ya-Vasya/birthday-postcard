/* =========================================================
   Screens drawn as HTML on top of the canvas: the level
   title card, the level complete screen («Рівень пройдено»),
   the birthday screen after the ending and the level
   select. The game (js/game.js) decides which one shows;
   this module only fills them in and reports
   button clicks back through the handlers given to init().
   ========================================================= */

/* The Prince's face on the level complete screen, by mood. */
const PRINCE_FACES = {
  crying: 'princeCrying',
  sad: 'princeSad',
  neutral: 'prince',
  smallSmile: 'princeSmile',
  smiling: 'princeSmiling',
  beaming: 'princeBeaming',
};

const Screens = {
  init(handlers) {
    const $ = (id) => document.getElementById(id);
    this.el = {
      title: $('titleCard'),
      cardLevel: $('cardLevel'),
      cardName: $('cardName'),
      cardTaunt: $('cardTaunt'),
      complete: $('levelComplete'),
      princeFace: $('princeFace'),
      princeLine: $('princeLine'),
      songChords: $('songChords'),
      birthday: $('birthday'),
      birthdayName: $('birthdayName'),
      birthdayFrom: $('birthdayFrom'),
      birthdayBack: $('birthdayBackBtn'),
      birthdayAgain: $('birthdayAgainBtn'),
      select: $('levelSelect'),
      endingBtn: $('endingBtn'),
      levelList: $('levelList'),
      startOver: $('startOverBtn'),
      selectActions: $('selectActions'),
      confirm: $('startOverConfirm'),
    };
    this.overlays = [this.el.title, this.el.complete, this.el.birthday, this.el.select];

    $('continueBtn').addEventListener('click', () => handlers.continue());
    $('completeLevelsBtn').addEventListener('click', () => handlers.levelSelect());
    $('pauseLevelsBtn').addEventListener('click', () => handlers.levelSelect());
    this.el.birthdayBack.addEventListener('click', () => handlers.backToPostcard());
    this.el.birthdayAgain.addEventListener('click', () => handlers.levelSelect());
    this.el.endingBtn.addEventListener('click', () => handlers.chooseLevel('ending'));
    this.el.title.addEventListener('click', () => handlers.skipTitle());
    this.el.startOver.addEventListener('click', () => this.askStartOver(true));
    $('selectBackBtn').addEventListener('click', () => handlers.backToPostcard());
    $('startOverNo').addEventListener('click', () => this.askStartOver(false));
    $('startOverYes').addEventListener('click', () => {
      this.askStartOver(false);
      handlers.startOver();
    });

    this.levelButtons = [];
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-btn level-btn';
      btn.addEventListener('click', () => handlers.chooseLevel(n));
      this.el.levelList.appendChild(btn);
      this.levelButtons.push(btn);
    }
  },

  /** Show one screen ('title', 'complete', 'birthday', 'select') or none (null). */
  show(name, data) {
    for (const o of this.overlays) o.hidden = true;
    if (name === 'title') this.showTitle(data);
    if (name === 'complete') this.showComplete(data);
    if (name === 'birthday') this.showBirthday(data);
    if (name === 'select') this.showSelect(data);
  },

  /** data: a level definition. */
  showTitle(def) {
    this.el.cardLevel.textContent = `РІВЕНЬ ${def.number}`;
    this.el.cardName.textContent = def.name || '';
    this.el.cardTaunt.hidden = !def.taunt;
    this.el.cardTaunt.querySelector('span').textContent = def.taunt ? `«${def.taunt}»` : '';
    this.el.title.hidden = false;
  },

  /** data: { prince: { face, line }, chords: [names so far] }. */
  showComplete({ prince, chords }) {
    const face = (prince && PRINCE_FACES[prince.face]) || 'prince';
    this.el.princeFace.src = Gfx.url(face);
    this.el.princeLine.textContent = prince && prince.line ? `«${prince.line}»` : '';
    this.el.princeLine.hidden = !(prince && prince.line);
    fillChords(this.el.songChords, chords);
    this.el.complete.hidden = false;
    document.getElementById('continueBtn').focus({ preventScroll: true });
  },

  /** data: { name: hers, from: his signature } (CONFIG in js/settings.js). */
  showBirthday({ name, from }) {
    this.el.birthdayName.textContent = `${name.toUpperCase()}!`;
    this.el.birthdayFrom.textContent = from;
    this.el.birthday.hidden = false;
    this.el.birthdayAgain.focus({ preventScroll: true });
  },

  /** Keyboard on the birthday screen: left / right move between its two buttons... */
  toggleBirthdayFocus() {
    const back = document.activeElement === this.el.birthdayBack;
    (back ? this.el.birthdayAgain : this.el.birthdayBack).focus({ preventScroll: true });
  },

  /** ...and jump presses the one picked. */
  pressBirthdayButton() {
    (document.activeElement === this.el.birthdayBack ? this.el.birthdayBack : this.el.birthdayAgain).click();
  },

  /**
   * data: { unlocked: [numbers], playable: [unlocked and built], levels: { n: def },
   * selected: n, ending: true once she's seen it (it can be watched again) }.
   */
  showSelect({ unlocked, playable, levels, selected, ending }) {
    this.levelButtons.forEach((btn, i) => {
      const n = i + 1;
      const def = levels[n];
      const open = playable.includes(n);
      btn.disabled = !open;
      btn.classList.toggle('locked', !open);
      btn.classList.toggle('selected', n === selected);
      btn.textContent = `${n} · ${open ? def.name : unlocked.includes(n) ? 'СКОРО' : 'ЗАКРИТО'}`;
    });
    this.el.endingBtn.hidden = !ending;
    this.el.endingBtn.classList.remove('selected');
    this.askStartOver(false);
    this.el.select.hidden = false;
  },

  /** Move the highlight in the level select (keyboard / buttons): a level number or 'ending'. */
  highlight(n) {
    this.levelButtons.forEach((btn, i) => btn.classList.toggle('selected', i + 1 === n));
    this.el.endingBtn.classList.toggle('selected', n === 'ending');
  },

  askStartOver(on) {
    this.el.confirm.hidden = !on;
    this.el.selectActions.hidden = on;
  },

  /** The text the player can read on the screen showing now, line by line. */
  text() {
    const shown = this.overlays.find((o) => !o.hidden);
    if (!shown) return [];
    return shown.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
  },
};

/** One chip per chord name. */
function fillChords(el, chords) {
  el.innerHTML = '';
  for (const name of chords) {
    const chip = document.createElement('span');
    chip.className = 'chord-chip';
    chip.textContent = name;
    el.appendChild(chip);
  }
}
