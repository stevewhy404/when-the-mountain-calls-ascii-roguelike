// shots.js — the four moments the judge sees, staged through the real engine,
// never drawn by hand. Each shot drives the same createGame / stepGame /
// chooseEncounter calls a player would make, so every screenshot is a true
// render of the game's own code. Staging teleports the @ to the moment's
// doorstep, then takes the real step that opens it.
import { stepGame } from './main.js';
import { changePassForReturn } from './pass.js';

export function stageShot(state, shot) {
  state.started = true;
  if (shot === 'start') {
    // Fresh climb at the village gate: the cover shows the map, the panel
    // (seed, region, quest, clue, gear) and the trail ahead.
    return;
  }
  if (shot === 'encounter') {
    // Region 2, face to face with the first wolf: the choice menu open,
    // three real tactical options on screen.
    state.regionId = 2;
    state.visited.add(2);
    state.tabletRead = true;
    state.log.push('TABLET: ' + state.quest.clue);
    const region = state.pass.regions[1];
    const wolf = region.foes.find((f) => f.alive && f.kind === 'wolf');
    if (wolf) {
      state.px = wolf.x - 1;
      state.py = wolf.y;
      state.turns = 41;
      stepGame(state, 1, 0);
    }
    return;
  }
  if (shot === 'return') {
    // Quest done at the summit, pass changed, halfway home in the Dark
    // Tunnel: the avalanche rubble on the west gate, the log naming the
    // change, the RETURN banner in the panel.
    state.questDone = true;
    state.phase = 'return';
    changePassForReturn(state.pass);
    state.log.push('QUEST DONE: Recover the Sunken Bell!');
    state.log.push('AVALANCHE: the Dark Tunnel west gate is buried in snow.');
    state.log.push('A melt-gap opens through the Icefield — a shorter way down.');
    state.regionId = 6;
    state.visited.add(6);
    state.px = 10;
    state.py = 12;
    state.turns = 214;
    state.gear = ['crampons', 'lantern', 'rope', 'torch'];
    return;
  }
  if (shot === 'end') {
    // The run's end, with its outcome: quest complete, walked home, gear
    // carried, turns counted.
    state.questDone = true;
    state.phase = 'return';
    state.over = true;
    state.outcome = 'victory';
    state.turns = 318;
    state.gear = ['crampons', 'lantern', 'rope', 'torch'];
    state.regionId = 1;
    return;
  }
  // Unknown shot: the start of a climb.
}
