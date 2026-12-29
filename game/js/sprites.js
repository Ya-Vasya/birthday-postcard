/* =========================================================
   Game sprites. Adds to PALETTE and SPRITES from js/sprites.js
   (the postcard's shared sprites), same grid format:
   one character = one pixel, '.' = transparent.
   ========================================================= */

Object.assign(PALETTE, {
  c: '#cfe3ff', // sky blue (cloud shade)
  g: '#4f9a35', // green-600 (grass shade)
  l: '#a6e37f', // green-300 (grass light)
  v: '#2c5a22', // green-800
  u: '#b5733a', // brown (dirt)
  U: '#7a4a22', // dark brown (mortar)
  q: '#d39a1d', // gold dark
  Q: '#fff1a8', // gold light
  r: '#a8202e', // dark red (rose)
  m: '#9b5fd6', // purple (sour note)
  M: '#5e3394', // dark purple
});

/* A flower: a 9-wide head on a common stem, 11 rows tall. */
const STEM = [
  '....G....',
  '.GG.G....',
  '..GgG....',
  '....G.GG.',
  '....GgG..',
];
const flower = (head) => [...head, ...STEM];

/* Build a sprite from another one (its name or its rows) by replacing some rows. */
function spriteVariant(base, rows) {
  const out = (typeof base === 'string' ? SPRITES[base] : base).slice();
  for (const [i, row] of Object.entries(rows)) out[i] = row;
  return out;
}

Object.assign(SPRITES, {
  /* ---- Princess frames (base sprite 'princess' is idle) ---- */
  princessWalk1: spriteVariant('princess', {
    15: '..KK....KK..',
  }),
  princessWalk2: spriteVariant('princess', {
    14: '..pPpPpPpP..',
    15: '....KKKK....',
  }),
  princessJump: spriteVariant('princess', {
    8: '.S.PPPPPP.S.',
    9: '..SPPWWPPS..',
    10: '...PPPPPP...',
    14: 'pPpPpPpPpPpP',
    15: '..K......K..',
  }),
  princessShoot: spriteVariant('princess', {
    8: '...PPPPPP.P.',
    9: '..SPPWWPPSSS',
    10: '..SPPPPPP...',
  }),

  /* ---- Prince's faces for the level complete screen (base 'prince' is neutral) ---- */
  princeCrying: spriteVariant('prince', {
    2: '...DDKSSKD....',
    4: '...DSBSSBS....',
    5: '....SBKKB.....',
    6: '.....KSK......',
  }),
  princeSad: spriteVariant('prince', {
    2: '...DDKSSKD....',
    5: '....SKKKS.....',
    6: '.....KSK......',
  }),
  princeSmile: spriteVariant('prince', {
    5: '....SKSKS.....',
    6: '.....SKS......',
  }),
  princeSmiling: spriteVariant('prince', {
    4: '...DPSSSPS....',
    5: '....KSSKS.....',
    6: '.....KKS......',
  }),
  princeBeaming: spriteVariant('prince', {
    3: '...DKSSSKS....',
    4: '...DPSSSPS....',
    5: '....KKKKK.....',
    6: '.....KPK......',
  }),

  /* ---- Sour note (12×12): a grumpy, off-key purple note ---- */
  sourNote: [
    '........MM..',
    '.......MmmM.',
    '.......Mm.MM',
    '.......Mm..M',
    '.......Mm...',
    '.......Mm...',
    '..MMMMMMm...',
    '.MmmmmmmmM..',
    'MmWKmmWKmmM.',
    'MmmmmmmmmmM.',
    'MmmKKKKmmmM.',
    '.MMMMMMMMM..',
  ],
  sourNoteHop: [
    '........MM..',
    '.......MmmM.',
    '.......Mm.MM',
    '.......Mm..M',
    '.......Mm...',
    '..MMMMMMm...',
    '.MmmmmmmmM..',
    'MmWKmmWKmmM.',
    'MmmmmmmmmmM.',
    'MmmmKKmmmmM.',
    '.MmmmmmmmM..',
    '..MMMMMMM...',
  ],

  /* ---- Petal shot (5×3), flies right; flipped when flying left ---- */
  petal: [
    '.PPp.',
    'PPPPp',
    '.pP..',
  ],

  /* ---- Flowers (9×11): the head tells how many petals ---- */
  flowerDaisy: flower([
    '..L.L.L..',
    '.LWWWWWL.',
    'LWWYYYWWL',
    '.WWYYYWW.',
    'LWWWYWWWL',
    '..L.L.L..',
  ]),
  flowerTulip: flower([
    '..O.O.O..',
    '.OOOOOOO.',
    '.OOOOOOO.',
    '.ROOOOOR.',
    '..ROOOR..',
    '...RRR...',
  ]),
  flowerPoppy: flower([
    '..RRRRR..',
    '.RRRRRRR.',
    'RRRKKKRRR',
    'RRRKKKRRR',
    '.RRRRRRR.',
    '..RR.RR..',
  ]),
  flowerSunflower: flower([
    '.Y.Y.Y.Y.',
    'YYYYYYYYY',
    'YYYnnnYYY',
    'YYnnnnnYY',
    'YYYnnnYYY',
    '.YYYYYYY.',
  ]),
  flowerRose: flower([
    '...RRR...',
    '..RrRRR..',
    '.RRRrrRR.',
    '.RrRRRrR.',
    '..rRRRr..',
    '...rrr...',
  ]),

  /* ---- End chord (12×16): a big golden note at the end of a level ---- */
  endChord: [
    '.....KKKKKK.',
    '.....KQYYYYK',
    '.....KYKKKqK',
    '.....KYK..KK',
    '.....KYK....',
    '.....KYK....',
    '.....KYK....',
    '.....KYK....',
    '.....KYK....',
    '..KKKKYK....',
    '.KQYYYYK....',
    'KQYYYYYqK...',
    'KYYYYYYqK...',
    'KqYYYYqqK...',
    '.KqqqqqK....',
    '..KKKKK.....',
  ],

  /* ---- Signpost (12×14) ---- */
  signpost: [
    'KKKKKKKKKKKK',
    'KNNNNNNNNNNK',
    'KNnnnnnnnNNK',
    'KNNNNNNNNNNK',
    'KNnnnnnNNNNK',
    'KNNNNNNNNNNK',
    'KKKKKKKKKKKK',
    '.....Kn.....',
    '.....Kn.....',
    '.....Kn.....',
    '.....Kn.....',
    '.....Kn.....',
    '.....Kn.....',
    '....KKnK....',
  ],

  /* ---- Checkpoint flag (8×16), two frames waving ---- */
  checkpointFlag: [
    'K.......',
    'KPPPP...',
    'KPPPPPP.',
    'KPPWPPPP',
    'KPPPPPP.',
    'KPPPP...',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'KK......',
    'KKK.....',
  ],
  checkpointFlag2: [
    'K.......',
    'KPPP....',
    'KPPPPP..',
    'KPPWPPPP',
    'KPPPPPPP',
    'KPPPPP..',
    'KPP.....',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'K.......',
    'KK......',
    'KKK.....',
  ],

  /* ---- Heart pickup (9×8): a heart with an ink outline ---- */
  heartPickup: [
    '.KK...KK.',
    'KPPK.KPPK',
    'KPWPKPPPK',
    'KPPPPPPpK',
    '.KPPPPpK.',
    '..KPPpK..',
    '...KpK...',
    '....K....',
  ],

  /* ---- HUD icons ---- */
  heartEmpty: [
    '.vv.vv.',
    'vvvvvvv',
    'vvvvvvv',
    '.vvvvv.',
    '..vvv..',
    '...v...',
  ],
  petalIcon: [
    '..PP...',
    '.PPPP.P',
    'PPYYPPP',
    'PPYYPP.',
    '.PPPPP.',
    '..P.PP.',
    '...G...',
  ],

  /* ---- Tiles (16×16) ---- */
  tileGroundTop: [
    'KKKKKKKKKKKKKKKK',
    'GGlGGGGGGGlGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GgGGGgGGGGGgGGGg',
    'gggggggggggggggg',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
    'UUUUUUUUUUUUUUUU',
    'uuuuuuuUuuuuuuuu',
    'uuuuuuuUuuuuuuuu',
    'uuuuuuuUuuuuuuuu',
    'UUUUUUUUUUUUUUUU',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
  ],
  tileDirt: [
    'UUUUUUUUUUUUUUUU',
    'uuuuuuuUuuuuuuuu',
    'uuuuuuuUuuuuuuuu',
    'uuuuuuuUuuuuuuuu',
    'UUUUUUUUUUUUUUUU',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
    'UUUUUUUUUUUUUUUU',
    'uuuuuuuUuuuuuuuu',
    'uuuuuuuUuuuuuuuu',
    'uuuuuuuUuuuuuuuu',
    'UUUUUUUUUUUUUUUU',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
    'uuuUuuuuuuuUuuuu',
  ],
  tileCloudTop: [
    '.KKK..KKKK..KKK.',
    'KWWWKKWWWWKKWWWK',
    'KWWWWWWWWWWWWWWK',
    'WWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWW',
    'WWWcWWWWWWWWcWWW',
    'WWWWWWWWWWWWWWWW',
    'WWWWWWcWWWWWWWWW',
    'WWWWWWWWWWWcWWWW',
    'WcWWWWWWWWWWWWWW',
    'WWWWWWWWWcWWWWWW',
    'WWWWcWWWWWWWWWcW',
    'WWWWWWWWWWWWWWWW',
    'WWWWWWWWcWWWWWWW',
    'WcWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWcWWW',
  ],
  tileCloudFill: [
    'WWWWWWWWWWWWWWWW',
    'WWWcWWWWWWWWcWWW',
    'WWWWWWWWWWWWWWWW',
    'WWWWWWcWWWWWWWWW',
    'WWWWWWWWWWWcWWWW',
    'WcWWWWWWWWWWWWWW',
    'WWWWWWWWWcWWWWWW',
    'WWWWcWWWWWWWWWcW',
    'WWWWWWWWWWWWWWWW',
    'WWWWWWWWcWWWWWWW',
    'WcWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWcWWW',
    'WWWWcWWWWWWWWWWW',
    'WWWWWWWWWWcWWWWW',
    'WWcWWWWWWWWWWWWW',
    'WWWWWWWcWWWWWWcW',
  ],
  tileBrick: [
    'KKKKKKKKKKKKKKKK',
    'KNNNNNNUNNNNNNNK',
    'KNuuuuuUNuuuuuuK',
    'KNuuuuuUNuuuuuuK',
    'KUUUUUUUUUUUUUUK',
    'KNNNUNNNNNNUNNNK',
    'KuuuUNuuuuuUNuuK',
    'KuuuUNuuuuuUNuuK',
    'KUUUUUUUUUUUUUUK',
    'KNNNNNNUNNNNNNNK',
    'KNuuuuuUNuuuuuuK',
    'KNuuuuuUNuuuuuuK',
    'KUUUUUUUUUUUUUUK',
    'KNNNUNNNNNNUNNNK',
    'KuuuUNuuuuuUNuuK',
    'KKKKKKKKKKKKKKKK',
  ],
  tilePlatform: [
    'KKKKKKKKKKKKKKKK',
    'GGGGGlGGGGGGGlGG',
    'gggggggggggggggg',
    'uuuuuuuUuuuuuuuU',
    'uuuuuuuUuuuuuuuU',
    'uuuuuuuUuuuuuuuU',
    'KKKKKKKKKKKKKKKK',
  ],
  tileCloud: [
    '...KKKK...KKKK..',
    '..KWWWWKKKWWWWK.',
    '.KWWWWWWWWWWWWWK',
    'KWWWWWWWWWWWWWWK',
    'KLWWWWWWWWWWWWLK',
    '.KLLLWWWWWWLLLK.',
    '..KKKLLLLLLKKK..',
    '.....KKKKKK.....',
  ],
  tileChordBlock: [
    'KKKKKKKKKKKKKKKK',
    'KQQQQQQQQQQQQQQK',
    'KQYYYYYYYYYYYYqK',
    'KQYqYYYYYYYYqYqK',
    'KQYYYYYKKKKYYYqK',
    'KQYYYYYKYYKYYYqK',
    'KQYYYYYKYYKYYYqK',
    'KQYYYYYKYYKYYYqK',
    'KQYYYKKKYKKKYYqK',
    'KQYYYKKKYKKKYYqK',
    'KQYYYYYYYYYYYYqK',
    'KQYYYYYYYYYYYYqK',
    'KQYqYYYYYYYYqYqK',
    'KQYYYYYYYYYYYYqK',
    'KqqqqqqqqqqqqqqK',
    'KKKKKKKKKKKKKKKK',
  ],
  tileChordBlockUsed: [
    'KKKKKKKKKKKKKKKK',
    'KNNNNNNNNNNNNNNK',
    'KNuuuuuuuuuuuunK',
    'KNunuuuuuuuununK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNuuuuuuuuuuuunK',
    'KNunuuuuuuuununK',
    'KNuuuuuuuuuuuunK',
    'KnnnnnnnnnnnnnnK',
    'KKKKKKKKKKKKKKKK',
  ],
});

/* =========================================================
   Spec 4: paparazzi, kittens, the giant cat, the garden and
   night city tiles.
   ========================================================= */

Object.assign(PALETTE, {
  a: '#9aa3ad', // grey (camera, iron)
  A: '#4b5260', // dark grey (coat, cap)
  e: '#ffb347', // ginger (cats)
  E: '#c46a1f', // dark ginger (stripes, ears)
  f: '#fff6c2', // flash glow
  T: '#2b3354', // night slate
  t: '#3d4775', // night slate light
  x: '#161a2e', // night darkest
  w: '#ffe27a', // lit window
});

/** Pad every row to w with transparent pixels. */
const padRows = (rows, w) => rows.map((r) => r.padEnd(w, '.'));

/** Ink outline around a sprite: every clear pixel next to a coloured one turns K. */
function inked(rows) {
  const at = (x, y) => (rows[y] || '')[x] || '.';
  return rows.map((row, y) => [...row].map((ch, x) => {
    if (ch !== '.') return ch;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const n = at(x + dx, y + dy);
      return n !== '.' && n !== 'K';
    });
    return near ? 'K' : '.';
  }).join(''));
}

/* Giant cat (32×24), facing left. Body rows shared by its poses. */
const CAT_HEAD = [
  '................................',
  '...e.....e......................',
  '..eEe...eEe..................ee.',
  '..eEEe.eEEe.................eEe.',
  '..eeeeeeeeee................eEe.',
  '.eeeeeeeeeeee..............eEe..',
  '.eeKKeeeeKKee..............eEe..',
  '.eeKWeeeeKWee.............eEe...',
  '.eeeeeePeeeee.............ee....',
  '.WeeeeKKKeeeeeeeeeeeeeeeeeee....',
  '..eeeeeeeeeeeeeeEEeeeeEEeeeee...',
  '..eeWWWWWeeeeeeEEeeeeEEeeeeee...',
  '..eeWWWWWWeeeeeeeeeeeeeeeeeee...',
  '..eeWWWWWWWeeeeEEeeeeEEeeeeee...',
  '..eeeWWWWWWeeeeeeeeeeeeeeeeee...',
  '..eeeeWWWWeeeeeeeeeeeeeeeeeee...',
  '..eeeeeeeeeeeeeeeeeeeeeeeeee....',
  '...eeeeeeeeeeeeeeeeeeeeeeeee....',
];
const CAT_LEGS = [
  '...eee.eee..........eee.eee.....',
  '...eee.eee..........eee.eee.....',
  '...eee.eee..........eee.eee.....',
  '...eee.eee..........eee.eee.....',
  '...WWW.WWW..........WWW.WWW.....',
  '................................',
];

Object.assign(SPRITES, {
  /* ---- Paparazzo (12×16): cap, coat and a big camera, facing left ---- */
  paparazzo: [
    '....KKKK....',
    '...KAAAAK...',
    '..KAAAAAAK..',
    '.KKKSSSSSK..',
    '..KKKKSKSK..',
    '.KaaaKSSSK..',
    'KaBbaKSSK...',
    'KabBaKKKK...',
    '.KaaaKAAAK..',
    '..KKAAAAAAK.',
    '...KSAAAAAK.',
    '...KAAAAAAK.',
    '...KAAAAAAK.',
    '....KAAKAAK.',
    '....KAAKAAK.',
    '...KKKKKKKK.',
  ],
  paparazzoGlint: [
    '....KKKK....',
    '...KAAAAK...',
    'W.KAAAAAAK..',
    '.WKKSSSSSK..',
    '..KKKKSKSK..',
    '.KaaaKSSSK..',
    'KaWWaKSSK...',
    'KaWWaKKKK...',
    '.KaaaKAAAK..',
    'W.KKAAAAAAK.',
    '...KSAAAAAK.',
    '...KAAAAAAK.',
    '...KAAAAAAK.',
    '....KAAKAAK.',
    '....KAAKAAK.',
    '...KKKKKKKK.',
  ],

  /* ---- Camera flash (8×8): a slow glowing ball ---- */
  flash: [
    '..YYYY..',
    '.YffffY.',
    'YffWWffY',
    'YfWWWWfY',
    'YfWWWWfY',
    'YffWWffY',
    '.YffffY.',
    '..YYYY..',
  ],

  /* ---- Kitten (12×10), facing left ---- */
  kitten: inked(padRows([
    '............',
    '..e...e.....',
    '..eE.eEe....',
    '..eeeeee....',
    '..eKeeKe...e',
    '..eeePee..e.',
    '...eWWee.e..',
    '..eWWeeeee..',
    '..eeeeeeee..',
    '..WW.W..WW..',
  ], 12)),
  kittenLick: inked(padRows([
    '............',
    '..e...e.....',
    '..eE.eEe....',
    '..eeeeee....',
    '..eKeeKe...e',
    '..eWWPee..e.',
    '...WWeee.e..',
    '..eeeeeeee..',
    '..eeeeeeee..',
    '..WW.W..WW..',
  ], 12)),
  kittenRun: inked(padRows([
    '............',
    '.e...e......',
    '.eE.eEe.....',
    '.eeeeee.....',
    '.eKeeKeeeeee',
    '.eeePeeEeEee',
    '..eWWeeeeee.',
    '.eeeeeeeeee.',
    '.W.e.....e.W',
    '............',
  ], 12)),
  kittenPounce: inked(padRows([
    '............',
    '.e...e......',
    '.eE.eEe.....',
    '.eeeeee.....',
    '.eKeeKeeeeee',
    '.eeePeeEeEe.',
    'WWeWWeeeeeWW',
    '..eeeeeeee..',
    '............',
    '............',
  ], 12)),

  /* ---- Giant cat (32×24): pace, crouch (warning), pounce, nap ---- */
  giantCat: inked(padRows([...CAT_HEAD, ...CAT_LEGS], 32)),
  giantCatCrouch: inked(padRows([
    '................................',
    '................................',
    '................................',
    '.............................ee.',
    ...CAT_HEAD.slice(1, 3).map((r) => r.replace(/e{2}\.$/, '...')),
    ...CAT_HEAD.slice(3),
    '..eeeeeeee.........eeeeeeee.....',
    '..WWWWWWWW.........WWWWWWWW.....',
    '................................',
  ], 32).slice(0, 24)),
  giantCatPounce: inked(padRows([
    ...CAT_HEAD,
    'WWeee....................eeeWW..',
    '.WWee....................eeWW...',
    '................................',
    '................................',
    '................................',
    '................................',
  ], 32)),
  giantCatNap: inked(padRows([
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '....e...e.......................',
    '...eEe.eEe......................',
    '...eeeeeeee.....................',
    '..eeeeeeeeeeeeeeeeeeeeeeeeee....',
    '..eKKeeKKeeeeEEeeeeEEeeeeeeee...',
    '..eeeePeeeeeeEEeeeeEEeeeeeeeee..',
    '..eWWWWWeeeeeeeeeeeeeeeeeeeeee..',
    '..eWWWWWWeeeeeeeeeeeeeeeeeeeee..',
    '...eeeeeeeeeeeeeeeeeeeeeeeeeEe..',
    '...WWWWeeeeeeeeeeeeeeeeeeeeEEe..',
    '....WWWWeeeeeeeeeeeeeeeeeeeEe...',
    '..........................ee....',
    '................................',
    '................................',
  ], 32)),

  /* ---- Garden tiles ---- */
  tileGardenTop: spriteVariant('tileGroundTop', {
    1: 'GGlGPGGGGGlGGYGG',
    2: 'GGGPYPGGGGGGYwYG',
    3: 'GgGGPgGGGGGgGYGg',
  }),
  tileHedge: [
    '...KKKKK..KKKK..',
    '..KGGlGGKKGlGGK.',
    '.KGGGGGGGGGGGGGK',
    'KGGlGGgGGGGlGGGK',
    'KGGGGGGGGgGGGGgK',
    'KgGGGgGGGGGGGGGK',
    'KGGGGGGGlGGGgGGK',
    'KGgGGGGGGGGGGGGK',
    'KGGGGlGGGgGGGlGK',
    'KGGGGGGGGGGGGGGK',
    'KgGGgGGGGGGlGGGK',
    'KGGGGGGgGGGGGGgK',
    'KGlGGGGGGGGGGGGK',
    'KGGGGgGGGlGGgGGK',
    'KggggggggggggggK',
    'KKKKKKKKKKKKKKKK',
  ],

  /* ---- Night city tiles: dark roofs and walls, chimneys, awnings ---- */
  tileRoofTop: [
    'KKKKKKKKKKKKKKKK',
    'aaaaaaaaaaaaaaaa',
    'tttttttttttttttt',
    'TTTTTTTTTTTTTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTxTTTTTTTxTTTT',
    'TTTxTTTTTTTxTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTTTTTxTTTTTTTT',
    'TTTTTTTxTTTTTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTxTTTTTTTxTTTT',
    'TTTxTTTTTTTxTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTTTTTxTTTTTTTT',
    'TTTTTTTxTTTTTTTT',
  ],
  tileWall: [
    'xxxxxxxxxxxxxxxx',
    'TTTxTTTTTTTxTTTT',
    'TTTxTTTTTTTxTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTTTTTxTTTTTTTT',
    'TTxxxxxxxxxTTTTT',
    'TTxwwwxwwwxTTTTT',
    'xxxwwwxwwwxxxxxx',
    'TTxxxxxxxxxTTTTT',
    'TTxwwwxwwwxTTTTT',
    'TTxwwwxwwwxTTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTxTTTTTTTxTTTT',
    'TTTxTTTTTTTxTTTT',
    'xxxxxxxxxxxxxxxx',
    'TTTTTTTxTTTTTTTT',
  ],
  tileChimney: [
    'KKKKKKKKKKKKKKKK',
    'KaaaaaaaaaaaaaaK',
    'KnnnnnnnnnnnnnnK',
    'KNNNNNNnNNNNNNNK',
    'KnnnnnnnnnnnnnnK',
    'KNNNnNNNNNNnNNNK',
    'KnnnnnnnnnnnnnnK',
    'KNNNNNNnNNNNNNNK',
    'KnnnnnnnnnnnnnnK',
    'KNNNnNNNNNNnNNNK',
    'KnnnnnnnnnnnnnnK',
    'KNNNNNNnNNNNNNNK',
    'KnnnnnnnnnnnnnnK',
    'KNNNnNNNNNNnNNNK',
    'KnnnnnnnnnnnnnnK',
    'KKKKKKKKKKKKKKKK',
  ],
  tileAwning: [
    'KKKKKKKKKKKKKKKK',
    'RRWWRRWWRRWWRRWW',
    'RRWWRRWWRRWWRRWW',
    'RRWWRRWWRRWWRRWW',
    'KRRKWWKRRKWWKRRK',
    '.KK.KK.KK.KK.KK.',
    '................',
  ],

  /* ---- Boss arena gate (16×16): iron bars ---- */
  tileGate: [
    'KKKKKKKKKKKKKKKK',
    'KaAKaAKaAKaAKaAK',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    'KKKKKKKKKKKKKKKK',
    'KaAKaAKaAKaAKaAK',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    '.aA..aA..aA..aA.',
    'KKKKKKKKKKKKKKKK',
  ],
});

/* =========================================================
   Spec 5: Taylor, her guitar picks, the stadium and
   backstage tiles.
   ========================================================= */

Object.assign(PALETTE, {
  y: '#fbe7a1', // blonde
  i: '#e4e8f2', // silver sequins
  I: '#9aa6bd', // silver shade
  z: '#3a1d5c', // stage purple dark
  Z: '#6b3fa0', // stage purple
  j: '#26242e', // backstage black
  J: '#4a4656', // backstage grey
});

/* Taylor (16×24), facing left: blonde bangs, red lips, a silver sequin dress, red boots, a microphone. */
const TAYLOR_BODY = [
  '.....yyyyyy.....',
  '....yyyyyyyy....',
  '...yyyyyyyyyy...',
  '...yyyyyyyyyy...',
  '...yySSSSSSyy...',
  '...ySKSSSKSSy...',
  '...ySSSSSSSSy...',
  '...yySRRSSSyy...',
  '...yy.SSSS.yy...',
  '....y..SS..y....',
  '.....RiiiiR.....',
  '...aSiIiiIiS....',
  '...aSiiIiiiS....',
  '....SIiiIiiS....',
  '.....iiRRii.....',
  '.....iIiiIi.....',
  '....iiiIiiii....',
  '....IiiiiIii....',
  '...iiiIiiiiIi...',
  '...iIiiiiIiii...',
  '.....S....S.....',
  '.....S....S.....',
  '....RR....RR....',
  '....RR....RR....',
];

Object.assign(SPRITES, {
  /* ---- Taylor: idle, walk, throw, sing, defeated ---- */
  taylor: TAYLOR_BODY,
  taylorWalk: spriteVariant(TAYLOR_BODY, {
    20: '....S......S....',
    21: '...S.......S....',
    22: '..RR......RR....',
    23: '..RR......RR....',
  }),
  taylorThrow: spriteVariant(TAYLOR_BODY, {
    7: '...yySRRSSSyyRR.',
    8: '...yy.SSSS.yySS.',
    9: '....y..SS..y.S..',
    10: '.....RiiiiRS....',
    11: '...aSiIiiIi.....',
    12: '...aSiiIiii.....',
    13: '....SIiiIii.....',
  }),
  taylorSing: spriteVariant(TAYLOR_BODY, {
    5: '...ySKSSSKSSy...',
    6: '..aySSSSSSSSy...',
    7: '..ayySKKSSSyy...',
    8: '...Sy.SSSS.yy...',
    9: '...Sy..SS..y....',
    10: '....SRiiiiR.....',
    11: '.....iIiiIiS....',
    12: '.....iiIiiiS....',
  }),
  taylorDefeated: spriteVariant(TAYLOR_BODY, {
    5: '...ySSSSSSSSy...',
    6: '...yKKSSSKKSy...',
    7: '...yySSKKSSyy...',
    11: '....SiIiiIiS....',
    12: '....SiiIiiiSa...',
    13: '....SIiiIiiSa...',
  }),

  /* ---- A sparkly guitar pick (7×7) ---- */
  pick: [
    '.KKKKK.',
    'KRRRRRK',
    'KRWRiRK',
    'KRRiRRK',
    '.KRRRK.',
    '..KRK..',
    '...K...',
  ],

  /* ---- Stadium tiles: a glossy black stage edged in silver, purple under it ---- */
  tileStageTop: [
    'KKKKKKKKKKKKKKKK',
    'iiiiiiiiiiiiiiii',
    'IIIIIIIIIIIIIIII',
    'jjjjjjjjjjjjjjjj',
    'jJjjjjjjjjjjJjjj',
    'jjjjjjjjjjjjjjjj',
    'zzzzzzzzzzzzzzzz',
    'zZzzzzzzZzzzzzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzZzzzzzzzZzzz',
    'zzzzzzzzzzzzzzzz',
    'zZzzzzzzZzzzzzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzZzzzzzzzZzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzzzzzzzzzzzzz',
  ],
  tileStage: [
    'zzzzzzzzzzzzzzzz',
    'zZzzzzzzZzzzzzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzZzzzzzzzZzzz',
    'zzzzzzzzzzzzzzzz',
    'zZzzzzzzZzzzzzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzZzzzzzzzZzzz',
    'zzzzzzzzzzzzzzzz',
    'zZzzzzzzZzzzzzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzZzzzzzzzZzzz',
    'zzzzzzzzzzzzzzzz',
    'zZzzzzzzZzzzzzzz',
    'zzzzzzzzzzzzzzzz',
    'zzzzZzzzzzzzZzzz',
  ],
  /* ---- Backstage: grey concrete, a flight case, a lighting truss ---- */
  tileBackstageTop: [
    'KKKKKKKKKKKKKKKK',
    'YKKYYKKYYKKYYKKY',
    'JJJJJJJJJJJJJJJJ',
    'JJjJJJJJJJJjJJJJ',
    'JJJJJJJJJJJJJJJJ',
    'jjjjjjjjjjjjjjjj',
    'JJJJJjJJJJJJJJJj',
    'JJJJJJJJJJJJJJJJ',
    'JJJJJJJJJjJJJJJJ',
    'jjjjjjjjjjjjjjjj',
    'JJJjJJJJJJJJJJJJ',
    'JJJJJJJJJJJjJJJJ',
    'JJJJJJJJJJJJJJJJ',
    'jjjjjjjjjjjjjjjj',
    'JJJJJJjJJJJJJJjJ',
    'JJJJJJJJJJJJJJJJ',
  ],
  tileBackstage: [
    'JJJJJJJJJJJJJJJJ',
    'JJjJJJJJJJJjJJJJ',
    'JJJJJJJJJJJJJJJJ',
    'jjjjjjjjjjjjjjjj',
    'JJJJJjJJJJJJJJJj',
    'JJJJJJJJJJJJJJJJ',
    'JJJJJJJJJjJJJJJJ',
    'jjjjjjjjjjjjjjjj',
    'JJJjJJJJJJJJJJJJ',
    'JJJJJJJJJJJjJJJJ',
    'JJJJJJJJJJJJJJJJ',
    'jjjjjjjjjjjjjjjj',
    'JJJJJJjJJJJJJJjJ',
    'JJJJJJJJJJJJJJJJ',
    'JJjJJJJJJJJjJJJJ',
    'jjjjjjjjjjjjjjjj',
  ],
  tileCase: [
    'KKKKKKKKKKKKKKKK',
    'KiiKjjjjjjjjKiiK',
    'KiKjjjjjjjjjjKiK',
    'KKjjjjjjjjjjjjKK',
    'KjjjjjjjjjjjjjjK',
    'KjjjjjjjjjjjjjjK',
    'KjjjjjiiiijjjjjK',
    'KIIIIIiKKiIIIIIK',
    'KjjjjjiiiijjjjjK',
    'KjjjjjjjjjjjjjjK',
    'KjjjjjjjjjjjjjjK',
    'KjjjjjjjjjjjjjjK',
    'KKjjjjjjjjjjjjKK',
    'KiKjjjjjjjjjjKiK',
    'KiiKjjjjjjjjKiiK',
    'KKKKKKKKKKKKKKKK',
  ],
  tileTruss: [
    'KKKKKKKKKKKKKKKK',
    'iiiiiiiiiiiiiiii',
    'IKIKKKIKKKIKKKIK',
    'IK.IK.IK.IK.IK.I',
    'I.KI.KI.KI.KI.KI',
    'iiiiiiiiiiiiiiii',
    'KKKKKKKKKKKKKKKK',
  ],
});

/* =========================================================
   Spec 6: the cutscenes and the mute button.
   ========================================================= */

/* The Prince strumming, two frames: his hand on the guitar body, up and down. */
const strumming = (face) => [
  spriteVariant(face, { 11: '.NNSNNBBBBB...' }),
  spriteVariant(face, { 12: '..NNSbBBBb....' }),
];
const [princePlay1, princePlay2] = strumming('princeSmile');
const [princeBeamPlay1, princeBeamPlay2] = strumming('princeBeaming');

Object.assign(SPRITES, {
  princePlay1,
  princePlay2,
  princeBeamPlay1,
  princeBeamPlay2,

  /* ---- A small rain cloud over the sad Prince (16×6) ---- */
  rainCloud: [
    '....aaaa........',
    '..aaaaaaaa.aa...',
    '.aaaaaaaaaaaaaa.',
    'aaaaaaaaaaaaaaaa',
    'aAaaAaaaAaaaAaaa',
    '.AAAAAAAAAAAAAA.',
  ],

  /* ---- Notes: white ones float up from the guitar, golden ones are the chords she brings home ---- */
  noteWhite: SPRITES.note.map((row) => row.replace(/K/g, 'W')),
  noteGold: SPRITES.note.map((row) => row.replace(/K/g, 'Y')),

  /* ---- The mute button's icon: the note, crossed out ---- */
  noteMuted: SPRITES.note.map((row, y) => row.slice(0, 7 - y) + 'R' + row.slice(8 - y)),
});
