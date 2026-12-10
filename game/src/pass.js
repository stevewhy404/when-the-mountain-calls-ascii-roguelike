// pass.js — the mountain pass itself: nine regions, connected, seeded. The
// pass is a 3x3 lattice of named regions with trails between neighbours; each
// region is a small hand-shaped room of ASCII terrain, scattered with the
// gear, the tablet and the foes its seed deals it. The pass is generated, not
// drawn by hand, so every seed climbs a different mountain.
export const REGION_NAMES = [
  'Greenfoot Village',
  'Pinewood Trail',
  'Crampon Crags',
  'Lantern Hollow',
  'Icefield Crossing',
  'Dark Tunnel',
  'Rope Cliff',
  'Windy Ridge',
  'Summit Shrine',
];

export const REGION_TERRAIN = [
  'meadow', 'pines', 'crags', 'hollow', 'ice', 'dark', 'cliff', 'ridge', 'shrine',
];

// Neighbour links of the 3x3 lattice, by region id (1-based). The pass is
// mostly a chain 1..9 with two cross-trails, so there is always more than one
// way up — and more than one way back down.
export const LINKS = {
  1: [2],
  2: [1, 3, 4],
  3: [2, 6],
  4: [2, 5, 7],
  5: [4, 6, 8],
  6: [3, 5, 9],
  7: [4, 8],
  8: [5, 7, 9],
  9: [6, 8],
};

const TERRAIN_GLYPH = {
  meadow: '.',
  pines: 'T',
  crags: '^',
  hollow: ',',
  ice: '~',
  dark: ' ',
  cliff: '=',
  ridge: '*',
  shrine: '!',
};

// Where each region's gear waits. The gate gear always sits two regions
// before the danger it opens, so the climb teaches before it tests.
const GEAR_SPOTS = { 3: 'crampons', 4: 'lantern', 7: 'rope' };

export function buildPass(seedText, rng) {
  const regions = [];
  for (let id = 1; id <= 9; id++) {
    regions.push(buildRegion(id, rng));
  }
  // The clue tablet stands in region 2, where every climber passes early.
  regions[1].tablet = true;
  // The quest target waits at the summit shrine.
  regions[8].shrine = true;
  return { seed: seedText, regions, links: LINKS, changed: false, changes: [] };
}

function buildRegion(id, rng) {
  const w = 58;
  const h = 24;
  const terrain = REGION_TERRAIN[id - 1];
  const grid = [];
  for (let y = 0; y < h; y++) {
    const row = [];
    for (let x = 0; x < w; x++) {
      if (y === 0 || y === h - 1 || x === 0 || x === w - 1) row.push('#');
      else row.push(scatter(terrain, rng));
    }
    grid.push(row);
  }
  carveTrail(grid, w, h, rng);
  layHazards(grid, terrain);
  const region = {
    id,
    name: REGION_NAMES[id - 1],
    terrain,
    grid,
    w,
    h,
    gear: GEAR_SPOTS[id] || null,
    gearTaken: false,
    tablet: false,
    shrine: false,
    foes: placeFoes(id, rng),
    hazards: placeHazards(id, rng),
    items: placeItems(id, rng),
  };
  return region;
}

// Small supplies, placed where a careful climber looks: bread in the
// village, a torch in the Hollow, more bread before the cliff.
function placeItems(id, rng) {
  if (id === 1) return [{ id: 'rations', x: 8, y: 18, taken: false }];
  if (id === 4) return [{ id: 'torch', x: 48, y: 6, taken: false }];
  if (id === 7) return [{ id: 'rations', x: 12, y: 6, taken: false }];
  return [];
}

function scatter(terrain, rng) {
  const r = rng.next();
  if (terrain === 'pines') return r < 0.22 ? 'T' : r < 0.3 ? ',' : '.';
  if (terrain === 'crags') return r < 0.18 ? '^' : r < 0.26 ? '#' : '.';
  if (terrain === 'ice') return r < 0.3 ? '~' : r < 0.38 ? '*' : '.';
  if (terrain === 'dark') return r < 0.55 ? ' ' : '.';
  if (terrain === 'cliff') return r < 0.2 ? '=' : '.';
  if (terrain === 'ridge') return r < 0.25 ? '*' : r < 0.32 ? '^' : '.';
  if (terrain === 'shrine') return r < 0.12 ? '!' : r < 0.2 ? '.' : '.';
  if (terrain === 'hollow') return r < 0.2 ? ',' : r < 0.28 ? 'o' : '.';
  return r < 0.12 ? ',' : r < 0.18 ? 'T' : '.';
}

// A walkable trail snakes through the room so the region is never a maze of
// walls: from the west gate to the east gate, with a bend in the middle.
function carveTrail(grid, w, h, rng) {
  let y = 4 + rng.int(0, h - 9);
  for (let x = 1; x < w - 1; x++) {
    grid[y][x] = '.';
    grid[y + 1] && (grid[y + 1][x] = grid[y + 1][x] === '#' ? '.' : grid[y + 1][x]);
    if (rng.chance(0.18)) y += rng.pick([-1, 1]);
    if (y < 2) y = 2;
    if (y > h - 4) y = h - 4;
  }
  // A second short trail to the north gate, for the cross-links.
  const gx = 6 + rng.int(0, w - 14);
  for (let yy = 1; yy < y; yy++) grid[yy][gx] = '.';
  // The gates must always be reachable: a straight trail along the gate row
  // (y=12) to both side gates, and a column to the north/south gates.
  for (let x = 1; x < w - 1; x++) grid[12][x] = '.';
  for (let yy = 1; yy < h - 1; yy++) grid[yy][29] = grid[yy][29] === '#' ? '.' : grid[yy][29];
}

// After the safe trail is carved, lay each region's danger across it: a
// stretch of glass ice, a stretch of total dark, a stretch of sheer cliff.
// The danger sits on the only way through, so the gear that answers it is
// never optional — and the gate check in main.js does the stopping.
function layHazards(grid, terrain) {
  if (terrain === 'ice') {
    for (let x = 22; x <= 36; x++) grid[12][x] = '~';
  }
  if (terrain === 'dark') {
    for (let x = 20; x <= 38; x++) grid[12][x] = ' ';
    for (let y = 6; y <= 18; y++) grid[y][29] = ' ';
  }
  if (terrain === 'cliff') {
    for (let x = 24; x <= 34; x++) grid[12][x] = '=';
  }
}

function placeFoes(id, rng) {
  const foes = [];
  if (id === 1 || id === 9) return foes;
  const count = id === 2 || id === 8 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    foes.push({
      kind: rng.pick(['wolf', 'wolf', 'rockfall']),
      x: 6 + rng.int(0, 44),
      y: 3 + rng.int(0, 17),
      hp: 2,
      alive: true,
    });
  }
  return foes;
}

function placeHazards(id, rng) {
  const hazards = [];
  if (id === 5) hazards.push({ kind: 'frostwind', x: 30, y: 12 });
  if (id === 8) hazards.push({ kind: 'rockfall', x: 20, y: 8 });
  return hazards;
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= region.w || y >= region.h) return '#';
  return region.grid[y][x];
}

export function isWall(region, x, y) {
  return tileAt(region, x, y) === '#';
}

// The return journey: the pass changes behind you. An avalanche buries the
// Dark Tunnel's west gate, the old pine bridge in the Pinewood is gone, and a
// melt-gap opens in the Icefield — the way back is never the way up.
export function changePassForReturn(pass) {
  if (pass.changed) return pass.changes;
  pass.changed = true;
  const changes = [];
  const tunnel = pass.regions[5];
  for (let y = 1; y < tunnel.h - 1; y++) {
    tunnel.grid[y][1] = '#';
    tunnel.grid[y][2] = '#';
  }
  changes.push('AVALANCHE: the Dark Tunnel west gate is buried in snow.');
  const pinewood = pass.regions[1];
  for (let x = 10; x < 20; x++) pinewood.grid[12][x] = '~';
  changes.push('The old pine bridge is gone — the stream runs where the trail was.');
  const icefield = pass.regions[4];
  for (let y = 6; y < 18; y++) icefield.grid[y][40] = '.';
  changes.push('A melt-gap opens through the Icefield — a shorter way down.');
  pass.changes = changes;
  return changes;
}
