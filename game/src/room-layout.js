// Deterministic room layout: where every shelf book, jar and named element
// sits in an 800x600 panel. Both panels render from this same layout, so the
// twins match exactly except for the planted differences.

export const PANEL_W = 800;
export const PANEL_H = 600;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOOK_SPINES = [
  '#8c3b2e', '#2e5e4e', '#31517d', '#7a5a21', '#5d3a6e', '#94502f',
  '#38616b', '#6e2f3c', '#4a6132', '#845c2c', '#33415e', '#7d4034',
];
const JAR_GLASS = ['#7fb5a8', '#c9a86a', '#8fa3c7', '#b57f8e', '#93b57f', '#c78d5a'];

export const SHELF_BOARDS = [168, 258, 348];
const SHELF_UNITS = [
  { x: 24, w: 178 },
  { x: 598, w: 178 },
];

function fillBookRow(rng, unit, boardY, books) {
  let x = unit.x + 6;
  const limit = unit.x + unit.w - 8;
  while (x < limit - 12) {
    const w = 11 + Math.floor(rng() * 5);
    const h = 52 + Math.floor(rng() * 22);
    books.push({
      x, y: boardY - h, w: Math.min(w, limit - x), h,
      color: BOOK_SPINES[Math.floor(rng() * BOOK_SPINES.length)],
      band: rng() > 0.45,
      tilt: rng() > 0.88 ? (rng() > 0.5 ? 0.16 : -0.16) : 0,
    });
    x += w + 1.5;
  }
}

function fillJarRow(rng, unit, boardY, jars) {
  let x = unit.x + 10;
  const limit = unit.x + unit.w - 12;
  while (x < limit - 24) {
    const w = 20 + Math.floor(rng() * 7);
    const h = 40 + Math.floor(rng() * 24);
    jars.push({
      x, y: boardY - h, w, h,
      color: JAR_GLASS[Math.floor(rng() * JAR_GLASS.length)],
      level: 0.35 + rng() * 0.5,
      cork: rng() > 0.3,
    });
    x += w + 5;
  }
}

// Fixed anchor points for every named, difference-carrying element.
function elementAnchors(scene) {
  const win = scene.window;
  const anchors = {
    'window-moon': { x: win.x + win.w - 44, y: win.y + 50, r: 30 },
    'window-stars': { x: win.x + 46, y: win.y + 54, r: 30 },
    curtain: { x: win.x + 14, y: win.y + win.h * 0.52, r: 30 },
    'clock-0': { x: 248, y: 104, r: 37 },
    'clock-1': { x: 552, y: 104, r: 37 },
    'lamp-0': { x: 126, y: 84, r: 32 },
    'lamp-1': { x: 674, y: 84, r: 32 },
    'poster-0': { x: 248, y: 216, r: 35 },
    'poster-1': { x: 552, y: 216, r: 35 },
    'gear-0': { x: 248, y: 320, r: 35 },
    'gear-1': { x: 552, y: 320, r: 35 },
    globe: { x: 248, y: 424, r: 33 },
    hourglass: { x: 552, y: 424, r: 31 },
    centerpiece: { x: 400, y: 376, r: 46 },
    'pendulum-0': { x: 338, y: 438, r: 29 },
    'pendulum-1': { x: 400, y: 446, r: 29 },
    'pendulum-2': { x: 462, y: 438, r: 29 },
    'planet-0': { x: 318, y: 314, r: 31 },
    'planet-1': { x: 484, y: 326, r: 31 },
    'planet-2': { x: 452, y: 446, r: 29 },
    'table-candle': { x: 272, y: 462, r: 29 },
    'table-paper': { x: 340, y: 470, r: 31 },
    'table-magnifier': { x: 408, y: 466, r: 29 },
    'table-tool': { x: 472, y: 464, r: 29 },
    'table-keys': { x: 532, y: 468, r: 27 },
    plant: { x: 86, y: 508, r: 39 },
    'crate-0': { x: 674, y: 518, r: 37 },
    'crate-1': { x: 726, y: 460, r: 31 },
    cat: { x: 400, y: 550, r: 35 },
    rug: { x: 290, y: 552, r: 29 },
    bunting: { x: 400, y: 34, r: 28 },
  };
  return anchors;
}

export function layoutFor(scene) {
  const rng = mulberry32(scene.seed);
  const books = [];
  const jars = [];
  for (const unit of SHELF_UNITS) {
    fillBookRow(rng, unit, SHELF_BOARDS[0], books);
    fillJarRow(rng, unit, SHELF_BOARDS[1], jars);
    fillBookRow(rng, unit, SHELF_BOARDS[2], books);
  }
  const elements = elementAnchors(scene);
  books.forEach((book, i) => {
    elements[`book-${i}`] = { x: book.x + book.w / 2, y: book.y + book.h / 2, r: 25 };
  });
  jars.forEach((jar, i) => {
    elements[`jar-${i}`] = { x: jar.x + jar.w / 2, y: jar.y + jar.h / 2, r: 27 };
  });
  return { books, jars, elements, shelfUnits: SHELF_UNITS };
}
