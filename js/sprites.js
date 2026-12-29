/* =========================================================
   Shared pixel sprites, used by the postcard (js/main.js)
   and the game (game/). Each sprite is a grid of characters;
   every character is one pixel, looked up in PALETTE
   ('.' = transparent).
   ========================================================= */

const PALETTE = {
  K: '#1e2a1a', // outline / ink
  S: '#ffd7b5', // skin
  H: '#8a4b26', // princess hair
  D: '#3b2414', // prince hair
  Y: '#ffd34d', // gold
  O: '#ff9a3c', // flame
  P: '#ff8fb1', // pink
  p: '#e0628d', // dark pink
  W: '#ffffff', // white
  B: '#4a7bd1', // blue
  b: '#2f4f8f', // dark blue
  N: '#c27a3a', // wood
  n: '#7a4a22', // dark wood
  R: '#e8414f', // red
  C: '#f6d6a8', // sponge cake
  G: '#7fcd55', // green
  L: '#d8e6dc', // light grey
};

const SPRITES = {
  princess: [
    '...Y.YY.Y...',
    '...YYYYYY...',
    '..HHHHHHHH..',
    '.HHSSSSSSHH.',
    '.HSSKSSKSSH.',
    '.HSSSSSSSSH.',
    '.HHSSPPSSHH.',
    '.HH.SSSS.HH.',
    '...PPPPPP...',
    '..SPPWWPPS..',
    '..SPPPPPPS..',
    '...PPPPPP...',
    '..PPpPPpPP..',
    '.PPPPPPPPPP.',
    '.pPpPpPpPpP.',
    '...KK..KK...',
  ],
  prince: [
    '.....DDDD.....',
    '....DDDDDD....',
    '...DDSSSSD....',
    '...DSKSSKS....',
    '...DSSSSSS....',
    '....SSKKS.....',
    '.....SSS......',
    '...BBBBBBB....',
    '..BBBBBBBBB...',
    '..NNNBBBBBS...',
    '.NNKNNnnnnnnYY',
    '.NNNNNBBBBB...',
    '..NNNbBBBb....',
    '....bbbbb.....',
    '....bb.bb.....',
    '...KKK.KKK....',
  ],
  cake: [
    '.......Y........',
    '......YOY.......',
    '.......W........',
    '.......W........',
    '..PPPPPPPPPPPP..',
    '.PPWPPPPWPPPPWP.',
    '.PpPPpPPPpPPpPP.',
    '.CCCCCCCCCCCCCC.',
    '.CCRCCCCRCCCCRC.',
    '.GGGGGGGGGGGGGG.',
    '.CCCCCCCCCCCCCC.',
    '.CCCCYCCCCYCCCC.',
    'LLLLLLLLLLLLLLLL',
    '.LLLLLLLLLLLLLL.',
  ],
  cakeOut: [
    '......L.L.......',
    '.......L........',
    '.......W........',
    '.......W........',
    '..PPPPPPPPPPPP..',
    '.PPWPPPPWPPPPWP.',
    '.PpPPpPPPpPPpPP.',
    '.CCCCCCCCCCCCCC.',
    '.CCRCCCCRCCCCRC.',
    '.GGGGGGGGGGGGGG.',
    '.CCCCCCCCCCCCCC.',
    '.CCCCYCCCCYCCCC.',
    'LLLLLLLLLLLLLLLL',
    '.LLLLLLLLLLLLLL.',
  ],
  cakeSmall: [
    '....Y.....',
    '....W.....',
    '.PPPPPPPP.',
    'PPWPPPWPPP',
    'PpPPpPPpPP',
    'CCCCCCCCCC',
    'CRCCCRCCCR',
    'GGGGGGGGGG',
    'CCCCCCCCCC',
    'LLLLLLLLLL',
  ],
  heart: [
    '.PP.PP.',
    'PWPPPPP',
    'PPPPPPP',
    '.PPPPP.',
    '..PPP..',
    '...P...',
  ],
  star: [
    '...Y...',
    '...Y...',
    'YYYYYYY',
    '.YYYYY.',
    '..YYY..',
    '.YY.YY.',
    'YY...YY',
  ],
  crown: [
    'Y...Y...Y',
    'YY.YYY.YY',
    'YYYYYYYYY',
    'YRYYBYYRY',
    'YYYYYYYYY',
  ],
  gift: [
    '..R...R..',
    '...R.R...',
    'PPPPRPPPP',
    'PPPPRPPPP',
    'RRRRRRRRR',
    'PPPPRPPPP',
    'PPPPRPPPP',
    'PPPPRPPPP',
    'ppppRpppp',
  ],
  note: [
    '..KKKKKK',
    '..KKKKKK',
    '..K....K',
    '..K....K',
    '..K....K',
    '..K....K',
    'KKK..KKK',
    'KKK..KKK',
  ],
  guitar: [
    '...YY...',
    '...nn...',
    '...nn...',
    '...nn...',
    '...nn...',
    '...nn...',
    '..NNNN..',
    '.NNNNNN.',
    '.NNKKNN.',
    '..NKKN..',
    '.NNNNNN.',
    'NNNNNNNN',
    'NNnnnnNN',
    'NNNNNNNN',
    '.NNNNNN.',
    '..NNNN..',
  ],
  cloud: [
    '......WWWW......',
    '....WWWWWWWW....',
    '..WWWWWWWWWWWW..',
    '.WWWWWWWWWWWWWW.',
    'WWWWWWWWWWWWWWWW',
    '.LLLLLLLLLLLLLL.',
  ],
};
