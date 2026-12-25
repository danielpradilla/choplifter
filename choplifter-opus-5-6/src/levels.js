// World units are pixels in a 960x540 view. y grows downward.
export const DECK = { x1: 170, x2: 440, y: 424, door: 158 };
export const SEA = 484;

// ground: [x, y] corners joined by straight lines. The first corner is the shoreline.
// Equal y values make the flat areas where the craft can land.
export const LEVELS = [
  {
    name: 'Skerry Flats',
    brief: 'Two crawlers are loose on the flats. Three shelters are sealed.',
    width: 4200,
    crew: 8,
    shelters: [1260, 2330, 3560],
    crawlers: 2,
    rocks: 0,
    ground: [
      [600, 484], [690, 446], [1010, 446], [1110, 408], [1430, 408], [1530, 450], [2020, 450],
      [2150, 398], [2540, 398], [2650, 446], [3220, 446], [3330, 414], [3820, 414], [3960, 320], [4200, 290],
    ],
    lava: [[1690, 1830]],
    colors: { sky: ['#12304a', '#3d6f7d', '#f0a878'], far: '#33596a', mid: '#234250', rock: '#1d2c38', rim: '#8fc0b4' },
  },
  {
    name: 'Kettle Ridge',
    brief: 'The vent is throwing rock. Watch for the ground markers.',
    width: 5400,
    crew: 9,
    shelters: [1400, 2370, 3420, 4700],
    crawlers: 3,
    rocks: 5.5,
    ground: [
      [600, 484], [700, 440], [960, 440], [1090, 380], [1240, 420], [1560, 420], [1700, 340], [1840, 340],
      [2050, 444], [2560, 444], [2700, 390], [2900, 390], [3100, 436], [3640, 436], [3830, 310], [4000, 310],
      [4260, 430], [4920, 430], [5100, 330], [5400, 300],
    ],
    lava: [[2110, 2190], [3700, 3740], [4330, 4460]],
    colors: { sky: ['#1d1838', '#5b3a68', '#e8805a'], far: '#4b3560', mid: '#33264a', rock: '#241d30', rim: '#c79ab8' },
  },
  {
    name: 'Mount Orrin',
    brief: 'The mountain is open. Five shelters, fifty people.',
    width: 6600,
    crew: 10,
    shelters: [1220, 2360, 3380, 4560, 5860],
    crawlers: 4,
    rocks: 3.4,
    ground: [
      [600, 484], [680, 430], [860, 380], [1040, 420], [1420, 420], [1600, 300], [1760, 300], [1980, 446],
      [2560, 446], [2720, 360], [2940, 360], [3120, 420], [3600, 420], [3760, 280], [3900, 280], [4180, 450],
      [4800, 450], [4960, 370], [5240, 370], [5420, 440], [6080, 440], [6260, 320], [6600, 270],
    ],
    lava: [[2060, 2200], [2790, 2870], [4240, 4400], [5040, 5150], [5480, 5640]],
    colors: { sky: ['#0d0b16', '#4a1626', '#d1432c'], far: '#401a2a', mid: '#2a121f', rock: '#1a1218', rim: '#e08a6a' },
  },
];
