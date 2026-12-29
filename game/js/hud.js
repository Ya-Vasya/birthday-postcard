/* =========================================================
   HUD: hearts, petals, chords, level, the mute and pause
   buttons, and during a boss fight the boss's health bar, drawn as HTML on top of the canvas
   so the text stays sharp.
   ========================================================= */

const TOTAL_CHORDS = Chords.names.length;

const Hud = {
  last: {},

  init() {
    this.el = {
      hearts: document.getElementById('hudHearts'),
      petals: document.getElementById('hudPetals'),
      chords: document.getElementById('hudChords'),
      level: document.getElementById('hudLevel'),
      bossBar: document.getElementById('bossBar'),
      bossName: document.getElementById('bossName'),
      bossFill: document.getElementById('bossFill'),
    };
    document.getElementById('hudPetalIcon').src = Gfx.url('petalIcon');
    document.getElementById('hudNoteIcon').src = Gfx.url('note');
    this.muteBtn = document.getElementById('muteBtn');
    this.muteIcon = document.getElementById('muteIcon');
    this.setMuted(false);
    this.heartFull = Gfx.url('heart');
    this.heartEmpty = Gfx.url('heartEmpty');
  },

  /** The mute button shows a note, crossed out while muted. */
  setMuted(on) {
    this.muteIcon.src = Gfx.url(on ? 'noteMuted' : 'note');
    this.muteBtn.setAttribute('aria-pressed', String(on));
    this.muteBtn.setAttribute('aria-label', on ? 'Увімкнути звук' : 'Вимкнути звук');
  },

  /** Only touches the DOM when a value changed. boss: { name, health, maxHealth } or none. */
  update({ hearts, maxHearts, petals, chords, level, boss = null }) {
    const bossShown = boss ? `${boss.name}:${boss.health}/${boss.maxHealth}` : '';
    if (this.last.bossShown !== bossShown) {
      this.el.bossBar.hidden = !boss;
      if (boss) {
        this.el.bossName.textContent = boss.name;
        this.el.bossFill.style.width = `${(100 * boss.health) / boss.maxHealth}%`;
        this.el.bossBar.setAttribute('aria-label', `${boss.name}: ${boss.health} з ${boss.maxHealth}`);
      }
    }
    if (this.last.hearts !== hearts || this.last.maxHearts !== maxHearts) {
      this.el.hearts.innerHTML = '';
      for (let i = 0; i < maxHearts; i++) {
        const img = document.createElement('img');
        img.src = i < hearts ? this.heartFull : this.heartEmpty;
        img.alt = '';
        this.el.hearts.appendChild(img);
      }
      this.el.hearts.setAttribute('aria-label', `Серця: ${hearts} з ${maxHearts}`);
    }
    if (this.last.petals !== petals) this.el.petals.textContent = petals;
    if (this.last.chords !== chords) this.el.chords.textContent = `${chords}/${TOTAL_CHORDS}`;
    if (this.last.level !== level) this.el.level.textContent = `РІВЕНЬ ${level}`;
    this.last = { hearts, maxHearts, petals, chords, level, bossShown };
  },
};
