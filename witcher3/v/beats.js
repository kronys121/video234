// Черновик ролика «Witcher 3 на Switch», 30 с, без текста: только вырезки, музыка Electro Cabello (Kevin MacLeod, CC BY 4.0).
// Движок тот же, что в crysis (engine.js): появления с овершутом, смаз в движении, параллакс и дрейф камеры, размытые переходы.
// Время привязано к битам: 117 BPM, первый бит 0,023 с. B(n) = время n-го бита.
const L = 'light';
const BT = 60 / 117, OFF = 0.023;
const B = (n) => +(OFF + n * BT).toFixed(3);
const I = (src, at, o = {}) => IMG(src, Object.assign({ at: B(at), float: 6 }, o));
const P = (src, at, o = {}) => PHOTO(src, B(at), Object.assign({ float: 4 }, o));

// 1. Название и коробка
SC(0, L,
  I('witcher3_logo_ru.png', 0.1, { x: 600, y: 470, w: 900, enter: 'zoom', float: 4 }),
  I('box_witcher3_switch.png', 2, { x: 1420, y: 540, w: 400, enter: 'right' }));

// 2. Switch, процессор, PS4
SC(B(8), L,
  I('switch_gray.png', 8, { x: 470, y: 420, w: 760, enter: 'left' }),
  I('tegra_x1.png', 10, { x: 960, y: 790, w: 400, enter: 'rise' }),
  I('ps4.png', 12, { x: 1440, y: 430, w: 660, enter: 'right' }));

// 3. Студии
SC(B(16), L,
  I('saber_logo.png', 16, { x: 620, y: 540, w: 560, enter: 'left' }),
  I('cdpr_logo.png', 18, { x: 1330, y: 540, w: 640, enter: 'right' }));

// 4. Картридж
SC(B(22), L,
  I('cartridge_witcher3.png', 22, { x: 1260, y: 560, w: 460, enter: 'drop' }),
  I('switch_logo.png', 24, { x: 620, y: 540, w: 300, enter: 'spin' }));

// 5. Digital Foundry и Nintendo Direct
SC(B(30), L,
  I('df_logo.png', 30, { x: 520, y: 540, w: 700, enter: 'zoom' }),
  P('nintendo_direct.jpg', 32, { x: 1380, y: 540, w: 720, r: 14, enter: 'right' }));

// 6. Дополнения
SC(B(36), L,
  P('cover_hearts_of_stone.jpg', 36, { x: 650, y: 560, w: 520, r: 12, rot: -2.5, enter: 'drop' }),
  P('cover_blood_and_wine.jpg', 38, { x: 1270, y: 540, w: 520, r: 12, rot: 2.5, enter: 'rise' }));

// 7. Cyberpunk
SC(B(42), L,
  P('cp_cover.jpg', 42, { x: 620, y: 540, w: 620, r: 12, enter: 'left' }),
  I('cp_logo.png', 44, { x: 1400, y: 540, w: 760, enter: 'right' }));

// 8. Финал: Switch 2 и название
SC(B(48), L,
  I('switch2_handheld.png', 48, { x: 960, y: 690, w: 1150, enter: 'rise' }),
  I('witcher3_logo_ru.png', 50, { x: 960, y: 200, w: 560, enter: 'drop' }));
