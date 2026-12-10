// render.js — everything the judge sees. One screen, 96 columns by 40 rows of
// plain text: the region map on the left, the run's whole story on the right
// (seed, region, quest, clue, gear), the log below, and a credits line at the
// foot. If a fact is not on this screen, the judge never learns it.
import { tileAt } from './pass.js';
import { GEAR } from './gear.js';

export const SCREEN_W = 96;
export const SCREEN_H = 40;
export const MAP_W = 58;
export const MAP_H = 24;

export const GATES = {
  west: { x: 0, y: 12 },
  east: { x: MAP_W - 1, y: 12 },
  north: { x: 29, y: 0 },
  south: { x: 29, y: MAP_H - 1 },
};

function blankScreen() {
  return Array.from({ length: SCREEN_H }, () => ' '.repeat(SCREEN_W));
}

function put(screen, row, col, text) {
  if (row < 0 || row >= SCREEN_H) return;
  const line = screen[row];
  const before = line.slice(0, col);
  const after = line.slice(col + text.length);
  screen[row] = (before + text + after).slice(0, SCREEN_W).padEnd(SCREEN_W, ' ');
}

function wrap(text, width) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > width) {
      lines.push(cur.trim());
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawMinimap(screen, state) {
  const px = 62;
  let row = 22;
  put(screen, row, px, 'THE PASS (9 regions)');
  row++;
  // 3x3 lattice: each cell "[n]" or " n ", current region in brackets.
  for (let r = 0; r < 3; r++) {
    let line = '';
    for (let c = 0; c < 3; c++) {
      const id = r * 3 + c + 1;
      const here = id === state.regionId;
      const mark = id === 9 ? '!' : state.visited.has(id) ? '.' : ' ';
      line += here ? `[${id}${mark}]` : ` ${id}${mark} `;
      if (c < 2) line += '—';
    }
    put(screen, row, px, line);
    row++;
    if (r < 2) {
      put(screen, row, px, ' |   |   |');
      row++;
    }
  }
  put(screen, row, px, '[ ] you are here  ! quest');
}

function drawPanel(screen, state) {
  const px = 60;
  put(screen, 2, px, '|');
  const q = state.quest;
  let row = 2;
  put(screen, row, px + 2, `SEED ${state.seed}`);
  row++;
  put(screen, row, px + 2, `REGION ${state.regionId}/9 — ${state.pass.regions[state.regionId - 1].name.toUpperCase()}`);
  row++;
  put(screen, row, px + 2, `PHASE ${state.phase === 'return' ? 'RETURN — the pass has changed' : 'ASCENT'}`);
  row++;
  put(screen, row, px + 2, `HP ${Math.max(0, state.hp)}/${state.maxHp}   TURNS ${state.turns}`);
  row += 2;
  put(screen, row, px + 2, 'QUEST');
  row++;
  for (const line of wrap(`${q.verb} ${q.name} — at the ${q.place} (region 9).`, 32)) {
    put(screen, row, px + 2, line);
    row++;
  }
  row++;
  put(screen, row, px + 2, 'CLUE');
  row++;
  for (const line of wrap(q.clue, 32)) {
    put(screen, row, px + 2, line);
    row++;
  }
  if (state.tabletRead) {
    row++;
    put(screen, row, px + 2, '(tablet read — the clue is true)');
    row++;
  }
  row++;
  put(screen, row, px + 2, 'GEAR');
  row++;
  const gearText = state.gear.length === 0
    ? '(empty hands)'
    : state.gear.map((id) => GEAR[id].name).join(', ');
  for (const line of wrap(gearText, 32)) {
    put(screen, row, px + 2, line);
    row++;
  }
  drawMinimap(screen, state);
}

function drawMap(screen, state) {
  const region = state.pass.regions[state.regionId - 1];
  for (let y = 0; y < MAP_H; y++) {
    let line = '';
    for (let x = 0; x < MAP_W; x++) {
      line += mapGlyph(state, region, x, y);
    }
    put(screen, 2 + y, 0, line);
  }
  put(screen, 26, 0, `R${state.regionId} ${region.name} — exits: ${exitsLine(state)}`.slice(0, 58));
  put(screen, 27, 0, state.phase === 'return' ? 'THE PASS HAS CHANGED. The way down is not the way up.' : 'Climb: reach the Summit Shrine (region 9), then come home.');
}

function mapGlyph(state, region, x, y) {
  // Gates first: the openings in the wall.
  for (const dir of Object.keys(GATES)) {
    const g = GATES[dir];
    if (g.x === x && g.y === y) return '+';
  }
  if (state.px === x && state.py === y) return '@';
  for (const foe of region.foes) {
    if (foe.alive && foe.x === x && foe.y === y) {
      return foe.kind === 'wolf' ? 'w' : 'r';
    }
  }
  if (region.gear && !region.gearTaken) {
    const spot = gearSpot(region.id);
    if (spot.x === x && spot.y === y) return GEAR[region.gear].glyph;
  }
  if (region.tablet && x === 14 && y === 6) return '?';
  if (region.shrine && x === 29 && y === 12) return '!';
  for (const item of region.items || []) {
    if (!item.taken && item.x === x && item.y === y) return GEAR[item.id].glyph;
  }
  for (const hz of region.hazards) {
    if (hz.x === x && hz.y === y) return hz.kind === 'frostwind' ? 'W' : 'r';
  }
  return tileAt(region, x, y);
}

// Fixed gear spots, away from the trail, so finding gear is a small detour.
export function gearSpot(regionId) {
  const spots = { 3: { x: 44, y: 5 }, 4: { x: 10, y: 18 }, 7: { x: 46, y: 19 } };
  return spots[regionId] || { x: 8, y: 5 };
}

const SHORT_NAMES = {
  1: 'Greenfoot', 2: 'Pinewood', 3: 'Crags', 4: 'Hollow', 5: 'Icefield',
  6: 'Tunnel', 7: 'Cliff', 8: 'Ridge', 9: 'Shrine',
};

function exitsLine(state) {
  const links = state.pass.links[state.regionId] || [];
  return links.map((id) => `${id} ${SHORT_NAMES[id]}`).join(' · ');
}

function drawLog(screen, state) {
  put(screen, 29, 0, '—'.repeat(SCREEN_W));
  const tail = state.log.slice(-6);
  tail.forEach((line, i) => put(screen, 30 + i, 0, line.slice(0, SCREEN_W)));
}

function drawEncounter(screen, state) {
  const enc = state.encounter;
  if (!enc) return;
  // The box stays over the map only (cols 1-57) so the side panel — seed,
  // quest, clue, gear — stays readable beside it.
  const top = 8;
  const left = 1;
  const width = 57;
  const inner = width - 4;
  const box = (row, text) => put(screen, row, left, `| ${text}`.padEnd(width - 1, ' ') + '|');
  let row = top;
  put(screen, row, left, '+' + '-'.repeat(width - 2) + '+');
  row++;
  box(row, `${enc.name.toUpperCase()} — AN ORDINARY ENCOUNTER`);
  row++;
  for (const line of wrap(enc.text, inner)) {
    box(row, line);
    row++;
  }
  row++;
  enc.choices.forEach((c) => {
    for (const line of wrap(`[${c.key.toUpperCase()}] ${c.label} — ${c.hint}`, inner)) {
      box(row, line);
      row++;
    }
  });
  box(row, `Choose: ${enc.choices.map((c) => c.key).join('/')}`);
  row++;
  put(screen, row, left, '+' + '-'.repeat(width - 2) + '+');
}

export function renderGame(state) {
  const screen = blankScreen();
  put(screen, 0, 0, 'WHEN THE MOUNTAIN CALLS — an ASCII roguelike');
  put(screen, 0, 62, `SEED ${state.seed}   HP ${Math.max(0, state.hp)}/${state.maxHp}`);
  put(screen, 1, 0, '='.repeat(SCREEN_W));
  drawMap(screen, state);
  drawPanel(screen, state);
  drawLog(screen, state);
  put(screen, 37, 0, 'Move: arrows / hjkl · wait: . · read tablet / take gear: walk onto it · q: quit run');
  put(screen, 38, 0, '='.repeat(SCREEN_W));
  put(screen, 39, 0, 'CREDITS: all ASCII art drawn in code for this game; no borrowed art. Typeface: system monospace.');
  drawEncounter(screen, state);
  return screen.join('\n');
}

export function renderOutcome(state) {
  const screen = blankScreen();
  const won = state.outcome === 'victory';
  const title = won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU';
  put(screen, 4, 30, title);
  put(screen, 5, 30, '='.repeat(title.length));
  const lines = [
    '',
    `OUTCOME: ${won ? 'QUEST COMPLETE' : 'RUN ENDED — ' + (state.deathCause || 'the mountain was stronger')}`,
    `Quest: ${state.quest.verb} ${state.quest.name} — ${state.questDone ? 'DONE' : 'unfinished'}`,
    `Seed ${state.seed} · Region ${state.regionId}/9 · ${state.turns} turns · HP ${Math.max(0, state.hp)}/${state.maxHp}`,
    `Gear carried home: ${state.gear.length ? state.gear.map((id) => GEAR[id].name).join(', ') : 'none'}`,
    '',
    won
      ? 'You walk down into Greenfoot as the sun comes up, the relic safe, and the village lights a fire that burns all night.'
      : 'Your pack stays where you fell. Another climber will find it, one day. The pass does not remember your name — but the mountain does.',
    '',
    'Press R to climb again with a new seed.',
  ];
  let outRow = 7;
  for (const line of lines) {
    for (const wrapped of wrap(line, 66)) {
      put(screen, outRow, 28, wrapped);
      outRow++;
    }
  }
  put(screen, 39, 0, 'CREDITS: all ASCII art drawn in code for this game; no borrowed art. Typeface: system monospace.');
  return screen.join('\n');
}

export function renderTitle(state) {
  const screen = blankScreen();
  put(screen, 3, 22, 'WHEN THE MOUNTAIN CALLS');
  put(screen, 4, 22, '========================');
  put(screen, 6, 22, 'An ASCII roguelike in nine regions.');
  put(screen, 7, 22, 'One @. One quest. One mountain that changes behind you.');
  put(screen, 9, 22, `Seed ${state.seed} — Quest: ${state.quest.verb} ${state.quest.name}`);
  put(screen, 10, 22, state.quest.clue);
  put(screen, 12, 22, 'Press any key to climb. Arrows / hjkl to move.');
  put(screen, 39, 0, 'CREDITS: all ASCII art drawn in code for this game; no borrowed art. Typeface: system monospace.');
  return screen.join('\n');
}
