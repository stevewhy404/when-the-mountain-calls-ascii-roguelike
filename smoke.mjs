// smoke.mjs — headless logic test of the climb: walk the pass east through
// the gates, check gear gating, open and resolve an encounter, finish the
// quest at the shrine, and walk home. Run: node smoke.mjs
import { createGame, stepGame, chooseEncounter, renderState } from './game/src/main.js';
import { stageShot } from './game/src/shots.js';

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  if (!ok) failures++;
}

const g = createGame('732');
check('quest is a relic quest', g.quest.kind === 'relic');
check('quest target region 9', g.quest.targetRegion === 9);
check('pass has 9 regions', g.pass.regions.length === 9);
check('links present', Object.keys(g.pass.links).length === 9);
check('starts with 1 ration', g.gear.includes('rations'));
g.started = true;

// Walk east across the gate row to region 2, then region 3.
for (let i = 0; i < 60 && g.regionId === 1; i++) stepGame(g, 1, 0);
check('reached region 2', g.regionId === 2);
for (let i = 0; i < 60 && g.regionId === 2; i++) stepGame(g, 1, 0);
check('reached region 3', g.regionId === 3);
check('turns counted', g.turns > 50);

// Gear gating: region 5 ice needs crampons. Teleport to the ice edge.
const g2 = createGame('732');
g2.started = true;
g2.regionId = 5;
g2.px = 10;
g2.py = 12;
const iceX = (() => {
  const r = g2.pass.regions[4];
  for (let x = 11; x < 57; x++) if (r.grid[12][x] === '~') return x;
  return -1;
})();
if (iceX > 0) {
  g2.px = iceX - 1;
  const before = g2.turns;
  stepGame(g2, 1, 0);
  check('ice blocks without crampons', g2.px === iceX - 1 && g2.turns === before);
  g2.gear.push('crampons');
  stepGame(g2, 1, 0);
  check('crampons open the ice', g2.px === iceX);
} else {
  check('ice tile found on row 12', false);
}

// Encounter: stage one and resolve it.
const g3 = createGame('732');
stageShot(g3, 'encounter');
check('encounter staged open', g3.encounter !== null && g3.encounter.kind === 'wolf');
const hpBefore = g3.hp;
chooseEncounter(g3, 'l');
check('lure spends the ration', !g3.gear.includes('rations'));
check('encounter closed after choice', g3.encounter === null);
check('lure costs no HP', g3.hp === hpBefore);

// Quest finish + return change + victory.
const g4 = createGame('732');
g4.started = true;
g4.regionId = 9;
g4.px = 28;
g4.py = 12;
stepGame(g4, 1, 0);
check('shrine finishes quest', g4.questDone === true);
check('phase is return', g4.phase === 'return');
check('pass changed', g4.pass.changed === true);
check('tunnel west gate buried', g4.pass.regions[5].grid[12][1] === '#');
g4.regionId = 1;
g4.px = 1;
g4.py = 12;
stepGame(g4, -1, 0);
check('walking home wins the run', g4.over === true && g4.outcome === 'victory');

// Death ends the run with an outcome.
const g5 = createGame('732');
g5.started = true;
g5.hp = 1;
import('./game/src/main.js').then(() => {});
const { hurt } = await import('./game/src/main.js');
hurt(g5, 5, 'a fall in the dark');
check('death ends run with outcome', g5.over === true && g5.outcome === 'death');

// Renders are full screens with the required facts on them.
const s1 = renderState(g);
check('start render names seed', s1.includes('SEED 732'));
check('start render names region', s1.includes('REGION'));
check('start render names quest', s1.includes('QUEST'));
check('start render names clue', s1.includes('TRUE CLUE'));
check('start render names gear', s1.includes('GEAR'));
check('start render has credits', s1.includes('CREDITS'));
check('start render is 40 rows', s1.split('\n').length === 40);
const g6 = createGame('732');
stageShot(g6, 'end');
const s6 = renderState(g6);
check('end render shows outcome', s6.includes('OUTCOME: QUEST COMPLETE'));

console.log(failures === 0 ? 'SMOKE PASS' : `SMOKE FAIL (${failures})`);
process.exit(failures === 0 ? 0 : 1);
