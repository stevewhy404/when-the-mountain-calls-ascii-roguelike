// main.js — the climb itself: one keyboard turn at a time. It owns the run's
// state, moves the @, opens encounters, hands out gear, finishes the quest at
// the shrine, changes the pass for the way home, and ends the run with its
// outcome. It knows nothing about pixels: render.js draws what it returns.
import { makeRng } from './rng.js';
import { pickQuest } from './quest.js';
import { buildPass, changePassForReturn, tileAt, LINKS } from './pass.js';
import { gateCheck, GEAR } from './gear.js';
import { describeEncounter, resolveChoice } from './encounter.js';
import { renderGame, renderOutcome, renderTitle, GATES } from './render.js';

export const DEFAULT_SEED = '732';

const WALKABLE = new Set(['.', ',', '*', '~', ' ', '=', '!', '?']);
const TERRAIN_OF = { '~': 'ice', ' ': 'dark', '=': 'cliff' };

export function createGame(seedText) {
  const seed = String(seedText || DEFAULT_SEED);
  const rng = makeRng(seed);
  const quest = pickQuest(seed, rng);
  const pass = buildPass(seed, rng);
  pass.links = LINKS;
  const state = {
    seed,
    rng,
    quest,
    pass,
    regionId: 1,
    px: 3,
    py: 12,
    hp: 10,
    maxHp: 10,
    turns: 0,
    gear: [],
    log: [
      `Seed ${seed}: ${quest.verb} ${quest.name}. The mountain is waiting.`,
      'The village elder presses a heel of bread into your hand. (+1 ration)',
    ],
    phase: 'ascent',
    questDone: false,
    tabletRead: false,
    over: false,
    outcome: null,
    deathCause: null,
    encounter: null,
    encounterFoe: null,
    encounterHazard: null,
    visited: new Set([1]),
    started: false,
  };
  state.gear.push('rations');
  return state;
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log = state.log.slice(-40);
}

function gateTarget(state, dir) {
  const links = (state.pass.links[state.regionId] || []).slice().sort((a, b) => a - b);
  const cur = state.regionId;
  if (dir === 'west') return links.filter((id) => id < cur).sort((a, b) => b - a)[0] ?? null;
  if (dir === 'east') return links.filter((id) => id > cur).sort((a, b) => a - b)[0] ?? null;
  if (dir === 'north') {
    const above = links.filter((id) => id > cur);
    return above.length > 1 ? above[above.length - 1] : null;
  }
  if (dir === 'south') {
    const below = links.filter((id) => id < cur);
    return below.length > 1 ? below[below.length - 1] : null;
  }
  return null;
}

function gateDirAt(x, y) {
  for (const dir of Object.keys(GATES)) {
    if (GATES[dir].x === x && GATES[dir].y === y) return dir;
  }
  return null;
}

function arriveAt(state, regionId, fromDir) {
  state.regionId = regionId;
  state.visited.add(regionId);
  const spot = { west: [1, 12], east: [56, 12], north: [29, 1], south: [29, 22] };
  const opposite = { west: 'east', east: 'west', north: 'south', south: 'north' };
  const [x, y] = spot[opposite[fromDir]];
  state.px = x;
  state.py = y;
  const region = state.pass.regions[regionId - 1];
  say(state, `Region ${regionId}/9: ${region.name}.`);
}

function foeAt(state, x, y) {
  const region = state.pass.regions[state.regionId - 1];
  return region.foes.find((f) => f.alive && f.x === x && f.y === y) || null;
}

function hazardNear(state, x, y) {
  const region = state.pass.regions[state.regionId - 1];
  return region.hazards.find((h) => Math.abs(h.x - x) <= 1 && Math.abs(h.y - y) <= 1) || null;
}

function itemAt(state, x, y) {
  const region = state.pass.regions[state.regionId - 1];
  return (region.items || []).find((it) => !it.taken && it.x === x && it.y === y) || null;
}

function stepOnto(state, x, y) {
  const region = state.pass.regions[state.regionId - 1];
  // The quest target: the shrine stone at the summit.
  if (region.shrine && x === 29 && y === 12 && state.phase === 'ascent') {
    finishQuest(state);
    return;
  }
  // The clue tablet.
  if (region.tablet && x === 14 && y === 6 && !state.tabletRead) {
    state.tabletRead = true;
    say(state, `TABLET: ${state.quest.clue}`);
    say(state, state.quest.rumours[0]);
    return;
  }
  // Gear lying in the pass.
  if (region.gear && !region.gearTaken) {
    const spot = gearSpotFor(region.id);
    if (spot.x === x && spot.y === y) {
      region.gearTaken = true;
      state.gear.push(region.gear);
      say(state, `You take the ${GEAR[region.gear].name}. ${GEAR[region.gear].blurb}`);
      return;
    }
  }
  const item = itemAt(state, x, y);
  if (item) {
    item.taken = true;
    state.gear.push(item.id);
    say(state, `You take the ${GEAR[item.id].name}. ${GEAR[item.id].blurb}`);
  }
}

function gearSpotFor(regionId) {
  const spots = { 3: { x: 44, y: 5 }, 4: { x: 10, y: 18 }, 7: { x: 46, y: 19 } };
  return spots[regionId] || { x: 8, y: 5 };
}

function finishQuest(state) {
  state.questDone = true;
  state.phase = 'return';
  const changes = changePassForReturn(state.pass);
  say(state, `QUEST DONE: ${state.quest.verb} ${state.quest.name}!`);
  say(state, 'The mountain answers with a low groan. The pass is changing...');
  for (const c of changes) say(state, c);
  say(state, 'Now come home: walk out of Greenfoot, region 1, to the west.');
}

function endRun(state, outcome, cause) {
  state.over = true;
  state.outcome = outcome;
  state.deathCause = cause || null;
  state.encounter = null;
}

export function hurt(state, amount, cause) {
  state.hp -= amount;
  if (state.hp <= 0) {
    state.hp = 0;
    endRun(state, 'death', cause);
  }
}

export function stepGame(state, dx, dy) {
  if (state.over || state.encounter) return;
  const nx = state.px + dx;
  const ny = state.py + dy;
  const region = state.pass.regions[state.regionId - 1];
  const dir = gateDirAt(nx, ny);
  if (dir) {
    // Walking home: out of Greenfoot to the west, quest done, run won.
    if (state.regionId === 1 && dir === 'west' && state.phase === 'return') {
      state.turns++;
      endRun(state, 'victory', null);
      return;
    }
    const target = gateTarget(state, dir);
    if (target == null) {
      say(state, 'No trail that way — only rock and wind.');
      return;
    }
    state.turns++;
    arriveAt(state, target, dir);
    return;
  }
  const foe = foeAt(state, nx, ny);
  if (foe) {
    state.encounter = describeEncounter(foe.kind);
    state.encounterFoe = foe;
    state.encounterHazard = null;
    return;
  }
  const glyph = tileAt(region, nx, ny);
  if (!WALKABLE.has(glyph) && glyph !== 'g' && glyph !== 'c' && glyph !== 'l' && glyph !== 'r' && glyph !== 't' && glyph !== 'f') {
    say(state, 'Rock. The mountain says no.');
    return;
  }
  const terrain = TERRAIN_OF[glyph];
  if (terrain) {
    const blocked = gateCheck(state, terrain);
    if (blocked) {
      say(state, blocked);
      return;
    }
  }
  state.px = nx;
  state.py = ny;
  state.turns++;
  stepOnto(state, nx, ny);
  if (state.over) return;
  const hazard = hazardNear(state, nx, ny);
  if (hazard && !state.encounter) {
    state.encounter = describeEncounter(hazard.kind);
    state.encounterFoe = null;
    state.encounterHazard = hazard;
  }
}

export function chooseEncounter(state, key) {
  const enc = state.encounter;
  if (!enc) return;
  const choice = enc.choices.find((c) => c.key === key.toLowerCase());
  if (!choice) return;
  const result = resolveChoice(state, enc, choice.key, state.rng);
  state.turns++;
  say(state, result.log);
  if (result.spent) {
    state.gear = state.gear.filter((id) => id !== result.spent);
  }
  if (result.hp !== 0) hurt(state, -result.hp, `${enc.name} got the better of you`);
  if (state.over) return;
  if (result.outcome === 'won') {
    if (state.encounterFoe) state.encounterFoe.alive = false;
    if (state.encounterHazard) {
      const region = state.pass.regions[state.regionId - 1];
      region.hazards = region.hazards.filter((h) => h !== state.encounterHazard);
    }
  }
  state.encounter = null;
  state.encounterFoe = null;
  state.encounterHazard = null;
}

export function renderState(state) {
  if (!state.started) return renderTitle(state);
  if (state.over) return renderOutcome(state);
  return renderGame(state);
}

// ---- browser wiring: keyboard turns, and the ?shot= staging for screenshots ----
const KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};

export function mount() {
  const pre = document.getElementById('screen');
  const params = new URLSearchParams(location.search);
  const seed = params.get('seed') || DEFAULT_SEED;
  const shot = params.get('shot');
  const state = createGame(seed);
  if (shot) {
    // A staged render for a screenshot: the same engine, driven to a moment.
    import('./shots.js').then((m) => {
      m.stageShot(state, shot);
      pre.textContent = renderState(state);
      document.title = `shot:${shot} seed:${seed}`;
    });
    return state;
  }
  pre.textContent = renderState(state);
  document.addEventListener('keydown', (ev) => {
    if (state.over) {
      if (ev.key === 'r' || ev.key === 'R') {
        const fresh = createGame(String(Math.floor(Math.random() * 900) + 100));
        Object.assign(state, fresh);
        state.started = true;
        pre.textContent = renderState(state);
      }
      return;
    }
    if (!state.started) {
      state.started = true;
      pre.textContent = renderState(state);
      return;
    }
    if (state.encounter) {
      chooseEncounter(state, ev.key);
      pre.textContent = renderState(state);
      return;
    }
    if (ev.key === 'q' || ev.key === 'Q') {
      endRun(state, 'quit', 'you turned back at the foot of the pass');
      pre.textContent = renderState(state);
      return;
    }
    if (ev.key === '.') {
      state.turns++;
      pre.textContent = renderState(state);
      return;
    }
    const move = KEYS[ev.key];
    if (move) {
      ev.preventDefault();
      stepGame(state, move[0], move[1]);
      pre.textContent = renderState(state);
    }
  });
  return state;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', mount);
}
