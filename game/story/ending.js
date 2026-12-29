/* Ending cutscene: she brings the chords home and the Prince
   plays the whole song. The script from GAME_IDEA.md, as steps
   for the cutscene player (js/cutscene.js). The birthday screen
   follows it. */

STORY.ending = [
  /* SCENE 1. Castle balcony, night: the chords come home. */
  { scene: 'balconyNight' },
  { actor: 'prince', sprite: 'princeCrying', x: 128 },
  { fx: 'rain', on: 'prince' },
  { fade: 'in', time: 1 },
  { wait: 1 },
  { actor: 'princess', x: 350, facing: -1 },
  { fx: 'chordRing', on: 'princess' },
  { move: 'princess', x: 168, time: 2 },
  { actor: 'prince', sprite: 'princeSad' },
  { say: 'princess', text: 'Принце! Дивись, що я принесла.' },
  ...Chords.names.flatMap((name) => [
    { fx: 'chordIn', name, to: 'prince' },
    { wait: 0.45 },
    { chord: name },
    { wait: 0.25 },
  ]),
  { fx: 'rain', on: 'prince', off: true },
  { wait: 0.6 },
  { actor: 'prince', sprite: 'prince' },
  { wait: 0.4 },
  { actor: 'prince', sprite: 'princeSmile' },
  { wait: 0.4 },
  { actor: 'prince', sprite: 'princeBeaming' },
  { wait: 0.6 },
  { say: 'prince', text: 'Акорди... усі дванадцять! Ти справді їх повернула?' },
  { say: 'princess', text: 'Звісно. Я ж хотіла почути пісню до кінця.' },
  { say: 'prince', text: 'Тоді сідай поруч. Цього разу від першого акорду до останнього.' },
  { move: 'princess', x: 160, time: 0.6 },
  { actor: 'princess', facing: -1 },

  /* SCENE 2. The whole song; Taylor listens from behind the tree. */
  { actor: 'prince', frames: ['princeBeamPlay1', 'princeBeamPlay2'], fps: 4 },
  { music: 'ending' },
  { fx: 'fireflies' },
  { fx: 'hearts', from: 'prince' },
  { wait: 3 },
  { pan: 160, time: 2.5 },
  { actor: 'taylor', x: 424, facing: -1 },
  { wait: 1.2 },
  { actor: 'taylor', sprite: 'taylorDefeated' },
  { fx: 'tear', on: 'taylor' },
  { wait: 1.2 },
  { say: 'taylor', whisper: true, text: '...Гаразд. Це гарна пісня.' },
  { actor: 'taylor', sprite: 'taylor' },
  { wait: 0.6 },
  { pan: 0, time: 2.5 },
  { music: 'wait' },
  { fx: 'hearts', from: 'prince', off: true },
  { actor: 'prince', sprite: 'princeBeaming' },
  { wait: 0.8 },
  { say: 'prince', text: 'Ну як?' },
  { say: 'princess', text: 'Ідеально. А ти знаєш, як називається ця пісня?' },
  { say: 'prince', text: '...«Поцілуй мене».' },
  { say: 'princess', text: 'Отож.' },

  /* The kiss, and on to the birthday screen. */
  { move: 'princess', x: 146, time: 0.5 },
  { fx: 'kiss', between: ['prince', 'princess'] },
  { sound: 'kiss' },
  { wait: 2.2 },
  { fade: 'out', time: 1.2, color: '#fff6f9' },
];
