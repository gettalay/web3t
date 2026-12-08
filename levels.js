export const VIEW = Object.freeze({ width: 1000, height: 560 });

export const LEVELS = [
  {
    name: 'СТАРЫЙ ГОРОД',
    mood: 'sunset',
    worldWidth: 1860,
    spawn: { x: 48, y: 417 },
    platforms: [
      { x: 0, y: 470, w: 220, h: 24, kind: 'roof' },
      { x: 256, y: 414, w: 155, h: 20, kind: 'awning' },
      { x: 463, y: 355, w: 145, h: 20, kind: 'roof' },
      { x: 656, y: 403, w: 185, h: 20, kind: 'awning' },
      { x: 899, y: 346, w: 148, h: 20, kind: 'roof' },
      { x: 1095, y: 394, w: 160, h: 20, kind: 'awning' },
      { x: 1310, y: 333, w: 185, h: 20, kind: 'roof' },
      { x: 1555, y: 455, w: 305, h: 28, kind: 'finish' }
    ],
    hazards: [
      { x: 328, y: 396, w: 46, h: 18 },
      { x: 944, y: 328, w: 39, h: 18 },
      { x: 1150, y: 376, w: 44, h: 18 }
    ],
    parcels: [{ x: 330, y: 371 }, { x: 970, y: 304 }, { x: 1381, y: 291 }],
    finishX: 1770,
    tip: 'Крыши знакомые. Только не зазнавайся.'
  },
  {
    name: 'МОКРЫЙ РЫНОК',
    mood: 'rain',
    worldWidth: 1850,
    spawn: { x: 44, y: 417 },
    platforms: [
      { x: 0, y: 470, w: 198, h: 24, kind: 'roof' },
      { x: 238, y: 408, w: 136, h: 20, kind: 'awning' },
      { x: 415, y: 350, w: 132, h: 20, kind: 'roof' },
      { x: 589, y: 404, w: 140, h: 20, kind: 'awning' },
      { x: 773, y: 333, w: 138, h: 20, kind: 'roof' },
      { x: 954, y: 391, w: 138, h: 20, kind: 'awning' },
      { x: 1138, y: 322, w: 139, h: 20, kind: 'roof' },
      { x: 1320, y: 385, w: 137, h: 20, kind: 'awning' },
      { x: 1500, y: 455, w: 350, h: 28, kind: 'finish' }
    ],
    hazards: [
      { x: 269, y: 390, w: 42, h: 18 },
      { x: 624, y: 386, w: 47, h: 18 },
      { x: 818, y: 315, w: 43, h: 18 },
      { x: 1176, y: 304, w: 46, h: 18 },
      { x: 1360, y: 367, w: 43, h: 18 }
    ],
    parcels: [{ x: 469, y: 316 }, { x: 1000, y: 357 }, { x: 1380, y: 351 }],
    finishX: 1700,
    tip: 'Мокрые вывески скользят. Приземляйся с умом.'
  },
  {
    name: 'НОЧНОЙ ЭКСПРЕСС',
    mood: 'night',
    worldWidth: 1760,
    spawn: { x: 38, y: 417 },
    platforms: [
      { x: 0, y: 470, w: 180, h: 24, kind: 'roof' },
      { x: 216, y: 410, w: 126, h: 20, kind: 'awning' },
      { x: 386, y: 352, w: 120, h: 20, kind: 'moving', motion: { axis: 'x', min: 374, max: 443, speed: 36, phase: 0.2 } },
      { x: 546, y: 402, w: 124, h: 20, kind: 'awning' },
      { x: 712, y: 337, w: 122, h: 20, kind: 'moving', motion: { axis: 'y', min: 317, max: 368, speed: 27, phase: 1.3 } },
      { x: 879, y: 387, w: 125, h: 20, kind: 'roof' },
      { x: 1045, y: 323, w: 123, h: 20, kind: 'moving', motion: { axis: 'x', min: 1034, max: 1101, speed: 42, phase: 2.1 } },
      { x: 1212, y: 390, w: 138, h: 20, kind: 'awning' },
      { x: 1410, y: 455, w: 350, h: 28, kind: 'finish' }
    ],
    hazards: [
      { x: 238, y: 392, w: 37, h: 18 },
      { x: 575, y: 384, w: 43, h: 18 },
      { x: 911, y: 369, w: 42, h: 18 },
      { x: 1252, y: 372, w: 47, h: 18 }
    ],
    parcels: [{ x: 425, y: 314 }, { x: 765, y: 288 }, { x: 1088, y: 275 }],
    finishX: 1580,
    tip: 'Последняя смена. Платформы здесь не обещают ждать.'
  }
];
