// The six workshops of The Clockmaker's Vault and their planted differences.
// Each difference names the room element it alters and how; the painter
// applies it to the right-hand twin only, so the pair is identical elsewhere.
import { layoutFor } from './room-layout.js';

export const DIFF_KINDS = [
  'phase', 'count', 'recolor', 'vanish', 'appear', 'angle',
  'flame', 'text', 'symbol', 'teeth', 'level', 'glow', 'shift',
];

const diff = (id, element, kind, label, params = {}) => ({ id, element, kind, label, ...params });

export const SCENES = [
  {
    id: 'dawn-workshop',
    title: 'The Dawn Workshop',
    subtitle: 'First light over the grandfather clock',
    centerpiece: 'grand-clock',
    seed: 1103,
    time: 150,
    window: { x: 318, y: 34, w: 164, h: 196, shape: 'arch' },
    palette: {
      wall: '#4a3a52', wallDeep: '#372a40', floor: '#5b4030', floorLine: '#46301f',
      wood: '#7a5233', woodDark: '#5d3d24', accent: '#e8b34b', accent2: '#4fae9d',
      paper: '#f2e3c2', sky: '#2c3a63', skyGlow: '#e8956d', curtain: '#8c3b4e',
    },
    diffs: [
      diff('dawn-moon', 'window-moon', 'phase', 'The moon over the roofline has waned'),
      diff('dawn-book', 'book-3', 'recolor', 'One ledger spine turned from rust to teal', { color: '#2e8f83' }),
      diff('dawn-jar', 'jar-2', 'vanish', 'A jar of brass screws has left the shelf'),
      diff('dawn-clock', 'clock-0', 'angle', 'The small wall clock runs twenty minutes fast', { delta: 2.1 }),
      diff('dawn-candle', 'table-candle', 'flame', 'The bench candle has gone out'),
      diff('dawn-crate', 'crate-0', 'text', 'The crate stencil now reads STRINGS, not SPRINGS', { from: 'SPRINGS', to: 'STRINGS' }),
      diff('dawn-cat', 'cat', 'angle', 'The workshop cat flicked its tail to the other side', { delta: 1 }),
    ],
  },
  {
    id: 'gear-gallery',
    title: 'The Gear Gallery',
    subtitle: 'Copper wheels under a round window',
    centerpiece: 'gear-wall',
    seed: 2207,
    time: 165,
    window: { x: 326, y: 30, w: 148, h: 148, shape: 'round' },
    palette: {
      wall: '#3d4436', wallDeep: '#2c3327', floor: '#4f3a28', floorLine: '#3c2c1d',
      wood: '#6e4a2c', woodDark: '#523619', accent: '#d98e4a', accent2: '#a8b56b',
      paper: '#eee0bd', sky: '#24344f', skyGlow: '#c97e52', curtain: '#5d6e3a',
    },
    diffs: [
      diff('gear-teeth', 'gear-0', 'teeth', 'The left wall gear has lost two teeth', { delta: -2 }),
      diff('gear-lamp', 'lamp-1', 'glow', 'The right hanging lamp is dark'),
      diff('gear-book', 'book-22', 'vanish', 'A volume is missing from the lower shelf'),
      diff('gear-poster', 'poster-0', 'symbol', 'The gear chart gained a star marker', { symbol: 'star' }),
      diff('gear-keys', 'table-keys', 'shift', 'The winding keys slid across the bench', { dx: -26, dy: 6 }),
      diff('gear-plant', 'plant', 'count', 'The fern grew two extra fronds', { delta: 2 }),
      diff('gear-bunting', 'bunting', 'count', 'One pennant vanished from the string', { delta: -1 }),
      diff('gear-jar', 'jar-7', 'level', 'The oil in one jar sits noticeably lower', { delta: -0.34 }),
    ],
  },
  {
    id: 'pendulum-hall',
    title: 'The Pendulum Hall',
    subtitle: 'Three pendulums, never quite in step',
    centerpiece: 'pendulums',
    seed: 3313,
    time: 180,
    window: { x: 330, y: 28, w: 140, h: 214, shape: 'tall' },
    palette: {
      wall: '#45304a', wallDeep: '#332239', floor: '#55382c', floorLine: '#412a20',
      wood: '#77502f', woodDark: '#5a3a20', accent: '#e0a458', accent2: '#b56b9e',
      paper: '#f0dfc0', sky: '#2a2c55', skyGlow: '#d98a7a', curtain: '#6e3a63',
    },
    diffs: [
      diff('pend-swing', 'pendulum-1', 'angle', 'The middle pendulum swings to a wider arc', { delta: 0.42 }),
      diff('pend-clock', 'clock-1', 'angle', 'The right wall clock lost ten minutes', { delta: -1.05 }),
      diff('pend-curtain', 'curtain', 'recolor', 'The curtain faded from plum to moss', { color: '#5d7a4a' }),
      diff('pend-tool', 'table-tool', 'angle', 'The calipers flipped handle-first', { delta: 2.6 }),
      diff('pend-rug', 'rug', 'count', 'The rug border lost one of its stripes', { delta: -1 }),
      diff('pend-globe', 'globe', 'recolor', 'The globe oceans turned violet', { color: '#6e5aa8' }),
      diff('pend-book', 'book-31', 'recolor', 'One spine on the right shelf turned gold', { color: '#d9a83c' }),
      diff('pend-hourglass', 'hourglass', 'level', 'Most of the hourglass sand has run through', { delta: 0.4 }),
    ],
  },
  {
    id: 'astrolabe-attic',
    title: 'The Astrolabe Attic',
    subtitle: 'Star charts and brass rings overhead',
    centerpiece: 'astrolabe',
    seed: 4421,
    time: 195,
    window: { x: 312, y: 30, w: 176, h: 206, shape: 'arch' },
    palette: {
      wall: '#2f3a55', wallDeep: '#222b40', floor: '#4c3626', floorLine: '#382716',
      wood: '#6b472a', woodDark: '#4f3319', accent: '#e8c15a', accent2: '#6b9ec7',
      paper: '#e9dfc4', sky: '#1d2748', skyGlow: '#8a6bb5', curtain: '#3a4a7d',
    },
    diffs: [
      diff('astro-ring', 'centerpiece', 'angle', 'The astrolabe inner ring turned a quarter turn', { delta: 1.57 }),
      diff('astro-stars', 'window-stars', 'count', 'Two stars near the moon went out', { delta: -2 }),
      diff('astro-poster', 'poster-1', 'text', 'The chart caption reads COMTE, not COMET', { from: 'COMET', to: 'COMTE' }),
      diff('astro-lens', 'table-magnifier', 'vanish', 'The magnifying glass left the bench'),
      diff('astro-jar', 'jar-4', 'recolor', 'One jar of pigment turned rose', { color: '#c76b8e' }),
      diff('astro-lamp', 'lamp-0', 'glow', 'The left hanging lamp is dark'),
      diff('astro-crate', 'crate-1', 'text', 'The small crate is stencilled MOONS, not MOORES', { from: 'MOORES', to: 'MOONS' }),
      diff('astro-book', 'book-12', 'angle', 'One book leans where it stood straight', { delta: 0.3 }),
      diff('astro-paper', 'table-paper', 'symbol', 'The bench sketch swapped its gear for a moon', { symbol: 'moon' }),
    ],
  },
  {
    id: 'chronometer-vault',
    title: 'The Chronometer Vault',
    subtitle: 'Behind the emerald dial door',
    centerpiece: 'vault-door',
    seed: 5527,
    time: 210,
    window: { x: 334, y: 34, w: 132, h: 132, shape: 'round' },
    palette: {
      wall: '#2e4038', wallDeep: '#21302a', floor: '#463226', floorLine: '#332419',
      wood: '#63452c', woodDark: '#49311c', accent: '#c9a86a', accent2: '#3fae8a',
      paper: '#eadfc0', sky: '#22384a', skyGlow: '#5a8a7d', curtain: '#2e5e4e',
    },
    diffs: [
      diff('vault-dial', 'centerpiece', 'angle', 'The vault dial rests on a different number', { delta: 1.05 }),
      diff('vault-jar', 'jar-8', 'vanish', 'A jar is missing from the right shelf'),
      diff('vault-book', 'book-18', 'recolor', 'One spine turned emerald', { color: '#2e9e6e' }),
      diff('vault-gear', 'gear-1', 'teeth', 'The right wall gear gained two teeth', { delta: 2 }),
      diff('vault-candle', 'table-candle', 'flame', 'The bench candle has gone out'),
      diff('vault-keys', 'table-keys', 'count', 'A third winding key joined the ring', { delta: 1 }),
      diff('vault-poster', 'poster-0', 'text', 'The tide chart reads EBB, not EDD', { from: 'EDD', to: 'EBB' }),
      diff('vault-plant', 'plant', 'count', 'The fern lost two fronds', { delta: -2 }),
      diff('vault-tool', 'table-tool', 'vanish', 'The calipers left the bench'),
      diff('vault-moon', 'window-moon', 'phase', 'The moon in the round window has waned'),
    ],
  },
  {
    id: 'midnight-orrery',
    title: 'The Midnight Orrery',
    subtitle: 'Planets circling above the sleeping cat',
    centerpiece: 'orrery',
    seed: 6637,
    time: 225,
    window: { x: 306, y: 28, w: 188, h: 198, shape: 'arch' },
    palette: {
      wall: '#2c2c4a', wallDeep: '#1f1f38', floor: '#4a3226', floorLine: '#36241a',
      wood: '#6e4a2e', woodDark: '#51351e', accent: '#e8a87c', accent2: '#7c8ae8',
      paper: '#eee2c6', sky: '#171d3d', skyGlow: '#6b5aa8', curtain: '#4a3a6e',
    },
    diffs: [
      diff('orr-ring', 'planet-0', 'angle', 'The ringed planet tilted its ring the other way', { delta: -0.55 }),
      diff('orr-planet', 'planet-1', 'recolor', 'The outer planet turned from rust to ice', { color: '#8ec7d9' }),
      diff('orr-stars', 'window-stars', 'count', 'Three new stars appeared by the moon', { delta: 3 }),
      diff('orr-clock', 'clock-1', 'angle', 'The right wall clock runs fifteen minutes fast', { delta: 1.57 }),
      diff('orr-book', 'book-27', 'vanish', 'A volume is missing from the lower shelf'),
      diff('orr-lamp', 'lamp-1', 'recolor', 'The right lamp shade turned rose', { color: '#c76b7d' }),
      diff('orr-rug', 'rug', 'recolor', 'The rug border turned from rust to indigo', { color: '#4a4a8e' }),
      diff('orr-crate', 'crate-0', 'text', 'The crate stencil reads ORBITS, not ORGITS', { from: 'ORGITS', to: 'ORBITS' }),
      diff('orr-hourglass', 'hourglass', 'vanish', 'The hourglass left its stand'),
      diff('orr-cat', 'cat', 'angle', 'The cat curled its tail to the other side', { delta: -1 }),
    ],
  },
];

export function resolveDiffs(scene) {
  const { elements } = layoutFor(scene);
  return scene.diffs.map((d) => {
    const anchor = elements[d.element];
    if (!anchor) throw new Error(`scene ${scene.id}: no element ${d.element}`);
    return { ...d, x: anchor.x, y: anchor.y, r: anchor.r };
  });
}

export function totalDifferences() {
  return SCENES.reduce((sum, scene) => sum + scene.diffs.length, 0);
}
