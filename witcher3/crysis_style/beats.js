'use strict';

const L = 'light';
const RED = '#e1252d';
const T = (text, at, options = {}) => TXT(text, { at, y: 930, size: 60, ...options });
const I = (src, at, options = {}) => IMG(src, { at, float: 6, ...options });

SC(0, L,
  I('witcher3_logo_ru.png', 0.02, { y: 420, w: 940, enter: 'zoom', float: 4 }),
  T('ОГРОМНЫЙ МИР', 0.45, { y: 805, size: 94, weight: 900 }));

SC(3.35, L,
  PHOTO('cover_hearts_of_stone.jpg', 3.40, { x: 650, y: 465, w: 405, rot: -3, enter: 'left', float: 4 }),
  PHOTO('cover_blood_and_wine.jpg', 4.35, { x: 1270, y: 465, w: 405, rot: 3, enter: 'right', float: 4 }),
  T('ДВА БОЛЬШИХ ДОПОЛНЕНИЯ', 4.65, { weight: 900 }));

SC(8.65, L,
  I('witcher3_logo_ru.png', 8.70, { x: 520, y: 510, w: 650, enter: 'left' }),
  T('2015', 8.80, { x: 1260, y: 411, size: 202, weight: 900 }),
  T('ТЯЖЕЛО ДАЖЕ НА ПК', 10.1, { x: 1260, y: 640, size: 59, ul: true }));

SC(13.45, L,
  T('ЧЕРЕЗ ЧЕТЫРЕ ГОДА', 13.55, { y: 175, size: 73, weight: 900 }),
  I('switch_gray.png', 14.45, { y: 555, w: 1160, enter: 'rise', ein: 0.55 }),
  NUM(2015, 2019, { at: 15.03, y: 545, size: 133, color: '#ffffff', dur: 0.9, shadow: false, fmt: String }),
  T('НА NINTENDO SWITCH', 16.3, { y: 917, size: 76, color: RED, weight: 900 }));

SC(19.85, L,
  I('box_witcher3_switch.png', 19.90, { x: 460, y: 510, w: 382, rot: -5, enter: 'left' }),
  I('cartridge_witcher3.png', 20.60, { x: 700, y: 648, w: 232, rot: 9, enter: 'rise' }),
  T('ЦЕЛИКОМ', 20.25, { x: 1300, y: 415, size: 120, weight: 900, color: RED, enter: 'zoom' }),
  T('ИГРА И ОБА ДОПОЛНЕНИЯ', 21.75, { x: 1300, y: 645, size: 55, ul: true }));

SC(25.15, L,
  PHOTO('nintendo_direct.jpg', 25.22, { x: 960, y: 440, w: 1070, enter: 'zoom', r: 22 }),
  T('КАК ОНИ ЭТО ПРОВЕРНУЛИ?', 26.1, { y: 905, size: 71, weight: 900 }));
