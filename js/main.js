/* =========================================================
   Birthday Postcard — main script
   Personal settings (CONFIG: her name, age, his signature)
   live in js/settings.js, shared with the game.
   ========================================================= */

/* Sprites (PALETTE, SPRITES) live in js/sprites.js. */

function renderSprite(el) {
  const rows = SPRITES[el.dataset.sprite];
  if (!rows) return;
  const h = rows.length;
  const w = rows[0].length;
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < w) {
      const c = row[x];
      if (c === '.') { x++; continue; }
      let run = 1;
      while (x + run < w && row[x + run] === c) run++;
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${PALETTE[c]}"/>`;
      x += run;
    }
  });
  el.style.setProperty('--cols', w);
  if (el.dataset.scale) el.style.setProperty('--px', el.dataset.scale + 'px');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

document.querySelectorAll('[data-sprite]').forEach(renderSprite);

/* ---------- Personalisation ---------- */
const binds = { name: CONFIG.name, nameLetter: CONFIG.name, age: CONFIG.age, agePrev: CONFIG.age - 1, from: CONFIG.from };
document.querySelectorAll('[data-bind]').forEach((el) => {
  const value = binds[el.dataset.bind];
  if (value === undefined) return;
  el.textContent = el.closest('.title') ? String(value).toUpperCase() : value;
});
document.title = `З днем народження, ${CONFIG.name}!`;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Pixel confetti ---------- */
const CONFETTI_COLORS = ['#ff8fb1', '#ffd34d', '#7fcd55', '#ffffff', '#4a7bd1', '#e0628d'];

function confetti(x, y, count = 48) {
  if (reducedMotion) return;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    bit.className = 'confetti';
    const size = Math.random() < 0.3 ? 12 : 8;
    bit.style.cssText = `
      left:${x}px; top:${y}px; width:${size}px; height:${size}px;
      background:${CONFETTI_COLORS[i % CONFETTI_COLORS.length]};
      --dx:${Math.round((Math.random() * 2 - 1) * 320)}px;
      --up:${Math.round(-80 - Math.random() * 200)}px;
      --dy:${Math.round(220 + Math.random() * 380)}px;
      --r:${Math.round(Math.random() * 720)}deg;
      animation-duration:${(1.1 + Math.random() * 0.9).toFixed(2)}s;`;
    document.body.appendChild(bit);
    bit.addEventListener('animationend', () => bit.remove());
  }
}

/* ---------- Cake: blow out the candle ---------- */
const cake = document.getElementById('cake');
const cakeSprite = document.getElementById('cakeSprite');
const cakeHint = document.getElementById('cakeHint');
let candleLit = true;

cake.addEventListener('click', (e) => {
  candleLit = !candleLit;
  cakeSprite.dataset.sprite = candleLit ? 'cake' : 'cakeOut';
  renderSprite(cakeSprite);
  cake.setAttribute('aria-label', candleLit ? 'Задути свічку' : 'Запалити свічку знову');
  if (candleLit) {
    cakeHint.textContent = 'Натисни на торт і загадай бажання';
    cakeHint.classList.remove('wish');
  } else {
    cakeHint.textContent = '★ БАЖАННЯ ЗАГАДАНО! ★';
    cakeHint.classList.add('wish');
    const r = cake.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height * 0.2, 64);
  }
});

/* ---------- Press start ---------- */
document.getElementById('startBtn').addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top, 32);
});

/* ---------- The game teaser: start, or carry on with her saved game ---------- */
// on every showing, also when the browser's Back button brings the page back from the game
window.addEventListener('pageshow', () => {
  document.getElementById('playLink').textContent = Save.started() ? 'ПРОДОВЖИТИ' : 'НАТИСНИ СТАРТ';
});

/* ---------- Postcard flip ---------- */
const postcard = document.getElementById('postcard');
function flipCard() {
  const flipped = postcard.classList.toggle('flipped');
  postcard.setAttribute('aria-pressed', String(flipped));
  // restart the "lift" animation so the card rises a little while it turns
  postcard.classList.remove('lifting');
  void postcard.offsetWidth;
  postcard.classList.add('lifting');
}
postcard.addEventListener('animationend', (e) => {
  if (e.target === postcard) postcard.classList.remove('lifting');
});
postcard.addEventListener('click', flipCard);
postcard.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); }
});

/* ---------- Typewriter ---------- */
function typewrite(el) {
  const text = el.dataset.text;
  if (reducedMotion) { el.textContent = text; return; }
  let i = 0;
  el.textContent = '';
  const timer = setInterval(() => {
    el.textContent = text.slice(0, ++i);
    if (i >= text.length) clearInterval(timer);
  }, 38);
}

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in-view');
    const tw = entry.target.querySelector('.typewriter');
    if (tw) typewrite(tw);
    io.unobserve(entry.target);
  });
}, { threshold: 0.35 });

document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
